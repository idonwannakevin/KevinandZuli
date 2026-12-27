'use strict';

const { CONFIG } = require('../config');
const { CloudNightApp } = require('../game/app');
const { Renderer } = require('../game/renderer');
const { AudioService } = require('../game/audio');

function bootWeb() {
  const canvas = document.getElementById('game');
  if (!canvas) return null;
  const ctx = canvas.getContext('2d');
  const dpr = Math.min(3, (typeof window !== 'undefined' && window.devicePixelRatio) || 1);
  canvas.width = CONFIG.LOGICAL_WIDTH * dpr;
  canvas.height = CONFIG.LOGICAL_HEIGHT * dpr;

  const storage = {
    getSync(key) {
      try {
        return window.localStorage.getItem(key);
      } catch (err) {
        return null;
      }
    },
    setSync(key, value) {
      // 写入失败时向上抛出，供存档模块报告“未保存”
      window.localStorage.setItem(key, JSON.stringify(value));
    }
  };

  const renderer = new Renderer(ctx, CONFIG);
  const audio = new AudioService({ mode: 'web', settings: CONFIG.SETTINGS_DEFAULTS });
  const app = new CloudNightApp({ storage, audio, renderer });
  window.CN_APP = app;

  function logicalPoint(clientX, clientY) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((clientX - rect.left) / rect.width) * CONFIG.LOGICAL_WIDTH,
      y: ((clientY - rect.top) / rect.height) * CONFIG.LOGICAL_HEIGHT
    };
  }

  let activePointer = null;
  canvas.addEventListener('pointerdown', (e) => {
    if (activePointer !== null) return; // 第二触点忽略
    activePointer = e.pointerId;
    try {
      canvas.setPointerCapture(e.pointerId);
    } catch (err) {
      // 忽略
    }
    const p = logicalPoint(e.clientX, e.clientY);
    const source = e.pointerType === 'mouse' ? 'mouse' : 'touch';
    app.handlePointerDown(e.pointerId, p.x, p.y, source);
  });
  canvas.addEventListener('pointermove', (e) => {
    if (e.pointerId !== activePointer && app.screen === 'play') return;
    const p = logicalPoint(e.clientX, e.clientY);
    app.handlePointerMove(e.pointerId, p.x, p.y);
  });
  const releasePointer = (e) => {
    if (e.pointerId !== activePointer && app.screen === 'play') return;
    const p = logicalPoint(e.clientX, e.clientY);
    app.handlePointerUp(e.pointerId, p.x, p.y);
    if (activePointer === e.pointerId) activePointer = null;
  };
  canvas.addEventListener('pointerup', releasePointer);
  canvas.addEventListener('pointercancel', (e) => {
    if (e.pointerId === activePointer) activePointer = null;
    app.handlePointerCancel(e.pointerId);
  });
  canvas.addEventListener('contextmenu', (e) => e.preventDefault());

  window.addEventListener('keydown', (e) => {
    const handled = app.handleKeyDown(e.code);
    if (handled || (app.screen === 'play' && e.code.indexOf('Arrow') === 0)) {
      e.preventDefault();
    }
  });
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) app.onHide();
    else app.onShow();
  });
  window.addEventListener('blur', () => {
    // 失去焦点按中止处理（自动演示也终止，不结算）
    app.onHide();
  });

  let last = performance.now();
  function frame(now) {
    let dt = now - last;
    last = now;
    if (dt < 0) dt = 0;
    if (dt > 100) dt = 100;
    app.update(dt);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    app.render();
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
  return app;
}

if (typeof window !== 'undefined') {
  window.CNV_BOOTSTRAP = { bootWeb };
}

module.exports = { bootWeb };
