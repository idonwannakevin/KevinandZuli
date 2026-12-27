'use strict';

const assert = require('assert');
const { CONFIG } = require('../src/config');
const catalog = require('../src/data/catalog');
const { getWindows, gradeForDeviation, scoreForGrade } = require('../src/core/judge');
const { GestureRecognizer } = require('../src/core/gesture');
const { resolveNoteDirection, branchesToMap, buildPreview, applyLane } = require('../src/core/rails');
const { AudioClock } = require('../src/core/timing');
const cal = require('../src/core/calibration');
const save = require('../src/core/save');
const { GameSession } = require('../src/core/session');

let passed = 0;
let failed = 0;
const failures = [];

function test(name, fn) {
  try {
    fn();
    passed += 1;
    console.log('PASS  ' + name);
  } catch (err) {
    failed += 1;
    failures.push(name);
    console.error('FAIL  ' + name);
    console.error('      ' + (err && err.stack ? err.stack.split('\n').slice(0, 4).join('\n      ') : err));
  }
}

function approx(a, b, eps, msg) {
  const t = eps === undefined ? 1e-6 : eps;
  assert.ok(Math.abs(a - b) <= t, (msg || 'approx') + ': expected ' + b + ', got ' + a);
}

function expectedDefaultDirection(session, note) {
  const resolved = resolveNoteDirection(note, session.branchMap, session.branchChoice || {});
  if (resolved.pending) {
    const branch = session.branchMap[note.branchGroup];
    return branch.defaultSide === 'left' ? branch.leftDirs[0] : branch.rightDirs[0];
  }
  return resolved.direction;
}

function makeSession(overrides) {
  return new GameSession(Object.assign({ songId: 'insomnia', difficulty: 'normal', mode: 'single', seed: 7 }, overrides));
}

function hitNoteAt(session, note, offsetMs, source) {
  const dir = expectedDefaultDirection(session, note);
  return session.inputDirection(dir, note.time + (offsetMs || 0), source || 'keyboard');
}

function advanceTo(session, timeMs) {
  if (timeMs > session.timeMs) session.advance(timeMs - session.timeMs);
}

// ---------- 曲目与谱面 ----------
test('F02：三首曲目与六份谱面音符数、BPM、时长与窗口表一致', () => {
  const expected = {
    insomnia: { normal: 316, hard: 390, bpm: 125.4, durationMs: 207000 },
    neon: { normal: 89, hard: 144, bpm: 128, durationMs: 62000 },
    sunny: { normal: 74, hard: 136, bpm: 110, durationMs: 63000 }
  };
  const windowTable = {
    'insomnia|normal': [35, 80, 130, 165],
    'insomnia|hard': [35, 80, 100, 115],
    'neon|normal': [35, 80, 130, 180],
    'neon|hard': [35, 80, 100, 115],
    'sunny|normal': [35, 80, 130, 180],
    'sunny|hard': [35, 80, 105, 130]
  };
  catalog.SONG_IDS.forEach((songId) => {
    const song = catalog.SONGS[songId];
    assert.strictEqual(song.bpm, expected[songId].bpm);
    assert.strictEqual(song.durationMs, expected[songId].durationMs);
    catalog.DIFFICULTIES.forEach((difficulty) => {
      const chart = catalog.getChart(songId, difficulty, 'single');
      assert.strictEqual(chart.notes.length, expected[songId][difficulty]);
      assert.deepStrictEqual(chart.windowsMs, windowTable[songId + '|' + difficulty]);
      assert.deepStrictEqual(getWindows(songId, difficulty), windowTable[songId + '|' + difficulty]);
      assert.ok(chart.branches.length >= 2, songId + '/' + difficulty + ' 至少应有两个分岔');
      let prev = -1;
      chart.notes.forEach((n) => {
        assert.ok(n.time > prev);
        prev = n.time;
        assert.ok(catalog.DIRECTIONS.indexOf(n.direction) >= 0);
        assert.ok(n.lane >= -1 && n.lane <= 1);
      });
      // 相邻不同向，保证单指连续转向可逐拍触发
      for (let i = 1; i < chart.notes.length; i += 1) {
        assert.notStrictEqual(chart.notes[i].direction, chart.notes[i - 1].direction, songId + '/' + difficulty + ' 同向相邻 ' + i);
      }
      // 连滑分组跨两组以上
      const groups = new Set(chart.notes.filter((n) => n.chain).map((n) => n.chainGroup));
      assert.ok(groups.size >= 2);
      assert.strictEqual(chart.audio, song.audio);
      assert.ok(Array.isArray(chart.drops) && chart.drops.length === chart.dropLengths.length);
    });
  });
});

test('F03/§7.1：谱面校验拒绝非法字段、乱序时间、非法方向与非法窗口', () => {
  assert.strictEqual(catalog.validateChart(catalog.getChart('sunny', 'normal', 'single')), true);
  assert.throws(() => catalog.validateChart({ audio: 'a', bpm: 120, origin: 0, durationMs: 1000, previewMs: 500, windowsMs: [35, 80, 130], notes: [] }));
  assert.throws(() => catalog.validateChart({ audio: 'a', bpm: 120, origin: 0, durationMs: 1000, previewMs: 500, windowsMs: [35, 35, 80, 100], notes: [] }));
  assert.throws(() => catalog.validateChart({
    audio: 'a', bpm: 120, origin: 0, durationMs: 1000, previewMs: 500, windowsMs: [35, 80, 100, 130],
    notes: [{ time: 100, direction: 'UP' }, { time: 100, direction: 'DOWN' }]
  }));
  assert.throws(() => catalog.validateChart({
    audio: 'a', bpm: 120, origin: 0, durationMs: 1000, previewMs: 500, windowsMs: [35, 80, 100, 130],
    notes: [{ time: 100, direction: 'DIAGONAL' }]
  }));
  assert.throws(() => catalog.getChart('neon', 'normal', 'rescue-full'));
});

// ---------- F05 判定与计分 ----------
test('F05/T03：Insomnia 困难偏差边界映射与窗口上限包含关系', () => {
  const w = getWindows('insomnia', 'hard');
  const cases = [
    [-35, 'Perfect+'], [35, 'Perfect+'],
    [-36, 'Perfect'], [36, 'Perfect'], [80, 'Perfect'],
    [-81, 'Great'], [81, 'Great'], [100, 'Great'],
    [-101, 'Good'], [101, 'Good'], [115, 'Good'],
    [-116, null], [116, null]
  ];
  cases.forEach(([dev, grade]) => {
    assert.strictEqual(gradeForDeviation(dev, w), grade, 'dev=' + dev);
  });
  const table = {
    'insomnia|normal': [35, 80, 130, 165],
    'neon|normal': [35, 80, 130, 180],
    'sunny|normal': [35, 80, 130, 180],
    'sunny|hard': [35, 80, 105, 130]
  };
  Object.keys(table).forEach((key) => {
    const [songId, difficulty] = key.split('|');
    const windows = getWindows(songId, difficulty);
    assert.strictEqual(gradeForDeviation(windows[0], windows), 'Perfect+');
    assert.strictEqual(gradeForDeviation(windows[0] + 1, windows), 'Perfect');
    assert.strictEqual(gradeForDeviation(windows[1] + 1, windows), 'Great');
    assert.strictEqual(gradeForDeviation(windows[2] + 1, windows), 'Good');
    assert.strictEqual(gradeForDeviation(windows[3] + 1, windows), null);
  });
});

test('F05/§9.1：基础分 3200；星光表值合计 35（C-01 冲突按 F05 表实现）', () => {
  const grades = ['Perfect+', 'Perfect', 'Great', 'Good'];
  const totalScore = grades.reduce((sum, g) => sum + scoreForGrade(g).score, 0);
  const totalStar = grades.reduce((sum, g) => sum + scoreForGrade(g).star, 0);
  assert.strictEqual(totalScore, 3200);
  assert.strictEqual(totalStar, 35);
  assert.notStrictEqual(totalStar, 33);
});

test('F05：输入命中一次、重复输入不重复加分、窗口结束记一次 Miss', () => {
  const s = makeSession();
  const n0 = s.notes[0];
  const dir = expectedDefaultDirection(s, n0);
  const rec = s.inputDirection(dir, n0.time, 'keyboard');
  assert.ok(rec);
  assert.strictEqual(rec.grade, 'Perfect+');
  assert.strictEqual(s.score, 1000);
  assert.strictEqual(s.judgedCount, 1);
  // 重复触发同一音符不得再加分
  assert.strictEqual(s.inputDirection(dir, n0.time, 'keyboard'), null);
  assert.strictEqual(s.score, 1000);
  assert.strictEqual(s.judgedCount, 1);

  const s2 = makeSession();
  const first = s2.notes[0];
  advanceTo(s2, first.time + s2.windows[3] + 1);
  assert.strictEqual(s2.counts.Miss, 1);
  assert.strictEqual(s2.judgedCount, 1);
  assert.strictEqual(s2.score, 0);
  const judgedAfter = s2.judgedCount;
  s2.advance(10);
  assert.strictEqual(s2.judgedCount, judgedAfter);
  assert.strictEqual(s2.counts.Miss, 1);
});

test('F05/T06：同拍先错向后纠正只计一次，且纠错样本不参与自动校准', () => {
  const s = makeSession();
  const n0 = s.notes[0];
  const expected = expectedDefaultDirection(s, n0);
  const branchChoices = n0.branchGroup && n0.branchPos === 0
    ? [s.branchMap[n0.branchGroup].leftDirs[0], s.branchMap[n0.branchGroup].rightDirs[0]]
    : [expected];
  const wrong = ['UP', 'DOWN', 'LEFT', 'RIGHT'].find((d) => branchChoices.indexOf(d) < 0);
  assert.ok(wrong);
  const bad = s.inputDirection(wrong, n0.time, 'touch');
  assert.strictEqual(bad, null);
  assert.strictEqual(n0.judged, false);
  assert.strictEqual(n0.wrongInputSeen, true);
  const good = s.inputDirection(expected, n0.time + 20, 'touch');
  assert.ok(good);
  assert.strictEqual(good.grade, 'Perfect+');
  assert.strictEqual(s.score, 1000);
  assert.strictEqual(s.judgedCount, 1);
  const sample = s.calibrationSamples[0];
  assert.ok(sample);
  assert.strictEqual(sample.eligible, false);
});

// ---------- F04/N02 手势 ----------
test('F04/T04：两次采样 5 单位短滑可识别；±0.7 抖动、第二触点、长按不触发', () => {
  const rec = new GestureRecognizer();
  assert.strictEqual(rec.start(1, 100, 100, 0), true);
  assert.strictEqual(rec.start(2, 50, 50, 1), false); // 第二触点忽略
  assert.strictEqual(rec.move(1, 102.5, 100, 4), null);
  const ev = rec.move(1, 105, 100, 8);
  assert.ok(ev);
  assert.strictEqual(ev.direction, 'RIGHT');
  assert.strictEqual(rec.move(1, 140, 100, 100), null); // 保持同向不重复触发
  rec.end(1, 140, 100, 110);
  assert.strictEqual(rec.active, false);

  const jitter = new GestureRecognizer();
  jitter.start(1, 200, 200, 0);
  for (let i = 0; i < 100; i += 1) {
    const x = 200 + (i % 2 === 0 ? 0.7 : -0.7);
    const y = 200 + (i % 3 === 0 ? 0.7 : -0.7);
    assert.strictEqual(jitter.move(1, x, y, i * 16), null);
  }
  jitter.cancel(1);
  assert.strictEqual(jitter.active, false);
  assert.strictEqual(jitter.start(3, 0, 0, 0), true); // 取消后可按
  assert.strictEqual(jitter.active, true);
});

test('F04/N02：圆弧、慢滑、反向折返可识别且方向正确', () => {
  const rec = new GestureRecognizer();
  rec.start(1, 200, 200, 0);
  const events = [];
  for (let i = 1; i <= 24; i += 1) {
    const angle = (i * Math.PI) / 8;
    const x = 200 + Math.cos(angle) * 30;
    const y = 200 + Math.sin(angle) * 30;
    const ev = rec.move(1, x, y, i * 60);
    if (ev) events.push(ev);
  }
  assert.ok(events.length >= 4);
  const dirs = new Set(events.map((e) => e.direction));
  assert.ok(dirs.size >= 3);
  rec.end(1, 0, 0, 2000);

  const fold = new GestureRecognizer();
  fold.start(1, 100, 100, 0);
  const e1 = fold.move(1, 105, 100, 500); // 慢滑 5 单位
  assert.ok(e1 && e1.direction === 'RIGHT');
  const e2 = fold.move(1, 101, 100, 900); // 反向折返 4 单位
  assert.ok(e2 && e2.direction === 'LEFT');
  const e3 = fold.move(1, 106, 100, 1200); // 再次折返
  assert.ok(e3 && e3.direction === 'RIGHT');
});

test('F04/T04：困难谱单次按下不抬手，每次移动 6 单位完成 390 目标', () => {
  const s = makeSession({ songId: 'insomnia', difficulty: 'hard', mode: 'single' });
  const rec = new GestureRecognizer();
  let x = 360;
  let y = 640;
  assert.strictEqual(rec.start(9, x, y, 0), true);
  const vectors = { UP: [0, -1], DOWN: [0, 1], LEFT: [-1, 0], RIGHT: [1, 0] };
  s.notes.forEach((note, idx) => {
    advanceTo(s, note.time);
    const dir = expectedDefaultDirection(s, note);
    const v = vectors[dir];
    x += v[0] * 6;
    y += v[1] * 6;
    const ev = rec.move(9, x, y, note.time);
    assert.ok(ev, '手势未触发 at note ' + idx + ' dir=' + dir);
    assert.strictEqual(ev.direction, dir, 'direction mismatch at ' + idx);
    const recJudge = s.inputDirection(ev.direction, ev.rawTimeMs, 'touch');
    assert.ok(recJudge, '判定失败 at ' + idx);
  });
  s.advance(s.windows[3] + 1);
  assert.strictEqual(s.finished, true);
  assert.strictEqual(s.counts['Perfect+'], 390);
  assert.strictEqual(s.judgedCount, 390);
  assert.strictEqual(s.maxCombo, 390);
  // 星光满 100 触发共鸣期间基础分翻倍，因此总分高于 390×1000
  assert.ok(s.score >= 390000);
  assert.ok(s.resonanceTriggers > 0);
});

test('N01：同一带时间戳事件序列在 30/60/120 Hz 回放下判定与总分一致', () => {
  function simulate(rate) {
    const s = makeSession({ songId: 'insomnia', difficulty: 'hard', mode: 'single', seed: 3 });
    const devs = [-30, 50, 90, 110];
    const events = s.notes.map((note, i) => ({
      time: note.time + devs[i % devs.length],
      direction: expectedDefaultDirection(s, note)
    }));
    events.sort((a, b) => a.time - b.time);
    let ei = 0;
    const frameDt = 1000 / rate;
    let guard = 0;
    while (!s.finished && guard < 1000000) {
      guard += 1;
      if (ei < events.length) {
        const nextEvent = events[ei];
        if (nextEvent.time <= s.timeMs + 1e-9) {
          s.inputDirection(nextEvent.direction, nextEvent.time, 'keyboard');
          ei += 1;
          continue;
        }
        const toEvent = nextEvent.time - s.timeMs;
        if (toEvent <= frameDt) {
          s.advance(toEvent);
          s.inputDirection(nextEvent.direction, nextEvent.time, 'keyboard');
          ei += 1;
          continue;
        }
      }
      s.advance(frameDt);
    }
    return s;
  }
  const r30 = simulate(30);
  const r60 = simulate(60);
  const r120 = simulate(120);
  [r30, r60, r120].forEach((r) => {
    assert.strictEqual(r.finished, true);
    assert.strictEqual(r.judgedCount, 390);
    assert.strictEqual(r.counts['Perfect+'], 98);
    assert.strictEqual(r.counts.Perfect, 98);
    assert.strictEqual(r.counts.Great, 97);
    assert.strictEqual(r.counts.Good, 97);
    assert.strictEqual(r.counts.Miss, 0);
    assert.ok(r.score > 312350);
  });
  assert.strictEqual(r30.score, r60.score);
  assert.strictEqual(r60.score, r120.score);
  assert.strictEqual(r30.resonanceTriggers, r60.resonanceTriggers);
  assert.strictEqual(r60.resonanceTriggers, r120.resonanceTriggers);
});

// ---------- F06 校准 ----------
test('F05/F06：时钟校正、普通/连滑补偿与键盘调试不补偿', () => {
  const clock = new AudioClock({
    manualOffsetMs: 20,
    eventDelayMs: 5,
    normalOffsetMs: 8,
    chainOffsetMs: 12,
    autoCalibration: true
  });
  assert.strictEqual(clock.correctedAudioTime(1000), 1015);
  assert.strictEqual(clock.computeG(1000, { isChain: false, source: 'touch' }), 1015 - 8);
  assert.strictEqual(clock.computeG(1000, { isChain: true, source: 'touch' }), 1015 - 12);
  assert.strictEqual(clock.computeG(1000, { isChain: true, source: 'keyboard' }), 1015);
  assert.strictEqual(clock.computeG(1000, { isChain: false, source: 'demo' }), 1015);
  clock.autoCalibration = false;
  assert.strictEqual(clock.computeG(1000, { isChain: false, source: 'touch' }), 1015);
});

test('F06/T07：+30ms 普通 12 样本下局 +8ms；样本不足/单组连滑/分布过散不更新', () => {
  const gestures = save.defaultGestures();
  const mk = (count, opts) => {
    const arr = [];
    for (let i = 0; i < count; i += 1) {
      arr.push(Object.assign({
        e: 30,
        chain: false,
        chainGroup: null,
        eligible: true
      }, opts || {}));
    }
    return arr;
  };
  const r = cal.evaluateCalibration(mk(12), gestures);
  assert.strictEqual(r.normal.updated, true);
  assert.strictEqual(r.normal.deltaMs, 8);
  assert.strictEqual(r.next.normalOffsetMs, 8);
  assert.strictEqual(r.next.chainOffsetMs, 0);

  const insufficient = cal.evaluateCalibration(mk(11), gestures);
  assert.strictEqual(insufficient.normal.updated, false);

  const singleGroup = [];
  for (let i = 0; i < 8; i += 1) {
    singleGroup.push({ e: 30, chain: true, chainGroup: 'g1', eligible: true });
  }
  const oneGroupResult = cal.evaluateCalibration(singleGroup, gestures);
  assert.strictEqual(oneGroupResult.chain.updated, false);
  assert.strictEqual(oneGroupResult.chain.reason, 'insufficient_groups');

  const twoGroups = singleGroup.concat([
    { e: 30, chain: true, chainGroup: 'g2', eligible: true },
    { e: 30, chain: true, chainGroup: 'g2', eligible: true },
    { e: 30, chain: true, chainGroup: 'g2', eligible: true },
    { e: 30, chain: true, chainGroup: 'g2', eligible: true }
  ]);
  const twoGroupsResult = cal.evaluateCalibration(twoGroups, gestures);
  assert.strictEqual(twoGroupsResult.chain.updated, true);
  assert.strictEqual(twoGroupsResult.next.chainOffsetMs, 8);

  // 中位绝对偏差（MAD）过大
  const spread = [];
  for (let i = 0; i < 6; i += 1) spread.push({ e: 30, chain: false, eligible: true });
  for (let i = 0; i < 6; i += 1) spread.push({ e: -30, chain: false, eligible: true });
  const spreadResult = cal.evaluateCalibration(spread, gestures);
  assert.strictEqual(spreadResult.normal.updated, false);

  // 前后半段漂移过大（同时 MAD 需低于 22ms）
  const drift = [];
  for (let i = 0; i < 6; i += 1) drift.push({ e: 20, chain: false, eligible: true });
  for (let i = 0; i < 6; i += 1) drift.push({ e: 55, chain: false, eligible: true });
  const driftResult = cal.evaluateCalibration(drift, gestures);
  assert.strictEqual(driftResult.normal.updated, false);
  assert.strictEqual(driftResult.normal.reason, 'half_drift');

  // 有效比例不足
  const lowValid = mk(12);
  lowValid[0].eligible = false;
  lowValid[1].eligible = false;
  lowValid[2].eligible = false;
  lowValid[3].eligible = false;
  lowValid[4].eligible = false;
  const lowValidResult = cal.evaluateCalibration(lowValid, gestures);
  assert.strictEqual(lowValidResult.normal.updated, false);
});

test('F06：手动偏移 ±240ms 且修改后清除旧学习值；累计上限 ±45ms', () => {
  const gestures = save.defaultGestures();
  gestures.normalOffsetMs = 16;
  gestures.chainOffsetMs = -8;
  const sync = save.defaultSync();
  const res = cal.changeManualOffset(sync, gestures, 30);
  assert.strictEqual(res.changed, true);
  assert.strictEqual(res.learnedCleared, true);
  assert.strictEqual(sync.manualOffsetMs, 30);
  assert.strictEqual(gestures.normalOffsetMs, 0);
  assert.strictEqual(gestures.chainOffsetMs, 0);
  assert.strictEqual(cal.clampManualOffset(999), 240);
  assert.strictEqual(cal.clampManualOffset(-999), -240);
  const same = cal.changeManualOffset(sync, gestures, 30);
  assert.strictEqual(same.changed, false);
  const saturated = cal.evaluateCalibration(
    Array.from({ length: 12 }, () => ({ e: 30, chain: false, eligible: true })),
    { version: 1, normalOffsetMs: 40, chainOffsetMs: 0 }
  );
  assert.strictEqual(saturated.next.normalOffsetMs, 45);
});

// ---------- F07/F08 轨道与预览 ----------
test('F07/F08：三轨边界、四步预览与分岔任选/回程同步', () => {
  assert.strictEqual(applyLane(-1, 'LEFT'), -1);
  assert.strictEqual(applyLane(1, 'RIGHT'), 1);
  assert.strictEqual(applyLane(0, 'LEFT'), -1);
  assert.strictEqual(applyLane(0, 'UP'), 0);

  const chart = catalog.getChart('insomnia', 'normal', 'single');
  const branch = chart.branches[0];
  const branchMap = branchesToMap(chart.branches);
  const pending = buildPreview({
    notes: chart.notes,
    startIndex: branch.startNoteIndex,
    bpm: 125.4,
    currentLane: 0,
    branchMap,
    branchChoice: {}
  });
  assert.strictEqual(pending.length, 1);
  assert.strictEqual(pending[0].pendingBranch, true);
  assert.deepStrictEqual(pending[0].choices, ['LEFT', 'RIGHT']);

  const left = buildPreview({
    notes: chart.notes,
    startIndex: branch.startNoteIndex,
    bpm: 125.4,
    currentLane: 0,
    branchMap,
    branchChoice: { [branch.id]: 'left' }
  });
  assert.strictEqual(left.length, 4);
  assert.deepStrictEqual(left.map((x) => x.direction), branch.leftDirs);
  const right = buildPreview({
    notes: chart.notes,
    startIndex: branch.startNoteIndex,
    bpm: 125.4,
    currentLane: 0,
    branchMap,
    branchChoice: { [branch.id]: 'right' }
  });
  assert.strictEqual(right.length, 4);
  assert.deepStrictEqual(right.map((x) => x.direction), branch.rightDirs);
  assert.deepStrictEqual(right.map((x) => x.lane), [1, 1, 0, 0]);

  // 间隔 >2.15 拍截断（bpm 120 → 1 拍 500ms，2.15 拍=1075ms）
  const synth = [
    { index: 0, time: 1000, direction: 'UP', chain: false, branchGroup: null, branchPos: -1 },
    { index: 1, time: 1600, direction: 'DOWN', chain: false, branchGroup: null, branchPos: -1 },
    { index: 2, time: 2800, direction: 'LEFT', chain: false, branchGroup: null, branchPos: -1 }
  ];
  const cut = buildPreview({ notes: synth, startIndex: 0, bpm: 120, currentLane: 0, branchMap: {}, branchChoice: {} });
  assert.strictEqual(cut.length, 2);

  const session = makeSession({ mode: 'triple' });
  const preview = session.getPreview();
  assert.ok(preview.length >= 1 && preview.length <= 4);
  assert.strictEqual(preview[0].noteIndex, 0);
});

// ---------- F09 星光与共鸣 ----------
test('F09/T09：星光 96 命中 Good 触发共鸣且本身 500 分，共鸣内 Perfect 计 1900 且不再充能', () => {
  const s = makeSession({ songId: 'insomnia', difficulty: 'normal', mode: 'single' });
  s.stars = 96;
  const n0 = s.notes[0];
  advanceTo(s, n0.time);
  const goodDev = 131; // Insomnia normal: Great≤130，Good≤165
  const rec0 = s.inputDirection(expectedDefaultDirection(s, n0), n0.time + goodDev, 'keyboard');
  assert.ok(rec0);
  assert.strictEqual(rec0.grade, 'Good');
  assert.strictEqual(s.score, 500);
  assert.strictEqual(s.resonanceTriggers, 1);
  assert.strictEqual(s.stars, 1);
  approx(s.resonanceUntilMs, n0.time + CONFIG.STAR.RESONANCE_BEATS * s.beatMs);

  const n1 = s.notes[1];
  advanceTo(s, n1.time);
  const rec1 = s.inputDirection(expectedDefaultDirection(s, n1), n1.time + 50, 'keyboard');
  assert.ok(rec1);
  assert.strictEqual(rec1.grade, 'Perfect');
  assert.strictEqual(s.score, 500 + 1900);
  assert.strictEqual(s.stars, 1);
  assert.strictEqual(s.resonanceTriggers, 1);
});

test('F09：四拍分岔奖励按窗口触发一次，左侧 +25 星光、右侧 +2500、三路 +800', () => {
  const s = makeSession({ mode: 'triple' });
  const fakeNote = (index, time, lane) => ({ index, time, lane, branchGroup: null });
  s._processTripleRouteRewards(fakeNote(0, 1000, -1), 'Perfect');
  s._processTripleRouteRewards(fakeNote(1, 1100, -1), 'Perfect');
  assert.strictEqual(s.stars, 0);
  s._processTripleRouteRewards(fakeNote(2, 1200, -1), 'Perfect');
  assert.strictEqual(s.stars, 25);
  assert.strictEqual(s.routeRewardCount.left, 1);
  s._processTripleRouteRewards(fakeNote(3, 1300, -1), 'Perfect');
  assert.strictEqual(s.stars, 25);
  assert.strictEqual(s.routeRewardCount.left, 1);

  const right = makeSession({ mode: 'triple' });
  right._processTripleRouteRewards(fakeNote(0, 1000, 1), 'Perfect');
  right._processTripleRouteRewards(fakeNote(1, 1100, 1), 'Perfect+');
  right._processTripleRouteRewards(fakeNote(2, 1200, 1), 'Perfect');
  assert.strictEqual(right.score, 2500);
  assert.strictEqual(right.routeRewardCount.right, 1);

  const three = makeSession({ mode: 'triple' });
  three._processTripleRouteRewards(fakeNote(0, 1000, -1), 'Great');
  three._processTripleRouteRewards(fakeNote(1, 1050, 0), 'Great');
  three._processTripleRouteRewards(fakeNote(2, 1100, 1), 'Great');
  assert.strictEqual(three.score, 800);
  assert.strictEqual(three.routeRewardCount.three, 1);
});

// ---------- F10/F11 Boss ----------
function createBossSessionWithPlainSkill(seed) {
  for (let i = 0; i < 100; i += 1) {
    const s = makeSession({ songId: 'insomnia', difficulty: 'normal', mode: 'boss', seed: seed + i });
    const choices = s.getSkillChoices();
    const pick = choices.find((c) => ['shield', 'counterHeal', 'blockReflect'].indexOf(c.id) >= 0);
    if (pick) return { session: s, skillId: pick.id };
  }
  throw new Error('No plain skill choice found');
}

test('F10/T10：连续四个 Perfect 伤害 18 并触发一次反击；仅漏标记音符扣盾', () => {
  const { session, skillId } = createBossSessionWithPlainSkill(11);
  assert.strictEqual(session.state, 'skillSelect');
  assert.ok(session.chooseSkill(skillId));
  assert.strictEqual(session.state, 'playing');
  for (let i = 0; i < 4; i += 1) {
    const note = session.notes[i];
    advanceTo(session, note.time);
    const rec = session.inputDirection(expectedDefaultDirection(session, note), note.time + 50, 'keyboard');
    assert.ok(rec);
    assert.strictEqual(rec.grade, 'Perfect');
  }
  assert.strictEqual(session.boss.maxHP - session.boss.hp, 18);
  assert.strictEqual(session.boss.counters, 1);
  assert.strictEqual(session.boss.energy, 0);
  const shieldBefore = session.boss.shield;
  // 第 5 个音符为第一阶段第 5 个，标记攻击：漏掉扣 1 盾；下一普通音符漏掉不扣盾
  const markedNote = session.notes[4];
  advanceTo(session, markedNote.time + session.windows[3] + 1);
  assert.strictEqual(markedNote.marked, true);
  assert.strictEqual(session.boss.shield, shieldBefore - 1);
  const normalNote = session.notes[5];
  advanceTo(session, normalNote.time + session.windows[3] + 1);
  assert.strictEqual(normalNote.marked, false);
  assert.strictEqual(session.boss.shield, shieldBefore - 1);
});

test('F11/T11：两次转阶段三选一不重复、暂停与预备两拍从原位恢复、击败后余谱可继续', () => {
  const { session, skillId } = createBossSessionWithPlainSkill(21);
  session.chooseSkill(skillId);
  // 命中前两拍
  [0, 1].forEach((i) => {
    const note = session.notes[i];
    advanceTo(session, note.time);
    assert.ok(session.inputDirection(expectedDefaultDirection(session, note), note.time + 50, 'keyboard'));
  });
  // 临近第一阈值
  session.boss.hp = Math.floor(session.boss.maxHP * CONFIG.BOSS.PHASE_THRESHOLDS[0]) + 1;
  let noteIdx = 2;
  let note = session.notes[noteIdx];
  advanceTo(session, note.time);
  assert.ok(session.inputDirection(expectedDefaultDirection(session, note), note.time + 50, 'keyboard'));
  assert.strictEqual(session.state, 'skillSelect');
  const phaseChoices1 = session.getSkillChoices();
  assert.strictEqual(phaseChoices1.length, 3);
  assert.strictEqual(new Set(phaseChoices1.map((c) => c.id)).size, 3);
  phaseChoices1.forEach((c) => assert.ok(session.boss.selectedSkills.indexOf(c.id) < 0));
  const frozenTime = session.timeMs;
  session.advance(500);
  assert.strictEqual(session.timeMs, frozenTime);
  assert.ok(session.chooseSkill(phaseChoices1[0].id));
  assert.strictEqual(session.state, 'prep');
  approx(session.prepRemainingMs, 2 * session.beatMs);
  session.advance(session.beatMs);
  assert.strictEqual(session.state, 'prep');
  session.advance(session.beatMs + 1);
  assert.strictEqual(session.state, 'playing');
  assert.strictEqual(session.timeMs, frozenTime);

  // 第二阈值
  noteIdx = 3;
  note = session.notes[noteIdx];
  advanceTo(session, note.time);
  session.boss.hp = Math.floor(session.boss.maxHP * CONFIG.BOSS.PHASE_THRESHOLDS[1]) + 1;
  assert.ok(session.inputDirection(expectedDefaultDirection(session, note), note.time + 50, 'keyboard'));
  assert.strictEqual(session.state, 'skillSelect');
  assert.strictEqual(session.boss.phase, 2);
  const phaseChoices2 = session.getSkillChoices();
  assert.strictEqual(phaseChoices2.length, 3);
  assert.strictEqual(new Set(phaseChoices2.map((c) => c.id)).size, 3);
  phaseChoices2.forEach((c) => assert.ok(session.boss.selectedSkills.indexOf(c.id) < 0));
  assert.ok(session.chooseSkill(phaseChoices2[0].id));
  session.advance(session.beatMs);
  session.advance(session.beatMs + 1);
  assert.strictEqual(session.state, 'playing');

  // 击败 Boss 后余谱可继续
  noteIdx = 4;
  note = session.notes[noteIdx];
  advanceTo(session, note.time);
  session.boss.hp = 1;
  const defeat = session.inputDirection(expectedDefaultDirection(session, note), note.time + 50, 'keyboard');
  assert.ok(defeat);
  assert.strictEqual(session.boss.defeated, true);
  assert.strictEqual(session.boss.fragmentsAbsorbed, true);
  assert.strictEqual(session.state, 'playing');
  assert.strictEqual(session.finished, false);
  // 余谱继续命中
  const next = session.notes[5];
  advanceTo(session, next.time);
  assert.ok(session.inputDirection(expectedDefaultDirection(session, next), next.time, 'keyboard'));
  assert.strictEqual(session.judgedCount >= 6, true);
});

test('F10/F03：护盾耗尽只结束一次，破盾后不再推进判定', () => {
  const { session, skillId } = createBossSessionWithPlainSkill(31);
  session.chooseSkill(skillId);
  for (let i = 0; i < 4; i += 1) {
    const note = session.notes[i];
    advanceTo(session, note.time);
    session.inputDirection(expectedDefaultDirection(session, note), note.time + 50, 'keyboard');
  }
  session.boss.shield = 1;
  const marked = session.notes[4];
  advanceTo(session, marked.time + session.windows[3] + 1);
  assert.strictEqual(session.finished, true);
  assert.strictEqual(session.finishReason, 'shieldDepleted');
  assert.strictEqual(session.state, 'ended');
  const judged = session.judgedCount;
  const score = session.score;
  const missCount = session.counts.Miss;
  session.advance(5000);
  assert.strictEqual(session.judgedCount, judged);
  assert.strictEqual(session.score, score);
  assert.strictEqual(session.counts.Miss, missCount);
});

// ---------- F12/F13 救援 ----------
test('F12/T12：整曲三段飞行 72 音符 12 猫；单站 24 飞行音符，普通 72/困难 80，最多 4 猫', () => {
  ['normal', 'hard'].forEach((difficulty) => {
    const full = catalog.getChart('insomnia', difficulty, 'rescue-full');
    assert.strictEqual(full.notes.length, catalog.SONGS.insomnia.counts[difficulty]);
    assert.strictEqual(full.flightSegments.length, 3);
    full.flightSegments.forEach((seg) => {
      assert.strictEqual(seg.endIndex - seg.startIndex + 1, 24);
      assert.strictEqual(seg.catIds.length, 4);
    });
    assert.strictEqual(full.notes.filter((n) => n.flight).length, 72);
    assert.strictEqual(full.notes.filter((n) => n.cat).length, 12);
    const single = catalog.getChart('insomnia', difficulty, 'rescue-single');
    assert.strictEqual(single.notes.length, difficulty === 'normal' ? 72 : 80);
    assert.strictEqual(single.notes.filter((n) => n.flight).length, 24);
    assert.strictEqual(single.notes.filter((n) => n.cat).length, 4);
    assert.strictEqual(single.singleEndBeat, 96);
    approx(single.durationMs, 96 * (60000 / 125.4), 1);
  });

  ['normal', 'hard'].forEach((difficulty) => {
    const full = new GameSession({ songId: 'insomnia', difficulty, mode: 'rescue-full', demo: true });
    full.advance(full.chart.durationMs + 1);
    assert.strictEqual(full.finished, true);
    assert.strictEqual(full.getResult().rescue.caught, 12);
    assert.strictEqual(full.getResult().rescue.delivered, 12);
    const single = new GameSession({ songId: 'insomnia', difficulty, mode: 'rescue-single', demo: true });
    single.advance(single.chart.durationMs + 1);
    assert.strictEqual(single.finished, true);
    assert.strictEqual(single.getResult().rescue.caught, 4);
    assert.strictEqual(single.getResult().rescue.delivered, 4);
  });
});

test('F12–F13/T13：漏接先磁爪后牵引；撞雷先护盾再牵引再同行猫；落地护送达阈值才送达', () => {
  const s = new GameSession({ songId: 'insomnia', difficulty: 'normal', mode: 'rescue-full' });
  const seg = s.chart.flightSegments[0];
  const notesInSeg = s.notes.slice(seg.startIndex, seg.endIndex + 1);
  const catNote = notesInSeg.find((n) => n.cat);
  const refillUp = notesInSeg.find((n) => n.refill && n.direction === 'UP' && !n.cat);
  assert.ok(catNote && refillUp);
  const r = s.rescue;
  assert.strictEqual(r.claws, 2);
  assert.strictEqual(r.traction, 3);

  s._rescueOnNote(catNote, false, 'Miss');
  assert.strictEqual(r.claws, 1);
  s._rescueOnNote(catNote, false, 'Miss');
  assert.strictEqual(r.claws, 0);
  s._rescueOnNote(catNote, false, 'Miss');
  assert.strictEqual(r.traction, 2);
  s._rescueOnNote(catNote, false, 'Miss');
  assert.strictEqual(r.traction, 1);
  s._rescueOnNote(catNote, false, 'Miss');
  assert.strictEqual(r.traction, 0);
  s._rescueOnNote(catNote, false, 'Miss');
  assert.deepStrictEqual(r.pendingLostIds, [catNote.catId]);
  // 后续空余上滑拍点接回
  const refillBefore = r.traction;
  s._rescueOnNote(refillUp, true, 'Perfect');
  assert.strictEqual(r.traction, Math.min(r.tractionMax, refillBefore + 1));
  assert.deepStrictEqual(r.pendingLostIds, []);
  assert.ok(r.queue.indexOf(catNote.catId) >= 0);

  // 撞雷顺序
  const s2 = new GameSession({ songId: 'insomnia', difficulty: 'normal', mode: 'rescue-full' });
  const seg2 = s2.chart.flightSegments[0];
  const mines = s2.notes.slice(seg2.startIndex, seg2.endIndex + 1).filter((n) => n.mine);
  assert.ok(mines.length >= 3);
  const r2 = s2.rescue;
  s2._rescueOnNote(mines[0], false, 'Miss');
  assert.strictEqual(r2.shield, CONFIG.RESCUE.BASE_SHIELD - 1);
  r2.shield = 0;
  const tracBefore = r2.traction;
  s2._rescueOnNote(mines[1], false, 'Miss');
  assert.strictEqual(r2.traction, tracBefore - 1);
  r2.traction = 0;
  s2._catchCat('f-1-1');
  s2._catchCat('f-1-2');
  s2._rescueOnNote(mines[2], false, 'Miss');
  assert.strictEqual(r2.queue.length, 1);
  assert.strictEqual(r2.lostCats, 1);

  // 落地护送：普通阈值 12，Perfect +2，6 次才送达；Miss -1 不低于 0
  const s3 = new GameSession({ songId: 'insomnia', difficulty: 'normal', mode: 'rescue-full' });
  s3._catchCat('f-1-1');
  s3._catchCat('f-1-2');
  const escortNote = s3.notes.find((n) => !n.flight && n.time > s3.chart.flightSegments[0].endTimeMs + s3.windows[3]);
  assert.ok(escortNote);
  for (let i = 0; i < 5; i += 1) {
    s3._rescueOnNote(escortNote, true, 'Perfect');
  }
  assert.strictEqual(s3.rescue.escortProgress, 10);
  assert.strictEqual(s3.rescue.deliveredIds.length, 0);
  s3._rescueOnNote(escortNote, true, 'Perfect');
  assert.strictEqual(s3.rescue.deliveredIds.length, 1);
  assert.strictEqual(s3.rescue.escortProgress, 0);
  s3._rescueOnNote(escortNote, false, 'Miss');
  assert.strictEqual(s3.rescue.escortProgress, 0);
});

// ---------- F16 存档与演示隔离 ----------
test('F16/§7.2：存档损坏回退、演示不写入、存储失败不清零旧记录', () => {
  assert.deepStrictEqual(save.normalizeSync('{bad json'), save.defaultSync());
  assert.deepStrictEqual(save.normalizeSync({ version: 99 }), save.defaultSync());
  assert.deepStrictEqual(save.normalizeGestures('{bad'), save.defaultGestures());
  const brokenStorage = {
    getSync() { throw new Error('io'); },
    setSync() { throw new Error('io'); }
  };
  assert.deepStrictEqual(save.loadSync(brokenStorage), save.defaultSync());
  assert.deepStrictEqual(save.loadGestures(brokenStorage), save.defaultGestures());

  const memory = {};
  const storage = {
    getSync(k) { return memory[k]; },
    setSync(k, v) { memory[k] = v; }
  };
  let sync = save.defaultSync();
  const gestures = save.defaultGestures();
  const baseResult = {
    demo: false,
    songId: 'insomnia',
    difficulty: 'normal',
    modeFamily: 'single',
    score: 9000,
    maxCombo: 50,
    items: { UP: 3, DOWN: 2, LEFT: 1, RIGHT: 4 },
    theme: 'fruit',
    rescue: null
  };
  // 演示不写入
  const demoRes = save.recordResult(sync, gestures, storage, Object.assign({}, baseResult, {
    demo: true,
    score: 999999,
    items: { UP: 999 }
  }));
  assert.strictEqual(demoRes.demoIgnored, true);
  assert.strictEqual(sync.score, undefined);
  assert.deepStrictEqual(sync.best, {});
  assert.strictEqual(sync.backpack.fruit.UP, 0);

  const res1 = save.recordResult(sync, gestures, storage, baseResult);
  assert.strictEqual(res1.ok, true);
  assert.strictEqual(res1.newBest, true);
  sync = res1.sync;
  assert.strictEqual(sync.best['insomnia|normal|single'].score, 9000);
  assert.strictEqual(sync.backpack.fruit.UP, 3);
  assert.strictEqual(sync.backpack.fruit.RIGHT, 4);

  // 更低分不覆盖
  const res2 = save.recordResult(sync, gestures, storage, Object.assign({}, baseResult, { score: 5000 }));
  assert.strictEqual(res2.newBest, false);
  assert.strictEqual(res2.sync.best['insomnia|normal|single'].score, 9000);
  // 单轨与三轨分别记录
  const res3 = save.recordResult(res2.sync, gestures, storage, Object.assign({}, baseResult, { modeFamily: 'triple', score: 7000 }));
  assert.strictEqual(res3.newBest, true);
  assert.strictEqual(res3.sync.best['insomnia|normal|triple'].score, 7000);
  assert.strictEqual(res3.sync.best['insomnia|normal|single'].score, 9000);

  // 救援：图鉴、搭档解锁、最佳、累计送达
  const rescueResult = {
    demo: false,
    songId: 'insomnia',
    difficulty: 'normal',
    modeFamily: 'rescue-full',
    score: 12000,
    maxCombo: 100,
    items: { UP: 5, DOWN: 0, LEFT: 0, RIGHT: 0 },
    theme: 'fruit',
    rescue: { delivered: 2, collectedIds: ['f-1-1', 'f-1-2'] }
  };
  const res4 = save.recordResult(res3.sync, gestures, storage, rescueResult);
  assert.strictEqual(res4.ok, true);
  assert.deepStrictEqual(res4.sync.collection.sort(), ['f-1-1', 'f-1-2']);
  assert.strictEqual(res4.sync.rescue.totalDelivered, 2);
  assert.ok(res4.sync.partnersUnlocked.indexOf('traction') >= 0);
  assert.ok(res4.sync.partnersUnlocked.indexOf('claw') >= 0);
  assert.strictEqual(res4.sync.partnersUnlocked.indexOf('shield'), -1);
  assert.strictEqual(res4.sync.rescue.bestFull.normal.score, 12000);
  assert.strictEqual(res4.sync.rescue.bestDelivered.normal, 2);

  // 演示救援不写入
  const demoRescue = save.recordResult(res4.sync, gestures, storage, Object.assign({}, rescueResult, {
    demo: true,
    rescue: { delivered: 10, collectedIds: ['x-1', 'x-2'] }
  }));
  assert.strictEqual(demoRescue.demoIgnored, true);

  // 搭档选择：未解锁不可选
  assert.strictEqual(save.selectPartner(res4.sync, 'shield'), false);
  assert.strictEqual(save.selectPartner(res4.sync, 'traction'), true);
  assert.strictEqual(res4.sync.selectedPartner, 'traction');

  // 存储失败不清零旧的合法记录
  const failing = {
    getSync() { return null; },
    setSync() { throw new Error('disk full'); }
  };
  const before = JSON.parse(JSON.stringify(res4.sync));
  const failed = save.recordResult(res4.sync, gestures, failing, Object.assign({}, baseResult, { score: 99999 }));
  assert.strictEqual(failed.ok, false);
  assert.strictEqual(failed.error, 'write_failed');
  assert.deepStrictEqual(res4.sync, before);

  // 重新加载持久化数据
  const reloaded = save.loadSync(storage);
  assert.strictEqual(reloaded.best['insomnia|normal|single'].score, 9000);
  assert.ok(reloaded.rescue.totalDelivered >= 2);
});

test('F16：设置五开关/自动校准/学习写入与损坏回退', () => {
  const memory = {};
  const storage = {
    getSync(k) { return memory[k]; },
    setSync(k, v) { memory[k] = v; }
  };
  const sync = save.defaultSync();
  assert.strictEqual(save.setSetting(sync, 'bgm', false), true);
  assert.strictEqual(save.setSetting(sync, 'vibration', false), true);
  assert.strictEqual(save.setSetting(sync, 'unknown', true), false);
  assert.strictEqual(sync.settings.bgm, false);
  assert.strictEqual(save.saveSync(storage, sync).ok, true);
  assert.strictEqual(save.loadSync(storage).settings.bgm, false);
  const gestures = save.defaultGestures();
  gestures.normalOffsetMs = 8;
  selectSave: {
    assert.strictEqual(save.saveGestures(storage, gestures).ok, true);
    assert.strictEqual(save.loadGestures(storage).normalOffsetMs, 8);
  }
  // 损坏存储回退默认
  memory[CONFIG.STORAGE_KEYS.SYNC] = '{broken';
  memory[CONFIG.STORAGE_KEYS.GESTURES] = 'null';
  assert.deepStrictEqual(save.loadSync(storage), save.defaultSync());
  assert.deepStrictEqual(save.loadGestures(storage), save.defaultGestures());
});

test('F03/F16：自动演示不产生校准学习，且不写入存档（Session 侧）', () => {
  const demoSession = new GameSession({ songId: 'neon', difficulty: 'normal', mode: 'single', demo: true });
  demoSession.advance(demoSession.chart.durationMs + 1);
  assert.strictEqual(demoSession.finished, true);
  assert.strictEqual(demoSession.counts['Perfect+'], catalog.SONGS.neon.counts.normal);
  assert.strictEqual(demoSession.calibrationSamples.length, 0);
  assert.strictEqual(demoSession.getCalibrationEvaluation(save.defaultGestures()), null);
  const result = demoSession.getResult();
  assert.strictEqual(result.demo, true);
  assert.strictEqual(result.finished, true);

  // 关闭自动校准时不学习
  const s = makeSession({ autoCalibration: false });
  const note = s.notes[0];
  advanceTo(s, note.time);
  s.inputDirection(expectedDefaultDirection(s, note), note.time + 50, 'touch');
  assert.strictEqual(s.getCalibrationEvaluation(save.defaultGestures()), null);
});

// ---------- 综合：最小完整流程与加分样例 ----------
test('综合：单曲单轨整谱命中与一次结算；模式非法/越界防护', () => {
  const s = makeSession({ songId: 'sunny', difficulty: 'normal', mode: 'single' });
  for (let i = 0; i < s.notes.length; i += 1) {
    const note = s.notes[i];
    advanceTo(s, note.time);
    assert.ok(s.inputDirection(expectedDefaultDirection(s, note), note.time, 'touch'));
  }
  s.advance(s.windows[3] + 1);
  assert.strictEqual(s.finished, true);
  assert.strictEqual(s.counts['Perfect+'], catalog.SONGS.sunny.counts.normal);
  assert.strictEqual(s.judgedCount, catalog.SONGS.sunny.counts.normal);
  assert.ok(s.score >= 74 * 1000);
  // 重复结束不会重复结算
  const snapshot = JSON.stringify(s.getResult());
  s.advance(1000);
  s.abort('late');
  assert.strictEqual(JSON.stringify(s.getResult()), snapshot);
});

console.log('\n共 ' + (passed + failed) + ' 项测试：通过 ' + passed + '，失败 ' + failed);
if (failures.length) console.log('失败项：' + failures.join('；'));
process.exit(failed > 0 ? 1 : 0);
