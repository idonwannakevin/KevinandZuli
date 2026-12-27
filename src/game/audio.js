'use strict';

const { CONFIG } = require('../config');

const SFX_FILES = {
  perfect: 'audio/sfx_perfect.wav',
  great: 'audio/sfx_great.wav',
  good: 'audio/sfx_good.wav',
  miss: 'audio/sfx_miss.wav',
  counter: 'audio/sfx_counter.wav',
  charge: 'audio/sfx_charge.wav',
  roar: 'audio/sfx_roar.wav'
};

const SFX_TONES = {
  perfect: [1320, 0.07],
  great: [990, 0.08],
  good: [660, 0.09],
  miss: [180, 0.12],
  counter: [760, 0.16],
  charge: [420, 0.18],
  roar: [120, 0.18]
};

/**
 * 音频/振动服务：
 * - web：HTMLAudioElement 播放音乐 + WebAudio 振荡器音效；
 * - wechat：wx.createInnerAudioContext + 包内 WAV 音效；
 * - 无音频环境（Node 测试）下降级为空实现。
 */
class AudioService {
  constructor(options) {
    const opts = options || {};
    this.mode = opts.mode || 'auto';
    this.wxApi = opts.wxApi || null;
    this.settings = opts.settings || Object.assign({}, CONFIG.SETTINGS_DEFAULTS);
    this.audioEl = null;
    this.wxMusic = null;
    this.currentSongId = null;
    this.loaded = false;
    this.playingFlag = false;
    this.fallbackStartMs = 0;
    this.fallbackElapsedMs = 0;
    this.sfxContexts = {};
    this.webAudioCtx = null;
    this.lastVibrateAt = -Infinity;
    this.onError = opts.onError || null;
    this.destroyed = false;
    if (this.mode === 'auto') {
      if (this.wxApi && typeof this.wxApi.createInnerAudioContext === 'function') this.mode = 'wechat';
      else if (typeof Audio !== 'undefined') this.mode = 'web';
      else this.mode = 'none';
    }
  }

  updateSettings(settings) {
    this.settings = settings;
    if (!settings.bgm && this.playingFlag) {
      this.pause();
    }
  }

  loadTrack(song) {
    this.stop();
    this.currentSongId = song.id;
    this.loaded = false;
    const self = this;
    if (this.mode === 'web' && typeof Audio !== 'undefined') {
      return new Promise((resolve, reject) => {
        let settled = false;
        const el = new Audio();
        el.preload = 'auto';
        el.src = song.audio;
        this.audioEl = el;
        const ok = () => {
          if (settled) return;
          settled = true;
          self.loaded = true;
          resolve();
        };
        const fail = () => {
          if (settled) return;
          settled = true;
          self.loaded = false;
          reject(new Error('audio_load_failed'));
        };
        el.addEventListener('canplaythrough', ok);
        el.addEventListener('loadeddata', ok);
        el.addEventListener('error', fail);
        try {
          el.load();
        } catch (err) {
          fail();
          return;
        }
        // 某些浏览器对本地 WAV 不触发 canplaythrough，稍后兜底
        setTimeout(() => {
          if (!settled && el.readyState >= 2) ok();
        }, 600);
      });
    }
    if (this.mode === 'wechat' && this.wxApi) {
      return new Promise((resolve, reject) => {
        let settled = false;
        try {
          const ctx = this.wxApi.createInnerAudioContext();
          ctx.src = song.audio;
          ctx.autoplay = false;
          ctx.loop = false;
          this.wxMusic = ctx;
          const ok = () => {
            if (settled) return;
            settled = true;
            self.loaded = true;
            resolve();
          };
          const fail = () => {
            if (settled) return;
            settled = true;
            self.loaded = false;
            if (typeof self.onError === 'function') self.onError('audio_load_failed');
            reject(new Error('audio_load_failed'));
          };
          if (typeof ctx.onCanplay === 'function') ctx.onCanplay(ok);
          if (typeof ctx.onError === 'function') ctx.onError(fail);
          setTimeout(() => {
            if (!settled) ok();
          }, 900);
        } catch (err) {
          reject(new Error('audio_load_failed'));
        }
      });
    }
    this.loaded = true;
    this.fallbackStartMs = Date.now();
    this.fallbackElapsedMs = 0;
    return Promise.resolve();
  }

  play() {
    if (this.settings && this.settings.bgm === false) return;
    if (!this.loaded) return;
    this.playingFlag = true;
    if (this.mode === 'web' && this.audioEl) {
      try {
        const p = this.audioEl.play();
        if (p && typeof p.catch === 'function') p.catch(() => {});
      } catch (err) {
        // 忽略自动播放被拦截
      }
      return;
    }
    if (this.mode === 'wechat' && this.wxMusic) {
      try {
        this.wxMusic.play();
      } catch (err) {
        // 忽略
      }
      this.fallbackStartMs = Date.now();
      return;
    }
    this.fallbackStartMs = Date.now();
  }

  pause() {
    if (this.playingFlag) {
      this.fallbackElapsedMs = this.getTimeMs();
    }
    this.playingFlag = false;
    if (this.mode === 'web' && this.audioEl) {
      try {
        this.audioEl.pause();
      } catch (err) {
        // 忽略
      }
    } else if (this.mode === 'wechat' && this.wxMusic) {
      try {
        this.wxMusic.pause();
      } catch (err) {
        // 忽略
      }
    }
  }

  seek(ms) {
    const seconds = Math.max(0, ms) / 1000;
    if (this.mode === 'web' && this.audioEl) {
      try {
        this.audioEl.currentTime = seconds;
      } catch (err) {
        // 忽略
      }
    } else if (this.mode === 'wechat' && this.wxMusic) {
      try {
        this.wxMusic.seek(seconds);
      } catch (err) {
        // 忽略
      }
    }
    this.fallbackElapsedMs = Math.max(0, ms);
    this.fallbackStartMs = Date.now();
  }

  stop() {
    this.pause();
    this.seek(0);
    if (this.mode === 'web' && this.audioEl) {
      try {
        this.audioEl.src = '';
      } catch (err) {
        // 忽略
      }
      this.audioEl = null;
    } else if (this.mode === 'wechat' && this.wxMusic) {
      try {
        if (typeof this.wxMusic.destroy === 'function') this.wxMusic.destroy();
      } catch (err) {
        // 忽略
      }
      this.wxMusic = null;
    }
    this.playingFlag = false;
    this.loaded = false;
  }

  getTimeMs() {
    if (this.mode === 'web' && this.audioEl && typeof this.audioEl.currentTime === 'number') {
      return Math.max(0, this.audioEl.currentTime * 1000);
    }
    if (this.mode === 'wechat' && this.wxMusic && typeof this.wxMusic.currentTime === 'number') {
      return Math.max(0, this.wxMusic.currentTime * 1000);
    }
    if (this.playingFlag) {
      return this.fallbackElapsedMs + (Date.now() - this.fallbackStartMs);
    }
    return this.fallbackElapsedMs;
  }

  isPlaying() {
    return this.playingFlag;
  }

  playSfx(name) {
    if (!this.settings || this.settings.sfx === false) return false;
    if (this.mode === 'web') {
      if (typeof AudioContext !== 'undefined' || typeof webkitAudioContext !== 'undefined') {
        try {
          const Ctor = typeof AudioContext !== 'undefined' ? AudioContext : webkitAudioContext;
          if (!this.webAudioCtx) this.webAudioCtx = new Ctor();
          const ctx = this.webAudioCtx;
          const tone = SFX_TONES[name] || [660, 0.08];
          const osc = ctx.createOscillator();
          const gain = ctx.createGain();
          const now = ctx.currentTime;
          osc.type = name === 'roar' || name === 'miss' ? 'sawtooth' : 'sine';
          osc.frequency.setValueAtTime(tone[0], now);
          gain.gain.setValueAtTime(0.12, now);
          gain.gain.exponentialRampToValueAtTime(0.001, now + tone[1]);
          osc.connect(gain);
          gain.connect(ctx.destination);
          osc.start(now);
          osc.stop(now + tone[1]);
          return true;
        } catch (err) {
          // fallthrough
        }
      }
      if (typeof Audio !== 'undefined' && SFX_FILES[name]) {
        try {
          const a = new Audio(SFX_FILES[name]);
          const p = a.play();
          if (p && typeof p.catch === 'function') p.catch(() => {});
          return true;
        } catch (err) {
          return false;
        }
      }
      return false;
    }
    if (this.mode === 'wechat' && this.wxApi) {
      try {
        const file = SFX_FILES[name];
        if (!file) return false;
        let ctx = this.sfxContexts[name];
        if (!ctx) {
          ctx = this.wxApi.createInnerAudioContext();
          ctx.src = file;
          this.sfxContexts[name] = ctx;
        }
        if (typeof ctx.seek === 'function') ctx.seek(0);
        ctx.play();
        return true;
      } catch (err) {
        return false;
      }
    }
    return false;
  }

  /**
   * 振动：独立开关 + 连续普通命中冷却（400ms，密集时 780ms）。
   */
  vibrate(strength, combo) {
    if (!this.settings || this.settings.vibration === false) return false;
    const now = Date.now();
    const cooldown = (combo || 0) >= 8
      ? CONFIG.FEEDBACK.VIBRATION_DENSE_COOLDOWN_MS
      : CONFIG.FEEDBACK.VIBRATION_COOLDOWN_MS;
    if (now - this.lastVibrateAt < cooldown) return false;
    this.lastVibrateAt = now;
    const type = strength === 'strong' ? 'heavy' : 'light';
    if (this.mode === 'wechat' && this.wxApi && typeof this.wxApi.vibrateShort === 'function') {
      try {
        this.wxApi.vibrateShort({ type });
      } catch (err) {
        // 设备不支持时继续游戏
      }
      return true;
    }
    if (this.mode === 'web' && typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
      try {
        navigator.vibrate(strength === 'strong' ? [30] : [10]);
      } catch (err) {
        // 忽略
      }
      return true;
    }
    return false;
  }

  destroy() {
    this.stop();
    if (this.webAudioCtx) {
      try {
        this.webAudioCtx.close();
      } catch (err) {
        // 忽略
      }
      this.webAudioCtx = null;
    }
    this.destroyed = true;
  }
}

module.exports = { AudioService, SFX_FILES };
