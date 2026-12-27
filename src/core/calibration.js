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
