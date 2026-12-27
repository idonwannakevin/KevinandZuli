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
