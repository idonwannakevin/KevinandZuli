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
