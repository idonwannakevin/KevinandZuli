'use strict';

const assert = require('assert');
const { CONFIG } = require('../src/config');
const { SONGS, getChart } = require('../src/data/catalog');
const { resolveNoteDirection } = require('../src/core/rails');
const save = require('../src/core/save');
const { CloudNightApp } = require('../src/game/app');
const { Renderer } = require('../src/game/renderer');

const tests = [];
function test(name, fn) {
  tests.push({ name, fn });
}

function createStorage(options) {
  const opts = options || {};
  const memory = {};
  const storage = {
    memory,
    failWrites: !!opts.failWrites,
    getSync(key) {
      return memory[key];
    },
    setSync(key, value) {
      if (storage.failWrites) throw new Error('disk full');
      memory[key] = JSON.parse(JSON.stringify(value));
    }
  };
  return storage;
}

function createMockAudio() {
  const state = {
    timeMs: 0,
    loaded: false,
    playing: false,
    loadShouldFail: false
  };
  const audio = {
    calls: [],
    settings: CONFIG.SETTINGS_DEFAULTS,
    state,
    updateSettings(settings) {
      this.settings = settings;
      this.calls.push(['updateSettings']);
    },
    loadTrack(song) {
      this.calls.push(['load', song.id]);
      state.timeMs = 0;
      state.playing = false;
      if (state.loadShouldFail) {
        state.loaded = false;
        return Promise.reject(new Error('audio_load_failed'));
      }
      state.loaded = true;
      return Promise.resolve();
    },
    play() {
      state.playing = true;
      this.calls.push(['play']);
    },
    pause() {
      state.playing = false;
      this.calls.push(['pause']);
    },
    stop() {
      state.playing = false;
      state.loaded = false;
      state.timeMs = 0;
      this.calls.push(['stop']);
    },
    getTimeMs() {
      return state.timeMs;
    },
    isPlaying() {
      return state.playing;
    },
    advance(ms) {
      state.timeMs += ms;
    },
    playSfx(name) {
      this.calls.push(['sfx', name]);
    },
    vibrate(kind, combo) {
      this.calls.push(['vibrate', kind, combo]);
    }
  };
  Object.defineProperty(audio, 'loaded', { get() { return state.loaded; } });
  Object.defineProperty(audio, 'loading', { get() { return false; } });
  return audio;
}

async function flush() {
  await Promise.resolve();
  await Promise.resolve();
  await Promise.resolve();
}

function createApp(options) {
  const opts = options || {};
  const storage = opts.storage || createStorage();
  const audio = opts.audio || createMockAudio();
  const app = new CloudNightApp({ storage, audio, renderer: opts.renderer || { draw() {} } });
  return { app, audio, storage };
}

function advanceAudio(app, audio, durationMs, stepMs) {
  const step = stepMs || 16;
  let remaining = durationMs;
  while (remaining > 0 && app.screen === 'play') {
    const d = Math.min(step, remaining);
    audio.advance(d);
    app.update(d);
    remaining -= d;
  }
}

function advanceAudioTo(app, audio, targetMs, stepMs) {
  const diff = targetMs - audio.getTimeMs();
  if (diff > 0) advanceAudio(app, audio, diff, stepMs || 16);
}

function expectedDir(session, note) {
  const resolved = resolveNoteDirection(note, session.branchMap, session.branchChoice || {});
  if (resolved.pending) {
    const branch = session.branchMap[note.branchGroup];
    return branch.defaultSide === 'left' ? branch.leftDirs[0] : branch.rightDirs[0];
  }
  return resolved.direction;
}

const KEY_BY_DIR = { UP: 'ArrowUp', DOWN: 'ArrowDown', LEFT: 'ArrowLeft', RIGHT: 'ArrowRight' };
const VEC_BY_DIR = { UP: [0, -1], DOWN: [0, 1], LEFT: [-1, 0], RIGHT: [1, 0] };

async function launch(app, spec, demo) {
  Object.assign(app.settingsDraft, {
    songId: spec.songId || 'insomnia',
    difficulty: spec.difficulty || 'normal',
    mode: spec.mode || 'single',
    rescueEntry: spec.rescueEntry || 'full'
  });
  app.startRun(!!demo);
  await flush();
}

// ---------- 测试用例 ----------
test('F01/T01：首页小猫互动不误开局；开始进入准备页；猫舍/指南/设置可进出', async () => {
  const { app } = createApp();
  assert.strictEqual(app.screen, 'home');
  const ids = app.getButtons().map((b) => b.id);
  ['cat', 'start', 'shelter', 'guide', 'settings'].forEach((id) => assert.ok(ids.indexOf(id) >= 0));
  for (let i = 0; i < 3; i += 1) {
    assert.ok(app.tapButton('cat'));
    assert.strictEqual(app.screen, 'home');
    assert.ok(['paw', 'jump', 'expression'].indexOf(app.catReaction) >= 0);
  }
  assert.ok(app.tapButton('shelter'));
  assert.strictEqual(app.screen, 'shelter');
  assert.ok(app.tapButton('backHomeFromSub'));
  assert.ok(app.tapButton('guide'));
  assert.strictEqual(app.screen, 'guide');
  assert.ok(app.tapButton('backHomeFromSub'));
  assert.ok(app.tapButton('settings'));
  assert.strictEqual(app.screen, 'settings');
  assert.ok(app.tapButton('backHomeFromSub'));
  assert.ok(app.tapButton('start'));
  assert.strictEqual(app.screen, 'select');
  const selectIds = app.getButtons().map((b) => b.id);
  ['song_insomnia', 'song_neon', 'song_sunny', 'diff_normal', 'diff_hard', 'mode_single', 'mode_triple', 'mode_boss', 'mode_rescue', 'startRun', 'autoDemo'].forEach((id) => {
    assert.ok(selectIds.indexOf(id) >= 0, '准备页缺少 ' + id);
  });
});

test('F02/T02：选歌/难度/模式选择；夜航救援切到 Insomnia 并保留难度；切其他歌曲回单轨并提示', async () => {
  const { app } = createApp();
  app.tapButton('start');
  assert.ok(app.tapButton('song_neon'));
  assert.strictEqual(app.settingsDraft.songId, 'neon');
  assert.ok(app.tapButton('diff_hard'));
  assert.strictEqual(app.settingsDraft.difficulty, 'hard');
  assert.ok(app.tapButton('mode_rescue'));
  assert.strictEqual(app.settingsDraft.songId, 'insomnia');
  assert.strictEqual(app.settingsDraft.difficulty, 'hard');
  assert.strictEqual(app.settingsDraft.mode, 'rescue');
  assert.ok(app.notice && app.notice.indexOf('Insomnia') >= 0 && app.notice.indexOf('保留难度') >= 0);
  const ids = app.getButtons().map((b) => b.id);
  assert.ok(ids.indexOf('rescue_full') >= 0 && ids.indexOf('rescue_single') >= 0);
  assert.ok(app.tapButton('rescue_single'));
  assert.strictEqual(app.settingsDraft.rescueEntry, 'single');
  // 救援模式下选其他歌曲 → 切回经典单轨并提示
  assert.ok(app.tapButton('song_sunny'));
  assert.strictEqual(app.settingsDraft.songId, 'sunny');
  assert.strictEqual(app.settingsDraft.mode, 'single');
  assert.ok(app.notice && app.notice.indexOf('仅使用 Insomnia') >= 0);
  // 恢复救援并确认整曲/单站解析
  assert.ok(app.tapButton('mode_rescue'));
  assert.strictEqual(app.settingsDraft.songId, 'insomnia');
  assert.strictEqual(app.settingsDraft.difficulty, 'hard');
  assert.strictEqual(app.resolvedMode(), 'rescue-single');
});

test('F03/T16：音频加载失败阻止进入对局并可重试/切歌；成功加载后开始播放', async () => {
  const { app, audio } = createApp();
  audio.state.loadShouldFail = true;
  app.tapButton('start');
  app.tapButton('startRun');
  await flush();
  assert.strictEqual(app.screen, 'loadError');
  assert.strictEqual(app.session, null);
  assert.ok(app.loadError);
  const ids = app.getButtons().map((b) => b.id);
  assert.ok(ids.indexOf('retryLoad') >= 0 && ids.indexOf('switchSong') >= 0);
  assert.ok(app.tapButton('switchSong'));
  assert.strictEqual(app.screen, 'select');
  // 重试成功
  audio.state.loadShouldFail = false;
  app.tapButton('startRun');
  await flush();
  assert.strictEqual(app.screen, 'play');
  assert.ok(app.session);
  assert.strictEqual(audio.state.playing, true);
  assert.strictEqual(audio.state.loaded, true);
});

test('F06/F15：设置六开关持久化、音频设置同步、手动偏移 ±5ms 并清除旧学习值', async () => {
  const { app, audio, storage } = createApp();
  app.gestures.normalOffsetMs = 8;
  app.gestures.chainOffsetMs = -4;
  app.tapButton('settings');
  assert.strictEqual(app.screen, 'settings');
  const ids = app.getButtons().map((b) => b.id);
  ['setting_sfx', 'setting_bgm', 'setting_vibration', 'setting_autoCalibration', 'setting_minimalFx', 'setting_ambienceMotion', 'offset_minus', 'offset_plus', 'offset_reset'].forEach((id) => {
    assert.ok(ids.indexOf(id) >= 0, '设置缺少 ' + id);
  });
  assert.ok(app.tapButton('setting_bgm'));
  assert.strictEqual(app.sync.settings.bgm, false);
  assert.strictEqual(storage.memory[CONFIG.STORAGE_KEYS.SYNC].settings.bgm, false);
  assert.strictEqual(audio.settings.bgm, false);
  assert.ok(app.tapButton('setting_vibration'));
  assert.strictEqual(app.sync.settings.vibration, false);
  // 手动偏移
  assert.ok(app.tapButton('offset_plus'));
  assert.strictEqual(app.sync.manualOffsetMs, 5);
  assert.strictEqual(app.gestures.normalOffsetMs, 0);
  assert.strictEqual(app.gestures.chainOffsetMs, 0);
  assert.ok(app.notice && app.notice.indexOf('旧学习值已清除') >= 0);
  assert.strictEqual(storage.memory[CONFIG.STORAGE_KEYS.GESTURES].normalOffsetMs, 0);
  assert.ok(app.tapButton('offset_minus'));
  assert.strictEqual(app.sync.manualOffsetMs, 0);
  assert.ok(app.tapButton('offset_minus'));
  assert.strictEqual(app.sync.manualOffsetMs, -5);
  assert.ok(app.tapButton('offset_reset'));
  assert.strictEqual(app.sync.manualOffsetMs, 0);
  // 重新加载保持设置
  const reopened = createApp({ storage });
  assert.strictEqual(reopened.app.sync.settings.bgm, false);
  assert.strictEqual(reopened.app.sync.settings.vibration, false);
});

test('F13/T14：猫舍未解锁搭档不可选、已解锁可选择并持久化、可不携带', async () => {
  const storage = createStorage();
  const sync = save.defaultSync();
  sync.partnersUnlocked = ['traction'];
  save.saveSync(storage, sync);
  const { app } = createApp({ storage });
  app.tapButton('shelter');
  assert.strictEqual(app.screen, 'shelter');
  assert.ok(app.tapButton('partner_shield'));
  assert.strictEqual(app.sync.selectedPartner, null);
  assert.ok(app.notice && app.notice.indexOf('尚未解锁') >= 0);
  assert.ok(app.tapButton('partner_traction'));
  assert.strictEqual(app.sync.selectedPartner, 'traction');
  assert.strictEqual(storage.memory[CONFIG.STORAGE_KEYS.SYNC].selectedPartner, 'traction');
  assert.ok(app.tapButton('partner_none'));
  assert.strictEqual(app.sync.selectedPartner, null);
  // 重新加载后保持（重新选择 traction）
  assert.ok(app.tapButton('partner_traction'));
  const reopened = createApp({ storage });
  assert.strictEqual(reopened.app.sync.selectedPartner, 'traction');
});

test('F03/F04：对局中切后台或触摸取消中止本局、不结算、不写记录', async () => {
  const { app, audio, storage } = createApp();
  await launch(app, { songId: 'sunny', difficulty: 'normal', mode: 'single' });
  assert.strictEqual(app.screen, 'play');
  advanceAudioTo(app, audio, 1000);
  app.handlePointerDown(5, 360, 800, 'touch');
  app.handlePointerMove(5, 360, 794);
  app.onHide();
  assert.strictEqual(app.screen, 'select');
  assert.strictEqual(app.session, null);
  assert.ok(app.notice && app.notice.indexOf('中止') >= 0);
  assert.strictEqual(audio.state.playing, false);
  assert.deepStrictEqual(storage.memory[CONFIG.STORAGE_KEYS.SYNC], undefined);

  // 触摸取消同样中止
  await launch(app, { songId: 'sunny', difficulty: 'normal', mode: 'single' });
  advanceAudioTo(app, audio, 1000);
  app.handlePointerDown(7, 360, 800, 'touch');
  app.handlePointerMove(7, 360, 794);
  app.handlePointerCancel(7);
  assert.strictEqual(app.screen, 'select');
  assert.strictEqual(app.session, null);
  assert.ok(app.notice && app.notice.indexOf('中止') >= 0);
});

test('F05/F04/F16：键盘调试完成晴空小轨整谱并结算保存；触摸单次连续转向可命中', async () => {
  const { app, audio, storage } = createApp();
  await launch(app, { songId: 'sunny', difficulty: 'normal', mode: 'single' });
  const session = app.session;
  for (let i = 0; i < session.notes.length; i += 1) {
    const note = session.notes[i];
    advanceAudioTo(app, audio, note.time, 20);
    const dir = expectedDir(session, note);
    const ok = app.handleKeyDown(KEY_BY_DIR[dir]);
    assert.ok(ok, '键盘命中失败 at ' + i + ' dir=' + dir);
  }
  advanceAudio(app, audio, 500, 20);
  assert.strictEqual(app.screen, 'result');
  assert.ok(app.result);
  assert.strictEqual(app.result.demo, false);
  assert.strictEqual(app.result.judgedCount, 74);
  assert.strictEqual(app.result.counts['Perfect+'], 74);
  assert.ok(storage.memory[CONFIG.STORAGE_KEYS.SYNC].best['sunny|normal|single'].score > 0);
  assert.strictEqual(app.saveFailed, false);
  assert.ok(app.getButtons().some((b) => b.id === 'result_back'));
  assert.ok(app.getButtons().some((b) => b.id === 'result_retry'));
  assert.ok(app.tapButton('result_back'));
  assert.strictEqual(app.screen, 'select');
  assert.strictEqual(app.session, null);
});

test('F04：触摸/鼠标连续转向：鼠标单次按下连续移动完成前若干音符并记录偏差样本', async () => {
  const { app, audio } = createApp();
  await launch(app, { songId: 'sunny', difficulty: 'normal', mode: 'single' });
  const session = app.session;
  let x = 360;
  let y = 800;
  app.handlePointerDown(3, x, y, 'mouse');
  for (let i = 0; i < 10; i += 1) {
    const note = session.notes[i];
    advanceAudioTo(app, audio, note.time + 20, 10);
    const dir = expectedDir(session, note);
    const v = VEC_BY_DIR[dir];
    x += v[0] * 8;
    y += v[1] * 8;
    app.handlePointerMove(3, x, y);
  }
  app.handlePointerUp(3, x, y);
  assert.ok(session.judgedCount >= 10);
  assert.strictEqual(session.counts['Perfect+'] + session.counts.Perfect + session.counts.Great >= 10, true);
  assert.ok(session.score > 0);
});

test('F02/F16：自动演示完整跑通但不写入成绩、背包、图鉴与学习值', async () => {
  const { app, audio, storage } = createApp();
  await launch(app, { songId: 'sunny', difficulty: 'normal', mode: 'single' }, true);
  assert.strictEqual(app.screen, 'play');
  let guard = 0;
  while (app.screen === 'play' && guard < 2000) {
    guard += 1;
    advanceAudio(app, audio, 100, 100);
  }
  assert.strictEqual(app.screen, 'result');
  assert.ok(app.result.demo);
  assert.strictEqual(app.result.judgedCount, 74);
  assert.ok(app.result.score > 0);
  assert.ok(app.result.counts['Perfect+'] === 74);
  assert.strictEqual(app.resultEvaluation, null);
  assert.strictEqual(storage.memory[CONFIG.STORAGE_KEYS.SYNC], undefined);
  assert.strictEqual(storage.memory[CONFIG.STORAGE_KEYS.GESTURES], undefined);
  assert.deepStrictEqual(app.sync.best, {});
  assert.strictEqual(audio.state.playing, false);
});

test('F10/F11：Boss 局先选技能，选中后开始；选技能前音频暂停且时间冻结', async () => {
  const { app, audio } = createApp();
  await launch(app, { songId: 'neon', difficulty: 'normal', mode: 'boss' });
  assert.strictEqual(app.screen, 'play');
  assert.strictEqual(app.session.state, 'skillSelect');
  assert.strictEqual(audio.state.playing, false);
  const ids = app.getButtons().map((b) => b.id);
  const skillButtons = ids.filter((id) => id.indexOf('skill_') === 0);
  assert.strictEqual(skillButtons.length, 3);
  const beforeTime = audio.getTimeMs();
  app.update(500);
  assert.strictEqual(audio.getTimeMs(), beforeTime);
  assert.ok(app.tapButton(skillButtons[0]));
  assert.strictEqual(app.session.state, 'playing');
  assert.strictEqual(audio.state.playing, true);
  assert.strictEqual(app.session.boss.selectedSkills.length, 1);
});

test('F06：全谱触碰 +30ms 样本下局自动校准 +8ms，并写入 cloudcat.gestures.v1', async () => {
  const { app, audio, storage } = createApp();
  await launch(app, { songId: 'sunny', difficulty: 'normal', mode: 'single' });
  const session = app.session;
  let x = 360;
  let y = 800;
  for (let i = 0; i < session.notes.length; i += 1) {
    const note = session.notes[i];
    // 每拍重新按下，偏差 +30ms
    advanceAudioTo(app, audio, note.time + 30, 10);
    const dir = expectedDir(session, note);
    const v = VEC_BY_DIR[dir];
    app.handlePointerDown(10, 360, 800, 'touch');
    app.handlePointerMove(10, 360 + v[0] * 8, 800 + v[1] * 8);
    app.handlePointerUp(10, 360 + v[0] * 8, 800 + v[1] * 8);
    x = 360;
    y = 800;
  }
  advanceAudio(app, audio, 500, 20);
  assert.strictEqual(app.screen, 'result');
  assert.ok(app.resultEvaluation);
  assert.strictEqual(app.resultEvaluation.normal.updated, true);
  assert.strictEqual(app.gestures.normalOffsetMs, 8);
  assert.strictEqual(storage.memory[CONFIG.STORAGE_KEYS.GESTURES].normalOffsetMs, 8);
  // 下一局载入学习值
  await launch(app, { songId: 'sunny', difficulty: 'normal', mode: 'single' });
  assert.strictEqual(app.session.clock.normalOffsetMs, 8);
  assert.strictEqual(app.session.clock.manualOffsetMs, app.sync.manualOffsetMs || 0);
});

test('F16/F03：存储失败时提示未保存、结果页仍可返回且旧记录不清零', async () => {
  const storage = createStorage();
  const sync = save.defaultSync();
  sync.best['sunny|normal|single'] = { score: 1234, maxCombo: 10 };
  save.saveSync(storage, sync);
  const { app, audio } = createApp({ storage });
  assert.strictEqual(app.sync.best['sunny|normal|single'].score, 1234);
  storage.failWrites = true;
  // 设置写入失败提示
  app.tapButton('settings');
  app.tapButton('setting_bgm');
  assert.ok(app.notice && app.notice.indexOf('存储失败') >= 0);
  // 对局结算写入失败
  await launch(app, { songId: 'sunny', difficulty: 'normal', mode: 'single' });
  const session = app.session;
  for (let i = 0; i < session.notes.length; i += 1) {
    const note = session.notes[i];
    advanceAudioTo(app, audio, note.time, 20);
    app.handleKeyDown(KEY_BY_DIR[expectedDir(session, note)]);
  }
  advanceAudio(app, audio, 500, 20);
  assert.strictEqual(app.screen, 'result');
  assert.strictEqual(app.saveFailed, true);
  // 内存中旧记录仍存在；存储中旧记录仍为 1234
  assert.strictEqual(app.sync.best['sunny|normal|single'].score, 1234);
  assert.strictEqual(storage.memory[CONFIG.STORAGE_KEYS.SYNC].best['sunny|normal|single'].score, 1234);
  assert.ok(app.tapButton('result_back'));
  assert.strictEqual(app.screen, 'select');
});

// ---------- 渲染冒烟 ----------
function createFakeCtx() {
  const ops = [];
  const state = {
    fillStyle: '',
    strokeStyle: '',
    lineWidth: 1,
    globalAlpha: 1,
    font: '',
    textAlign: '',
    textBaseline: '',
    imageSmoothingEnabled: true,
    lineCap: 'butt'
  };
  const handler = {
    get(target, prop) {
      if (prop in target) return target[prop];
      if (prop === 'shadowBlur') {
        ops.push('shadowBlur-access');
        return 0;
      }
      return function fakeOp() {
        ops.push(String(prop));
      };
    },
    set(target, prop, value) {
      if (prop === 'shadowBlur') ops.push('shadowBlur-set');
      target[prop] = value;
      return true;
    }
  };
  return { ctx: new Proxy(state, handler), state, ops };
}

test('渲染冒烟：所有页面与模式绘制不抛错、无 shadowBlur、无位图接口', async () => {
  const fake = createFakeCtx();
  const renderer = new Renderer(fake.ctx, CONFIG);
  const { app, audio } = createApp({ storage: createStorage() });
  app.renderer = renderer;

  renderer.draw(app); // home
  app.tapButton('cat');
  app.update(100);
  renderer.draw(app); // home cat reaction
  app.tapButton('start');
  app.tapButton('mode_rescue');
  renderer.draw(app); // select rescue
  app.tapButton('backHome');
  app.tapButton('settings');
  renderer.draw(app); // settings
  app.tapButton('backHomeFromSub');
  app.tapButton('shelter');
  renderer.draw(app); // shelter
  app.tapButton('backHomeFromSub');
  app.tapButton('guide');
  renderer.draw(app); // guide

  // 加载页与失败页
  app.screen = 'loading';
  app.pendingLoadSpec = { songId: 'sunny', difficulty: 'normal', mode: 'single' };
  renderer.draw(app);
  app.screen = 'loadError';
  app.loadError = 'audio_load_failed';
  renderer.draw(app);

  // 各模式对局
  await launch(app, { songId: 'sunny', difficulty: 'normal', mode: 'single' });
  advanceAudioTo(app, audio, 3200, 50);
  renderer.draw(app);
  app.update(1000);
  renderer.draw(app); // notice maybe
  app.onHide();

  await launch(app, { songId: 'sunny', difficulty: 'normal', mode: 'triple' });
  advanceAudioTo(app, audio, 4000, 50);
  renderer.draw(app);
  app.onHide();

  await launch(app, { songId: 'insomnia', difficulty: 'normal', mode: 'boss' });
  renderer.draw(app); // skill select overlay
  const skillBtn = app.getButtons().find((b) => b.kind === 'skill');
  app.tapButton(skillBtn.id);
  advanceAudioTo(app, audio, 3000, 50);
  renderer.draw(app);
  app.onHide();

  await launch(app, { songId: 'insomnia', difficulty: 'normal', mode: 'rescue', rescueEntry: 'full' });
  advanceAudioTo(app, audio, 16000, 100);
  renderer.draw(app);
  advanceAudioTo(app, audio, 25000, 100);
  renderer.draw(app);
  app.onHide();

  // 结算页（单轨/三轨/Boss/救援/演示）
  const baseResult = {
    songId: 'insomnia', difficulty: 'hard', mode: 'single', modeFamily: 'single', demo: false,
    finished: true, finishReason: 'complete', score: 12345, maxCombo: 66,
    counts: { 'Perfect+': 10, Perfect: 5, Great: 2, Good: 1, Miss: 1 }, judgedCount: 19, totalNotes: 390,
    stars: 20, resonanceTriggers: 1, items: { UP: 5, DOWN: 4, LEFT: 3, RIGHT: 2 }, theme: 'fruit',
    deviation: { count: 18, meanMs: 2.5, meanAbsMs: 8.1 }, lane: 0,
    routeRewards: { left: 1, right: 2, three: 1 }, modeResult: null
  };
  app.screen = 'result';
  app.result = Object.assign({}, baseResult);
  app.saveFailed = false;
  app.resultEvaluation = null;
  app.notice = null;
  renderer.draw(app);
  app.result = Object.assign({}, baseResult, {
    mode: 'triple', modeFamily: 'triple', demo: true
  });
  renderer.draw(app);
  app.result = Object.assign({}, baseResult, {
    mode: 'boss', modeFamily: 'boss',
    modeResult: { bossMaxHP: 1658, bossHP: 100, shield: 5, phase: 3, counters: 4, defeated: false, fragmentsAbsorbed: false, selectedSkills: ['shield'] }
  });
  renderer.draw(app);
  app.result = Object.assign({}, baseResult, {
    mode: 'rescue-full', modeFamily: 'rescue-full',
    rescue: { caught: 8, delivered: 4, pending: 4, lost: 1, deliveredIds: ['f-1-1'], shield: 2, traction: 1, claws: 0 },
    modeResult: { caught: 8, delivered: 4, pending: 4, lost: 1, deliveredIds: ['f-1-1'], shield: 2, traction: 1, claws: 0 }
  });
  app.saveFailed = true;
  renderer.draw(app);

  assert.strictEqual(fake.ops.indexOf('shadowBlur-set'), -1);
  assert.strictEqual(fake.ops.indexOf('shadowBlur-access'), -1);
  assert.ok(fake.ops.indexOf('fillRect') >= 0);
  assert.ok(fake.ops.indexOf('fillText') >= 0);
  assert.strictEqual(fake.ops.indexOf('drawImage'), -1);
});

(async () => {
  let passed = 0;
  let failed = 0;
  const failedNames = [];
  for (let i = 0; i < tests.length; i += 1) {
    const t = tests[i];
    try {
      await t.fn();
      passed += 1;
      console.log('PASS  ' + t.name);
    } catch (err) {
      failed += 1;
      failedNames.push(t.name);
      console.error('FAIL  ' + t.name);
      console.error('      ' + (err && err.stack ? err.stack.split('\n').slice(0, 4).join('\n      ') : err));
    }
  }
  console.log('\n共 ' + (passed + failed) + ' 项应用测试：通过 ' + passed + '，失败 ' + failed);
  if (failedNames.length) console.log('失败项：' + failedNames.join('；'));
  process.exit(failed > 0 ? 1 : 0);
})();
