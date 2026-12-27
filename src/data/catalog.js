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
