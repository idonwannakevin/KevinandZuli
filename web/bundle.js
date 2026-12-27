(function () {
  var __modules = {};
  var __cache = {};
  __modules["src/config.js"] = function (module, exports, require) {
'use strict';

/**
 * 《云团夜航》单一配置。数值来自 SRS 1.0 评审稿；
 * 对 SRS 未定项的临时实现取值集中标注 [PROVISIONAL]，待人工确认后调整。
 */
const CONFIG = {
  LOGICAL_WIDTH: 720,
  LOGICAL_HEIGHT: 1280,

  // F05 判定窗口（毫秒）：[Perfect+, Perfect, Great, Good]
  WINDOWS: {
    insomnia: {
      normal: [35, 80, 130, 165],
      hard: [35, 80, 100, 115]
    },
    neon: {
      normal: [35, 80, 130, 180],
      hard: [35, 80, 100, 115]
    },
    sunny: {
      normal: [35, 80, 130, 180],
      hard: [35, 80, 105, 130]
    }
  },

  // F05 等级/基础分/星光增量（C-01 冲突：采用 F05 表 12/10/8/5，§9.1 的 33 待确认）
  GRADES: {
    PERFECT_PLUS: 'Perfect+',
    PERFECT: 'Perfect',
    GREAT: 'Great',
    GOOD: 'Good',
    MISS: 'Miss'
  },
  SCORES: {
    'Perfect+': { score: 1000, star: 12 },
    Perfect: { score: 950, star: 10 },
    Great: { score: 750, star: 8 },
    Good: { score: 500, star: 5 },
    Miss: { score: 0, star: 0 }
  },
  GRADE_ORDER: ['Perfect+', 'Perfect', 'Great', 'Good'],

  // F06 校准
  CALIBRATION: {
    MANUAL_RANGE_MS: 240,
    RELIABLE_ABS_MS: 95,
    NORMAL_MIN_SAMPLES: 12,
    CHAIN_MIN_SAMPLES: 8,
    CHAIN_MIN_GROUPS: 2,
    MIN_VALID_RATIO: 0.7,
    MAX_MEDIAN_ABS_MS: 22,
    MAX_HALF_DRIFT_MS: 30,
    LEARN_MIN_MEDIAN_ABS_MS: 7,
    LEARN_MIN_SAME_DIR_RATIO: 0.7,
    LEARN_RATIO: 0.4,
    MAX_PER_RUN_MS: 8,
    MAX_CUMULATIVE_MS: 45
  },

  // 手势识别
  GESTURE: {
    MIN_DISTANCE_UNITS: 4,      // T04：5 单位短滑可识别；静止/±0.7 抖动不触发
    JITTER_FLOOR: 1.5,          // 抖动幅度 0.7 远小于该下限
    AXIS_RATIO_MIN: 0.5
  },

  // 轨道/预览
  RAILS: {
    LANE_COUNT: 3,
    PREVIEW_MAX: 4,
    PREVIEW_CUT_BEATS: 2.15,
    CHAIN_GAP_BEATS: 0.75
  },

  // F09 收集、星光与路线奖励
  STAR: {
    MAX: 100,
    RESONANCE_BEATS: 16,
    RESONANCE_MULTIPLIER: 2,
    LEFT_BRANCH_HITS: 3,
    LEFT_BRANCH_STAR_BONUS: 25,
    RESONANCE_EXTEND_BEATS: 2,
    RIGHT_BRANCH_PERFECTS: 3,
    RIGHT_BRANCH_SCORE_BONUS: 2500,
    THREE_LANE_BEATS: 8,
    THREE_LANE_SCORE_BONUS: 800
  },

  // F10/F11 Boss 战斗
  BOSS: {
    HP_FACTOR: 4.25,
    SHIELD_FACTOR: 0.064,
    MARK_INTERVALS: [5, 4, 3],
    BASE_HIT_DAMAGE: 2,
    PERFECT_BONUS_DAMAGE: 1,
    ENERGY_MAX: 4,
    COUNTER_DAMAGE: 6,
    // [PROVISIONAL C-02] 阶段切换生命阈值
    PHASE_THRESHOLDS: [2 / 3, 1 / 3],
    PREP_BEATS: 2,
    SKILL_CHOICES: 3
  },

  // 技能（[PROVISIONAL C-04] 数值待确认）
  SKILLS: [
    { id: 'attack', name: '攻击增强', desc: '每次命中伤害 +1' },
    { id: 'counterSpeed', name: '反击加速', desc: '反击所需能量 -1' },
    { id: 'shield', name: '加盾', desc: '立即获得 5 点护盾' },
    { id: 'blockReflect', name: '格挡反伤', desc: '格挡时反弹 3 点伤害' },
    { id: 'counterHeal', name: '反击回血', desc: '反击时恢复 3 点护盾' },
    { id: 'counterDamage', name: '反击增伤', desc: '反击伤害 +4' },
    { id: 'comboDamage', name: '连击增伤', desc: '连击每 5 层伤害 +1（最多 +4）' }
  ],
  SKILL_VALUES: {
    attackBonus: 1,
    counterSpeedReduction: 1,
    shieldGain: 5,
    blockReflect: 3,
    counterHeal: 3,
    counterDamageBonus: 4,
    comboStep: 5,
    comboMaxBonus: 4
  },

  // F12 夜航救援
  RESCUE: {
    FLIGHT_CUT_BEATS: [32, 160, 320],
    SINGLE_END_BEAT: 96,
    SEGMENT_NOTES: 24,
    CATS_PER_SEGMENT: 4,
    TOTAL_CATS: 12,
    SINGLE_CATS: 4,
    BASE_SHIELD: 3,
    BASE_TRACTION_MAX: 3,
    BASE_MAGNETIC_CLAWS: 2,
    CAT_POSITIONS: [4, 10, 15, 21]
  },

  // F13 护送
  ESCORT: {
    HIT_PROGRESS: 1,
    PERFECT_PROGRESS: 2,
    MISS_PENALTY: -1,
    THRESHOLD: { normal: 12, hard: 16 }
  },

  // 六种搭档（[PROVISIONAL C-09] 数值与解锁阈值待确认）
  PARTNERS: [
    { id: 'traction', name: '云绒', effect: '牵引上限 +1', unlockDelivered: 1 },
    { id: 'claw', name: '橘尾', effect: '磁爪 +1', unlockDelivered: 2 },
    { id: 'shield', name: '团子', effect: '初始护盾 +2', unlockDelivered: 4 },
    { id: 'escort', name: '雪糕', effect: '护送每拍额外 +1 格', unlockDelivered: 6 },
    { id: 'recharge', name: '月牙', effect: '命中额外 +1 星光', unlockDelivered: 8 },
    { id: 'deliver', name: '星尾', effect: '送达一只 +500 分', unlockDelivered: 10 }
  ],
  PARTNER_VALUES: {
    tractionBonus: 1,
    clawBonus: 1,
    shieldBonus: 2,
    escortProgressBonus: 1,
    rechargeStarBonus: 1,
    deliverScoreBonus: 500
  },

  // F15 声音/振动
  FEEDBACK: {
    VIBRATION_COOLDOWN_MS: 400,
    VIBRATION_DENSE_COOLDOWN_MS: 780,
    DENSE_HIT_WINDOW_MS: 600
  },

  // 存储键（§7.2 指定两个；其余数据统一放进 cloudcat.sync.v1 以避免未登记键）
  STORAGE_KEYS: {
    SYNC: 'cloudcat.sync.v1',
    GESTURES: 'cloudcat.gestures.v1'
  },

  SETTINGS_DEFAULTS: {
    sfx: true,
    bgm: true,
    vibration: true,
    autoCalibration: true,
    minimalFx: false,
    ambienceMotion: true
  },

  COLOR: {
    bg: '#0B1026',
    bgCloud: '#15274A',
    bgCyber: '#070A16',
    lane: '#1B2A4A',
    laneEdge: '#39D5FF',
    accent: '#25E6D6',
    gold: '#FFD166',
    danger: '#FF4D6D',
    white: '#F4F7FF',
    dim: 'rgba(244,247,255,0.45)',
    cat: '#FFF3E0',
    scarf: '#FF8A5B',
    backpack: '#8BE9FD'
  }
};

module.exports = { CONFIG };

  };
  __modules["src/data/catalog.js"] = function (module, exports, require) {
'use strict';

const { CONFIG } = require('../config');

const SONGS = Object.freeze({
  insomnia: Object.freeze({
    id: 'insomnia',
    title: 'Insomnia',
    bpm: 125.4,
    durationMs: 207000,
    counts: Object.freeze({ normal: 316, hard: 390 }),
    audio: 'audio/insomnia.wav',
    theme: 'fruit',
    map: 'cyber'
  }),
  neon: Object.freeze({
    id: 'neon',
    title: '霓虹跃迁',
    bpm: 128,
    durationMs: 62000,
    counts: Object.freeze({ normal: 89, hard: 144 }),
    audio: 'audio/neon.wav',
    theme: 'fruit',
    map: 'cyber'
  }),
  sunny: Object.freeze({
    id: 'sunny',
    title: '晴空小步',
    bpm: 110,
    durationMs: 63000,
    counts: Object.freeze({ normal: 74, hard: 136 }),
    audio: 'audio/sunny.wav',
    theme: 'dessert',
    map: 'cloud'
  })
});

const SONG_IDS = Object.freeze(['insomnia', 'neon', 'sunny']);
const DIFFICULTIES = Object.freeze(['normal', 'hard']);
const DIRECTIONS = Object.freeze(['UP', 'DOWN', 'LEFT', 'RIGHT']);
const DIR_INDEX = { UP: 0, RIGHT: 1, DOWN: 2, LEFT: 3 };

// 闭环四拍轨迹：起点与终点都在中路（lane 0），适合三轨与连滑
const PATTERNS = {
  A: ['LEFT', 'UP', 'RIGHT', 'DOWN'], // 左分支默认（顺时针）
  B: ['RIGHT', 'UP', 'LEFT', 'DOWN'], // 右分支（逆时针）
  C: ['UP', 'LEFT', 'DOWN', 'RIGHT'], // 逆时针
  D: ['DOWN', 'RIGHT', 'UP', 'LEFT'] // 逆时针
};

function rotationOf(dirs) {
  const a = DIR_INDEX[dirs[0]];
  const b = DIR_INDEX[dirs[1]];
  if (a === undefined || b === undefined) return 'cw';
  const diff = (b - a + 4) % 4;
  return diff === 1 ? 'cw' : 'ccw';
}

function laneDelta(direction) {
  if (direction === 'LEFT') return -1;
  if (direction === 'RIGHT') return 1;
  return 0;
}

function clampLane(lane) {
  return Math.max(-1, Math.min(1, lane));
}

function makeSlots(song, startBeat, endBeat, stepBeats) {
  const beatMs = 60000 / song.bpm;
  const slots = [];
  for (let beat = startBeat; beat <= endBeat + 1e-9; beat += stepBeats) {
    slots.push({ beat: Number(beat.toFixed(4)), time: Math.round(beat * beatMs) });
  }
  return slots;
}

function chooseSingleDirection(lastDir, lane, beforeCluster, rotation) {
  let candidates;
  if (beforeCluster) {
    if (lane < 0) return 'RIGHT';
    if (lane > 0) return 'LEFT';
    candidates = ['UP', 'DOWN'];
  } else if (lane < 0) {
    candidates = ['RIGHT', 'UP', 'DOWN'];
  } else if (lane > 0) {
    candidates = ['LEFT', 'UP', 'DOWN'];
  } else {
    const order = ['UP', 'LEFT', 'DOWN', 'RIGHT'];
    candidates = [];
    for (let i = 0; i < order.length; i += 1) {
      candidates.push(order[(i + rotation) % order.length]);
    }
  }
  for (let i = 0; i < candidates.length; i += 1) {
    const d = candidates[i];
    if (d === lastDir) continue;
    if (lane <= -1 && d === 'LEFT') continue;
    if (lane >= 1 && d === 'RIGHT') continue;
    return d;
  }
  return candidates[0] || 'UP';
}

function buildBaseChart(songId, difficulty) {
  const song = SONGS[songId];
  if (!song) throw new Error('Unknown song: ' + songId);
  const beatMs = 60000 / song.bpm;
  const totalBeats = Math.floor(song.durationMs / beatMs);
  const startBeat = 6;
  const endBeat = Math.max(startBeat + 8, totalBeats - 4);
  const slots = makeSlots(song, startBeat, endBeat, 0.5);
  const count = song.counts[difficulty];
  const clusterCount = Math.max(2, Math.floor(count / 32));
  const clusterNotes = clusterCount * 4;
  const remainingCount = count - clusterNotes;
  if (remainingCount < 0 || slots.length < clusterNotes) {
    throw new Error('Chart slot capacity error: ' + songId + '/' + difficulty);
  }

  // 预留连滑/分岔簇（4 个连续八分音符槽）
  const clusters = [];
  const reserved = new Set();
  const minStart = 2;
  const maxStart = slots.length - 6;
  let branchSeq = 0;
  for (let c = 0; c < clusterCount; c += 1) {
    let desired = Math.round(((c + 0.5) * (slots.length - 8)) / clusterCount) + 2;
    desired = Math.max(minStart, Math.min(maxStart, desired));
    let start = desired;
    while (start <= maxStart) {
      let conflict = false;
      for (let s = start - 1; s <= start + 4; s += 1) {
        if (reserved.has(s)) {
          conflict = true;
          break;
        }
      }
      if (!conflict) break;
      start += 1;
    }
    if (start > maxStart) {
      throw new Error('Unable to place cluster');
    }
    for (let s = start; s <= start + 3; s += 1) reserved.add(s);
    const isBranch = clusterCount <= 2 ? true : c % 2 === 0;
    const side = branchSeq % 2 === 0 ? 'left' : 'right';
    if (isBranch) branchSeq += 1;
    let pattern;
    if (isBranch) {
      pattern = side === 'left' ? PATTERNS.A : PATTERNS.B;
    } else {
      pattern = c % 4 === 1 ? PATTERNS.C : PATTERNS.D;
    }
    clusters.push({
      id: 'cl-' + c,
      startSlot: start,
      isBranch,
      side,
      pattern
    });
  }

  const freeSlotIndices = [];
  for (let i = 0; i < slots.length; i += 1) {
    if (!reserved.has(i)) freeSlotIndices.push(i);
  }
  if (remainingCount > freeSlotIndices.length) {
    throw new Error('Not enough free slots');
  }
  const chosenFree = [];
  for (let i = 0; i < remainingCount; i += 1) {
    const idx = Math.floor((i * freeSlotIndices.length) / remainingCount);
    chosenFree.push(freeSlotIndices[idx]);
  }

  // 构建按时间排序的槽条目
  const entries = [];
  clusters.forEach((cluster) => {
    for (let p = 0; p < 4; p += 1) {
      const slotIdx = cluster.startSlot + p;
      entries.push({
        slotIdx,
        time: slots[slotIdx].time,
        cluster,
        clusterPos: p
      });
    }
  });
  chosenFree.forEach((slotIdx) => {
    entries.push({ slotIdx, time: slots[slotIdx].time, cluster: null, clusterPos: -1 });
  });
  entries.sort((a, b) => a.slotIdx - b.slotIdx || a.time - b.time);

  const notes = [];
  const branches = [];
  let lane = 0;
  let lastDir = null;
  let singleRotation = 0;

  for (let i = 0; i < entries.length; i += 1) {
    const entry = entries[i];
    const next = entries[i + 1];
    const nextIsClusterStart = !!(next && next.cluster && next.clusterPos === 0);
    if (entry.cluster) {
      const cluster = entry.cluster;
      const pos = entry.clusterPos;
      const dir = cluster.pattern[pos];
      if (pos === 0 && lane !== 0) {
        // 生成器应保证进入簇前回到中路；如遇异常直接抛错以便测试发现
        throw new Error('Cluster start lane not center at note ' + i + ' lane=' + lane);
      }
      lane = clampLane(lane + laneDelta(dir));
      const note = {
        index: notes.length,
        time: entry.time,
        direction: dir,
        lane,
        chain: true,
        chainGroup: cluster.id,
        chainDir: rotationOf(cluster.pattern),
        branchGroup: null,
        branchPos: -1,
        flight: false,
        segment: -1,
        cat: false,
        mine: false,
        refill: false,
        catId: null
      };
      notes.push(note);
      lastDir = dir;
      if (cluster.isBranch && pos === 0) {
        const branch = {
          id: 'br-' + cluster.id,
          startNoteIndex: note.index,
          leftDirs: PATTERNS.A.slice(),
          rightDirs: PATTERNS.B.slice(),
          defaultSide: cluster.side
        };
        branches.push(branch);
      }
      if (cluster.isBranch) {
        const branch = branches[branches.length - 1];
        note.branchGroup = branch.id;
        note.branchPos = pos;
        note.branchLeftDirection = PATTERNS.A[pos];
        note.branchRightDirection = PATTERNS.B[pos];
      }
    } else {
      const dir = chooseSingleDirection(lastDir, lane, nextIsClusterStart, singleRotation);
      singleRotation += 1;
      lane = clampLane(lane + laneDelta(dir));
      notes.push({
        index: notes.length,
        time: entry.time,
        direction: dir,
        lane,
        chain: false,
        chainGroup: null,
        chainDir: null,
        branchGroup: null,
        branchPos: -1,
        flight: false,
        segment: -1,
        cat: false,
        mine: false,
        refill: false,
        catId: null
      });
      lastDir = dir;
    }
  }

  if (notes.length !== count) {
    throw new Error('Note count mismatch: ' + notes.length + ' !== ' + count);
  }
  repairAdjacentSameDirections(notes, branches);
  // 严格递增校验
  for (let i = 1; i < notes.length; i += 1) {
    if (notes[i].time <= notes[i - 1].time) {
      throw new Error('Non-increasing note time at ' + i);
    }
  }

  const windowsMs = CONFIG.WINDOWS[songId][difficulty].slice();
  const dropBeat1 = Math.max(8, Math.floor(totalBeats * 0.3));
  const dropBeat2 = Math.max(dropBeat1 + 12, Math.floor(totalBeats * 0.65));
  const chart = {
    id: songId + '-' + difficulty,
    songId,
    difficulty,
    modeFamily: 'base',
    audio: song.audio,
    bpm: song.bpm,
    origin: 0,
    durationMs: song.durationMs,
    previewMs: 1500,
    windowsMs,
    notes,
    branches,
    drops: [dropBeat1, dropBeat2],
    dropLengths: [8, 8],
    cuts: [],
    flightSegments: [],
    totalCats: 0,
    singleEndBeat: null
  };
  validateChart(chart);
  return chart;
}

function recomputeLanes(notes) {
  let lane = 0;
  notes.forEach((n) => {
    lane = clampLane(lane + laneDelta(n.direction));
    n.lane = lane;
  });
}

function isClusterStart(notes, i) {
  const n = notes[i];
  if (n.branchGroup && n.branchPos === 0) return true;
  if (n.chain && (i === 0 || !notes[i - 1].chain || notes[i - 1].chainGroup !== n.chainGroup)) return true;
  return false;
}

function laneBeforeIndex(notes, idx) {
  let lane = 0;
  for (let k = 0; k < idx; k += 1) {
    lane = clampLane(lane + laneDelta(notes[k].direction));
  }
  return lane;
}

function tryChangeSingle(notes, idx) {
  const note = notes[idx];
  if (!note || note.chainGroup || note.branchGroup) return false;
  const prevDir = idx > 0 ? notes[idx - 1].direction : null;
  const nextNote = notes[idx + 1];
  const nextDir = nextNote ? nextNote.direction : null;
  const nextIsCluster = nextNote ? isClusterStart(notes, idx + 1) : false;
  const laneBefore = laneBeforeIndex(notes, idx);
  const candidates = ['UP', 'DOWN', 'LEFT', 'RIGHT'];
  for (let c = 0; c < candidates.length; c += 1) {
    const cand = candidates[c];
    if (cand === note.direction) continue;
    if (cand === prevDir) continue;
    if (cand === nextDir) continue;
    const laneAfter = clampLane(laneBefore + laneDelta(cand));
    if (laneAfter < -1 || laneAfter > 1) continue;
    if (nextIsCluster && laneAfter !== 0) continue;
    note.direction = cand;
    recomputeLanes(notes);
    return true;
  }
  return false;
}

function flipPlainCluster(notes, chainGroup) {
  const indices = [];
  for (let i = 0; i < notes.length; i += 1) {
    if (notes[i].chainGroup === chainGroup) indices.push(i);
  }
  if (indices.length !== 4) return false;
  const first = notes[indices[0]].direction;
  let from;
  let to;
  if (first === 'UP') {
    from = PATTERNS.C;
    to = PATTERNS.D;
  } else if (first === 'DOWN') {
    from = PATTERNS.D;
    to = PATTERNS.C;
  } else {
    return false;
  }
  indices.forEach((idx, pos) => {
    if (notes[idx].direction === from[pos]) {
      notes[idx].direction = to[pos];
      notes[idx].chainDir = rotationOf(to);
    }
  });
  recomputeLanes(notes);
  return true;
}

function flipBranchDefault(notes, branches, branchId) {
  const branch = branches.find((b) => b.id === branchId);
  if (!branch) return false;
  branch.defaultSide = branch.defaultSide === 'left' ? 'right' : 'left';
  const dirs = branch.defaultSide === 'left' ? branch.leftDirs : branch.rightDirs;
  for (let p = 0; p < 4; p += 1) {
    const note = notes[branch.startNoteIndex + p];
    if (!note) continue;
    note.direction = dirs[p];
    note.branchLeftDirection = branch.leftDirs[p];
    note.branchRightDirection = branch.rightDirs[p];
    note.chainDir = rotationOf(branch.leftDirs);
  }
  recomputeLanes(notes);
  return true;
}

/**
 * 修正相邻同向，避免连续同向导致单指连续转向无法逐拍触发。
 * 优先调整非分岔单音，其次翻转普通连滑簇 C/D 或分岔默认侧。
 */
function repairAdjacentSameDirections(notes, branches) {
  for (let pass = 0; pass < notes.length * 2; pass += 1) {
    let changed = false;
    for (let i = 1; i < notes.length; i += 1) {
      if (notes[i].direction !== notes[i - 1].direction) continue;
      const prevNote = notes[i - 1];
      const curNote = notes[i];
      if (curNote.flight || prevNote.flight) continue;

      let fixed = false;
      if (!curNote.chainGroup && !curNote.branchGroup) {
        fixed = tryChangeSingle(notes, i);
      }
      if (!fixed && !prevNote.chainGroup && !prevNote.branchGroup) {
        fixed = tryChangeSingle(notes, i - 1);
      }
      if (!fixed && curNote.chainGroup && !curNote.branchGroup && isClusterStart(notes, i)) {
        fixed = flipPlainCluster(notes, curNote.chainGroup);
      }
      if (!fixed && prevNote.chainGroup && !prevNote.branchGroup && isClusterStart(notes, i - 1)) {
        fixed = flipPlainCluster(notes, prevNote.chainGroup);
      }
      if (!fixed && curNote.branchGroup && curNote.branchPos === 0) {
        fixed = flipBranchDefault(notes, branches, curNote.branchGroup);
      }
      if (!fixed && prevNote.branchGroup && prevNote.branchPos === 0) {
        fixed = flipBranchDefault(notes, branches, prevNote.branchGroup);
      }
      if (fixed) {
        changed = true;
        break;
      }
    }
    if (!changed) break;
  }
}

/**
 * 生成一段飞行的 24 拍方向序列：4 只猫为金色上箭头，雷为左右闪避，其余纵向音符补充牵引。
 * 段内避免连续同向，便于一次按下连续操作。
 */
function buildFlightSpecs(catPositions, count, prevDir) {
  const specs = [];
  let prev = prevDir || null;
  let mineSeq = 0;
  for (let i = 0; i < count; i += 1) {
    const catPos = catPositions.indexOf(i);
    if (catPos >= 0) {
      let dir = 'UP';
      if (prev === 'UP') {
        // 猫前若有冲突，由前一个 refill 让位（保证猫为金色上箭头）
        if (i > 0) {
          specs[i - 1].direction = 'DOWN';
          prev = 'DOWN';
        }
      }
      specs.push({ direction: dir, cat: true, mine: false, refill: false, catIndex: catPos });
      prev = dir;
      continue;
    }
    if (i % 6 === 3 || i % 6 === 0) {
      let dir = mineSeq % 2 === 0 ? 'RIGHT' : 'LEFT';
      mineSeq += 1;
      if (dir === prev) dir = dir === 'RIGHT' ? 'LEFT' : 'RIGHT';
      specs.push({ direction: dir, cat: false, mine: true, refill: false });
      prev = dir;
      continue;
    }
    // 纵向补充牵引：避免与前一个同向，并避免紧接猫（猫为 UP）之前也是 UP
    let dir;
    if (prev === 'UP' || (i + 1 < count && catPositions.indexOf(i + 1) >= 0)) {
      dir = 'DOWN';
    } else if (prev === 'DOWN') {
      dir = 'UP';
    } else {
      dir = i % 2 === 0 ? 'UP' : 'DOWN';
    }
    specs.push({ direction: dir, cat: false, mine: false, refill: true });
    prev = dir;
  }
  // 修正段内相邻同向：猫固定为 UP，其余可翻转
  for (let pass = 0; pass < count * 2; pass += 1) {
    let changed = false;
    for (let i = 1; i < specs.length; i += 1) {
      if (specs[i].direction !== specs[i - 1].direction) continue;
      let fixed = false;
      for (let k = 0; k < 2 && !fixed; k += 1) {
        const idx = k === 0 ? i : i - 1;
        const sp = specs[idx];
        if (!sp || sp.cat) continue;
        const prevDir = idx > 0 ? specs[idx - 1].direction : null;
        const nextDir = idx + 1 < specs.length ? specs[idx + 1].direction : null;
        const cands = sp.mine ? ['LEFT', 'RIGHT'] : ['UP', 'DOWN'];
        for (let c = 0; c < cands.length; c += 1) {
          const cand = cands[c];
          if (cand === sp.direction || cand === prevDir || cand === nextDir) continue;
          sp.direction = cand;
          fixed = true;
          break;
        }
      }
      if (fixed) {
        changed = true;
        break;
      }
    }
    if (!changed) break;
  }
  return specs;
}

function buildRescueFullChart(difficulty) {
  const base = buildBaseChart('insomnia', difficulty);
  const song = SONGS.insomnia;
  const beatMs = 60000 / song.bpm;
  const notes = base.notes.map((n) => Object.assign({}, n));
  const flightSegments = [];
  const cuts = [];
  const catPositions = CONFIG.RESCUE.CAT_POSITIONS;
  let catSeq = 0;

  CONFIG.RESCUE.FLIGHT_CUT_BEATS.forEach((cutBeat, segIndex) => {
    const cutMs = Math.round(cutBeat * beatMs);
    cuts.push(cutMs);
    let startIndex = notes.findIndex((n) => n.time >= cutMs);
    if (startIndex < 0 || startIndex + CONFIG.RESCUE.SEGMENT_NOTES > notes.length) {
      throw new Error('Rescue segment out of range');
    }
    const catIds = [];
    const prevDir = startIndex > 0 ? notes[startIndex - 1].direction : null;
    const specs = buildFlightSpecs(catPositions, CONFIG.RESCUE.SEGMENT_NOTES, prevDir);
    for (let j = 0; j < CONFIG.RESCUE.SEGMENT_NOTES; j += 1) {
      const note = notes[startIndex + j];
      const spec = specs[j];
      note.flight = true;
      note.segment = segIndex;
      note.direction = spec.direction;
      note.cat = !!spec.cat;
      note.mine = !!spec.mine;
      note.refill = !!spec.refill;
      note.chain = false;
      note.chainGroup = null;
      note.chainDir = null;
      note.branchGroup = null;
      note.branchPos = -1;
      if (note.cat) {
        catSeq += 1;
        const catId = 'f-' + (segIndex + 1) + '-' + (spec.catIndex + 1);
        note.catId = catId;
        catIds.push(catId);
      } else {
        note.catId = null;
      }
    }
    flightSegments.push({
      segment: segIndex,
      cutBeat,
      cutMs,
      startIndex,
      endIndex: startIndex + CONFIG.RESCUE.SEGMENT_NOTES - 1,
      startTimeMs: notes[startIndex].time,
      endTimeMs: notes[startIndex + CONFIG.RESCUE.SEGMENT_NOTES - 1].time,
      catIds
    });
  });

  // 清除与飞行段重叠的分岔标记
  const inFlight = new Set();
  flightSegments.forEach((seg) => {
    for (let i = seg.startIndex; i <= seg.endIndex; i += 1) inFlight.add(i);
  });
  const branches = base.branches
    .filter((b) => {
      for (let i = b.startNoteIndex; i < b.startNoteIndex + 4; i += 1) {
        if (inFlight.has(i)) return false;
      }
      return true;
    })
    .map((b) => Object.assign({}, b, { leftDirs: b.leftDirs.slice(), rightDirs: b.rightDirs.slice() }));
  notes.forEach((n) => {
    if (n.branchGroup && !branches.some((b) => b.id === n.branchGroup)) {
      n.branchGroup = null;
      n.branchPos = -1;
    }
  });

  const chart = Object.assign({}, base, {
    id: 'insomnia-' + difficulty + '-rescue-full',
    modeFamily: 'rescue-full',
    notes,
    branches,
    cuts,
    flightSegments,
    totalCats: CONFIG.RESCUE.TOTAL_CATS,
    singleEndBeat: null,
    windowsMs: CONFIG.WINDOWS.insomnia[difficulty].slice()
  });
  validateChart(chart);
  return chart;
}

function buildRescueSingleChart(difficulty) {
  const song = SONGS.insomnia;
  const beatMs = 60000 / song.bpm;
  const endBeat = CONFIG.RESCUE.SINGLE_END_BEAT;
  const count = difficulty === 'normal' ? 72 : 80;
  const flightNotes = CONFIG.RESCUE.SEGMENT_NOTES;
  const escortCount = count - flightNotes;
  const catPositions = CONFIG.RESCUE.CAT_POSITIONS;

  // 飞行段：从第 4 拍到约第 16 拍，24 个连续八分音符槽
  const flightSlots = makeSlots(song, 4, 4 + (flightNotes - 1) * 0.5, 0.5);
  const escortStartBeat = 18;
  const escortEndBeat = endBeat - 4;
  const escortSlots = makeSlots(song, escortStartBeat, escortEndBeat, 0.5);
  const chosenEscort = [];
  for (let i = 0; i < escortCount; i += 1) {
    const idx = Math.floor((i * escortSlots.length) / escortCount);
    chosenEscort.push(escortSlots[idx]);
  }

  const notes = [];
  let lastDir = null;
  const catIds = [];
  const flightSpecs = buildFlightSpecs(catPositions, flightNotes, null);
  for (let i = 0; i < flightNotes; i += 1) {
    const spec = flightSpecs[i];
    const catId = spec.cat ? 's-' + (spec.catIndex + 1) : null;
    if (catId) catIds.push(catId);
    notes.push({
      index: notes.length,
      time: flightSlots[i].time,
      direction: spec.direction,
      lane: 0,
      chain: false,
      chainGroup: null,
      chainDir: null,
      branchGroup: null,
      branchPos: -1,
      flight: true,
      segment: 0,
      cat: !!spec.cat,
      mine: !!spec.mine,
      refill: !!spec.refill,
      catId
    });
    lastDir = spec.direction;
  }
  const order = ['UP', 'RIGHT', 'DOWN', 'LEFT'];
  for (let i = 0; i < escortCount; i += 1) {
    let d = order[i % order.length];
    if (d === lastDir) d = order[(i + 1) % order.length];
    notes.push({
      index: notes.length,
      time: chosenEscort[i].time,
      direction: d,
      lane: 0,
      chain: false,
      chainGroup: null,
      chainDir: null,
      branchGroup: null,
      branchPos: -1,
      flight: false,
      segment: -1,
      cat: false,
      mine: false,
      refill: false,
      catId: null
    });
    lastDir = d;
  }
  notes.sort((a, b) => a.time - b.time);
  notes.forEach((n, idx) => {
    n.index = idx;
  });
  // sort 后确认飞行段仍在最前（time 较小）
  const flightEndIndex = flightNotes - 1;
  const flightSegments = [
    {
      segment: 0,
      cutBeat: 4,
      cutMs: flightSlots[0].time,
      startIndex: 0,
      endIndex: flightEndIndex,
      startTimeMs: flightSlots[0].time,
      endTimeMs: flightSlots[flightNotes - 1].time,
      catIds
    }
  ];
  const durationMs = Math.round(endBeat * beatMs);
  const chart = {
    id: 'insomnia-' + difficulty + '-rescue-single',
    songId: 'insomnia',
    difficulty,
    modeFamily: 'rescue-single',
    audio: song.audio,
    bpm: song.bpm,
    origin: 0,
    durationMs,
    previewMs: 1500,
    windowsMs: CONFIG.WINDOWS.insomnia[difficulty].slice(),
    notes,
    branches: [],
    drops: [20, 44],
    dropLengths: [6, 8],
    cuts: [flightSlots[0].time],
    flightSegments,
    totalCats: CONFIG.RESCUE.SINGLE_CATS,
    singleEndBeat: endBeat
  };
  validateChart(chart);
  return chart;
}

const chartCache = {};

function getChart(songId, difficulty, mode) {
  const m = mode || 'single';
  let family;
  if (m === 'rescue-full') family = 'rescue-full';
  else if (m === 'rescue-single') family = 'rescue-single';
  else family = 'base';
  if (family === 'rescue-full' || family === 'rescue-single') {
    if (songId !== 'insomnia') throw new Error('Rescue only supports Insomnia');
  }
  const key = family + ':' + songId + ':' + difficulty;
  if (!chartCache[key]) {
    if (family === 'base') chartCache[key] = buildBaseChart(songId, difficulty);
    else if (family === 'rescue-full') chartCache[key] = buildRescueFullChart(difficulty);
    else chartCache[key] = buildRescueSingleChart(difficulty);
  }
  return chartCache[key];
}

function validateChart(chart) {
  if (!chart || typeof chart !== 'object') throw new Error('Invalid chart object');
  const required = ['audio', 'bpm', 'origin', 'durationMs', 'previewMs', 'windowsMs', 'notes'];
  required.forEach((field) => {
    if (chart[field] === undefined || chart[field] === null) {
      throw new Error('Missing chart field: ' + field);
    }
  });
  if (!(chart.bpm > 0)) throw new Error('bpm must be positive');
  if (!(chart.durationMs > 0)) throw new Error('durationMs must be positive');
  if (!Array.isArray(chart.windowsMs) || chart.windowsMs.length !== 4) {
    throw new Error('windowsMs must have 4 entries');
  }
  for (let i = 0; i < 4; i += 1) {
    if (!(chart.windowsMs[i] > 0)) throw new Error('window must be positive');
    if (i > 0 && chart.windowsMs[i] <= chart.windowsMs[i - 1]) {
      throw new Error('windowsMs must be strictly increasing');
    }
  }
  if (!Array.isArray(chart.notes)) throw new Error('notes must be array');
  let prevTime = -Infinity;
  chart.notes.forEach((note, idx) => {
    if (typeof note.time !== 'number' || !Number.isFinite(note.time)) {
      throw new Error('Invalid note time at ' + idx);
    }
    if (note.time <= prevTime) {
      throw new Error('Note times must be strictly increasing at ' + idx);
    }
    if (DIRECTIONS.indexOf(note.direction) < 0) {
      throw new Error('Invalid note direction at ' + idx + ': ' + note.direction);
    }
    if (note.time < 0 || note.time > chart.durationMs + 1) {
      throw new Error('Note time out of range at ' + idx);
    }
    prevTime = note.time;
  });
  return true;
}

module.exports = {
  SONGS,
  SONG_IDS,
  DIFFICULTIES,
  DIRECTIONS,
  PATTERNS,
  getChart,
  buildBaseChart,
  buildRescueFullChart,
  buildRescueSingleChart,
  validateChart
};

  };
  __modules["src/core/judge.js"] = function (module, exports, require) {
'use strict';

const { CONFIG } = require('../config');

function getWindows(songId, difficulty, config) {
  const cfg = config || CONFIG;
  const songWindows = cfg.WINDOWS[songId];
  if (!songWindows) throw new Error('Unknown song windows: ' + songId);
  const windows = songWindows[difficulty];
  if (!windows) throw new Error('Unknown difficulty windows: ' + songId + '/' + difficulty);
  return windows.slice();
}

/**
 * 方向正确时按 |e| 从左到右取第一个包含该偏差的区间（含上限）。
 * 返回等级或 null（超出 Good 窗口）。
 */
function gradeForDeviation(deviationMs, windows) {
  const d = Math.abs(deviationMs);
  for (let i = 0; i < windows.length; i += 1) {
    if (d <= windows[i]) {
      return CONFIG.GRADE_ORDER[i];
    }
  }
  return null;
}

function scoreForGrade(grade) {
  return CONFIG.SCORES[grade] || { score: 0, star: 0 };
}

module.exports = { getWindows, gradeForDeviation, scoreForGrade };

  };
  __modules["src/core/timing.js"] = function (module, exports, require) {
'use strict';

const { CONFIG } = require('../config');

/**
 * 音频时间校正与手势补偿（F05）。
 * G = 校正后的音频时间估计转向起点 - 本局冻结的手势补偿值
 */
class AudioClock {
  constructor(options) {
    const opts = options || {};
    this.manualOffsetMs = opts.manualOffsetMs || 0;
    this.eventDelayMs = opts.eventDelayMs || 0;
    this.normalOffsetMs = opts.normalOffsetMs || 0;
    this.chainOffsetMs = opts.chainOffsetMs || 0;
    this.autoCalibration = opts.autoCalibration !== false;
  }

  correctedAudioTime(rawAudioTimeMs) {
    return rawAudioTimeMs + this.manualOffsetMs - this.eventDelayMs;
  }

  gestureCompensation(isChain, source) {
    if (source === 'keyboard' || source === 'demo') return 0;
    if (!this.autoCalibration) return 0;
    return isChain ? this.chainOffsetMs : this.normalOffsetMs;
  }

  computeG(rawEventTimeMs, options) {
    const opts = options || {};
    const corrected = this.correctedAudioTime(rawEventTimeMs);
    const comp = this.gestureCompensation(!!opts.isChain, opts.source || 'touch');
    return corrected - comp;
  }

  deviation(gMs, noteTimeMs) {
    return gMs - noteTimeMs;
  }
}

module.exports = { AudioClock };

  };
  __modules["src/core/rails.js"] = function (module, exports, require) {
'use strict';

const { CONFIG } = require('../config');

function applyLane(lane, direction) {
  if (direction === 'LEFT') return Math.max(-1, lane - 1);
  if (direction === 'RIGHT') return Math.min(1, lane + 1);
  return lane;
}

function branchesToMap(branches) {
  const map = {};
  (branches || []).forEach((b) => {
    map[b.id] = b;
  });
  return map;
}

/**
 * 当前音符的期望方向（含分岔选择）。
 * 分岔首拍未选择时返回 { pending:true, choices:[left,right] }；其余返回 { direction }。
 */
function resolveNoteDirection(note, branchMap, branchChoice) {
  if (!note.branchGroup) {
    return { direction: note.direction, pending: false, choices: null };
  }
  const branch = branchMap[note.branchGroup];
  if (!branch) return { direction: note.direction, pending: false, choices: null };
  const chosen = branchChoice ? branchChoice[branch.id] : null;
  if (note.branchPos === 0 && !chosen) {
    return { direction: null, pending: true, choices: [branch.leftDirs[0], branch.rightDirs[0]] };
  }
  const side = chosen || branch.defaultSide;
  const dirs = side === 'left' ? branch.leftDirs : branch.rightDirs;
  return { direction: dirs[note.branchPos], pending: false, choices: null };
}

/**
 * 四步预览（F08）：当前 + 随后最多 3 项；青色由渲染器处理第 0 项。
 * 分岔未选择时预览到“任选”为止；相邻间隔超过 2.15 拍截断；谱尾/短局越界不返回。
 */
function buildPreview(params) {
  const cfg = params.config || CONFIG;
  const notes = params.notes;
  const startIndex = params.startIndex;
  const beatMs = 60000 / params.bpm;
  const maxItems = params.maxItems || cfg.RAILS.PREVIEW_MAX;
  const cutMs = cfg.RAILS.PREVIEW_CUT_BEATS * beatMs;
  const branchMap = params.branchMap || branchesToMap(params.branches);
  const branchChoice = params.branchChoice || {};
  const endTimeMs = params.endTimeMs !== undefined && params.endTimeMs !== null ? params.endTimeMs : null;
  const startLane = params.currentLane || 0;

  const items = [];
  let lane = startLane;
  let prevTime = null;
  for (let i = startIndex; i < notes.length && items.length < maxItems; i += 1) {
    const note = notes[i];
    if (endTimeMs !== null && note.time > endTimeMs + 1) break;
    if (prevTime !== null && note.time - prevTime > cutMs + 1e-6) break;
    const resolved = resolveNoteDirection(note, branchMap, branchChoice);
    if (resolved.pending) {
      items.push({
        noteIndex: note.index,
        time: note.time,
        direction: null,
        choices: resolved.choices,
        pendingBranch: true,
        branchGroup: note.branchGroup,
        lane,
        chainDir: note.chain ? note.chainDir : null
      });
      break;
    }
    const dir = resolved.direction;
    lane = applyLane(lane, dir);
    items.push({
      noteIndex: note.index,
      time: note.time,
      direction: dir,
      choices: null,
      pendingBranch: false,
      branchGroup: note.branchGroup || null,
      lane,
      chainDir: note.chain ? note.chainDir : null
    });
    prevTime = note.time;
  }
  return items;
}

module.exports = {
  applyLane,
  branchesToMap,
  resolveNoteDirection,
  buildPreview
};

  };
  __modules["src/core/calibration.js"] = function (module, exports, require) {
'use strict';

const { CONFIG } = require('../config');

function roundHalfAwayFromZero(value) {
  if (value >= 0) return Math.floor(value + 0.5);
  return -Math.floor(-value + 0.5);
}

function median(values) {
  if (!values || values.length === 0) return 0;
  const sorted = values.slice().sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  if (sorted.length % 2 === 0) return (sorted[mid - 1] + sorted[mid]) / 2;
  return sorted[mid];
}

function medianAbsDeviation(values) {
  const med = median(values);
  return median(values.map((v) => Math.abs(v - med)));
}

function clamp(value, min, max) {
  if (value < min) return min;
  if (value > max) return max;
  return value;
}

function evaluateCategory(samples, category, oldValue, config) {
  const cfg = config || CONFIG;
  const c = cfg.CALIBRATION;
  const catSamples = (samples || []).filter((s) => (category === 'chain' ? s.chain : !s.chain));
  const total = catSamples.length;
  const valid = catSamples.filter((s) => s.eligible && Math.abs(s.e) <= c.RELIABLE_ABS_MS);
  const result = {
    category,
    updated: false,
    oldValue,
    newValue: oldValue,
    deltaMs: 0,
    reason: '',
    meta: { total, valid: valid.length }
  };

  if (total === 0) {
    result.reason = 'no_samples';
    return result;
  }
  const validRatio = valid.length / total;
  result.meta.validRatio = validRatio;
  if (validRatio < c.MIN_VALID_RATIO) {
    result.reason = 'low_valid_ratio';
    return result;
  }
  if (category === 'chain') {
    if (valid.length < c.CHAIN_MIN_SAMPLES) {
      result.reason = 'insufficient_samples';
      return result;
    }
    const groups = new Set(valid.map((s) => s.chainGroup).filter((g) => g !== null && g !== undefined));
    result.meta.groups = groups.size;
    if (groups.size < c.CHAIN_MIN_GROUPS) {
      result.reason = 'insufficient_groups';
      return result;
    }
  } else if (valid.length < c.NORMAL_MIN_SAMPLES) {
    result.reason = 'insufficient_samples';
    return result;
  }

  const errors = valid.map((s) => s.e);
  const signedMedian = median(errors);
  const mad = medianAbsDeviation(errors);
  result.meta.median = signedMedian;
  result.meta.mad = mad;
  if (mad > c.MAX_MEDIAN_ABS_MS) {
    result.reason = 'spread_too_large';
    return result;
  }

  const half = Math.floor(errors.length / 2);
  const firstHalf = errors.slice(0, half);
  const secondHalf = errors.slice(errors.length - half);
  const halfDrift = Math.abs(median(secondHalf) - median(firstHalf));
  result.meta.halfDrift = halfDrift;
  if (halfDrift > c.MAX_HALF_DRIFT_MS) {
    result.reason = 'half_drift';
    return result;
  }

  if (Math.abs(signedMedian) < c.LEARN_MIN_MEDIAN_ABS_MS) {
    result.reason = 'median_too_small';
    return result;
  }
  const sameDirection = errors.filter((e) => (signedMedian >= 0 ? e >= 0 : e <= 0)).length / errors.length;
  result.meta.sameDirectionRatio = sameDirection;
  if (sameDirection < c.LEARN_MIN_SAME_DIR_RATIO) {
    result.reason = 'mixed_directions';
    return result;
  }

  let delta = roundHalfAwayFromZero(signedMedian * c.LEARN_RATIO);
  delta = clamp(delta, -c.MAX_PER_RUN_MS, c.MAX_PER_RUN_MS);
  const newValue = clamp(oldValue + delta, -c.MAX_CUMULATIVE_MS, c.MAX_CUMULATIVE_MS);
  result.deltaMs = delta;
  result.newValue = newValue;
  result.updated = newValue !== oldValue;
  result.reason = result.updated ? 'updated' : 'clamped';
  return result;
}

/**
 * 局后学习：返回普通与连滑两类的评估结果。
 * samples: [{ e, chain, chainGroup, eligible }]，按时间顺序排列。
 */
function evaluateCalibration(samples, gestures, options) {
  const opts = options || {};
  const cfg = opts.config || CONFIG;
  const current = gestures || { normalOffsetMs: 0, chainOffsetMs: 0 };
  const normal = evaluateCategory(samples, 'normal', current.normalOffsetMs || 0, cfg);
  const chain = evaluateCategory(samples, 'chain', current.chainOffsetMs || 0, cfg);
  return {
    normal,
    chain,
    next: {
      version: current.version || 1,
      normalOffsetMs: normal.newValue,
      chainOffsetMs: chain.newValue
    }
  };
}

function clampManualOffset(value) {
  return clamp(Math.round(value), -CONFIG.CALIBRATION.MANUAL_RANGE_MS, CONFIG.CALIBRATION.MANUAL_RANGE_MS);
}

/**
 * 手动偏移修改后清除旧学习值（F06）。
 */
function changeManualOffset(syncState, gesturesState, newOffsetMs) {
  const clamped = clampManualOffset(newOffsetMs);
  const changed = clamped !== (syncState.manualOffsetMs || 0);
  syncState.manualOffsetMs = clamped;
  let learnedCleared = false;
  if (changed && gesturesState) {
    if ((gesturesState.normalOffsetMs || 0) !== 0 || (gesturesState.chainOffsetMs || 0) !== 0) {
      learnedCleared = true;
    }
    gesturesState.normalOffsetMs = 0;
    gesturesState.chainOffsetMs = 0;
  }
  return { manualOffsetMs: clamped, changed, learnedCleared };
}

module.exports = {
  roundHalfAwayFromZero,
  median,
  medianAbsDeviation,
  evaluateCategory,
  evaluateCalibration,
  clampManualOffset,
  changeManualOffset
};

  };
  __modules["src/core/session.js"] = function (module, exports, require) {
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

  };
  __modules["src/core/gesture.js"] = function (module, exports, require) {
'use strict';

const { CONFIG } = require('../config');

/**
 * 单指连续转向识别器（F04、N02）。
 * 输入连续触点坐标与时间戳；输出方向事件 { direction, timeMs, ... }。
 * 只根据运动数据输出方向与时间，不参考谱面/预期音符。
 * - 单次接触内可连续反向、转弯、画圈、折返；保持同一方向不重复输出。
 * - 最小位移 4 逻辑单位：5 单位短滑可识别，±0.7 单位抖动不触发。
 * - 抬手/取消/离开页面后清空轨迹；第二触点忽略。
 */
class GestureRecognizer {
  constructor(options) {
    const opts = options || {};
    this.minDistance = opts.minDistance !== undefined ? opts.minDistance : CONFIG.GESTURE.MIN_DISTANCE_UNITS;
    this.axisRatioMin = opts.axisRatioMin !== undefined ? opts.axisRatioMin : CONFIG.GESTURE.AXIS_RATIO_MIN;
    this.reset();
  }

  reset() {
    this.active = false;
    this.pointerId = null;
    this.anchorX = 0;
    this.anchorY = 0;
    this.anchorTimeMs = 0;
    this.lastDirection = null;
    this.sampleCount = 0;
  }

  start(id, x, y, timeMs) {
    if (this.active) {
      // 第二触点不接管
      return false;
    }
    this.active = true;
    this.pointerId = id;
    this.anchorX = x;
    this.anchorY = y;
    this.anchorTimeMs = timeMs;
    this.lastDirection = null;
    this.sampleCount = 1;
    return true;
  }

  isActiveFor(id) {
    return this.active && this.pointerId === id;
  }

  /**
   * 处理一个移动采样；若产生转向事件则返回事件对象，否则返回 null。
   */
  move(id, x, y, timeMs) {
    if (!this.isActiveFor(id)) return null;
    this.sampleCount += 1;
    const dx = x - this.anchorX;
    const dy = y - this.anchorY;
    const absDx = Math.abs(dx);
    const absDy = Math.abs(dy);
    const distance = Math.sqrt(dx * dx + dy * dy);
    if (distance < this.minDistance) {
      return null;
    }
    const axisRatio = distance > 0 ? Math.max(absDx, absDy) / distance : 0;
    if (axisRatio < this.axisRatioMin) {
      return null;
    }
    let direction;
    if (absDx >= absDy) {
      direction = dx > 0 ? 'RIGHT' : 'LEFT';
    } else {
      direction = dy > 0 ? 'DOWN' : 'UP';
    }
    if (direction === this.lastDirection) {
      // 保持同一方向不重复触发；不移动锚点，等待转向或抬手
      return null;
    }
    const event = {
      direction,
      rawTimeMs: timeMs,
      startTimeMs: this.anchorTimeMs,
      distance,
      axisRatio,
      samples: this.sampleCount
    };
    // 以当前采样为下一次转向的新锚点
    this.lastDirection = direction;
    this.anchorX = x;
    this.anchorY = y;
    this.anchorTimeMs = timeMs;
    this.sampleCount = 0;
    return event;
  }

  end(id, x, y, timeMs) {
    if (!this.active || this.pointerId !== id) return false;
    this.reset();
    return true;
  }

  cancel(id) {
    if (!this.active) return false;
    if (id !== undefined && this.pointerId !== id) return false;
    this.reset();
    return true;
  }
}

module.exports = { GestureRecognizer };

  };
  __modules["src/core/save.js"] = function (module, exports, require) {
'use strict';

const { CONFIG } = require('../config');

function isPlainObject(v) {
  return !!v && typeof v === 'object' && !Array.isArray(v);
}

function parseMaybeJson(raw) {
  if (typeof raw === 'string') {
    try {
      return JSON.parse(raw);
    } catch (err) {
      return null;
    }
  }
  return raw;
}

function emptyThemeCounts() {
  return { UP: 0, DOWN: 0, LEFT: 0, RIGHT: 0 };
}

function defaultSync() {
  return {
    version: 1,
    settings: Object.assign({}, CONFIG.SETTINGS_DEFAULTS),
    manualOffsetMs: 0,
    best: {},
    backpack: {
      dessert: emptyThemeCounts(),
      fruit: emptyThemeCounts()
    },
    collection: [],
    partnersUnlocked: [],
    selectedPartner: null,
    rescue: {
      totalDelivered: 0,
      bestSingle: {},
      bestFull: {},
      bestDelivered: { normal: 0, hard: 0 }
    }
  };
}

function defaultGestures() {
  return { version: 1, normalOffsetMs: 0, chainOffsetMs: 0 };
}

function normalizeSettings(raw) {
  const out = Object.assign({}, CONFIG.SETTINGS_DEFAULTS);
  if (isPlainObject(raw)) {
    Object.keys(out).forEach((k) => {
      if (typeof raw[k] === 'boolean') out[k] = raw[k];
    });
  }
  return out;
}

function normalizeThemeCounts(raw) {
  const out = emptyThemeCounts();
  if (isPlainObject(raw)) {
    ['UP', 'DOWN', 'LEFT', 'RIGHT'].forEach((d) => {
      const v = raw[d];
      if (Number.isFinite(v) && v >= 0) out[d] = Math.floor(v);
    });
  }
  return out;
}

function normalizeBestMap(raw) {
  const out = {};
  if (!isPlainObject(raw)) return out;
  Object.keys(raw).forEach((key) => {
    const entry = raw[key];
    if (isPlainObject(entry) && Number.isFinite(entry.score)) {
      out[key] = {
        score: Math.max(0, Math.floor(entry.score)),
        maxCombo: Number.isFinite(entry.maxCombo) ? Math.floor(entry.maxCombo) : 0
      };
    }
  });
  return out;
}

function normalizeRescue(raw) {
  const out = defaultSync().rescue;
  if (!isPlainObject(raw)) return out;
  if (Number.isFinite(raw.totalDelivered) && raw.totalDelivered >= 0) {
    out.totalDelivered = Math.floor(raw.totalDelivered);
  }
  out.bestSingle = normalizeBestMap(raw.bestSingle);
  out.bestFull = normalizeBestMap(raw.bestFull);
  if (isPlainObject(raw.bestDelivered)) {
    ['normal', 'hard'].forEach((d) => {
      const v = raw.bestDelivered[d];
      if (Number.isFinite(v) && v >= 0) out.bestDelivered[d] = Math.floor(v);
    });
  }
  return out;
}

function normalizeSync(raw) {
  const data = parseMaybeJson(raw);
  if (!isPlainObject(data) || data.version !== 1) return defaultSync();
  const out = defaultSync();
  out.settings = normalizeSettings(data.settings);
  if (Number.isFinite(data.manualOffsetMs)) {
    out.manualOffsetMs = Math.max(-CONFIG.CALIBRATION.MANUAL_RANGE_MS, Math.min(CONFIG.CALIBRATION.MANUAL_RANGE_MS, Math.round(data.manualOffsetMs)));
  }
  out.best = normalizeBestMap(data.best);
  if (isPlainObject(data.backpack)) {
    out.backpack.dessert = normalizeThemeCounts(data.backpack.dessert);
    out.backpack.fruit = normalizeThemeCounts(data.backpack.fruit);
  }
  if (Array.isArray(data.collection)) {
    out.collection = data.collection.filter((id) => typeof id === 'string');
  }
  if (Array.isArray(data.partnersUnlocked)) {
    out.partnersUnlocked = data.partnersUnlocked.filter((id) => CONFIG.PARTNERS.some((p) => p.id === id));
  }
  if (typeof data.selectedPartner === 'string' && out.partnersUnlocked.indexOf(data.selectedPartner) >= 0) {
    out.selectedPartner = data.selectedPartner;
  }
  out.rescue = normalizeRescue(data.rescue);
  return out;
}

function normalizeGestures(raw) {
  const data = parseMaybeJson(raw);
  if (!isPlainObject(data) || data.version !== 1) return defaultGestures();
  const max = CONFIG.CALIBRATION.MAX_CUMULATIVE_MS;
  const out = defaultGestures();
  if (Number.isFinite(data.normalOffsetMs)) {
    out.normalOffsetMs = Math.max(-max, Math.min(max, Math.round(data.normalOffsetMs)));
  }
  if (Number.isFinite(data.chainOffsetMs)) {
    out.chainOffsetMs = Math.max(-max, Math.min(max, Math.round(data.chainOffsetMs)));
  }
  return out;
}

function loadSync(storage) {
  if (!storage || typeof storage.getSync !== 'function') return defaultSync();
  try {
    return normalizeSync(storage.getSync(CONFIG.STORAGE_KEYS.SYNC));
  } catch (err) {
    return defaultSync();
  }
}

function loadGestures(storage) {
  if (!storage || typeof storage.getSync !== 'function') return defaultGestures();
  try {
    return normalizeGestures(storage.getSync(CONFIG.STORAGE_KEYS.GESTURES));
  } catch (err) {
    return defaultGestures();
  }
}

function safeWrite(storage, key, value) {
  if (!storage || typeof storage.setSync !== 'function') {
    return { ok: false, error: 'no_storage' };
  }
  try {
    storage.setSync(key, JSON.parse(JSON.stringify(value)));
    return { ok: true };
  } catch (err) {
    return { ok: false, error: 'write_failed' };
  }
}

function saveSync(storage, sync) {
  return safeWrite(storage, CONFIG.STORAGE_KEYS.SYNC, sync);
}

function saveGestures(storage, gestures) {
  return safeWrite(storage, CONFIG.STORAGE_KEYS.GESTURES, gestures);
}

function bestKey(songId, difficulty, modeFamily) {
  return songId + '|' + difficulty + '|' + modeFamily;
}

/**
 * 记录正式游玩结果；demo=true 时完全不写入。
 * 返回 { ok, updated, newBest, error }；写入失败不修改传入数据。
 */
function recordResult(syncInput, gesturesInput, storage, result) {
  if (result.demo) {
    return { ok: true, updated: false, newBest: false, demoIgnored: true };
  }
  const sync = JSON.parse(JSON.stringify(syncInput));
  const gestures = gesturesInput ? JSON.parse(JSON.stringify(gesturesInput)) : null;
  let updated = false;
  let newBest = false;

  if (result.modeFamily === 'single' || result.modeFamily === 'triple') {
    const key = bestKey(result.songId, result.difficulty, result.modeFamily);
    const old = sync.best[key];
    if (!old || result.score > old.score) {
      sync.best[key] = { score: result.score, maxCombo: result.maxCombo || 0 };
      updated = true;
      newBest = true;
    }
  }

  if (result.items && result.theme && sync.backpack[result.theme]) {
    const bag = sync.backpack[result.theme];
    Object.keys(result.items).forEach((dir) => {
      if (bag[dir] !== undefined) bag[dir] += result.items[dir];
    });
    updated = true;
  }

  if (result.rescue) {
    const r = result.rescue;
    if (r.delivered > 0 || (r.collectedIds && r.collectedIds.length > 0)) {
      r.collectedIds.forEach((id) => {
        if (sync.collection.indexOf(id) < 0) {
          sync.collection.push(id);
          updated = true;
        }
      });
      sync.rescue.totalDelivered += r.delivered || 0;
      const beforeUnlocked = sync.partnersUnlocked.length;
      CONFIG.PARTNERS.forEach((p) => {
        if (sync.rescue.totalDelivered >= p.unlockDelivered && sync.partnersUnlocked.indexOf(p.id) < 0) {
          sync.partnersUnlocked.push(p.id);
        }
      });
      if (sync.partnersUnlocked.length !== beforeUnlocked) updated = true;
      const bucket = result.modeFamily === 'rescue-single' ? sync.rescue.bestSingle : sync.rescue.bestFull;
      const key = result.difficulty;
      const prev = bucket[key];
      if (!prev || result.score > prev.score) {
        bucket[key] = { score: result.score, maxCombo: result.maxCombo || 0 };
        updated = true;
        newBest = true;
      }
      if (r.delivered > sync.rescue.bestDelivered[result.difficulty]) {
        sync.rescue.bestDelivered[result.difficulty] = r.delivered;
        updated = true;
        newBest = true;
      }
    }
  }

  const writeSync = saveSync(storage, sync);
  if (!writeSync.ok) {
    return { ok: false, updated: false, newBest: false, error: writeSync.error, sync: syncInput };
  }
  if (gestures) {
    const writeG = saveGestures(storage, gestures);
    if (!writeG.ok) {
      return { ok: false, updated, newBest, error: writeG.error, sync, gestures: gesturesInput };
    }
  }
  return { ok: true, updated, newBest, sync, gestures: gestures || gesturesInput };
}

function setSetting(sync, key, value) {
  if (!(key in CONFIG.SETTINGS_DEFAULTS)) return false;
  if (typeof value !== 'boolean') return false;
  sync.settings[key] = value;
  return true;
}

function selectPartner(sync, partnerId) {
  if (partnerId === null) {
    sync.selectedPartner = null;
    return true;
  }
  if (sync.partnersUnlocked.indexOf(partnerId) < 0) return false;
  sync.selectedPartner = partnerId;
  return true;
}

function getThemeForSong(songId) {
  const map = { insomnia: 'fruit', neon: 'fruit', sunny: 'dessert' };
  return map[songId] || 'fruit';
}

module.exports = {
  defaultSync,
  defaultGestures,
  normalizeSync,
  normalizeGestures,
  loadSync,
  loadGestures,
  saveSync,
  saveGestures,
  bestKey,
  recordResult,
  setSetting,
  selectPartner,
  getThemeForSong
};

  };
  __modules["src/game/layout.js"] = function (module, exports, require) {
'use strict';

const { CONFIG } = require('../config');

const W = CONFIG.LOGICAL_WIDTH;
const H = CONFIG.LOGICAL_HEIGHT;

function rect(x, y, w, h) {
  return { x, y, w, h };
}

const CAT_RECT = rect(210, 240, 300, 340);

function computeButtons(app) {
  const buttons = [];
  if (app.screen === 'home') {
    buttons.push({ id: 'cat', label: '', ...CAT_RECT, kind: 'cat' });
    buttons.push({ id: 'start', label: '开始游戏', ...rect(160, 740, 400, 130), kind: 'primary' });
    buttons.push({ id: 'shelter', label: '猫舍', ...rect(100, 920, 240, 120), kind: 'normal' });
    buttons.push({ id: 'guide', label: '玩法指南', ...rect(380, 920, 240, 120), kind: 'normal' });
    buttons.push({ id: 'settings', label: '设置', ...rect(100, 1080, 520, 110), kind: 'normal' });
    return buttons;
  }

  if (app.screen === 'select') {
    buttons.push({ id: 'backHome', label: '返回', ...rect(28, 28, 150, 96), kind: 'small' });
    const songIds = ['insomnia', 'neon', 'sunny'];
    songIds.forEach((id, i) => {
      buttons.push({
        id: 'song_' + id,
        label: id,
        ...rect(90, 170 + i * 112, 540, 100),
        kind: 'song'
      });
    });
    buttons.push({ id: 'diff_normal', label: '普通', ...rect(110, 530, 220, 100), kind: 'choice' });
    buttons.push({ id: 'diff_hard', label: '困难', ...rect(390, 530, 220, 100), kind: 'choice' });
    const modes = [
      { id: 'single', label: '经典单轨' },
      { id: 'triple', label: '三轨公路' },
      { id: 'boss', label: 'Boss 战' },
      { id: 'rescue', label: '夜航救援' }
    ];
    modes.forEach((m, i) => {
      const col = i % 2;
      const row = Math.floor(i / 2);
      buttons.push({
        id: 'mode_' + m.id,
        label: m.label,
        ...rect(100 + col * 270, 660 + row * 108, 250, 96),
        kind: 'choice'
      });
    });
    if (app.settingsDraft.mode === 'rescue') {
      buttons.push({ id: 'rescue_full', label: '整曲挑战', ...rect(100, 890, 240, 92), kind: 'choice' });
      buttons.push({ id: 'rescue_single', label: '单站速救', ...rect(380, 890, 240, 92), kind: 'choice' });
    }
    buttons.push({ id: 'autoDemo', label: '自动演示', ...rect(100, 1010, 240, 110), kind: 'normal' });
    buttons.push({ id: 'startRun', label: '开始', ...rect(380, 1010, 240, 110), kind: 'primary' });
    return buttons;
  }

  if (app.screen === 'settings') {
    const keys = [
      { id: 'sfx', label: '音效' },
      { id: 'bgm', label: '背景音乐' },
      { id: 'vibration', label: '振动' },
      { id: 'autoCalibration', label: '自动校准' },
      { id: 'minimalFx', label: '极简特效' },
      { id: 'ambienceMotion', label: '镜头律动' }
    ];
    keys.forEach((item, i) => {
      buttons.push({
        id: 'setting_' + item.id,
        key: item.id,
        label: item.label,
        ...rect(90, 150 + i * 98, 540, 88),
        kind: 'toggle'
      });
    });
    buttons.push({ id: 'offset_minus', label: '-5ms', ...rect(90, 780, 140, 100), kind: 'normal' });
    buttons.push({ id: 'offset_plus', label: '+5ms', ...rect(490, 780, 140, 100), kind: 'normal' });
    buttons.push({ id: 'offset_reset', label: '清零', ...rect(280, 780, 160, 100), kind: 'normal' });
    buttons.push({ id: 'backHomeFromSub', label: '返回', ...rect(260, 1130, 200, 100), kind: 'normal' });
    return buttons;
  }

  if (app.screen === 'guide' || app.screen === 'shelter') {
    buttons.push({ id: 'backHomeFromSub', label: '返回', ...rect(260, 1130, 200, 100), kind: 'normal' });
    if (app.screen === 'shelter') {
      CONFIG.PARTNERS.forEach((p, i) => {
        buttons.push({
          id: 'partner_' + p.id,
          partnerId: p.id,
          label: p.name,
          ...rect(90, 430 + i * 92, 540, 82),
          kind: 'partner'
        });
      });
      buttons.push({ id: 'partner_none', label: '不携带搭档', ...rect(180, 1010, 360, 90), kind: 'normal' });
    }
    return buttons;
  }

  if (app.screen === 'loadError') {
    buttons.push({ id: 'retryLoad', label: '重试', ...rect(160, 720, 400, 120), kind: 'primary' });
    buttons.push({ id: 'switchSong', label: '切歌', ...rect(160, 870, 400, 120), kind: 'normal' });
    return buttons;
  }

  if (app.screen === 'play' && app.session && app.session.state === 'skillSelect') {
    const choices = app.session.getSkillChoices();
    choices.forEach((c, i) => {
      buttons.push({
        id: 'skill_' + c.id,
        skillId: c.id,
        label: c.name,
        desc: c.desc,
        ...rect(110, 380 + i * 170, 500, 150),
        kind: 'skill'
      });
    });
    return buttons;
  }

  if (app.screen === 'result') {
    buttons.push({ id: 'result_back', label: '返回选曲', ...rect(70, 1010, 280, 120), kind: 'normal' });
    buttons.push({ id: 'result_retry', label: '再玩一次', ...rect(370, 1010, 280, 120), kind: 'primary' });
    return buttons;
  }

  return buttons;
}

function hitTest(buttons, x, y) {
  for (let i = buttons.length - 1; i >= 0; i -= 1) {
    const b = buttons[i];
    if (x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h) return b;
  }
  return null;
}

module.exports = { computeButtons, hitTest, CAT_RECT };

  };
  __modules["src/game/app.js"] = function (module, exports, require) {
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

  };
  __modules["src/game/renderer.js"] = function (module, exports, require) {
'use strict';

const { CONFIG } = require('../config');
const { SONGS } = require('../data/catalog');

const C = CONFIG.COLOR;
const W = CONFIG.LOGICAL_WIDTH;
const H = CONFIG.LOGICAL_HEIGHT;
const JUDGE_Y = 1000;
const NOTE_TOP_Y = 170;

const GRADE_TEXT_COLORS = {
  'Perfect+': '#FFE066',
  Perfect: '#7CFFCB',
  Great: '#57C7FF',
  Good: '#B6A7FF',
  Miss: '#FF6B6B'
};

function rgba(hex, alpha) {
  const h = hex.replace('#', '');
  const num = parseInt(h, 16);
  const r = (num >> 16) & 255;
  const g = (num >> 8) & 255;
  const b = num & 255;
  return 'rgba(' + r + ',' + g + ',' + b + ',' + alpha + ')';
}

function traceArrow(ctx, x, y, direction, size, color) {
  ctx.save();
  ctx.translate(x, y);
  const angle = { UP: 0, RIGHT: Math.PI / 2, DOWN: Math.PI, LEFT: -Math.PI / 2 }[direction] || 0;
  ctx.rotate(angle);
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(0, -size);
  ctx.lineTo(size * 0.8, size * 0.5);
  ctx.lineTo(size * 0.28, size * 0.5);
  ctx.lineTo(size * 0.28, size);
  ctx.lineTo(-size * 0.28, size);
  ctx.lineTo(-size * 0.28, size * 0.5);
  ctx.lineTo(-size * 0.8, size * 0.5);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

class Renderer {
  constructor(ctx, config) {
    this.ctx = ctx;
    this.config = config || CONFIG;
  }

  draw(app) {
    const ctx = this.ctx;
    if (!ctx) return;
    ctx.imageSmoothingEnabled = false;
    ctx.clearRect(0, 0, W, H);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    switch (app.screen) {
      case 'home':
        this._drawHome(app);
        break;
      case 'select':
        this._drawSelect(app);
        break;
      case 'settings':
        this._drawSettings(app);
        break;
      case 'guide':
        this._drawGuide(app);
        break;
      case 'shelter':
        this._drawShelter(app);
        break;
      case 'play':
        this._drawPlay(app);
        break;
      case 'loading':
        this._drawLoading(app);
        break;
      case 'loadError':
        this._drawLoadError(app);
        break;
      case 'result':
        this._drawResult(app);
        break;
      default:
        break;
    }
    this._drawButtons(app);
    this._drawNotice(app);
  }

  _bg(app, cloud) {
    const ctx = this.ctx;
    ctx.fillStyle = cloud ? '#1B3A63' : C.bgCyber;
    ctx.fillRect(0, 0, W, H);
    if (cloud) {
      ctx.fillStyle = 'rgba(255,255,255,0.08)';
      for (let i = 0; i < 8; i += 1) {
        const x = ((i * 173 + 60) % W) - 60;
        const y = 120 + ((i * 97) % 520);
        ctx.beginPath();
        ctx.ellipse(x, y, 90, 34, 0, 0, Math.PI * 2);
        ctx.fill();
      }
    } else {
      ctx.fillStyle = 'rgba(37,230,214,0.06)';
      for (let i = 0; i < 12; i += 1) {
        const x = (i * 131 + 30) % W;
        const y = 90 + ((i * 83) % 560);
        ctx.fillRect(x, y, 6, 6);
      }
      ctx.fillStyle = 'rgba(255,77,109,0.05)';
      ctx.fillRect(0, 760, W, 6);
    }
  }

  _title(text, y, size) {
    const ctx = this.ctx;
    ctx.fillStyle = C.white;
    ctx.font = 'bold ' + (size || 54) + 'px sans-serif';
    ctx.fillText(text, W / 2, y || 100);
  }

  _text(text, x, y, color, size, align) {
    const ctx = this.ctx;
    ctx.fillStyle = color || C.white;
    ctx.font = (size || 26) + 'px sans-serif';
    ctx.textAlign = align || 'center';
    ctx.fillText(text, x, y);
    ctx.textAlign = 'center';
  }

  // ---------- 首页 ----------
  _drawHome(app) {
    this._bg(app, true);
    this._title('云团夜航', 140, 64);
    this._text('单指跟拍 · 云上音乐跑酷', W / 2, 205, C.dim, 26);

    const cx = 360;
    const cy = 410;
    const reaction = app.catReaction;
    const rt = app.wallMs - app.catReactionAt;
    let jump = 0;
    let squish = 1;
    if (reaction === 'jump' && rt < 420) {
      jump = -Math.sin((rt / 420) * Math.PI) * 46;
    }
    if (reaction === 'paw' && rt < 360) {
      squish = 1 + Math.sin((rt / 360) * Math.PI) * 0.04;
    }
    this._drawFrontCat(cx, cy + jump, squish, app.wallMs, reaction, rt);
    this._text('点我互动', cx, 600, C.dim, 22);
  }

  _drawFrontCat(cx, cy, squish, wallMs, reaction, reactionT) {
    const ctx = this.ctx;
    ctx.save();
    ctx.translate(cx, cy + 230);
    ctx.scale(1, squish);
    // 尾巴
    const tailWave = Math.sin(wallMs / 260) * 18;
    ctx.strokeStyle = C.cat;
    ctx.lineWidth = 16;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(95, -70);
    ctx.quadraticCurveTo(170 + tailWave, -120, 150 + tailWave, -200);
    ctx.stroke();
    ctx.lineCap = 'butt';
    // 身体
    ctx.fillStyle = C.cat;
    ctx.beginPath();
    ctx.ellipse(0, -70, 112, 128, 0, 0, Math.PI * 2);
    ctx.fill();
    // 围巾
    ctx.fillStyle = C.scarf;
    ctx.fillRect(-112, -150, 224, 26);
    ctx.fillRect(-90, -130, 46, 66);
    // 背包
    ctx.fillStyle = C.backpack;
    ctx.fillRect(-140, -100, 40, 90);
    ctx.fillStyle = 'rgba(0,0,0,0.18)';
    ctx.fillRect(-134, -82, 28, 18);
    // 耳朵
    ctx.fillStyle = C.cat;
    ctx.beginPath();
    ctx.moveTo(-100, -260);
    ctx.lineTo(-48, -340);
    ctx.lineTo(-8, -268);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(100, -260);
    ctx.lineTo(48, -340);
    ctx.lineTo(8, -268);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#FFC2C9';
    ctx.beginPath();
    ctx.moveTo(-82, -270);
    ctx.lineTo(-52, -316);
    ctx.lineTo(-28, -272);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(82, -270);
    ctx.lineTo(52, -316);
    ctx.lineTo(28, -272);
    ctx.closePath();
    ctx.fill();
    // 头
    ctx.fillStyle = C.cat;
    ctx.beginPath();
    ctx.ellipse(0, -210, 126, 104, 0, 0, Math.PI * 2);
    ctx.fill();
    // 眼睛：眨眼循环
    const blink = wallMs % 4200 < 160;
    ctx.fillStyle = '#1B2338';
    if (blink) {
      ctx.fillRect(-62, -214, 34, 6);
      ctx.fillRect(28, -214, 34, 6);
    } else {
      ctx.beginPath();
      ctx.arc(-45, -214, 15, 0, Math.PI * 2);
      ctx.arc(45, -214, 15, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath();
      ctx.arc(-50, -220, 5, 0, Math.PI * 2);
      ctx.arc(40, -220, 5, 0, Math.PI * 2);
      ctx.fill();
    }
    // 鼻嘴
    ctx.fillStyle = '#FF8FA3';
    ctx.beginPath();
    ctx.moveTo(0, -172);
    ctx.lineTo(-12, -186);
    ctx.lineTo(12, -186);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#1B2338';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(-14, -166, 14, 0, Math.PI);
    ctx.arc(14, -166, 14, 0, Math.PI);
    ctx.stroke();
    // 举爪反应
    let pawLift = 0;
    if (reaction === 'paw' && reactionT < 800) {
      pawLift = Math.sin(Math.min(1, reactionT / 800) * Math.PI) * 120;
    }
    ctx.fillStyle = C.cat;
    ctx.beginPath();
    ctx.ellipse(-100, -70 - pawLift, 36, 64, -0.25, 0, Math.PI * 2);
    ctx.ellipse(100, -70, 36, 64, 0.25, 0, Math.PI * 2);
    ctx.fill();
    if (reaction === 'expression' && reactionT < 900) {
      this._text('♪', 92, -270, C.gold, 46);
    }
    ctx.restore();
  }

  // ---------- 准备页 ----------
  _drawSelect(app) {
    this._bg(app, true);
    this._title('出发准备', 86, 46);
    const d = app.settingsDraft;
    app.getButtons()
      .filter((b) => b.kind === 'song')
      .forEach((b) => {
        const song = SONGS[b.label];
        const selected = d.songId === song.id;
        const ctx = this.ctx;
        ctx.fillStyle = selected ? rgba(C.accent, 0.24) : 'rgba(255,255,255,0.07)';
        ctx.fillRect(b.x, b.y, b.w, b.h);
        ctx.strokeStyle = selected ? C.accent : 'rgba(255,255,255,0.2)';
        ctx.lineWidth = selected ? 4 : 2;
        ctx.strokeRect(b.x + 2, b.y + 2, b.w - 4, b.h - 4);
        this._text(song.title, b.x + 24, b.y + 32, C.white, 30, 'left');
        this._text('BPM ' + song.bpm + ' · ' + this._formatDuration(song.durationMs), b.x + 24, b.y + 68, C.dim, 22, 'left');
        const counts = song.counts;
        this._text('普通 ' + counts.normal + ' / 困难 ' + counts.hard, b.x + b.w - 24, b.y + 50, C.gold, 22, 'right');
        if (song.id === 'insomnia') {
          this._text('救援指定', b.x + b.w - 24, b.y + 78, C.accent, 18, 'right');
        }
      });
    this._text('难度', 90, 508, C.dim, 22, 'left');
    this._text('模式', 90, 640, C.dim, 22, 'left');
    if (d.mode === 'rescue') {
      this._text('选择不同歌曲时救援将使用 Insomnia 并保留难度', W / 2, 690, C.gold, 20);
    }
  }

  _formatDuration(ms) {
    const total = Math.round(ms / 1000);
    const m = Math.floor(total / 60);
    const s = total % 60;
    return (m < 10 ? '0' : '') + m + ':' + (s < 10 ? '0' : '') + s;
  }

  // ---------- 设置 ----------
  _drawSettings(app) {
    this._bg(app, false);
    this._title('设置', 86, 46);
    this._text('手动偏移：' + (app.sync.manualOffsetMs || 0) + ' ms', W / 2, 748, C.gold, 26);
    this._text('修改手动偏移会清除旧学习值；自动校准在局后生效', W / 2, 900, C.dim, 22);
    this._text('已学习偏差：普通 ' + (app.gestures.normalOffsetMs || 0) + ' ms / 连滑 ' + (app.gestures.chainOffsetMs || 0) + ' ms', W / 2, 944, C.dim, 20);
    this._text('关闭音效不会暂停背景音乐；振动与特效可独立关闭', W / 2, 1020, C.dim, 20);
  }

  // ---------- 指南 ----------
  _drawGuide(app) {
    this._bg(app, true);
    this._title('玩法指南', 86, 46);
    const lines = [
      '上滑 跳跃　下滑 滑铲　左/右滑 闪避或换路',
      '同一根手指可连续转向：画圈、小幅折返、慢滑都能接',
      '音符中心到达判定线时判定；方向正确且偏差在窗口内命中',
      '经典单轨：四向音符；三轨公路：左右换路、上下保持当前道路',
      'Boss 战：命中标记音符格挡，漏标记扣盾；Perfect 积蓄能量反击',
      '夜航救援：躲雷、上滑接猫、落地后命中推进护送达猫回家',
      '自动演示不写入成绩、背包、图鉴与学习值',
      '键盘调试：方向键 / WASD（不使用手势补偿）'
    ];
    lines.forEach((line, i) => {
      this._text(line, W / 2, 210 + i * 78, i === lines.length - 1 ? C.gold : C.white, 24);
    });
  }

  // ---------- 猫舍 ----------
  _drawShelter(app) {
    this._bg(app, true);
    this._title('猫舍', 86, 46);
    this._text('已收集猫咪图鉴：' + app.sync.collection.length + ' 只 · 累计送达 ' + app.sync.rescue.totalDelivered + ' 只', W / 2, 170, C.accent, 24);
    this._text('每局最多携带一只搭档；搭档随累计送达解锁', W / 2, 375, C.dim, 22);
  }

  // ---------- 加载 ----------
  _drawLoading(app) {
    this._bg(app, false);
    this._title('加载中', 560, 44);
    this._text(app.pendingLoadSpec ? SONGS[app.pendingLoadSpec.songId].title : '', W / 2, 640, C.dim, 26);
  }

  _drawLoadError(app) {
    this._bg(app, false);
    this._title('资源加载失败', 420, 46);
    this._text('无法读取音频资源，已阻止进入静音空跑', W / 2, 520, C.danger, 24);
    this._text(app.loadError || '', W / 2, 570, C.dim, 20);
    this._text('请重试或切换歌曲', W / 2, 640, C.dim, 24);
  }

  // ---------- 对局 ----------
  _drawPlay(app) {
    const ctx = this.ctx;
    const session = app.session;
    if (!session) return;
    const song = SONGS[session.songId];
    const cloud = song.map === 'cloud';
    this._bg(app, cloud);
    const beatMs = session.beatMs;
    const pulse = 0.5 + 0.5 * Math.sin((session.timeMs / beatMs) * Math.PI * 2);
    const motion = app.sync.settings.ambienceMotion ? pulse * 14 : 0;
    if (!cloud && !app.sync.settings.minimalFx) {
      ctx.fillStyle = rgba(C.accent, 0.05 + pulse * 0.05);
      ctx.fillRect(0, 0, W, H);
    }
    this._drawRoad(session, song, motion, app);
    this._drawNotes(app, session, cloud);
    this._drawCatRunner(app, session, cloud);
    this._drawPreview(app, session);
    this._drawHud(app, session, song);
    this._drawModeHud(app, session);
    this._drawJudgmentFeedback(app, session);
    if (session.state === 'skillSelect') {
      ctx.fillStyle = 'rgba(5,8,20,0.82)';
      ctx.fillRect(0, 0, W, H);
      this._title('选择技能', 240, 46);
      this._text('转阶段暂停音乐与判定，选定后预备两拍', W / 2, 300, C.dim, 22);
    } else if (session.state === 'prep') {
      ctx.fillStyle = 'rgba(5,8,20,0.55)';
      ctx.fillRect(0, 0, W, H);
      this._title('预备', 560, 50);
      this._text('两拍后从原位置恢复', W / 2, 630, C.dim, 24);
    }
  }

  _drawRoad(session, song, motion, app) {
    const ctx = this.ctx;
    const skyColor = song.map === 'cloud' ? '#1B3A63' : C.bgCyber;
    ctx.fillStyle = skyColor;
    ctx.fillRect(0, 0, W, H);
    // 地平线/云层
    ctx.fillStyle = song.map === 'cloud' ? 'rgba(255,255,255,0.07)' : 'rgba(37,230,214,0.05)';
    for (let i = 0; i < 5; i += 1) {
      const x = ((i * 211 + 70 - motion) % (W + 160)) - 80;
      const y = 260 + ((i * 97) % 380);
      ctx.beginPath();
      ctx.ellipse(x, y, song.map === 'cloud' ? 110 : 50, 30, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    // 判定线
    ctx.fillStyle = C.accent;
    ctx.fillRect(24, JUDGE_Y, W - 48, 6);
    ctx.fillStyle = rgba(C.accent, 0.25);
    ctx.fillRect(24, JUDGE_Y - 4, W - 48, 14);
    if (session.mode === 'triple') {
      const lanes = [-1, 0, 1];
      lanes.forEach((lane) => {
        const x = this._laneX(lane);
        ctx.fillStyle = 'rgba(30,52,92,0.75)';
        ctx.fillRect(x - 96, NOTE_TOP_Y, 192, JUDGE_Y - NOTE_TOP_Y);
        ctx.strokeStyle = rgba(C.laneEdge, 0.45);
        ctx.lineWidth = 2;
        ctx.strokeRect(x - 96, NOTE_TOP_Y, 192, JUDGE_Y - NOTE_TOP_Y);
      });
    } else {
      ctx.fillStyle = 'rgba(30,52,92,0.6)';
      ctx.fillRect(W / 2 - 110, NOTE_TOP_Y, 220, JUDGE_Y - NOTE_TOP_Y);
    }
    // 飞行/落地云桥
    if (session.chart.flightSegments && session.chart.flightSegments.length > 0) {
      const seg = session.chart.flightSegments.find(
        (s) => session.timeMs >= s.startTimeMs - 600 && session.timeMs <= s.endTimeMs + 600
      );
      if (seg) {
        ctx.fillStyle = 'rgba(255,255,255,0.1)';
        for (let i = 0; i < 6; i += 1) {
          const x = ((i * 157 - session.timeMs * 0.12) % (W + 180)) - 90;
          ctx.beginPath();
          ctx.ellipse(x, 760 + (i % 3) * 70, 120, 36, 0, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    }
    if (session.state === 'playing' && app.session.lastJudgment && app.session.lastJudgment.grade === 'Perfect+') {
      // 极简高对比命中线闪
      ctx.fillStyle = rgba(C.accent, 0.24);
      ctx.fillRect(24, JUDGE_Y, W - 48, 6);
    }
  }

  _laneX(lane) {
    if (lane < 0) return 160;
    if (lane > 0) return 560;
    return 360;
  }

  _drawNotes(app, session, cloud) {
    const ctx = this.ctx;
    const previewMs = session.chart.previewMs;
    const topY = NOTE_TOP_Y;
    const span = JUDGE_Y - topY;
    const visibleStart = session.getNextUnjudgedIndex();
    for (let i = Math.max(0, visibleStart >= 0 ? visibleStart : 0); i < session.notes.length; i += 1) {
      const note = session.notes[i];
      if (note.judged) continue;
      const dt = note.time - session.timeMs;
      if (dt > previewMs + 100) break;
      if (dt < -300) continue;
      const y = JUDGE_Y - (dt / previewMs) * span;
      if (y < topY - 40 || y > JUDGE_Y + 140) continue;
      const laneX = session.mode === 'triple' ? this._laneX(note.lane) : W / 2;
      let color = cloud ? C.gold : C.accent;
      if (note.cat) color = C.gold;
      else if (note.mine) color = C.danger;
      else if (note.flight && note.refill) color = '#9CE8FF';
      // 连滑组高亮
      const isCurrentPreview = visibleStart === i;
      if (isCurrentPreview) color = C.accent;
      if (note.branchGroup && note.branchPos === 0 && !session.branchChoice[note.branchGroup]) {
        traceArrow(ctx, laneX - 26, y, 'LEFT', 24, color);
        traceArrow(ctx, laneX + 26, y, 'RIGHT', 24, color);
        this._text('任选', laneX, y - 44, C.gold, 20);
      } else {
        traceArrow(ctx, laneX, y, this._expectedDirection(session, note), 28, color);
      }
      if (note.cat) {
        ctx.strokeStyle = C.gold;
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(laneX, y, 40, 0, Math.PI * 2);
        ctx.stroke();
      }
      if (note.mine) {
        ctx.strokeStyle = rgba(C.danger, 0.8);
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(laneX, y, 36, 0, Math.PI * 2);
        ctx.stroke();
      }
    }
  }

  _expectedDirection(session, note) {
    if (!note.branchGroup) return note.direction;
    const br = session.branchMap[note.branchGroup];
    const side = session.branchChoice[br.id] || br.defaultSide;
    const dirs = side === 'left' ? br.leftDirs : br.rightDirs;
    return dirs[note.branchPos] || note.direction;
  }

  _drawCatRunner(app, session, cloud) {
    const ctx = this.ctx;
    const x = session.mode === 'triple' ? this._laneX(session.lane) : 140;
    const y = JUDGE_Y + 70;
    ctx.save();
    ctx.translate(x, y);
    // 极简/镜头状态不影响判定，只影响画面
    const lunge = session.lastJudgment && session.lastJudgment.grade && session.lastJudgment.grade !== 'Miss' ? 8 : 0;
    ctx.fillStyle = C.cat;
    ctx.beginPath();
    ctx.ellipse(-lunge * 0.4, 0, 34, 24, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(26 - lunge, -18, 18, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(16 - lunge, -30);
    ctx.lineTo(20 - lunge, -48);
    ctx.lineTo(30 - lunge, -32);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = C.scarf;
    ctx.fillRect(6 - lunge, -8, 18, 6);
    ctx.fillStyle = C.backpack;
    ctx.fillRect(-40, -12, 14, 20);
    if (session.chart.flightSegments && session.chart.flightSegments.length > 0 && this._inFlight(session)) {
      ctx.fillStyle = 'rgba(255,255,255,0.75)';
      ctx.beginPath();
      ctx.moveTo(-6, -6);
      ctx.lineTo(-38, -34);
      ctx.lineTo(-8, -24);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();
  }

  _inFlight(session) {
    return session.chart.flightSegments.some(
      (s) => session.timeMs >= s.startTimeMs - 200 && session.timeMs <= s.endTimeMs + 200
    );
  }

  _drawPreview(app, session) {
    const ctx = this.ctx;
    const items = session.getPreview();
    const y = 1100;
    this._text('下一拍预览', W / 2, y - 54, C.dim, 20);
    if (!items.length) return;
    const spacing = 150;
    const startX = W / 2 - ((items.length - 1) * spacing) / 2;
    items.forEach((item, idx) => {
      const x = startX + idx * spacing;
      const color = idx === 0 ? C.accent : 'rgba(244,247,255,' + Math.max(0.25, 0.85 - idx * 0.18) + ')';
      ctx.strokeStyle = idx === 0 ? rgba(C.accent, 0.7) : 'rgba(244,247,255,0.2)';
      ctx.lineWidth = 2;
      ctx.strokeRect(x - 54, y - 32, 108, 76);
      if (item.pendingBranch) {
        traceArrow(ctx, x - 22, y, item.choices[0], 20, C.gold);
        traceArrow(ctx, x + 22, y, item.choices[1], 20, C.gold);
        this._text('任选', x, y + 26, C.gold, 18);
      } else {
        traceArrow(ctx, x, y, item.direction, 24, color);
        const laneName = item.lane < 0 ? '左' : item.lane > 0 ? '右' : '中';
        const dirName = { UP: '上', DOWN: '下', LEFT: '左', RIGHT: '右' }[item.direction] || '';
        this._text((session.mode === 'triple' ? laneName + '路·' : '') + dirName, x, y + 26, color, 18);
        if (item.chainDir) {
          this._text(item.chainDir === 'cw' ? '↻' : '↺', x + 36, y - 20, C.gold, 20);
        }
      }
    });
  }

  _drawHud(app, session, song) {
    const ctx = this.ctx;
    ctx.fillStyle = 'rgba(5,8,20,0.55)';
    ctx.fillRect(0, 0, W, 146);
    this._text(song.title + ' · ' + (session.difficulty === 'normal' ? '普通' : '困难') + ' · ' + this._modeName(session.mode), 28, 48, C.white, 26, 'left');
    this._text('得分 ' + session.score, W - 28, 48, C.gold, 28, 'right');
    this._text('连击 ' + session.combo + ' / 最大 ' + session.maxCombo, 28, 96, C.dim, 22, 'left');
    // 星光条
    const starX = W / 2 - 110;
    const starY = 96;
    ctx.strokeStyle = rgba(C.accent, 0.6);
    ctx.lineWidth = 2;
    ctx.strokeRect(starX, starY - 9, 220, 18);
    const pct = Math.min(1, session.stars / CONFIG.STAR.MAX);
    ctx.fillStyle = C.accent;
    ctx.fillRect(starX + 2, starY - 7, 216 * pct, 14);
    const resonance = session.isResonanceActiveAt(session.timeMs);
    this._text(resonance ? '星光共鸣 ×2' : '星光 ' + session.stars + '/100', W - 28, 96, resonance ? C.gold : C.dim, 22, 'right');
    if (app.autoDemo || session.demo) {
      this._text('自动演示', W / 2, 132, C.gold, 20);
    }
  }

  _modeName(mode) {
    return { single: '经典单轨', triple: '三轨公路', boss: 'Boss 战', 'rescue-full': '夜航救援·整曲', 'rescue-single': '夜航救援·单站' }[mode] || mode;
  }

  _drawModeHud(app, session) {
    const ctx = this.ctx;
    if (session.mode === 'boss' && session.boss) {
      const b = session.boss;
      ctx.fillStyle = 'rgba(5,8,20,0.6)';
      ctx.fillRect(24, 156, W - 48, 110);
      this._text('Boss 阶段 ' + (b.phase + 1) + (b.defeated ? ' · 已击败' : '') + '　反击 ' + b.counters, 44, 182, C.white, 22, 'left');
      // Boss 血条
      ctx.fillStyle = 'rgba(255,77,109,0.25)';
      ctx.fillRect(44, 202, W - 88, 16);
      ctx.fillStyle = C.danger;
      ctx.fillRect(44, 202, (W - 88) * Math.max(0, b.hp / b.maxHP), 16);
      this._text('HP ' + b.hp + '/' + b.maxHP, W - 44, 182, C.danger, 20, 'right');
      this._text('护盾 ' + b.shield + '　能量 ' + b.energy + '/' + (CONFIG.BOSS.ENERGY_MAX - (b.selectedSkills.indexOf('counterSpeed') >= 0 ? 1 : 0)), 44, 244, C.accent, 22, 'left');
      const skillNames = b.selectedSkills.map((id) => {
        const s = CONFIG.SKILLS.find((x) => x.id === id);
        return s ? s.name : id;
      });
      if (skillNames.length) this._text('技能：' + skillNames.join('、'), W - 44, 244, C.gold, 18, 'right');
    }
    if (session.rescue) {
      const r = session.rescue;
      const res = session.getModeResult();
      ctx.fillStyle = 'rgba(5,8,20,0.6)';
      ctx.fillRect(24, 156, W - 48, 84);
      this._text('接猫 ' + res.caught + ' · 送达 ' + res.delivered + ' · 待送 ' + res.pending, 44, 186, C.gold, 22, 'left');
      this._text('护盾 ' + r.shield + ' · 牵引 ' + r.traction + '/' + r.tractionMax + ' · 磁爪 ' + r.claws + ' · 护送 ' + r.escortProgress + '/' + r.escortThreshold, 44, 220, C.accent, 21, 'left');
      const flight = this._inFlight(session);
      this._text(flight ? '飞行段' : '护送落地', W - 44, 186, flight ? C.gold : C.accent, 22, 'right');
    }
  }

  _drawJudgmentFeedback(app, session) {
    if (!session.judgmentFeed || session.judgmentFeed.length === 0) return;
    const latest = session.judgmentFeed[session.judgmentFeed.length - 1];
    const note = session.notes[latest.noteIndex];
    if (!note) return;
    const elapsed = session.timeMs - note.time;
    if (elapsed < -50 || elapsed > 420) return;
    const ctx = this.ctx;
    const alpha = Math.max(0, 1 - Math.max(0, elapsed) / 420);
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.fillStyle = GRADE_TEXT_COLORS[latest.grade] || C.white;
    ctx.font = 'bold 34px sans-serif';
    ctx.fillText(latest.grade, W / 2, JUDGE_Y - 70);
    if (latest.deviationMs !== null && latest.deviationMs !== undefined) {
      ctx.font = '20px sans-serif';
      ctx.fillStyle = C.dim;
      ctx.fillText((latest.deviationMs >= 0 ? '+' : '') + Math.round(latest.deviationMs) + ' ms', W / 2, JUDGE_Y - 36);
    }
    ctx.restore();
  }

  // ---------- 结算 ----------
  _drawResult(app) {
    const ctx = this.ctx;
    this._bg(app, false);
    const r = app.result;
    if (!r) {
      this._title('结算', 110, 46);
      return;
    }
    const title = r.demo ? '自动演示' : r.finishReason === 'shieldDepleted' ? '护盾耗尽' : '挑战结束';
    this._title(title, 100, 48);
    this._text(SONGS[r.songId].title + ' · ' + (r.difficulty === 'normal' ? '普通' : '困难') + ' · ' + this._modeName(r.mode), W / 2, 158, C.dim, 24);
    this._text(String(r.score), W / 2, 250, C.gold, 76);
    this._text('得分', W / 2, 310, C.dim, 22);
    this._text('Perfect+ ' + r.counts['Perfect+'] + '　Perfect ' + r.counts.Perfect + '　Great ' + r.counts.Great + '　Good ' + r.counts.Good + '　Miss ' + r.counts.Miss, W / 2, 370, C.white, 22);
    this._text('最大连击 ' + r.maxCombo + '　谱面音符 ' + r.totalNotes, W / 2, 415, C.dim, 22);
    const items = r.items;
    const itemTotal = items.UP + items.DOWN + items.LEFT + items.RIGHT;
    this._text('收集物品 ×' + itemTotal + '（上 ' + items.UP + ' / 下 ' + items.DOWN + ' / 左 ' + items.LEFT + ' / 右 ' + items.RIGHT + '）', W / 2, 470, C.accent, 22);
    if (r.deviation && r.deviation.count > 0) {
      this._text('平均偏差 ' + r.deviation.meanMs.toFixed(1) + ' ms　平均绝对偏差 ' + r.deviation.meanAbsMs.toFixed(1) + ' ms', W / 2, 520, C.dim, 22);
    }
    let y = 580;
    if (r.modeResult && r.mode === 'boss') {
      const b = r.modeResult;
      this._text('Boss 剩余生命 ' + b.bossHP + '/' + b.bossMaxHP + ' · 护盾 ' + b.shield + ' · 阶段 ' + b.phase + ' · 反击 ' + b.counters, W / 2, y, C.white, 22);
      y += 44;
      this._text(b.defeated ? 'Boss 已击败，碎片被背包吸收' : 'Boss 未被击败', W / 2, y, b.defeated ? C.gold : C.dim, 22);
      y += 44;
    }
    if (r.rescue) {
      const res = r.rescue;
      this._text('接猫 ' + res.caught + ' · 送达 ' + res.delivered + ' · 待送 ' + res.pending + ' · 丢失 ' + res.lost, W / 2, y, C.gold, 24);
      y += 44;
      this._text('护盾 ' + res.shield + ' · 牵引 ' + res.traction + ' · 磁爪 ' + res.claws, W / 2, y, C.accent, 22);
      y += 44;
    }
    if (r.mode === 'triple') {
      this._text('路线奖励：左侧 ' + r.routeRewards.left + ' · 右侧 ' + r.routeRewards.right + ' · 三路 ' + r.routeRewards.three, W / 2, y, C.accent, 22);
      y += 44;
    }
    if (r.resonanceTriggers > 0) {
      this._text('星光共鸣触发 ' + r.resonanceTriggers + ' 次', W / 2, y, C.gold, 22);
      y += 44;
    }
    if (r.demo) {
      this._text('自动演示不写入成绩、物品、图鉴与学习值', W / 2, y, C.gold, 22);
      y += 40;
    }
    if (app.saveFailed) {
      this._text('存储失败：本次记录未保存，旧记录未被清零', W / 2, y, C.danger, 22);
    }
    const ev = app.resultEvaluation;
    if (ev && r.demo === false) {
      const parts = [];
      if (ev.normal.reason === 'updated') parts.push('普通校准 ' + (ev.normal.deltaMs >= 0 ? '+' : '') + ev.normal.deltaMs + ' ms');
      if (ev.chain.reason === 'updated') parts.push('连滑校准 ' + (ev.chain.deltaMs >= 0 ? '+' : '') + ev.chain.deltaMs + ' ms');
      if (parts.length) this._text('局后学习：' + parts.join('，') + '（下局生效）', W / 2, 930, C.accent, 21);
    }
  }

  // ---------- 通用按钮 ----------
  _drawButtons(app) {
    const ctx = this.ctx;
    const buttons = app.getButtons();
    buttons.forEach((b) => {
      if (b.kind === 'cat') return;
      if (b.kind === 'primary' || b.kind === 'normal' || b.kind === 'small') {
        ctx.fillStyle = b.kind === 'primary' ? rgba(C.accent, 0.28) : 'rgba(255,255,255,0.1)';
        ctx.fillRect(b.x, b.y, b.w, b.h);
        ctx.strokeStyle = b.kind === 'primary' ? C.accent : 'rgba(255,255,255,0.3)';
        ctx.lineWidth = 3;
        ctx.strokeRect(b.x + 2, b.y + 2, b.w - 4, b.h - 4);
        this._text(b.label, b.x + b.w / 2, b.y + b.h / 2, C.white, b.kind === 'small' ? 26 : 32);
      } else if (b.kind === 'choice') {
        let selected = false;
        if (b.id.indexOf('diff_') === 0) selected = app.settingsDraft.difficulty === b.id.slice(5);
        else if (b.id.indexOf('mode_') === 0) selected = app.settingsDraft.mode === b.id.slice(5);
        else if (b.id === 'rescue_full') selected = app.settingsDraft.rescueEntry === 'full';
        else if (b.id === 'rescue_single') selected = app.settingsDraft.rescueEntry === 'single';
        ctx.fillStyle = selected ? rgba(C.accent, 0.26) : 'rgba(255,255,255,0.08)';
        ctx.fillRect(b.x, b.y, b.w, b.h);
        ctx.strokeStyle = selected ? C.accent : 'rgba(255,255,255,0.25)';
        ctx.lineWidth = selected ? 4 : 2;
        ctx.strokeRect(b.x + 2, b.y + 2, b.w - 4, b.h - 4);
        this._text(b.label, b.x + b.w / 2, b.y + b.h / 2, selected ? C.white : C.dim, 28);
      } else if (b.kind === 'toggle') {
        const on = !!app.sync.settings[b.key];
        ctx.fillStyle = on ? rgba(C.accent, 0.18) : 'rgba(255,255,255,0.06)';
        ctx.fillRect(b.x, b.y, b.w, b.h);
        ctx.strokeStyle = on ? C.accent : 'rgba(255,255,255,0.2)';
        ctx.lineWidth = 2;
        ctx.strokeRect(b.x + 2, b.y + 2, b.w - 4, b.h - 4);
        this._text(b.label, b.x + 26, b.y + b.h / 2, C.white, 28, 'left');
        this._text(on ? '开' : '关', b.x + b.w - 26, b.y + b.h / 2, on ? C.accent : C.dim, 28, 'right');
      } else if (b.kind === 'skill') {
        ctx.fillStyle = rgba(C.accent, 0.16);
        ctx.fillRect(b.x, b.y, b.w, b.h);
        ctx.strokeStyle = C.accent;
        ctx.lineWidth = 3;
        ctx.strokeRect(b.x + 2, b.y + 2, b.w - 4, b.h - 4);
        this._text(b.label, b.x + b.w / 2, b.y + 48, C.white, 32);
        this._text(b.desc, b.x + b.w / 2, b.y + 104, C.dim, 24);
      } else if (b.kind === 'partner') {
        const partner = CONFIG.PARTNERS.find((p) => p.id === b.partnerId);
        const unlocked = app.sync.partnersUnlocked.indexOf(b.partnerId) >= 0;
        const selected = app.sync.selectedPartner === b.partnerId;
        ctx.fillStyle = selected ? rgba(C.accent, 0.22) : unlocked ? 'rgba(255,255,255,0.08)' : 'rgba(255,255,255,0.03)';
        ctx.fillRect(b.x, b.y, b.w, b.h);
        ctx.strokeStyle = selected ? C.accent : unlocked ? 'rgba(255,255,255,0.3)' : 'rgba(255,255,255,0.12)';
        ctx.lineWidth = selected ? 4 : 2;
        ctx.strokeRect(b.x + 2, b.y + 2, b.w - 4, b.h - 4);
        this._text(partner.name, b.x + 24, b.y + b.h / 2, unlocked ? C.white : C.dim, 26, 'left');
        this._text(partner.effect, b.x + 160, b.y + b.h / 2, unlocked ? C.accent : C.dim, 22, 'left');
        this._text(selected ? '已携带' : unlocked ? '解锁' : '送达 ' + partner.unlockDelivered + ' 只解锁', b.x + b.w - 20, b.y + b.h / 2, selected ? C.gold : C.dim, 20, 'right');
      }
    });
    if (app.screen === 'shelter') {
      this._text('已携带：' + (app.sync.selectedPartner ? (CONFIG.PARTNERS.find((p) => p.id === app.sync.selectedPartner) || {}).name : '无'), W / 2, 390, C.gold, 22);
    }
  }

  _drawNotice(app) {
    if (!app.notice) return;
    const ctx = this.ctx;
    ctx.fillStyle = 'rgba(5,8,20,0.88)';
    ctx.fillRect(60, 1180, W - 120, 64);
    ctx.strokeStyle = rgba(C.gold, 0.7);
    ctx.lineWidth = 2;
    ctx.strokeRect(62, 1182, W - 124, 60);
    this._text(app.notice, W / 2, 1212, C.gold, 24);
  }
}

module.exports = { Renderer, traceArrow, rgba };

  };
  __modules["src/game/audio.js"] = function (module, exports, require) {
'use strict';

const { CONFIG } = require('../config');

const SFX_FILES = {
  perfect: 'audio/sfx_perfect.wav',
  great: 'audio/sfx_great.wav',
  good: 'audio/sfx_good.wav',
  miss: 'audio/sfx_miss.wav',
  counter: 'audio/sfx_counter.wav',
  charge: 'audio/sfx_charge.wav',
  roar: 'audio/sfx_roar.wav'
};

const SFX_TONES = {
  perfect: [1320, 0.07],
  great: [990, 0.08],
  good: [660, 0.09],
  miss: [180, 0.12],
  counter: [760, 0.16],
  charge: [420, 0.18],
  roar: [120, 0.18]
};

/**
 * 音频/振动服务：
 * - web：HTMLAudioElement 播放音乐 + WebAudio 振荡器音效；
 * - wechat：wx.createInnerAudioContext + 包内 WAV 音效；
 * - 无音频环境（Node 测试）下降级为空实现。
 */
class AudioService {
  constructor(options) {
    const opts = options || {};
    this.mode = opts.mode || 'auto';
    this.wxApi = opts.wxApi || null;
    this.settings = opts.settings || Object.assign({}, CONFIG.SETTINGS_DEFAULTS);
    this.audioEl = null;
    this.wxMusic = null;
    this.currentSongId = null;
    this.loaded = false;
    this.playingFlag = false;
    this.fallbackStartMs = 0;
    this.fallbackElapsedMs = 0;
    this.sfxContexts = {};
    this.webAudioCtx = null;
    this.lastVibrateAt = -Infinity;
    this.onError = opts.onError || null;
    this.destroyed = false;
    if (this.mode === 'auto') {
      if (this.wxApi && typeof this.wxApi.createInnerAudioContext === 'function') this.mode = 'wechat';
      else if (typeof Audio !== 'undefined') this.mode = 'web';
      else this.mode = 'none';
    }
  }

  updateSettings(settings) {
    this.settings = settings;
    if (!settings.bgm && this.playingFlag) {
      this.pause();
    }
  }

  loadTrack(song) {
    this.stop();
    this.currentSongId = song.id;
    this.loaded = false;
    const self = this;
    if (this.mode === 'web' && typeof Audio !== 'undefined') {
      return new Promise((resolve, reject) => {
        let settled = false;
        const el = new Audio();
        el.preload = 'auto';
        el.src = song.audio;
        this.audioEl = el;
        const ok = () => {
          if (settled) return;
          settled = true;
          self.loaded = true;
          resolve();
        };
        const fail = () => {
          if (settled) return;
          settled = true;
          self.loaded = false;
          reject(new Error('audio_load_failed'));
        };
        el.addEventListener('canplaythrough', ok);
        el.addEventListener('loadeddata', ok);
        el.addEventListener('error', fail);
        try {
          el.load();
        } catch (err) {
          fail();
          return;
        }
        // 某些浏览器对本地 WAV 不触发 canplaythrough，稍后兜底
        setTimeout(() => {
          if (!settled && el.readyState >= 2) ok();
        }, 600);
      });
    }
    if (this.mode === 'wechat' && this.wxApi) {
      return new Promise((resolve, reject) => {
        let settled = false;
        try {
          const ctx = this.wxApi.createInnerAudioContext();
          ctx.src = song.audio;
          ctx.autoplay = false;
          ctx.loop = false;
          this.wxMusic = ctx;
          const ok = () => {
            if (settled) return;
            settled = true;
            self.loaded = true;
            resolve();
          };
          const fail = () => {
            if (settled) return;
            settled = true;
            self.loaded = false;
            if (typeof self.onError === 'function') self.onError('audio_load_failed');
            reject(new Error('audio_load_failed'));
          };
          if (typeof ctx.onCanplay === 'function') ctx.onCanplay(ok);
          if (typeof ctx.onError === 'function') ctx.onError(fail);
          setTimeout(() => {
            if (!settled) ok();
          }, 900);
        } catch (err) {
          reject(new Error('audio_load_failed'));
        }
      });
    }
    this.loaded = true;
    this.fallbackStartMs = Date.now();
    this.fallbackElapsedMs = 0;
    return Promise.resolve();
  }

  play() {
    if (this.settings && this.settings.bgm === false) return;
    if (!this.loaded) return;
    this.playingFlag = true;
    if (this.mode === 'web' && this.audioEl) {
      try {
        const p = this.audioEl.play();
        if (p && typeof p.catch === 'function') p.catch(() => {});
      } catch (err) {
        // 忽略自动播放被拦截
      }
      return;
    }
    if (this.mode === 'wechat' && this.wxMusic) {
      try {
        this.wxMusic.play();
      } catch (err) {
        // 忽略
      }
      this.fallbackStartMs = Date.now();
      return;
    }
    this.fallbackStartMs = Date.now();
  }

  pause() {
    if (this.playingFlag) {
      this.fallbackElapsedMs = this.getTimeMs();
    }
    this.playingFlag = false;
    if (this.mode === 'web' && this.audioEl) {
      try {
        this.audioEl.pause();
      } catch (err) {
        // 忽略
      }
    } else if (this.mode === 'wechat' && this.wxMusic) {
      try {
        this.wxMusic.pause();
      } catch (err) {
        // 忽略
      }
    }
  }

  seek(ms) {
    const seconds = Math.max(0, ms) / 1000;
    if (this.mode === 'web' && this.audioEl) {
      try {
        this.audioEl.currentTime = seconds;
      } catch (err) {
        // 忽略
      }
    } else if (this.mode === 'wechat' && this.wxMusic) {
      try {
        this.wxMusic.seek(seconds);
      } catch (err) {
        // 忽略
      }
    }
    this.fallbackElapsedMs = Math.max(0, ms);
    this.fallbackStartMs = Date.now();
  }

  stop() {
    this.pause();
    this.seek(0);
    if (this.mode === 'web' && this.audioEl) {
      try {
        this.audioEl.src = '';
      } catch (err) {
        // 忽略
      }
      this.audioEl = null;
    } else if (this.mode === 'wechat' && this.wxMusic) {
      try {
        if (typeof this.wxMusic.destroy === 'function') this.wxMusic.destroy();
      } catch (err) {
        // 忽略
      }
      this.wxMusic = null;
    }
    this.playingFlag = false;
    this.loaded = false;
  }

  getTimeMs() {
    if (this.mode === 'web' && this.audioEl && typeof this.audioEl.currentTime === 'number') {
      return Math.max(0, this.audioEl.currentTime * 1000);
    }
    if (this.mode === 'wechat' && this.wxMusic && typeof this.wxMusic.currentTime === 'number') {
      return Math.max(0, this.wxMusic.currentTime * 1000);
    }
    if (this.playingFlag) {
      return this.fallbackElapsedMs + (Date.now() - this.fallbackStartMs);
    }
    return this.fallbackElapsedMs;
  }

  isPlaying() {
    return this.playingFlag;
  }

  playSfx(name) {
    if (!this.settings || this.settings.sfx === false) return false;
    if (this.mode === 'web') {
      if (typeof AudioContext !== 'undefined' || typeof webkitAudioContext !== 'undefined') {
        try {
          const Ctor = typeof AudioContext !== 'undefined' ? AudioContext : webkitAudioContext;
          if (!this.webAudioCtx) this.webAudioCtx = new Ctor();
          const ctx = this.webAudioCtx;
          const tone = SFX_TONES[name] || [660, 0.08];
          const osc = ctx.createOscillator();
          const gain = ctx.createGain();
          const now = ctx.currentTime;
          osc.type = name === 'roar' || name === 'miss' ? 'sawtooth' : 'sine';
          osc.frequency.setValueAtTime(tone[0], now);
          gain.gain.setValueAtTime(0.12, now);
          gain.gain.exponentialRampToValueAtTime(0.001, now + tone[1]);
          osc.connect(gain);
          gain.connect(ctx.destination);
          osc.start(now);
          osc.stop(now + tone[1]);
          return true;
        } catch (err) {
          // fallthrough
        }
      }
      if (typeof Audio !== 'undefined' && SFX_FILES[name]) {
        try {
          const a = new Audio(SFX_FILES[name]);
          const p = a.play();
          if (p && typeof p.catch === 'function') p.catch(() => {});
          return true;
        } catch (err) {
          return false;
        }
      }
      return false;
    }
    if (this.mode === 'wechat' && this.wxApi) {
      try {
        const file = SFX_FILES[name];
        if (!file) return false;
        let ctx = this.sfxContexts[name];
        if (!ctx) {
          ctx = this.wxApi.createInnerAudioContext();
          ctx.src = file;
          this.sfxContexts[name] = ctx;
        }
        if (typeof ctx.seek === 'function') ctx.seek(0);
        ctx.play();
        return true;
      } catch (err) {
        return false;
      }
    }
    return false;
  }

  /**
   * 振动：独立开关 + 连续普通命中冷却（400ms，密集时 780ms）。
   */
  vibrate(strength, combo) {
    if (!this.settings || this.settings.vibration === false) return false;
    const now = Date.now();
    const cooldown = (combo || 0) >= 8
      ? CONFIG.FEEDBACK.VIBRATION_DENSE_COOLDOWN_MS
      : CONFIG.FEEDBACK.VIBRATION_COOLDOWN_MS;
    if (now - this.lastVibrateAt < cooldown) return false;
    this.lastVibrateAt = now;
    const type = strength === 'strong' ? 'heavy' : 'light';
    if (this.mode === 'wechat' && this.wxApi && typeof this.wxApi.vibrateShort === 'function') {
      try {
        this.wxApi.vibrateShort({ type });
      } catch (err) {
        // 设备不支持时继续游戏
      }
      return true;
    }
    if (this.mode === 'web' && typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
      try {
        navigator.vibrate(strength === 'strong' ? [30] : [10]);
      } catch (err) {
        // 忽略
      }
      return true;
    }
    return false;
  }

  destroy() {
    this.stop();
    if (this.webAudioCtx) {
      try {
        this.webAudioCtx.close();
      } catch (err) {
        // 忽略
      }
      this.webAudioCtx = null;
    }
    this.destroyed = true;
  }
}

module.exports = { AudioService, SFX_FILES };

  };
  __modules["src/platform/web.js"] = function (module, exports, require) {
'use strict';

const { CONFIG } = require('../config');
const { CloudNightApp } = require('../game/app');
const { Renderer } = require('../game/renderer');
const { AudioService } = require('../game/audio');

function bootWeb() {
  const canvas = document.getElementById('game');
  if (!canvas) return null;
  const ctx = canvas.getContext('2d');
  const dpr = Math.min(3, (typeof window !== 'undefined' && window.devicePixelRatio) || 1);
  canvas.width = CONFIG.LOGICAL_WIDTH * dpr;
  canvas.height = CONFIG.LOGICAL_HEIGHT * dpr;

  const storage = {
    getSync(key) {
      try {
        return window.localStorage.getItem(key);
      } catch (err) {
        return null;
      }
    },
    setSync(key, value) {
      // 写入失败时向上抛出，供存档模块报告“未保存”
      window.localStorage.setItem(key, JSON.stringify(value));
    }
  };

  const renderer = new Renderer(ctx, CONFIG);
  const audio = new AudioService({ mode: 'web', settings: CONFIG.SETTINGS_DEFAULTS });
  const app = new CloudNightApp({ storage, audio, renderer });
  window.CN_APP = app;

  function logicalPoint(clientX, clientY) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((clientX - rect.left) / rect.width) * CONFIG.LOGICAL_WIDTH,
      y: ((clientY - rect.top) / rect.height) * CONFIG.LOGICAL_HEIGHT
    };
  }

  let activePointer = null;
  canvas.addEventListener('pointerdown', (e) => {
    if (activePointer !== null) return; // 第二触点忽略
    activePointer = e.pointerId;
    try {
      canvas.setPointerCapture(e.pointerId);
    } catch (err) {
      // 忽略
    }
    const p = logicalPoint(e.clientX, e.clientY);
    const source = e.pointerType === 'mouse' ? 'mouse' : 'touch';
    app.handlePointerDown(e.pointerId, p.x, p.y, source);
  });
  canvas.addEventListener('pointermove', (e) => {
    if (e.pointerId !== activePointer && app.screen === 'play') return;
    const p = logicalPoint(e.clientX, e.clientY);
    app.handlePointerMove(e.pointerId, p.x, p.y);
  });
  const releasePointer = (e) => {
    if (e.pointerId !== activePointer && app.screen === 'play') return;
    const p = logicalPoint(e.clientX, e.clientY);
    app.handlePointerUp(e.pointerId, p.x, p.y);
    if (activePointer === e.pointerId) activePointer = null;
  };
  canvas.addEventListener('pointerup', releasePointer);
  canvas.addEventListener('pointercancel', (e) => {
    if (e.pointerId === activePointer) activePointer = null;
    app.handlePointerCancel(e.pointerId);
  });
  canvas.addEventListener('contextmenu', (e) => e.preventDefault());

  window.addEventListener('keydown', (e) => {
    const handled = app.handleKeyDown(e.code);
    if (handled || (app.screen === 'play' && e.code.indexOf('Arrow') === 0)) {
      e.preventDefault();
    }
  });
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) app.onHide();
    else app.onShow();
  });
  window.addEventListener('blur', () => {
    // 失去焦点按中止处理（自动演示也终止，不结算）
    app.onHide();
  });

  let last = performance.now();
  function frame(now) {
    let dt = now - last;
    last = now;
    if (dt < 0) dt = 0;
    if (dt > 100) dt = 100;
    app.update(dt);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    app.render();
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
  return app;
}

if (typeof window !== 'undefined') {
  window.CNV_BOOTSTRAP = { bootWeb };
}

module.exports = { bootWeb };

  };
  function resolveId(fromId, request) {
    if (request.charAt(0) !== ".") throw new Error("Unsupported require: " + request);
    var parts = fromId.split("/");
    parts.pop();
    var reqParts = request.split("/");
    for (var i = 0; i < reqParts.length; i++) {
      var seg = reqParts[i];
      if (seg === "." || seg === "") continue;
      if (seg === "..") parts.pop();
      else parts.push(seg);
    }
    var id = parts.join("/");
    if (!__modules[id]) id = id + ".js";
    return id;
  }
  function __require(fromId, request) {
    var id = resolveId(fromId, request);
    if (!__modules[id]) throw new Error("Module not found: " + id + " from " + fromId);
    if (__cache[id]) return __cache[id].exports;
    var module = { exports: {} };
    __cache[id] = module;
    __modules[id](module, module.exports, function (req) { return __require(id, req); });
    return module.exports;
  }
  __require("", "./src/platform/web.js");
})();