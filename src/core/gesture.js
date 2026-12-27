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
