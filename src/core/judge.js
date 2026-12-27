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
