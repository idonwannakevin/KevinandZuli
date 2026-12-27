'use strict';

const { CONFIG } = require('../config');

const W = CONFIG.LOGICAL_WIDTH;
const H = CONFIG.LOGICAL_HEIGHT;

function rect(x, y, w, h) {
  return { x, y, w, h };
}

const CAT_RECT = rect(210, 240, 300, 340);

function computeButtons(app) {
  const buttons = [];
  if (app.screen === 'home') {
    buttons.push({ id: 'cat', label: '', ...CAT_RECT, kind: 'cat' });
    buttons.push({ id: 'start', label: '开始游戏', ...rect(160, 740, 400, 130), kind: 'primary' });
    buttons.push({ id: 'shelter', label: '猫舍', ...rect(100, 920, 240, 120), kind: 'normal' });
    buttons.push({ id: 'guide', label: '玩法指南', ...rect(380, 920, 240, 120), kind: 'normal' });
    buttons.push({ id: 'settings', label: '设置', ...rect(100, 1080, 520, 110), kind: 'normal' });
    return buttons;
  }

  if (app.screen === 'select') {
    buttons.push({ id: 'backHome', label: '返回', ...rect(28, 28, 150, 96), kind: 'small' });
    const songIds = ['insomnia', 'neon', 'sunny'];
    songIds.forEach((id, i) => {
      buttons.push({
        id: 'song_' + id,
        label: id,
        ...rect(90, 170 + i * 112, 540, 100),
        kind: 'song'
      });
    });
    buttons.push({ id: 'diff_normal', label: '普通', ...rect(110, 530, 220, 100), kind: 'choice' });
    buttons.push({ id: 'diff_hard', label: '困难', ...rect(390, 530, 220, 100), kind: 'choice' });
    const modes = [
      { id: 'single', label: '经典单轨' },
      { id: 'triple', label: '三轨公路' },
      { id: 'boss', label: 'Boss 战' },
      { id: 'rescue', label: '夜航救援' }
    ];
    modes.forEach((m, i) => {
      const col = i % 2;
      const row = Math.floor(i / 2);
      buttons.push({
        id: 'mode_' + m.id,
        label: m.label,
        ...rect(100 + col * 270, 660 + row * 108, 250, 96),
        kind: 'choice'
      });
    });
    if (app.settingsDraft.mode === 'rescue') {
      buttons.push({ id: 'rescue_full', label: '整曲挑战', ...rect(100, 890, 240, 92), kind: 'choice' });
      buttons.push({ id: 'rescue_single', label: '单站速救', ...rect(380, 890, 240, 92), kind: 'choice' });
    }
    buttons.push({ id: 'autoDemo', label: '自动演示', ...rect(100, 1010, 240, 110), kind: 'normal' });
    buttons.push({ id: 'startRun', label: '开始', ...rect(380, 1010, 240, 110), kind: 'primary' });
    return buttons;
  }

  if (app.screen === 'settings') {
    const keys = [
      { id: 'sfx', label: '音效' },
      { id: 'bgm', label: '背景音乐' },
      { id: 'vibration', label: '振动' },
      { id: 'autoCalibration', label: '自动校准' },
      { id: 'minimalFx', label: '极简特效' },
      { id: 'ambienceMotion', label: '镜头律动' }
    ];
    keys.forEach((item, i) => {
      buttons.push({
        id: 'setting_' + item.id,
        key: item.id,
        label: item.label,
        ...rect(90, 150 + i * 98, 540, 88),
        kind: 'toggle'
      });
    });
    buttons.push({ id: 'offset_minus', label: '-5ms', ...rect(90, 780, 140, 100), kind: 'normal' });
    buttons.push({ id: 'offset_plus', label: '+5ms', ...rect(490, 780, 140, 100), kind: 'normal' });
    buttons.push({ id: 'offset_reset', label: '清零', ...rect(280, 780, 160, 100), kind: 'normal' });
    buttons.push({ id: 'backHomeFromSub', label: '返回', ...rect(260, 1130, 200, 100), kind: 'normal' });
    return buttons;
  }

  if (app.screen === 'guide' || app.screen === 'shelter') {
    buttons.push({ id: 'backHomeFromSub', label: '返回', ...rect(260, 1130, 200, 100), kind: 'normal' });
    if (app.screen === 'shelter') {
      CONFIG.PARTNERS.forEach((p, i) => {
        buttons.push({
          id: 'partner_' + p.id,
          partnerId: p.id,
          label: p.name,
          ...rect(90, 430 + i * 92, 540, 82),
          kind: 'partner'
        });
      });
      buttons.push({ id: 'partner_none', label: '不携带搭档', ...rect(180, 1010, 360, 90), kind: 'normal' });
    }
    return buttons;
  }

  if (app.screen === 'loadError') {
    buttons.push({ id: 'retryLoad', label: '重试', ...rect(160, 720, 400, 120), kind: 'primary' });
    buttons.push({ id: 'switchSong', label: '切歌', ...rect(160, 870, 400, 120), kind: 'normal' });
    return buttons;
  }

  if (app.screen === 'play' && app.session && app.session.state === 'skillSelect') {
    const choices = app.session.getSkillChoices();
    choices.forEach((c, i) => {
      buttons.push({
        id: 'skill_' + c.id,
        skillId: c.id,
        label: c.name,
        desc: c.desc,
        ...rect(110, 380 + i * 170, 500, 150),
        kind: 'skill'
      });
    });
    return buttons;
  }

  if (app.screen === 'result') {
    buttons.push({ id: 'result_back', label: '返回选曲', ...rect(70, 1010, 280, 120), kind: 'normal' });
    buttons.push({ id: 'result_retry', label: '再玩一次', ...rect(370, 1010, 280, 120), kind: 'primary' });
    return buttons;
  }

  return buttons;
}

function hitTest(buttons, x, y) {
  for (let i = buttons.length - 1; i >= 0; i -= 1) {
    const b = buttons[i];
    if (x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h) return b;
  }
  return null;
}

module.exports = { computeButtons, hitTest, CAT_RECT };
