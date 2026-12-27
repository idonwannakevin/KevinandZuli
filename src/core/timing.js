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
