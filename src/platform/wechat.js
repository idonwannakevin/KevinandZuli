'use strict';

const { CONFIG } = require('../config');
const { CloudNightApp } = require('../game/app');
const { Renderer } = require('../game/renderer');
const { AudioService } = require('../game/audio');

/**
 * 微信小游戏入口：单 Canvas 2D、竖屏居中适配、触摸与生命周期。
 */
function bootWechat() {
  if (typeof wx === 'undefined') return null;
  const wxApi = wx;
  let sys = {};
  try {
    sys = wxApi.getSystemInfoSync() || {};
  } catch (err) {
    sys = {};
  }
  const windowWidth = sys.windowWidth || 375;
  const windowHeight = sys.windowHeight || 667;
  const pixelRatio = sys.pixelRatio || 1;

  const canvas = wxApi.createCanvas();
  const ctx = canvas.getContext('2d');
  const cw = Math.round(windowWidth * pixelRatio);
  const ch = Math.round(windowHeight * pixelRatio);
  canvas.width = cw;
  canvas.height = ch;

  // 逻辑 720×1280 等比居中适配（竖屏）
  const scale = Math.min(cw / CONFIG.LOGICAL_WIDTH, ch / CONFIG.LOGICAL_HEIGHT);
  const offsetX = (cw - CONFIG.LOGICAL_WIDTH * scale) / 2;
  const offsetY = (ch - CONFIG.LOGICAL_HEIGHT * scale) / 2;

  const storage = {
    getSync(key) {
      try {
        return wxApi.getStorageSync(key);
      } catch (err) {
        return null;
      }
    },
    setSync(key, value) {
      // 由存档模块捕获异常并提示未保存；这里直接抛出让其感知失败
      wxApi.setStorageSync(key, value);
    }
  };

  const renderer = new Renderer(ctx, CONFIG);
  const audio = new AudioService({
    mode: 'wechat',
    wxApi,
    settings: CONFIG.SETTINGS_DEFAULTS
  });
  const app = new CloudNightApp({ storage, audio, renderer });

  function toLogical(touch) {
    const px = touch.clientX * pixelRatio;
    const py = touch.clientY * pixelRatio;
    return {
      x: (px - offsetX) / scale,
      y: (py - offsetY) / scale
    };
  }

  function firstTouch(event) {
    if (!event) return null;
    if (event.changedTouches && event.changedTouches.length > 0) return event.changedTouches[0];
    if (event.touches && event.touches.length > 0) return event.touches[0];
    return null;
  }

  if (typeof wxApi.onTouchStart === 'function') {
    wxApi.onTouchStart((event) => {
      const t = firstTouch(event);
      if (!t) return;
      const p = toLogical(t);
      app.handlePointerDown(t.identifier, p.x, p.y, 'touch');
    });
  }
  if (typeof wxApi.onTouchMove === 'function') {
    wxApi.onTouchMove((event) => {
      const t = firstTouch(event);
      if (!t) return;
      const p = toLogical(t);
      app.handlePointerMove(t.identifier, p.x, p.y);
    });
  }
  if (typeof wxApi.onTouchEnd === 'function') {
    wxApi.onTouchEnd((event) => {
      const t = firstTouch(event);
      if (!t) return;
      const p = toLogical(t);
      app.handlePointerUp(t.identifier, p.x, p.y);
    });
  }
  if (typeof wxApi.onTouchCancel === 'function') {
    wxApi.onTouchCancel((event) => {
      const t = firstTouch(event);
      const id = t ? t.identifier : undefined;
      app.handlePointerCancel(id);
    });
  }
  if (typeof wxApi.onHide === 'function') {
    wxApi.onHide(() => app.onHide());
  }
  if (typeof wxApi.onShow === 'function') {
    wxApi.onShow(() => {
      app.onShow();
      last = nowMs();
    });
  }
  if (typeof wxApi.onMemoryWarning === 'function') {
    wxApi.onMemoryWarning(() => app.onMemoryWarning());
  }

  function nowMs() {
    if (typeof performance !== 'undefined' && typeof performance.now === 'function') {
      return performance.now();
    }
    return Date.now();
  }
  const raf = typeof requestAnimationFrame === 'function'
    ? requestAnimationFrame
    : (cb) => setTimeout(() => cb(nowMs()), 16);
  let last = nowMs();
  function frame() {
    const now = nowMs();
    let dt = now - last;
    last = now;
    if (dt < 0) dt = 0;
    if (dt > 100) dt = 100;
    app.update(dt);
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, cw, ch);
    ctx.fillStyle = '#05070D';
    ctx.fillRect(0, 0, cw, ch);
    ctx.setTransform(scale, 0, 0, scale, offsetX, offsetY);
    app.render();
    raf(frame);
  }
  raf(frame);
  return app;
}

module.exports = { bootWechat };
