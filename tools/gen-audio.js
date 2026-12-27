'use strict';

/**
 * 程序化生成三首原创电子节拍音频（8-bit / 8kHz / mono WAV）。
 * 不使用任何未授权录音；音频与谱面的 BPM、时长一致，保证可离线播放。
 * 运行：node tools/gen-audio.js
 */
const fs = require('fs');
const path = require('path');
const { SONGS } = require('../src/data/catalog');

const SAMPLE_RATE = 8000;
const OUT_DIR = path.join(__dirname, '..', 'audio');

const TRACK_STYLE = {
  insomnia: {
    bassNotes: [55, 55, 65.41, 49],
    arp: [220, 261.63, 329.63, 392, 329.63, 261.63, 220, 196],
    arpStepBeats: 0.5,
    arpAmp: 0.16,
    hatAmp: 0.07,
    kickAmp: 0.38
  },
  neon: {
    bassNotes: [49, 61.74, 73.42, 55],
    arp: [293.66, 369.99, 440, 587.33, 440, 369.99, 293.66, 246.94],
    arpStepBeats: 0.25,
    arpAmp: 0.15,
    hatAmp: 0.09,
    kickAmp: 0.36
  },
  sunny: {
    bassNotes: [65.41, 73.42, 82.41, 65.41],
    arp: [329.63, 392, 440, 523.25, 440, 392, 329.63, 293.66],
    arpStepBeats: 0.5,
    arpAmp: 0.14,
    hatAmp: 0.05,
    kickAmp: 0.28
  }
};

function synthTrack(song) {
  const durationMs = song.durationMs;
  const totalSamples = Math.floor((durationMs / 1000) * SAMPLE_RATE);
  const out = new Float32Array(totalSamples);
  const beatMs = 60000 / song.bpm;
  const beatSamples = (beatMs / 1000) * SAMPLE_RATE;
  const style = TRACK_STYLE[song.id] || TRACK_STYLE.sunny;

  // 底鼓 + 贝斯（逐拍）
  const totalBeats = Math.ceil(durationMs / beatMs);
  for (let b = 0; b < totalBeats; b += 1) {
    const start = Math.floor(b * beatSamples);
    if (start >= totalSamples) break;
    // kick
    const kickLen = Math.min(Math.floor(0.11 * SAMPLE_RATE), totalSamples - start);
    for (let i = 0; i < kickLen; i += 1) {
      const t = i / SAMPLE_RATE;
      const p = i / kickLen;
      const freq = 130 * Math.pow(0.32, p);
      const phase = 2 * Math.PI * (130 * t * (1 - 0.34 * p));
      out[start + i] += Math.sin(phase) * Math.exp(-p * 5.5) * style.kickAmp;
    }
    // bass on beats 0,1,2,3 per bar
    const bassFreq = style.bassNotes[b % style.bassNotes.length];
    const bassLen = Math.min(Math.floor(beatSamples * 0.85), totalSamples - start);
    for (let i = 0; i < bassLen; i += 1) {
      const t = i / SAMPLE_RATE;
      const p = i / bassLen;
      const env = Math.min(1, p * 12) * Math.exp(-p * 2.2);
      const wave = Math.sin(2 * Math.PI * bassFreq * t) * 0.7 + Math.sin(2 * Math.PI * bassFreq * 2 * t) * 0.18;
      out[start + i] += wave * env * 0.22;
    }
    // 8 分踩镲
    const hatPos = Math.floor(start + beatSamples * 0.5);
    const hatLen = Math.min(Math.floor(0.035 * SAMPLE_RATE), totalSamples - hatPos);
    let seed = (b + 1) * 1103515245 + (song.id.length * 7919);
    for (let i = 0; i < hatLen && hatPos + i < totalSamples; i += 1) {
      seed = (seed * 1103515245 + 12345) & 0x7fffffff;
      const noise = (seed / 0x7fffffff) * 2 - 1;
      const p = i / hatLen;
      out[hatPos + i] += noise * Math.exp(-p * 8) * style.hatAmp;
    }
  }

  // 电子琶音/旋律
  const arpStepMs = beatMs * style.arpStepBeats;
  const arpSteps = Math.ceil(durationMs / arpStepMs);
  for (let s = 0; s < arpSteps; s += 1) {
    const start = Math.floor((s * arpStepMs / 1000) * SAMPLE_RATE);
    if (start >= totalSamples) break;
    const freq = style.arp[s % style.arp.length];
    const len = Math.min(Math.floor((arpStepMs / 1000) * SAMPLE_RATE * 0.9), totalSamples - start);
    for (let i = 0; i < len; i += 1) {
      const t = i / SAMPLE_RATE;
      const p = i / len;
      const env = Math.min(1, p * 25) * Math.exp(-p * 3.4);
      const wave = Math.sin(2 * Math.PI * freq * t) + 0.25 * Math.sin(2 * Math.PI * freq * 2 * t);
      out[start + i] += wave * env * style.arpAmp;
    }
  }

  // 首尾淡入淡出
  const fade = Math.floor(0.03 * SAMPLE_RATE);
  for (let i = 0; i < fade; i += 1) {
    out[i] *= i / fade;
    out[totalSamples - 1 - i] *= i / fade;
  }
  return out;
}

function writeWav8Bit(filePath, samples) {
  const dataSize = samples.length;
  const buffer = Buffer.alloc(44 + dataSize);
  buffer.write('RIFF', 0);
  buffer.writeUInt32LE(36 + dataSize, 4);
  buffer.write('WAVE', 8);
  buffer.write('fmt ', 12);
  buffer.writeUInt32LE(16, 16);
  buffer.writeUInt16LE(1, 20);
  buffer.writeUInt16LE(1, 22);
  buffer.writeUInt32LE(SAMPLE_RATE, 24);
  buffer.writeUInt32LE(SAMPLE_RATE, 28);
  buffer.writeUInt16LE(1, 32);
  buffer.writeUInt16LE(8, 34);
  buffer.write('data', 36);
  buffer.writeUInt32LE(dataSize, 40);
  for (let i = 0; i < dataSize; i += 1) {
    const v = Math.max(-1, Math.min(1, samples[i]));
    buffer[44 + i] = Math.max(0, Math.min(255, Math.round(v * 127 + 128)));
  }
  fs.writeFileSync(filePath, buffer);
  return buffer.length;
}

function synthSfx(durationMs, startFreq, endFreq, amp, decay, shape) {
  const n = Math.floor((durationMs / 1000) * SAMPLE_RATE);
  const out = new Float32Array(n);
  for (let i = 0; i < n; i += 1) {
    const p = i / n;
    const t = i / SAMPLE_RATE;
    const freq = startFreq + (endFreq - startFreq) * p;
    const phase = 2 * Math.PI * (startFreq * t + ((endFreq - startFreq) * t * t) / (2 * (durationMs / 1000)));
    const env = Math.min(1, p * 20) * Math.exp(-p * decay);
    let wave;
    if (shape === 'square') wave = Math.sign(Math.sin(phase));
    else if (shape === 'saw') wave = 2 * ((phase / (2 * Math.PI)) % 1) - 1;
    else if (shape === 'noise') {
      const seed = ((i + 1) * 1103515245 + 12345) & 0x7fffffff;
      wave = (seed / 0x7fffffff) * 2 - 1;
    } else wave = Math.sin(phase);
    out[i] = wave * env * amp;
  }
  return out;
}

fs.mkdirSync(OUT_DIR, { recursive: true });
let totalBytes = 0;
Object.keys(SONGS).forEach((id) => {
  const song = SONGS[id];
  const samples = synthTrack(song);
  const fileName = path.basename(song.audio);
  const bytes = writeWav8Bit(path.join(OUT_DIR, fileName), samples);
  totalBytes += bytes;
  console.log(song.title + ' -> ' + fileName + ' (' + bytes + ' bytes, ' + song.durationMs + ' ms)');
});

// 短促音效（全部 ≤180ms，低刺激；不遮蔽鼓点）
const SFX = {
  'sfx_perfect.wav': synthSfx(70, 1320, 1320, 0.5, 6, 'sine'),
  'sfx_great.wav': synthSfx(80, 990, 990, 0.42, 6, 'sine'),
  'sfx_good.wav': synthSfx(90, 660, 660, 0.36, 5, 'sine'),
  'sfx_miss.wav': synthSfx(120, 220, 140, 0.3, 4, 'saw'),
  'sfx_counter.wav': synthSfx(160, 520, 1200, 0.45, 4, 'square'),
  'sfx_charge.wav': synthSfx(180, 300, 760, 0.25, 2, 'sine'),
  'sfx_roar.wav': synthSfx(180, 0, 0, 0.3, 3, 'noise')
};
Object.keys(SFX).forEach((name) => {
  const bytes = writeWav8Bit(path.join(OUT_DIR, name), SFX[name]);
  totalBytes += bytes;
  console.log(name + ' (' + bytes + ' bytes)');
});
console.log('total audio bytes: ' + totalBytes);
