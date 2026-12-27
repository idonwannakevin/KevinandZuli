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
