'use strict';

const { CONFIG } = require('../config');
const { SONGS } = require('../data/catalog');
const { GameSession } = require('../core/session');
const { GestureRecognizer } = require('../core/gesture');
const save = require('../core/save');
const cal = require('../core/calibration');
const { computeButtons, hitTest } = require('./layout');

const KEY_DIRECTION = {
  ArrowUp: 'UP',
  ArrowDown: 'DOWN',
  ArrowLeft: 'LEFT',
  ArrowRight: 'RIGHT',
  KeyW: 'UP',
  KeyS: 'DOWN',
  KeyA: 'LEFT',
  KeyD: 'RIGHT'
};

/**
 * 《云团夜航》应用层：页面流转、准备页、对局控制、设置/猫舍/指南、
 * 键盘调试、指针/触摸输入、结算与异常处理。
 */
class CloudNightApp {
  constructor(options) {
    const opts = options || {};
    this.storage = opts.storage || null;
    this.audio = opts.audio || null;
    this.renderer = opts.renderer || null;
    this.view = opts.view || { width: CONFIG.LOGICAL_WIDTH, height: CONFIG.LOGICAL_HEIGHT };
    this.now = opts.now || (() => Date.now());

    this.sync = save.loadSync(this.storage);
    this.gestures = save.loadGestures(this.storage);
    this.screen = 'home';
    this.settingsDraft = { songId: 'insomnia', difficulty: 'normal', mode: 'single', rescueEntry: 'full' };

    this.session = null;
    this.activeRun = null;
    this.pendingLoadSpec = null;
    this.loading = false;
    this.loadSeq = 0;
    this.loadError = null;

    this.result = null;
    this.resultRecord = null;
    this.resultEvaluation = null;
    this.finalized = false;
    this.saveFailed = false;
    this.saveError = null;

    this.gesture = new GestureRecognizer();
    this.pointerDown = false;
    this.pointerId = null;
    this.pointerSource = 'touch';
    this.uiTouchId = null;

    this.wallMs = 0;
    this.notice = null;
    this.noticeUntil = 0;

    this.catReaction = null;
    this.catReactionAt = 0;
    this.catTapCount = 0;

    this.lastSongTimeMs = 0;
    this.wasFrozen = false;
    this.feedSeq = 0;
    this.prevResonanceTriggers = 0;
    this.prevBossCounters = 0;
    this.prevBossDefeated = false;

    if (this.audio) {
      this.audio.updateSettings(this.sync.settings);
      this.audio.onError = (err) => this._onAudioRuntimeError(err);
    }
  }

  // ---------- 基础查询 ----------
  getButtons() {
    return computeButtons(this);
  }

  getSong() {
    return SONGS[this.settingsDraft.songId];
  }

  showNotice(text) {
    this.notice = text;
    this.noticeUntil = this.wallMs + 2800;
  }

  clearNotice() {
    this.notice = null;
    this.noticeUntil = 0;
    if (this.pendingNotice) {
      this.notice = this.pendingNotice;
      this.noticeUntil = this.wallMs + 2800;
      this.pendingNotice = null;
    }
  }

  _persistSync() {
    const res = save.saveSync(this.storage, this.sync);
    if (!res.ok) {
      this.showNotice('存储失败，本次设置未保存');
      return false;
    }
    return true;
  }

  _persistAll() {
    const a = save.saveSync(this.storage, this.sync);
    const b = save.saveGestures(this.storage, this.gestures);
    if (!a.ok || !b.ok) {
      this.showNotice('存储失败，本次设置未保存');
      return false;
    }
    return true;
  }

  // ---------- 按钮动作 ----------
  handleButton(button) {
    if (!button) return;
    if (button.id.indexOf('skill_') === 0) {
      this._chooseSkill(button.skillId);
      return;
    }
    if (button.id.indexOf('song_') === 0) {
      this._chooseSong(button.id.slice(5));
      return;
    }
    if (button.id.indexOf('diff_') === 0) {
      this.settingsDraft.difficulty = button.id.slice(5);
      return;
    }
    if (button.id.indexOf('mode_') === 0) {
      this._chooseMode(button.id.slice(5));
      return;
    }
    if (button.id.indexOf('setting_') === 0) {
      this._toggleSetting(button.id.slice(8));
      return;
    }
    if (button.id.indexOf('partner_') === 0) {
      const pid = button.id.slice(8);
      if (pid === 'none') {
        save.selectPartner(this.sync, null);
        this._persistSync();
      } else if (this.sync.partnersUnlocked.indexOf(pid) < 0) {
        this.showNotice('该搭档尚未解锁');
      } else {
        save.selectPartner(this.sync, pid);
        this._persistSync();
      }
      return;
    }
    switch (button.id) {
      case 'cat':
        this._tapCat();
        break;
      case 'start':
        this.screen = 'select';
        this.clearNotice();
        break;
      case 'shelter':
        this.screen = 'shelter';
        break;
      case 'guide':
        this.screen = 'guide';
        break;
      case 'settings':
        this.screen = 'settings';
        break;
      case 'backHome':
      case 'backHomeFromSub':
        this.screen = 'home';
        break;
      case 'rescue_full':
        this.settingsDraft.rescueEntry = 'full';
        break;
      case 'rescue_single':
        this.settingsDraft.rescueEntry = 'single';
        break;
      case 'startRun':
        this.startRun(false);
        break;
      case 'autoDemo':
        this.startRun(true);
        break;
      case 'offset_minus':
        this._changeOffset((this.sync.manualOffsetMs || 0) - 5);
        break;
      case 'offset_plus':
        this._changeOffset((this.sync.manualOffsetMs || 0) + 5);
        break;
      case 'offset_reset':
        this._changeOffset(0);
        break;
      case 'retryLoad':
        if (this.pendingLoadSpec) this.startSessionFromSpec(this.pendingLoadSpec);
        break;
      case 'switchSong':
        this.loading = false;
        this.loadError = null;
        this.session = null;
        this.screen = 'select';
        break;
      case 'result_back':
        this._leaveToSelect();
        break;
      case 'result_retry':
        if (this.activeRun) {
          this.startSessionFromSpec(Object.assign({}, this.activeRun));
        }
        break;
      default:
        break;
    }
  }

  _tapCat() {
    const reactions = ['paw', 'jump', 'expression'];
    this.catReaction = reactions[this.catTapCount % reactions.length];
    this.catTapCount += 1;
    this.catReactionAt = this.wallMs;
  }

  _chooseSong(songId) {
    if (!SONGS[songId]) return;
    this.settingsDraft.songId = songId;
    if (this.settingsDraft.mode === 'rescue' && songId !== 'insomnia') {
      this.settingsDraft.mode = 'single';
      this.showNotice('夜航救援仅使用 Insomnia，已切换为经典单轨');
    }
  }

  _chooseMode(mode) {
    if (['single', 'triple', 'boss', 'rescue'].indexOf(mode) < 0) return;
    this.settingsDraft.mode = mode;
    if (mode === 'rescue') {
      if (this.settingsDraft.songId !== 'insomnia') {
        this.settingsDraft.songId = 'insomnia';
        this.showNotice('夜航救援使用 Insomnia，已切换歌曲并保留难度');
      }
      if (!this.settingsDraft.rescueEntry) this.settingsDraft.rescueEntry = 'full';
    }
  }

  _toggleSetting(key) {
    const next = !this.sync.settings[key];
    if (!save.setSetting(this.sync, key, next)) return;
    if (this._persistSync()) {
      if (this.audio) this.audio.updateSettings(this.sync.settings);
    }
  }

  _changeOffset(newOffsetMs) {
    const res = cal.changeManualOffset(this.sync, this.gestures, newOffsetMs);
    this._persistAll();
    if (res.learnedCleared) {
      this.showNotice('已修改手动偏移，旧学习值已清除');
    } else {
      this.showNotice('手动偏移：' + res.manualOffsetMs + ' ms');
    }
  }

  _chooseSkill(skillId) {
    if (!this.session || this.session.state !== 'skillSelect') return;
    if (this.session.chooseSkill(skillId)) {
      this.gesture.reset();
      this.pointerDown = false;
      this.pointerId = null;
      if (this.session.state === 'playing' && this.audio) {
        this.wasFrozen = false;
        this.audio.play();
        this.lastSongTimeMs = this.audio.getTimeMs();
      }
    }
  }

  // ---------- 开局 ----------
  resolvedMode() {
    const d = this.settingsDraft;
    if (d.mode === 'rescue') return d.rescueEntry === 'single' ? 'rescue-single' : 'rescue-full';
    return d.mode;
  }

  startRun(demo) {
    this.startSessionFromSpec({
      songId: this.settingsDraft.songId,
      difficulty: this.settingsDraft.difficulty,
      mode: this.resolvedMode(),
      demo: !!demo
    });
  }

  startSessionFromSpec(spec) {
    if (this.loading) return;
    const params = {
      songId: spec.songId,
      difficulty: spec.difficulty,
      mode: spec.mode,
      demo: !!spec.demo,
      seed: spec.seed
    };
    this.pendingLoadSpec = params;
    this.loading = true;
    this.loadError = null;
    this.screen = 'loading';
    const seq = ++this.loadSeq;

    if (!this.audio) {
      this.loading = false;
      this._beginSession(params);
      return;
    }
    this.audio.updateSettings(this.sync.settings);
    const song = SONGS[params.songId];
    let loadingPromise;
    try {
      loadingPromise = this.audio.loadTrack(song);
    } catch (err) {
      loadingPromise = Promise.reject(err);
    }
    Promise.resolve(loadingPromise)
      .then(() => {
        if (seq !== this.loadSeq) return;
        this.loading = false;
        this._beginSession(params);
      })
      .catch((err) => {
        if (seq !== this.loadSeq) return;
        this.loading = false;
        this.loadError = (err && err.message) || 'audio_load_failed';
        this.screen = 'loadError';
      });
  }

  _beginSession(params) {
    this.loading = false;
    this.loadError = null;
    try {
      this.session = new GameSession({
        songId: params.songId,
        difficulty: params.difficulty,
        mode: params.mode,
        demo: params.demo,
        manualOffsetMs: this.sync.manualOffsetMs || 0,
        normalOffsetMs: this.gestures.normalOffsetMs || 0,
        chainOffsetMs: this.gestures.chainOffsetMs || 0,
        autoCalibration: this.sync.settings.autoCalibration !== false,
        selectedPartner: this.sync.selectedPartner || null,
        seed: params.seed
      });
    } catch (err) {
      this.session = null;
      this.loadError = 'chart_invalid';
      this.screen = 'loadError';
      return;
    }
    this.activeRun = Object.assign({}, params);
    this.finalized = false;
    this.result = null;
    this.resultRecord = null;
    this.resultEvaluation = null;
    this.saveFailed = false;
    this.saveError = null;
    this.feedSeq = 0;
    this.lastSongTimeMs = 0;
    this.wasFrozen = this.session.isTimeFrozen();
    this.prevResonanceTriggers = 0;
    this.prevBossCounters = 0;
    this.prevBossDefeated = false;
    this.pointerDown = false;
    this.pointerId = null;
    this.gesture.reset();
    this.screen = 'play';
    if (this.audio) {
      this.audio.updateSettings(this.sync.settings);
      if (this.session.isTimeFrozen()) {
        this.audio.pause();
      } else {
        this.audio.play();
        this.lastSongTimeMs = this.audio.getTimeMs();
      }
    }
  }

  _leaveToSelect() {
    this.session = null;
    this.result = null;
    this.resultRecord = null;
    this.pointerDown = false;
    this.pointerId = null;
    this.gesture.reset();
    if (this.audio) this.audio.stop();
    this.screen = 'select';
  }

  // ---------- 输入 ----------
  _rawTimeMs() {
    if (this.audio && this.audio.loaded && this.audio.isPlaying()) {
      return this.audio.getTimeMs();
    }
    return this.session ? this.session.timeMs : 0;
  }

  handlePointerDown(id, x, y, source) {
    if (this.screen === 'play') {
      const s = this.session;
      if (!s) return;
      if (s.state === 'skillSelect') {
        const hit = hitTest(this.getButtons(), x, y);
        if (hit) {
          this.uiTouchId = id;
          this.handleButton(hit);
        }
        return;
      }
      if (!s.isPlaying()) return;
      if (this.pointerDown) return; // 第二触点忽略
      this.pointerDown = true;
      this.pointerId = id;
      this.pointerSource = source === 'mouse' ? 'mouse' : 'touch';
      this.gesture.reset();
      this.gesture.start(id, x, y, this._rawTimeMs());
      return;
    }
    const hit = hitTest(this.getButtons(), x, y);
    if (hit) {
      this.uiTouchId = id;
      this.handleButton(hit);
    }
  }

  handlePointerMove(id, x, y) {
    if (this.screen !== 'play' || !this.session) return;
    if (!this.pointerDown || this.pointerId !== id) return;
    if (!this.session.isPlaying()) return;
    const ev = this.gesture.move(id, x, y, this._rawTimeMs());
    if (ev) {
      this.session.inputDirection(ev.direction, ev.rawTimeMs, this.pointerSource);
      this._consumeJudgments();
      if (this.session.finished) this._finalizeSession();
    }
  }

  handlePointerUp(id, x, y) {
    if (this.uiTouchId === id) {
      this.uiTouchId = null;
      return;
    }
    if (this.screen === 'play' && this.pointerId === id) {
      this.gesture.end(id, x, y, this._rawTimeMs());
      this.pointerDown = false;
      this.pointerId = null;
    }
  }

  handlePointerCancel(id) {
    if (this.uiTouchId === id) {
      this.uiTouchId = null;
      return;
    }
    if (this.screen === 'play' && this.pointerId === id) {
      this.gesture.cancel(id);
      this.pointerDown = false;
      this.pointerId = null;
      if (this.session && !this.session.finished && !this.session.aborted) {
        this.session.abort('touchcancel');
        this.pendingNotice = '触摸已取消，本局已中止，未结算';
        this._leaveToSelect();
        this.clearNotice();
      }
    }
  }

  tap(x, y, id, source) {
    const touchId = id === undefined ? 1 : id;
    this.handlePointerDown(touchId, x, y, source);
    this.handlePointerUp(touchId, x, y);
  }

  tapButton(buttonId) {
    const b = this.getButtons().find((item) => item.id === buttonId);
    if (!b) return false;
    this.tap(b.x + b.w / 2, b.y + b.h / 2);
    return true;
  }

  handleKeyDown(code) {
    if (this.screen !== 'play' || !this.session) return false;
    if (!this.session.isPlaying()) return false;
    const dir = KEY_DIRECTION[code];
    if (!dir) return false;
    const rec = this.session.inputDirection(dir, this._rawTimeMs(), 'keyboard');
    this._consumeJudgments();
    if (this.session.finished) this._finalizeSession();
    return !!rec;
  }

  // ---------- 生命周期 ----------
  onHide() {
    if (this.audio) this.audio.pause();
    if (this.screen === 'play' && this.session && !this.session.finished && !this.session.aborted) {
      this.session.abort('interrupted');
      this.pendingNotice = '本局已中止（切后台或失去焦点），未结算';
      this._leaveToSelect();
      this.clearNotice();
    }
  }

  onShow() {
    // 恢复不继续被中止的本局；界面停留当前页面
  }

  onMemoryWarning() {
    // 无位图资源；释放不需要的即时音频上下文（如有）
    if (this.audio && typeof this.audio.destroy === 'function' && this.screen !== 'play') {
      // 保留 audio 实例，等待下次加载；不在此销毁以避免平台差异
    }
  }

  _onAudioRuntimeError() {
    if (this.screen === 'play' && this.session && !this.session.finished && !this.session.aborted) {
      this.session.abort('audio_error');
      this.pendingNotice = '音频播放失败，本局已中止';
      this._leaveToSelect();
      this.clearNotice();
    }
  }

  // ---------- 每帧更新 ----------
  _consumeJudgments() {
    const s = this.session;
    if (!s) return;
    const feed = s.judgmentFeed;
    for (let i = 0; i < feed.length; i += 1) {
      const item = feed[i];
      if (item.seq <= this.feedSeq) continue;
      this.feedSeq = item.seq;
      if (this.audio) {
        if (item.grade === 'Miss') {
          this.audio.playSfx('miss');
        } else if (item.grade === 'Perfect+' || item.grade === 'Perfect') {
          this.audio.playSfx('perfect');
          this.audio.vibrate('light', item.combo);
        } else if (item.grade === 'Great') {
          this.audio.playSfx('great');
        } else if (item.grade === 'Good') {
          this.audio.playSfx('good');
        }
      }
    }
    if (s.resonanceTriggers > this.prevResonanceTriggers) {
      this.prevResonanceTriggers = s.resonanceTriggers;
      if (this.audio) {
        this.audio.playSfx('charge');
        this.audio.vibrate('strong', s.combo);
      }
    }
    if (this.audio && s.mode === 'boss' && s.boss) {
      if (s.boss.counters > this.prevBossCounters) {
        this.prevBossCounters = s.boss.counters;
        this.audio.playSfx('counter');
        this.audio.vibrate('strong', s.combo);
      }
      if (s.boss.defeated && !this.prevBossDefeated) {
        this.prevBossDefeated = true;
        this.audio.playSfx('roar');
      }
    }
    if (s.state === 'skillSelect' && !this.wasFrozen) {
      this.wasFrozen = true;
      if (this.audio) {
        this.audio.pause();
        this.audio.playSfx('charge');
      }
    }
  }

  _finalizeSession() {
    if (this.finalized || !this.session) return;
    this.finalized = true;
    const result = this.session.getResult();
    const evaluation = this.session.getCalibrationEvaluation(this.gestures);
    let nextGestures = this.gestures;
    if (evaluation && this.sync.settings.autoCalibration) {
      nextGestures = evaluation.next;
    }
    const record = save.recordResult(this.sync, nextGestures, this.storage, result);
    if (record.ok) {
      if (!record.demoIgnored) {
        this.sync = record.sync || this.sync;
        if (record.gestures) this.gestures = record.gestures;
      }
      this.saveFailed = false;
      this.saveError = null;
    } else {
      this.saveFailed = true;
      this.saveError = record.error;
    }
    this.result = result;
    this.resultRecord = record;
    this.resultEvaluation = evaluation;
    this.screen = 'result';
    if (this.audio) this.audio.pause();
  }

  update(dtMs) {
    const dt = dtMs > 0 ? dtMs : 0;
    this.wallMs += dt;
    if (this.notice && this.wallMs >= this.noticeUntil) this.notice = null;

    if (this.screen !== 'play' || !this.session) return;
    const s = this.session;
    if (s.aborted) return;
    if (s.isTimeFrozen()) {
      if (!this.wasFrozen) {
        this.wasFrozen = true;
        if (this.audio) this.audio.pause();
      }
      s.advance(dt);
      if (!s.isTimeFrozen() && !s.finished) {
        this.wasFrozen = false;
        if (this.audio) {
          this.audio.play();
          this.lastSongTimeMs = this.audio.getTimeMs();
        }
      }
      this._consumeJudgments();
      if (s.finished) this._finalizeSession();
      return;
    }

    if (this.audio && this.audio.loaded && this.audio.isPlaying()) {
      const t = this.audio.getTimeMs();
      let delta = t - this.lastSongTimeMs;
      if (delta < 0) delta = 0;
      if (delta > 250) delta = 250;
      this.lastSongTimeMs = t;
      if (delta > 0) s.advance(delta);
    } else {
      s.advance(dt);
      if (this.audio) this.lastSongTimeMs = this.audio.getTimeMs();
    }
    this._consumeJudgments();
    if (s.finished) this._finalizeSession();
  }

  render() {
    if (this.renderer && typeof this.renderer.draw === 'function') {
      this.renderer.draw(this);
    }
  }
}

module.exports = { CloudNightApp };
