'use strict';

const { CONFIG } = require('../config');
const { SONGS, DIRECTIONS, getChart } = require('../data/catalog');
const { getWindows, gradeForDeviation, scoreForGrade } = require('./judge');
const { AudioClock } = require('./timing');
const { applyLane, branchesToMap, resolveNoteDirection, buildPreview } = require('./rails');
const { evaluateCalibration } = require('./calibration');

function mulberry32(seed) {
  let a = seed >>> 0;
  return function rng() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function hashString(str) {
  let h = 2166136261;
  for (let i = 0; i < str.length; i += 1) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function isPerfectClass(grade) {
  return grade === 'Perfect+' || grade === 'Perfect';
}

/**
 * 单局游戏会话：音频时钟、手势事件、统一判定/计分、校准采样、收集/共鸣、
 * 三轨预览与分岔、Boss 三阶段与技能、救援飞行/接猫/护送。
 */
class GameSession {
  constructor(options) {
    const opts = options || {};
    this.config = opts.config || CONFIG;
    this.songId = opts.songId || 'insomnia';
    this.difficulty = opts.difficulty || 'normal';
    this.mode = opts.mode || 'single';
    this.demo = !!opts.demo;
    this.partnerId = opts.selectedPartner || null;
    this.stats = opts.stats || null;

    this.song = SONGS[this.songId];
    if (!this.song) throw new Error('Unknown song: ' + this.songId);
    this.chart = getChart(this.songId, this.difficulty, this.mode);
    this.notes = this.chart.notes.map((n) => Object.assign({}, n, {
      judged: false,
      grade: null,
      deviationMs: null,
      source: null,
      wrongInputSeen: false,
      autoProcessed: false,
      bossPhase: null,
      marked: false
    }));
    this.beatMs = 60000 / this.song.bpm;
    this.windows = getWindows(this.songId, this.difficulty, this.config);
    this.branchMap = branchesToMap(this.chart.branches);
    this.branchChoice = {};

    this.clock = new AudioClock({
      manualOffsetMs: opts.manualOffsetMs || 0,
      eventDelayMs: opts.eventDelayMs || 0,
      normalOffsetMs: opts.normalOffsetMs || 0,
      chainOffsetMs: opts.chainOffsetMs || 0,
      autoCalibration: opts.autoCalibration !== false
    });

    this.state = 'playing';
    this.timeMs = 0;
    this.finished = false;
    this.aborted = false;
    this.finishReason = null;

    this.score = 0;
    this.combo = 0;
    this.maxCombo = 0;
    this.judgedCount = 0;
    this.counts = { 'Perfect+': 0, Perfect: 0, Great: 0, Good: 0, Miss: 0 };
    this.stars = 0;
    this.resonanceUntilMs = -1;
    this.resonanceTriggers = 0;
    this.items = { UP: 0, DOWN: 0, LEFT: 0, RIGHT: 0 };
    this.deviationSum = 0;
    this.absDeviationSum = 0;
    this.deviationCount = 0;
    this.calibrationSamples = [];
    this.lastJudgment = null;
    this.judgmentFeed = [];
    this.judgmentSeq = 0;

    // 三轨
    this.lane = 0;
    this.laneEvents = [];
    this.routeFlags = { leftArmed: true, rightArmed: true, threeArmed: true };
    this.routeRewardCount = { left: 0, right: 0, three: 0 };

    // Boss
    this.rng = mulberry32((opts.seed !== undefined ? opts.seed : 20261227) ^ hashString(this.songId + '|' + this.difficulty + '|' + this.mode));
    this.boss = null;
    this.skillChoices = [];
    this.pendingSkillKind = null;
    this.pendingPhaseTransitions = 0;
    this.prepRemainingMs = 0;

    // 救援
    this.rescue = null;

    if (this.mode === 'boss') {
      this._initBoss();
    } else if (this.mode === 'rescue-full' || this.mode === 'rescue-single') {
      this._initRescue();
    }
  }

  // ---------- Boss 初始化 ----------
  _initBoss() {
    const N = this.notes.length;
    const b = this.config.BOSS;
    this.boss = {
      maxHP: Math.round(b.HP_FACTOR * N),
      hp: Math.round(b.HP_FACTOR * N),
      shield: Math.ceil(b.SHIELD_FACTOR * N),
      energy: 0,
      phase: 0,
      defeated: false,
      counters: 0,
      selectedSkills: [],
      phaseCounters: [0, 0, 0],
      fragmentsAbsorbed: false,
      lastDamage: 0
    };
    this.pendingSkillKind = 'initial';
    this.skillChoices = this._drawSkillChoices();
    this.state = 'skillSelect';
  }

  _drawSkillChoices() {
    const selected = this.boss ? this.boss.selectedSkills : [];
    const pool = this.config.SKILLS.map((s) => s.id).filter((id) => selected.indexOf(id) < 0);
    for (let i = pool.length - 1; i > 0; i -= 1) {
      const j = Math.floor(this.rng() * (i + 1));
      const tmp = pool[i];
      pool[i] = pool[j];
      pool[j] = tmp;
    }
    return pool.slice(0, this.config.BOSS.SKILL_CHOICES);
  }

  getSkillChoices() {
    return this.skillChoices.map((id) => {
      const s = this.config.SKILLS.find((item) => item.id === id);
      return { id: s.id, name: s.name, desc: s.desc };
    });
  }

  chooseSkill(skillId) {
    if (this.state !== 'skillSelect') return false;
    if (this.skillChoices.indexOf(skillId) < 0) return false;
    const b = this.config.BOSS;
    const vals = this.config.SKILL_VALUES;
    const boss = this.boss;
    boss.selectedSkills.push(skillId);
    if (skillId === 'shield') {
      boss.shield += vals.shieldGain;
    }
    if (this.pendingSkillKind === 'initial') {
      this.pendingSkillKind = null;
      this.skillChoices = [];
      this.state = 'playing';
      return true;
    }
    // 阶段切换
    if (this.pendingPhaseTransitions > 0) this.pendingPhaseTransitions -= 1;
    if (this.pendingPhaseTransitions > 0) {
      this.pendingSkillKind = 'phase';
      this.skillChoices = this._drawSkillChoices();
      this.state = 'skillSelect';
    } else {
      this.pendingSkillKind = null;
      this.skillChoices = [];
      this.prepRemainingMs = b.PREP_BEATS * this.beatMs;
      this.state = 'prep';
    }
    return true;
  }

  // ---------- 救援初始化 ----------
  _initRescue() {
    const r = this.config.RESCUE;
    const vals = this.config.PARTNER_VALUES;
    const partner = this.partnerId ? this.config.PARTNERS.find((p) => p.id === this.partnerId) : null;
    const tractionMax = r.BASE_TRACTION_MAX + (partner && partner.id === 'traction' ? vals.tractionBonus : 0);
    const claws = r.BASE_MAGNETIC_CLAWS + (partner && partner.id === 'claw' ? vals.clawBonus : 0);
    const shield = r.BASE_SHIELD + (partner && partner.id === 'shield' ? vals.shieldBonus : 0);
    this.rescue = {
      shield,
      tractionMax,
      traction: tractionMax,
      claws,
      escortThreshold: this.config.ESCORT.THRESHOLD[this.difficulty],
      escortProgress: 0,
      caughtIdsAll: [],
      queue: [],
      deliveredIds: [],
      pendingLostIds: [],
      lostCats: 0,
      partner: {
        id: partner ? partner.id : null,
        escortBonus: partner && partner.id === 'escort' ? vals.escortProgressBonus : 0,
        rechargeBonus: partner && partner.id === 'recharge' ? vals.rechargeStarBonus : 0,
        deliverBonus: partner && partner.id === 'deliver' ? vals.deliverScoreBonus : 0
      }
    };
  }

  // ---------- 查询 ----------
  getWindowsMs() {
    return this.windows.slice();
  }

  isPlaying() {
    return this.state === 'playing' && !this.finished && !this.aborted;
  }

  isTimeFrozen() {
    return this.state === 'skillSelect' || this.state === 'prep';
  }

  isResonanceActiveAt(timeMs) {
    return this.resonanceUntilMs > 0 && timeMs < this.resonanceUntilMs;
  }

  getCurrentLane() {
    return this.lane;
  }

  getNextUnjudgedIndex() {
    for (let i = 0; i < this.notes.length; i += 1) {
      if (!this.notes[i].judged) return i;
    }
    return -1;
  }

  getPreview() {
    const startIndex = this.getNextUnjudgedIndex();
    if (startIndex < 0) return [];
    const endTimeMs = this.mode === 'rescue-single' ? this.chart.durationMs : null;
    return buildPreview({
      notes: this.notes,
      startIndex,
      bpm: this.song.bpm,
      currentLane: this.lane,
      branchMap: this.branchMap,
      branchChoice: this.branchChoice,
      endTimeMs,
      config: this.config
    });
  }

  // ---------- 输入 ----------
  /**
   * source: 'touch' | 'mouse' | 'keyboard' | 'demo'
   */
  inputDirection(direction, rawTimeMs, source) {
    if (this.state !== 'playing' || this.finished || this.aborted) return null;
    if (DIRECTIONS.indexOf(direction) < 0) return null;
    const src = source || 'touch';
    const corrected = this.clock.correctedAudioTime(rawTimeMs);
    const goodWindow = this.windows[3];
    let best = null;

    for (let i = 0; i < this.notes.length; i += 1) {
      const note = this.notes[i];
      if (note.judged) continue;
      const resolved = resolveNoteDirection(note, this.branchMap, this.branchChoice);
      let accepted = null;
      let branchSide = null;
      if (resolved.pending) {
        if (resolved.choices.indexOf(direction) >= 0) {
          accepted = direction;
          const branch = this.branchMap[note.branchGroup];
          branchSide = direction === branch.leftDirs[0] ? 'left' : 'right';
        }
      } else if (resolved.direction === direction) {
        accepted = direction;
      }
      if (!accepted) continue;
      const comp = this.clock.gestureCompensation(note.chain, src);
      const g = corrected - comp;
      const e = g - note.time;
      const absE = Math.abs(e);
      if (absE > goodWindow) continue;
      if (!best || absE < best.absE || (absE === best.absE && note.time < best.note.time)) {
        best = { note, absE, e, branchSide };
      }
    }

    if (!best) {
      // 记录窗口内错误方向，用于排除方向纠错样本
      for (let i = 0; i < this.notes.length; i += 1) {
        const note = this.notes[i];
        if (note.judged || note.wrongInputSeen) continue;
        if (Math.abs(corrected - note.time) > goodWindow) continue;
        const resolved = resolveNoteDirection(note, this.branchMap, this.branchChoice);
        const expected = resolved.pending ? resolved.choices : [resolved.direction];
        if (expected.indexOf(direction) < 0) {
          note.wrongInputSeen = true;
        }
      }
      return null;
    }

    if (best.note.branchGroup && best.note.branchPos === 0 && best.branchSide) {
      this.branchChoice[best.note.branchGroup] = best.branchSide;
    }
    const grade = gradeForDeviation(best.e, this.windows);
    if (!grade) return null;
    const record = this._judgeNote(best.note, {
      hit: true,
      grade,
      deviationMs: best.e,
      direction,
      source: src
    });
    return record;
  }

  _judgeNote(note, info) {
    if (note.judged || this.finished || this.aborted) return null;
    const hit = !!info.hit;
    const grade = info.grade;
    note.judged = true;
    note.grade = grade;
    note.deviationMs = hit ? info.deviationMs : null;
    note.source = hit ? info.source : null;

    this.judgedCount += 1;
    this.counts[grade] = (this.counts[grade] || 0) + 1;
    if (hit) {
      this.combo += 1;
      if (this.combo > this.maxCombo) this.maxCombo = this.combo;
    } else {
      this.combo = 0;
    }

    const base = scoreForGrade(grade);
    const resonant = hit && this.isResonanceActiveAt(note.time);
    let scoreDelta = hit ? base.score * (resonant ? this.config.STAR.RESONANCE_MULTIPLIER : 1) : 0;
    let starDelta = hit && !resonant ? base.star : 0;
    if (hit && !resonant && this.rescue && this.rescue.partner.rechargeBonus) {
      starDelta += this.rescue.partner.rechargeBonus;
    }
    if (hit && !resonant && starDelta > 0) {
      this.stars += starDelta;
      if (this.stars >= this.config.STAR.MAX) {
        this.stars -= this.config.STAR.MAX;
        this.resonanceUntilMs = note.time + this.config.STAR.RESONANCE_BEATS * this.beatMs;
        this.resonanceTriggers += 1;
      }
    }
    this.score += scoreDelta;

    if (hit) {
      this.items[info.direction] = (this.items[info.direction] || 0) + 1;
      this.absDeviationSum += Math.abs(info.deviationMs);
      this.deviationSum += info.deviationMs;
      this.deviationCount += 1;
      if (!this.demo && (info.source === 'touch' || info.source === 'mouse')) {
        this.calibrationSamples.push({
          e: info.deviationMs,
          chain: !!note.chain,
          chainGroup: note.chainGroup || null,
          eligible: Math.abs(info.deviationMs) <= this.config.CALIBRATION.RELIABLE_ABS_MS && !note.wrongInputSeen
        });
      }
    }

    // 三轨：每音节/分岔奖励
    if (this.mode === 'triple' && hit) {
      this._processTripleRouteRewards(note, grade);
    }

    // Boss 结算
    if (this.mode === 'boss') {
      this._bossOnNote(note, hit, grade);
    }

    // 救援结算
    if (this.rescue) {
      this._rescueOnNote(note, hit, grade);
    }

    this.judgmentSeq += 1;
    const record = {
      seq: this.judgmentSeq,
      noteIndex: note.index,
      grade,
      deviationMs: hit ? info.deviationMs : null,
      scoreDelta,
      starDelta,
      combo: this.combo
    };
    this.lastJudgment = record;
    this.judgmentFeed.push(record);
    if (this.judgmentFeed.length > 64) this.judgmentFeed.shift();
    return record;
  }

  _processTripleRouteRewards(note, grade) {
    const lane = this._noteLane(note);
    this.lane = lane;
    const windowMs = this.config.STAR.THREE_LANE_BEATS * this.beatMs;
    this.laneEvents.push({ time: note.time, lane, grade });
    while (this.laneEvents.length > 0 && this.laneEvents[0].time < note.time - windowMs) {
      this.laneEvents.shift();
    }
    const events = this.laneEvents;
    const leftCount = events.filter((ev) => ev.lane === -1).length;
    const rightPerfects = events.filter((ev) => ev.lane === 1 && isPerfectClass(ev.grade)).length;
    const lanes = new Set(events.map((ev) => ev.lane));

    // 重新武装：窗口滑出后允许再次获得
    if (leftCount < this.config.STAR.LEFT_BRANCH_HITS) this.routeFlags.leftArmed = true;
    if (rightPerfects < this.config.STAR.RIGHT_BRANCH_PERFECTS) this.routeFlags.rightArmed = true;
    if (lanes.size < 3) this.routeFlags.threeArmed = true;

    if (this.routeFlags.leftArmed && leftCount >= this.config.STAR.LEFT_BRANCH_HITS) {
      this.routeFlags.leftArmed = false;
      this.routeRewardCount.left += 1;
      if (this.isResonanceActiveAt(note.time)) {
        this.resonanceUntilMs += this.config.STAR.RESONANCE_EXTEND_BEATS * this.beatMs;
      } else {
        this.stars += this.config.STAR.LEFT_BRANCH_STAR_BONUS;
        if (this.stars >= this.config.STAR.MAX) {
          this.stars -= this.config.STAR.MAX;
          this.resonanceUntilMs = note.time + this.config.STAR.RESONANCE_BEATS * this.beatMs;
          this.resonanceTriggers += 1;
        }
      }
    }
    if (this.routeFlags.rightArmed && rightPerfects >= this.config.STAR.RIGHT_BRANCH_PERFECTS) {
      this.routeFlags.rightArmed = false;
      this.routeRewardCount.right += 1;
      this.score += this.config.STAR.RIGHT_BRANCH_SCORE_BONUS;
    }
    if (this.routeFlags.threeArmed && lanes.size >= 3) {
      this.routeFlags.threeArmed = false;
      this.routeRewardCount.three += 1;
      this.score += this.config.STAR.THREE_LANE_SCORE_BONUS;
    }
  }

  _noteLane(note) {
    if (!note.branchGroup) return note.lane;
    const branch = this.branchMap[note.branchGroup];
    const side = this.branchChoice[branch.id] || branch.defaultSide;
    const dirs = side === 'left' ? branch.leftDirs : branch.rightDirs;
    let lane = 0;
    for (let p = 0; p <= note.branchPos; p += 1) {
      lane = applyLane(lane, dirs[p]);
    }
    return lane;
  }

  _bossOnNote(note, hit, grade) {
    const boss = this.boss;
    if (!boss) return;
    if (boss.defeated) return;
    const phase = boss.phase;
    note.bossPhase = phase;
    boss.phaseCounters[phase] += 1;
    const interval = this.config.BOSS.MARK_INTERVALS[phase];
    note.marked = boss.phaseCounters[phase] % interval === 0;

    if (!hit) {
      if (note.marked) {
        boss.shield -= 1;
        if (boss.shield <= 0) {
          boss.shield = 0;
          this._finish('shieldDepleted');
        }
      }
      return;
    }
    const b = this.config.BOSS;
    const vals = this.config.SKILL_VALUES;
    const skills = boss.selectedSkills;
    let damage = b.BASE_HIT_DAMAGE + (isPerfectClass(grade) ? b.PERFECT_BONUS_DAMAGE : 0);
    if (skills.indexOf('attack') >= 0) damage += vals.attackBonus;
    if (skills.indexOf('comboDamage') >= 0) {
      damage += Math.min(vals.comboMaxBonus, Math.floor(this.combo / vals.comboStep));
    }
    if (note.marked && skills.indexOf('blockReflect') >= 0) {
      damage += vals.blockReflect;
    }
    if (isPerfectClass(grade)) {
      boss.energy += 1;
    }
    const energyMax = b.ENERGY_MAX - (skills.indexOf('counterSpeed') >= 0 ? vals.counterSpeedReduction : 0);
    if (boss.energy >= energyMax) {
      boss.energy = 0;
      boss.counters += 1;
      damage += b.COUNTER_DAMAGE + (skills.indexOf('counterDamage') >= 0 ? vals.counterDamageBonus : 0);
      if (skills.indexOf('counterHeal') >= 0) {
        boss.shield += vals.counterHeal;
      }
    }
    boss.lastDamage = damage;
    boss.hp = Math.max(0, boss.hp - damage);
    if (boss.hp <= 0) {
      boss.defeated = true;
      boss.fragmentsAbsorbed = true;
      return;
    }
    // 阶段切换（按 HP 阈值，C-02 临时规则）
    while (boss.phase < 2 && boss.hp <= boss.maxHP * b.PHASE_THRESHOLDS[boss.phase]) {
      boss.phase += 1;
      this.pendingPhaseTransitions += 1;
    }
    if (this.pendingPhaseTransitions > 0) {
      this.pendingSkillKind = 'phase';
      this.skillChoices = this._drawSkillChoices();
      this.state = 'skillSelect';
    }
  }

  _rescueOnNote(note, hit, grade) {
    const r = this.rescue;
    if (!r) return;
    if (note.flight) {
      if (hit) {
        if (note.cat) {
          this._catchCat(note.catId);
        } else if (note.mine) {
          // 躲雷成功
        } else if (note.refill) {
          r.traction = Math.min(r.tractionMax, r.traction + 1);
          if (note.direction === 'UP' && r.pendingLostIds.length > 0) {
            const id = r.pendingLostIds.shift();
            this._catchCat(id);
          }
        }
      } else if (note.cat) {
        if (r.claws > 0) {
          r.claws -= 1;
        } else if (r.traction > 0) {
          r.traction -= 1;
        } else {
          r.pendingLostIds.push(note.catId);
        }
      } else if (note.mine) {
        if (r.shield > 0) {
          r.shield -= 1;
        } else if (r.traction > 0) {
          r.traction -= 1;
        } else if (r.queue.length > 0) {
          r.queue.pop();
          r.lostCats += 1;
        }
      }
      return;
    }
    // 落地后护送
    const segments = this.chart.flightSegments;
    if (!segments || segments.length === 0) return;
    if (note.time <= segments[0].endTimeMs + this.windows[3]) return;
    if (hit) {
      const baseProgress = isPerfectClass(grade) ? this.config.ESCORT.PERFECT_PROGRESS : this.config.ESCORT.HIT_PROGRESS;
      r.escortProgress += baseProgress + r.partner.escortBonus;
    } else {
      r.escortProgress = Math.max(0, r.escortProgress + this.config.ESCORT.MISS_PENALTY);
    }
    this._deliverIfReady();
  }

  _catchCat(catId) {
    if (!catId) return;
    const r = this.rescue;
    if (r.caughtIdsAll.indexOf(catId) < 0) r.caughtIdsAll.push(catId);
    if (r.deliveredIds.indexOf(catId) < 0 && r.queue.indexOf(catId) < 0) {
      r.queue.push(catId);
    }
  }

  _deliverIfReady() {
    const r = this.rescue;
    while (r.escortProgress >= r.escortThreshold) {
      if (r.queue.length === 0) break;
      const id = r.queue.shift();
      r.deliveredIds.push(id);
      r.escortProgress -= r.escortThreshold;
      if (r.partner.deliverBonus) this.score += r.partner.deliverBonus;
    }
  }

  // ---------- 时间推进 ----------
  advance(dtMs) {
    if (this.finished || this.aborted) return;
    const dt = Math.max(0, dtMs || 0);

    if (this.state === 'skillSelect') {
      if (this.demo) {
        this.chooseSkill(this.skillChoices[0]);
        if (this.state === 'skillSelect') return;
      } else {
        return;
      }
    }

    if (this.state === 'prep') {
      this.prepRemainingMs -= dt;
      if (this.prepRemainingMs > 0) return;
      this.prepRemainingMs = 0;
      this.state = 'playing';
      return;
    }

    if (this.state !== 'playing') return;
    this.timeMs += dt;

    if (this.demo) {
      for (let i = 0; i < this.notes.length; i += 1) {
        if (this.state !== 'playing' || this.finished) break;
        const note = this.notes[i];
        if (!note.judged && !note.autoProcessed && note.time <= this.timeMs) {
          note.autoProcessed = true;
          this.inputDirection(note.direction, note.time, 'demo');
        }
      }
    }

    if (this.state !== 'playing' || this.finished) return;

    for (let i = 0; i < this.notes.length; i += 1) {
      if (this.state !== 'playing' || this.finished) break;
      const note = this.notes[i];
      if (note.judged || note.autoProcessed) continue;
      if (this.timeMs > note.time + this.windows[3]) {
        this._judgeNote(note, { hit: false, grade: 'Miss' });
      }
    }

    if (this.finished) return;

    if (this.timeMs >= this.chart.durationMs) {
      for (let i = 0; i < this.notes.length; i += 1) {
        const note = this.notes[i];
        if (!note.judged) this._judgeNote(note, { hit: false, grade: 'Miss' });
      }
      this._finish('complete');
      return;
    }

    if (this.judgedCount >= this.notes.length) {
      this._finish('complete');
    }
  }

  _finish(reason) {
    if (this.finished) return;
    this.finished = true;
    this.finishReason = reason;
    this.state = 'ended';
  }

  abort(reason) {
    if (this.finished || this.aborted) return;
    this.aborted = true;
    this.finishReason = reason || 'aborted';
    this.state = 'aborted';
  }

  // ---------- 结果 ----------
  getDeviationInfo() {
    if (this.deviationCount === 0) return { count: 0, meanMs: 0, meanAbsMs: 0 };
    return {
      count: this.deviationCount,
      meanMs: this.deviationSum / this.deviationCount,
      meanAbsMs: this.absDeviationSum / this.deviationCount
    };
  }

  getModeResult() {
    if (this.mode === 'boss' && this.boss) {
      return {
        bossMaxHP: this.boss.maxHP,
        bossHP: this.boss.hp,
        shield: this.boss.shield,
        phase: this.boss.phase + 1,
        counters: this.boss.counters,
        defeated: this.boss.defeated,
        fragmentsAbsorbed: this.boss.fragmentsAbsorbed,
        selectedSkills: this.boss.selectedSkills.slice()
      };
    }
    if (this.rescue) {
      const r = this.rescue;
      return {
        caught: r.caughtIdsAll.length,
        delivered: r.deliveredIds.length,
        pending: r.queue.length + r.pendingLostIds.length,
        lost: r.lostCats,
        deliveredIds: r.deliveredIds.slice(),
        shield: r.shield,
        traction: r.traction,
        claws: r.claws
      };
    }
    return null;
  }

  getResult() {
    const modeResult = this.getModeResult();
    const result = {
      songId: this.songId,
      difficulty: this.difficulty,
      mode: this.mode,
      modeFamily: this.mode === 'rescue-full' || this.mode === 'rescue-single' ? this.mode : this.mode,
      demo: this.demo,
      finished: this.finished,
      aborted: this.aborted,
      finishReason: this.finishReason,
      score: this.score,
      maxCombo: this.maxCombo,
      counts: Object.assign({}, this.counts),
      judgedCount: this.judgedCount,
      totalNotes: this.notes.length,
      stars: this.stars,
      resonanceTriggers: this.resonanceTriggers,
      items: Object.assign({}, this.items),
      theme: this.song.theme,
      deviation: this.getDeviationInfo(),
      lane: this.lane,
      routeRewards: Object.assign({}, this.routeRewardCount),
      modeResult
    };
    if (this.mode === 'rescue-full' || this.mode === 'rescue-single') {
      result.rescue = modeResult;
    }
    return result;
  }

  /**
   * 计算局后校准学习（不写入存储）。关闭自动校准或演示局返回 null。
   */
  getCalibrationEvaluation(gestures) {
    if (this.demo || !this.clock.autoCalibration) return null;
    return evaluateCalibration(this.calibrationSamples, gestures, { config: this.config });
  }
}

module.exports = { GameSession };
