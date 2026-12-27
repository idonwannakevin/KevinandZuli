'use strict';

const { CONFIG } = require('../config');
const { SONGS } = require('../data/catalog');

const C = CONFIG.COLOR;
const W = CONFIG.LOGICAL_WIDTH;
const H = CONFIG.LOGICAL_HEIGHT;
const JUDGE_Y = 1000;
const NOTE_TOP_Y = 170;

const GRADE_TEXT_COLORS = {
  'Perfect+': '#FFE066',
  Perfect: '#7CFFCB',
  Great: '#57C7FF',
  Good: '#B6A7FF',
  Miss: '#FF6B6B'
};

function rgba(hex, alpha) {
  const h = hex.replace('#', '');
  const num = parseInt(h, 16);
  const r = (num >> 16) & 255;
  const g = (num >> 8) & 255;
  const b = num & 255;
  return 'rgba(' + r + ',' + g + ',' + b + ',' + alpha + ')';
}

function traceArrow(ctx, x, y, direction, size, color) {
  ctx.save();
  ctx.translate(x, y);
  const angle = { UP: 0, RIGHT: Math.PI / 2, DOWN: Math.PI, LEFT: -Math.PI / 2 }[direction] || 0;
  ctx.rotate(angle);
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(0, -size);
  ctx.lineTo(size * 0.8, size * 0.5);
  ctx.lineTo(size * 0.28, size * 0.5);
  ctx.lineTo(size * 0.28, size);
  ctx.lineTo(-size * 0.28, size);
  ctx.lineTo(-size * 0.28, size * 0.5);
  ctx.lineTo(-size * 0.8, size * 0.5);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

class Renderer {
  constructor(ctx, config) {
    this.ctx = ctx;
    this.config = config || CONFIG;
  }

  draw(app) {
    const ctx = this.ctx;
    if (!ctx) return;
    ctx.imageSmoothingEnabled = false;
    ctx.clearRect(0, 0, W, H);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    switch (app.screen) {
      case 'home':
        this._drawHome(app);
        break;
      case 'select':
        this._drawSelect(app);
        break;
      case 'settings':
        this._drawSettings(app);
        break;
      case 'guide':
        this._drawGuide(app);
        break;
      case 'shelter':
        this._drawShelter(app);
        break;
      case 'play':
        this._drawPlay(app);
        break;
      case 'loading':
        this._drawLoading(app);
        break;
      case 'loadError':
        this._drawLoadError(app);
        break;
      case 'result':
        this._drawResult(app);
        break;
      default:
        break;
    }
    this._drawButtons(app);
    this._drawNotice(app);
  }

  _bg(app, cloud) {
    const ctx = this.ctx;
    ctx.fillStyle = cloud ? '#1B3A63' : C.bgCyber;
    ctx.fillRect(0, 0, W, H);
    if (cloud) {
      ctx.fillStyle = 'rgba(255,255,255,0.08)';
      for (let i = 0; i < 8; i += 1) {
        const x = ((i * 173 + 60) % W) - 60;
        const y = 120 + ((i * 97) % 520);
        ctx.beginPath();
        ctx.ellipse(x, y, 90, 34, 0, 0, Math.PI * 2);
        ctx.fill();
      }
    } else {
      ctx.fillStyle = 'rgba(37,230,214,0.06)';
      for (let i = 0; i < 12; i += 1) {
        const x = (i * 131 + 30) % W;
        const y = 90 + ((i * 83) % 560);
        ctx.fillRect(x, y, 6, 6);
      }
      ctx.fillStyle = 'rgba(255,77,109,0.05)';
      ctx.fillRect(0, 760, W, 6);
    }
  }

  _title(text, y, size) {
    const ctx = this.ctx;
    ctx.fillStyle = C.white;
    ctx.font = 'bold ' + (size || 54) + 'px sans-serif';
    ctx.fillText(text, W / 2, y || 100);
  }

  _text(text, x, y, color, size, align) {
    const ctx = this.ctx;
    ctx.fillStyle = color || C.white;
    ctx.font = (size || 26) + 'px sans-serif';
    ctx.textAlign = align || 'center';
    ctx.fillText(text, x, y);
    ctx.textAlign = 'center';
  }

  // ---------- 首页 ----------
  _drawHome(app) {
    this._bg(app, true);
    this._title('云团夜航', 140, 64);
    this._text('单指跟拍 · 云上音乐跑酷', W / 2, 205, C.dim, 26);

    const cx = 360;
    const cy = 410;
    const reaction = app.catReaction;
    const rt = app.wallMs - app.catReactionAt;
    let jump = 0;
    let squish = 1;
    if (reaction === 'jump' && rt < 420) {
      jump = -Math.sin((rt / 420) * Math.PI) * 46;
    }
    if (reaction === 'paw' && rt < 360) {
      squish = 1 + Math.sin((rt / 360) * Math.PI) * 0.04;
    }
    this._drawFrontCat(cx, cy + jump, squish, app.wallMs, reaction, rt);
    this._text('点我互动', cx, 600, C.dim, 22);
  }

  _drawFrontCat(cx, cy, squish, wallMs, reaction, reactionT) {
    const ctx = this.ctx;
    ctx.save();
    ctx.translate(cx, cy + 230);
    ctx.scale(1, squish);
    // 尾巴
    const tailWave = Math.sin(wallMs / 260) * 18;
    ctx.strokeStyle = C.cat;
    ctx.lineWidth = 16;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(95, -70);
    ctx.quadraticCurveTo(170 + tailWave, -120, 150 + tailWave, -200);
    ctx.stroke();
    ctx.lineCap = 'butt';
    // 身体
    ctx.fillStyle = C.cat;
    ctx.beginPath();
    ctx.ellipse(0, -70, 112, 128, 0, 0, Math.PI * 2);
    ctx.fill();
    // 围巾
    ctx.fillStyle = C.scarf;
    ctx.fillRect(-112, -150, 224, 26);
    ctx.fillRect(-90, -130, 46, 66);
    // 背包
    ctx.fillStyle = C.backpack;
    ctx.fillRect(-140, -100, 40, 90);
    ctx.fillStyle = 'rgba(0,0,0,0.18)';
    ctx.fillRect(-134, -82, 28, 18);
    // 耳朵
    ctx.fillStyle = C.cat;
    ctx.beginPath();
    ctx.moveTo(-100, -260);
    ctx.lineTo(-48, -340);
    ctx.lineTo(-8, -268);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(100, -260);
    ctx.lineTo(48, -340);
    ctx.lineTo(8, -268);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#FFC2C9';
    ctx.beginPath();
    ctx.moveTo(-82, -270);
    ctx.lineTo(-52, -316);
    ctx.lineTo(-28, -272);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(82, -270);
    ctx.lineTo(52, -316);
    ctx.lineTo(28, -272);
    ctx.closePath();
    ctx.fill();
    // 头
    ctx.fillStyle = C.cat;
    ctx.beginPath();
    ctx.ellipse(0, -210, 126, 104, 0, 0, Math.PI * 2);
    ctx.fill();
    // 眼睛：眨眼循环
    const blink = wallMs % 4200 < 160;
    ctx.fillStyle = '#1B2338';
    if (blink) {
      ctx.fillRect(-62, -214, 34, 6);
      ctx.fillRect(28, -214, 34, 6);
    } else {
      ctx.beginPath();
      ctx.arc(-45, -214, 15, 0, Math.PI * 2);
      ctx.arc(45, -214, 15, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath();
      ctx.arc(-50, -220, 5, 0, Math.PI * 2);
      ctx.arc(40, -220, 5, 0, Math.PI * 2);
      ctx.fill();
    }
    // 鼻嘴
    ctx.fillStyle = '#FF8FA3';
    ctx.beginPath();
    ctx.moveTo(0, -172);
    ctx.lineTo(-12, -186);
    ctx.lineTo(12, -186);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#1B2338';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(-14, -166, 14, 0, Math.PI);
    ctx.arc(14, -166, 14, 0, Math.PI);
    ctx.stroke();
    // 举爪反应
    let pawLift = 0;
    if (reaction === 'paw' && reactionT < 800) {
      pawLift = Math.sin(Math.min(1, reactionT / 800) * Math.PI) * 120;
    }
    ctx.fillStyle = C.cat;
    ctx.beginPath();
    ctx.ellipse(-100, -70 - pawLift, 36, 64, -0.25, 0, Math.PI * 2);
    ctx.ellipse(100, -70, 36, 64, 0.25, 0, Math.PI * 2);
    ctx.fill();
    if (reaction === 'expression' && reactionT < 900) {
      this._text('♪', 92, -270, C.gold, 46);
    }
    ctx.restore();
  }

  // ---------- 准备页 ----------
  _drawSelect(app) {
    this._bg(app, true);
    this._title('出发准备', 86, 46);
    const d = app.settingsDraft;
    app.getButtons()
      .filter((b) => b.kind === 'song')
      .forEach((b) => {
        const song = SONGS[b.label];
        const selected = d.songId === song.id;
        const ctx = this.ctx;
        ctx.fillStyle = selected ? rgba(C.accent, 0.24) : 'rgba(255,255,255,0.07)';
        ctx.fillRect(b.x, b.y, b.w, b.h);
        ctx.strokeStyle = selected ? C.accent : 'rgba(255,255,255,0.2)';
        ctx.lineWidth = selected ? 4 : 2;
        ctx.strokeRect(b.x + 2, b.y + 2, b.w - 4, b.h - 4);
        this._text(song.title, b.x + 24, b.y + 32, C.white, 30, 'left');
        this._text('BPM ' + song.bpm + ' · ' + this._formatDuration(song.durationMs), b.x + 24, b.y + 68, C.dim, 22, 'left');
        const counts = song.counts;
        this._text('普通 ' + counts.normal + ' / 困难 ' + counts.hard, b.x + b.w - 24, b.y + 50, C.gold, 22, 'right');
        if (song.id === 'insomnia') {
          this._text('救援指定', b.x + b.w - 24, b.y + 78, C.accent, 18, 'right');
        }
      });
    this._text('难度', 90, 508, C.dim, 22, 'left');
    this._text('模式', 90, 640, C.dim, 22, 'left');
    if (d.mode === 'rescue') {
      this._text('选择不同歌曲时救援将使用 Insomnia 并保留难度', W / 2, 690, C.gold, 20);
    }
  }

  _formatDuration(ms) {
    const total = Math.round(ms / 1000);
    const m = Math.floor(total / 60);
    const s = total % 60;
    return (m < 10 ? '0' : '') + m + ':' + (s < 10 ? '0' : '') + s;
  }

  // ---------- 设置 ----------
  _drawSettings(app) {
    this._bg(app, false);
    this._title('设置', 86, 46);
    this._text('手动偏移：' + (app.sync.manualOffsetMs || 0) + ' ms', W / 2, 748, C.gold, 26);
    this._text('修改手动偏移会清除旧学习值；自动校准在局后生效', W / 2, 900, C.dim, 22);
    this._text('已学习偏差：普通 ' + (app.gestures.normalOffsetMs || 0) + ' ms / 连滑 ' + (app.gestures.chainOffsetMs || 0) + ' ms', W / 2, 944, C.dim, 20);
    this._text('关闭音效不会暂停背景音乐；振动与特效可独立关闭', W / 2, 1020, C.dim, 20);
  }

  // ---------- 指南 ----------
  _drawGuide(app) {
    this._bg(app, true);
    this._title('玩法指南', 86, 46);
    const lines = [
      '上滑 跳跃　下滑 滑铲　左/右滑 闪避或换路',
      '同一根手指可连续转向：画圈、小幅折返、慢滑都能接',
      '音符中心到达判定线时判定；方向正确且偏差在窗口内命中',
      '经典单轨：四向音符；三轨公路：左右换路、上下保持当前道路',
      'Boss 战：命中标记音符格挡，漏标记扣盾；Perfect 积蓄能量反击',
      '夜航救援：躲雷、上滑接猫、落地后命中推进护送达猫回家',
      '自动演示不写入成绩、背包、图鉴与学习值',
      '键盘调试：方向键 / WASD（不使用手势补偿）'
    ];
    lines.forEach((line, i) => {
      this._text(line, W / 2, 210 + i * 78, i === lines.length - 1 ? C.gold : C.white, 24);
    });
  }

  // ---------- 猫舍 ----------
  _drawShelter(app) {
    this._bg(app, true);
    this._title('猫舍', 86, 46);
    this._text('已收集猫咪图鉴：' + app.sync.collection.length + ' 只 · 累计送达 ' + app.sync.rescue.totalDelivered + ' 只', W / 2, 170, C.accent, 24);
    this._text('每局最多携带一只搭档；搭档随累计送达解锁', W / 2, 375, C.dim, 22);
  }

  // ---------- 加载 ----------
  _drawLoading(app) {
    this._bg(app, false);
    this._title('加载中', 560, 44);
    this._text(app.pendingLoadSpec ? SONGS[app.pendingLoadSpec.songId].title : '', W / 2, 640, C.dim, 26);
  }

  _drawLoadError(app) {
    this._bg(app, false);
    this._title('资源加载失败', 420, 46);
    this._text('无法读取音频资源，已阻止进入静音空跑', W / 2, 520, C.danger, 24);
    this._text(app.loadError || '', W / 2, 570, C.dim, 20);
    this._text('请重试或切换歌曲', W / 2, 640, C.dim, 24);
  }

  // ---------- 对局 ----------
  _drawPlay(app) {
    const ctx = this.ctx;
    const session = app.session;
    if (!session) return;
    const song = SONGS[session.songId];
    const cloud = song.map === 'cloud';
    this._bg(app, cloud);
    const beatMs = session.beatMs;
    const pulse = 0.5 + 0.5 * Math.sin((session.timeMs / beatMs) * Math.PI * 2);
    const motion = app.sync.settings.ambienceMotion ? pulse * 14 : 0;
    if (!cloud && !app.sync.settings.minimalFx) {
      ctx.fillStyle = rgba(C.accent, 0.05 + pulse * 0.05);
      ctx.fillRect(0, 0, W, H);
    }
    this._drawRoad(session, song, motion, app);
    this._drawNotes(app, session, cloud);
    this._drawCatRunner(app, session, cloud);
    this._drawPreview(app, session);
    this._drawHud(app, session, song);
    this._drawModeHud(app, session);
    this._drawJudgmentFeedback(app, session);
    if (session.state === 'skillSelect') {
      ctx.fillStyle = 'rgba(5,8,20,0.82)';
      ctx.fillRect(0, 0, W, H);
      this._title('选择技能', 240, 46);
      this._text('转阶段暂停音乐与判定，选定后预备两拍', W / 2, 300, C.dim, 22);
    } else if (session.state === 'prep') {
      ctx.fillStyle = 'rgba(5,8,20,0.55)';
      ctx.fillRect(0, 0, W, H);
      this._title('预备', 560, 50);
      this._text('两拍后从原位置恢复', W / 2, 630, C.dim, 24);
    }
  }

  _drawRoad(session, song, motion, app) {
    const ctx = this.ctx;
    const skyColor = song.map === 'cloud' ? '#1B3A63' : C.bgCyber;
    ctx.fillStyle = skyColor;
    ctx.fillRect(0, 0, W, H);
    // 地平线/云层
    ctx.fillStyle = song.map === 'cloud' ? 'rgba(255,255,255,0.07)' : 'rgba(37,230,214,0.05)';
    for (let i = 0; i < 5; i += 1) {
      const x = ((i * 211 + 70 - motion) % (W + 160)) - 80;
      const y = 260 + ((i * 97) % 380);
      ctx.beginPath();
      ctx.ellipse(x, y, song.map === 'cloud' ? 110 : 50, 30, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    // 判定线
    ctx.fillStyle = C.accent;
    ctx.fillRect(24, JUDGE_Y, W - 48, 6);
    ctx.fillStyle = rgba(C.accent, 0.25);
    ctx.fillRect(24, JUDGE_Y - 4, W - 48, 14);
    if (session.mode === 'triple') {
      const lanes = [-1, 0, 1];
      lanes.forEach((lane) => {
        const x = this._laneX(lane);
        ctx.fillStyle = 'rgba(30,52,92,0.75)';
        ctx.fillRect(x - 96, NOTE_TOP_Y, 192, JUDGE_Y - NOTE_TOP_Y);
        ctx.strokeStyle = rgba(C.laneEdge, 0.45);
        ctx.lineWidth = 2;
        ctx.strokeRect(x - 96, NOTE_TOP_Y, 192, JUDGE_Y - NOTE_TOP_Y);
      });
    } else {
      ctx.fillStyle = 'rgba(30,52,92,0.6)';
      ctx.fillRect(W / 2 - 110, NOTE_TOP_Y, 220, JUDGE_Y - NOTE_TOP_Y);
    }
    // 飞行/落地云桥
    if (session.chart.flightSegments && session.chart.flightSegments.length > 0) {
      const seg = session.chart.flightSegments.find(
        (s) => session.timeMs >= s.startTimeMs - 600 && session.timeMs <= s.endTimeMs + 600
      );
      if (seg) {
        ctx.fillStyle = 'rgba(255,255,255,0.1)';
        for (let i = 0; i < 6; i += 1) {
          const x = ((i * 157 - session.timeMs * 0.12) % (W + 180)) - 90;
          ctx.beginPath();
          ctx.ellipse(x, 760 + (i % 3) * 70, 120, 36, 0, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    }
    if (session.state === 'playing' && app.session.lastJudgment && app.session.lastJudgment.grade === 'Perfect+') {
      // 极简高对比命中线闪
      ctx.fillStyle = rgba(C.accent, 0.24);
      ctx.fillRect(24, JUDGE_Y, W - 48, 6);
    }
  }

  _laneX(lane) {
    if (lane < 0) return 160;
    if (lane > 0) return 560;
    return 360;
  }

  _drawNotes(app, session, cloud) {
    const ctx = this.ctx;
    const previewMs = session.chart.previewMs;
    const topY = NOTE_TOP_Y;
    const span = JUDGE_Y - topY;
    const visibleStart = session.getNextUnjudgedIndex();
    for (let i = Math.max(0, visibleStart >= 0 ? visibleStart : 0); i < session.notes.length; i += 1) {
      const note = session.notes[i];
      if (note.judged) continue;
      const dt = note.time - session.timeMs;
      if (dt > previewMs + 100) break;
      if (dt < -300) continue;
      const y = JUDGE_Y - (dt / previewMs) * span;
      if (y < topY - 40 || y > JUDGE_Y + 140) continue;
      const laneX = session.mode === 'triple' ? this._laneX(note.lane) : W / 2;
      let color = cloud ? C.gold : C.accent;
      if (note.cat) color = C.gold;
      else if (note.mine) color = C.danger;
      else if (note.flight && note.refill) color = '#9CE8FF';
      // 连滑组高亮
      const isCurrentPreview = visibleStart === i;
      if (isCurrentPreview) color = C.accent;
      if (note.branchGroup && note.branchPos === 0 && !session.branchChoice[note.branchGroup]) {
        traceArrow(ctx, laneX - 26, y, 'LEFT', 24, color);
        traceArrow(ctx, laneX + 26, y, 'RIGHT', 24, color);
        this._text('任选', laneX, y - 44, C.gold, 20);
      } else {
        traceArrow(ctx, laneX, y, this._expectedDirection(session, note), 28, color);
      }
      if (note.cat) {
        ctx.strokeStyle = C.gold;
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(laneX, y, 40, 0, Math.PI * 2);
        ctx.stroke();
      }
      if (note.mine) {
        ctx.strokeStyle = rgba(C.danger, 0.8);
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(laneX, y, 36, 0, Math.PI * 2);
        ctx.stroke();
      }
    }
  }

  _expectedDirection(session, note) {
    if (!note.branchGroup) return note.direction;
    const br = session.branchMap[note.branchGroup];
    const side = session.branchChoice[br.id] || br.defaultSide;
    const dirs = side === 'left' ? br.leftDirs : br.rightDirs;
    return dirs[note.branchPos] || note.direction;
  }

  _drawCatRunner(app, session, cloud) {
    const ctx = this.ctx;
    const x = session.mode === 'triple' ? this._laneX(session.lane) : 140;
    const y = JUDGE_Y + 70;
    ctx.save();
    ctx.translate(x, y);
    // 极简/镜头状态不影响判定，只影响画面
    const lunge = session.lastJudgment && session.lastJudgment.grade && session.lastJudgment.grade !== 'Miss' ? 8 : 0;
    ctx.fillStyle = C.cat;
    ctx.beginPath();
    ctx.ellipse(-lunge * 0.4, 0, 34, 24, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(26 - lunge, -18, 18, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(16 - lunge, -30);
    ctx.lineTo(20 - lunge, -48);
    ctx.lineTo(30 - lunge, -32);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = C.scarf;
    ctx.fillRect(6 - lunge, -8, 18, 6);
    ctx.fillStyle = C.backpack;
    ctx.fillRect(-40, -12, 14, 20);
    if (session.chart.flightSegments && session.chart.flightSegments.length > 0 && this._inFlight(session)) {
      ctx.fillStyle = 'rgba(255,255,255,0.75)';
      ctx.beginPath();
      ctx.moveTo(-6, -6);
      ctx.lineTo(-38, -34);
      ctx.lineTo(-8, -24);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();
  }

  _inFlight(session) {
    return session.chart.flightSegments.some(
      (s) => session.timeMs >= s.startTimeMs - 200 && session.timeMs <= s.endTimeMs + 200
    );
  }

  _drawPreview(app, session) {
    const ctx = this.ctx;
    const items = session.getPreview();
    const y = 1100;
    this._text('下一拍预览', W / 2, y - 54, C.dim, 20);
    if (!items.length) return;
    const spacing = 150;
    const startX = W / 2 - ((items.length - 1) * spacing) / 2;
    items.forEach((item, idx) => {
      const x = startX + idx * spacing;
      const color = idx === 0 ? C.accent : 'rgba(244,247,255,' + Math.max(0.25, 0.85 - idx * 0.18) + ')';
      ctx.strokeStyle = idx === 0 ? rgba(C.accent, 0.7) : 'rgba(244,247,255,0.2)';
      ctx.lineWidth = 2;
      ctx.strokeRect(x - 54, y - 32, 108, 76);
      if (item.pendingBranch) {
        traceArrow(ctx, x - 22, y, item.choices[0], 20, C.gold);
        traceArrow(ctx, x + 22, y, item.choices[1], 20, C.gold);
        this._text('任选', x, y + 26, C.gold, 18);
      } else {
        traceArrow(ctx, x, y, item.direction, 24, color);
        const laneName = item.lane < 0 ? '左' : item.lane > 0 ? '右' : '中';
        const dirName = { UP: '上', DOWN: '下', LEFT: '左', RIGHT: '右' }[item.direction] || '';
        this._text((session.mode === 'triple' ? laneName + '路·' : '') + dirName, x, y + 26, color, 18);
        if (item.chainDir) {
          this._text(item.chainDir === 'cw' ? '↻' : '↺', x + 36, y - 20, C.gold, 20);
        }
      }
    });
  }

  _drawHud(app, session, song) {
    const ctx = this.ctx;
    ctx.fillStyle = 'rgba(5,8,20,0.55)';
    ctx.fillRect(0, 0, W, 146);
    this._text(song.title + ' · ' + (session.difficulty === 'normal' ? '普通' : '困难') + ' · ' + this._modeName(session.mode), 28, 48, C.white, 26, 'left');
    this._text('得分 ' + session.score, W - 28, 48, C.gold, 28, 'right');
    this._text('连击 ' + session.combo + ' / 最大 ' + session.maxCombo, 28, 96, C.dim, 22, 'left');
    // 星光条
    const starX = W / 2 - 110;
    const starY = 96;
    ctx.strokeStyle = rgba(C.accent, 0.6);
    ctx.lineWidth = 2;
    ctx.strokeRect(starX, starY - 9, 220, 18);
    const pct = Math.min(1, session.stars / CONFIG.STAR.MAX);
    ctx.fillStyle = C.accent;
    ctx.fillRect(starX + 2, starY - 7, 216 * pct, 14);
    const resonance = session.isResonanceActiveAt(session.timeMs);
    this._text(resonance ? '星光共鸣 ×2' : '星光 ' + session.stars + '/100', W - 28, 96, resonance ? C.gold : C.dim, 22, 'right');
    if (app.autoDemo || session.demo) {
      this._text('自动演示', W / 2, 132, C.gold, 20);
    }
  }

  _modeName(mode) {
    return { single: '经典单轨', triple: '三轨公路', boss: 'Boss 战', 'rescue-full': '夜航救援·整曲', 'rescue-single': '夜航救援·单站' }[mode] || mode;
  }

  _drawModeHud(app, session) {
    const ctx = this.ctx;
    if (session.mode === 'boss' && session.boss) {
      const b = session.boss;
      ctx.fillStyle = 'rgba(5,8,20,0.6)';
      ctx.fillRect(24, 156, W - 48, 110);
      this._text('Boss 阶段 ' + (b.phase + 1) + (b.defeated ? ' · 已击败' : '') + '　反击 ' + b.counters, 44, 182, C.white, 22, 'left');
      // Boss 血条
      ctx.fillStyle = 'rgba(255,77,109,0.25)';
      ctx.fillRect(44, 202, W - 88, 16);
      ctx.fillStyle = C.danger;
      ctx.fillRect(44, 202, (W - 88) * Math.max(0, b.hp / b.maxHP), 16);
      this._text('HP ' + b.hp + '/' + b.maxHP, W - 44, 182, C.danger, 20, 'right');
      this._text('护盾 ' + b.shield + '　能量 ' + b.energy + '/' + (CONFIG.BOSS.ENERGY_MAX - (b.selectedSkills.indexOf('counterSpeed') >= 0 ? 1 : 0)), 44, 244, C.accent, 22, 'left');
      const skillNames = b.selectedSkills.map((id) => {
        const s = CONFIG.SKILLS.find((x) => x.id === id);
        return s ? s.name : id;
      });
      if (skillNames.length) this._text('技能：' + skillNames.join('、'), W - 44, 244, C.gold, 18, 'right');
    }
    if (session.rescue) {
      const r = session.rescue;
      const res = session.getModeResult();
      ctx.fillStyle = 'rgba(5,8,20,0.6)';
      ctx.fillRect(24, 156, W - 48, 84);
      this._text('接猫 ' + res.caught + ' · 送达 ' + res.delivered + ' · 待送 ' + res.pending, 44, 186, C.gold, 22, 'left');
      this._text('护盾 ' + r.shield + ' · 牵引 ' + r.traction + '/' + r.tractionMax + ' · 磁爪 ' + r.claws + ' · 护送 ' + r.escortProgress + '/' + r.escortThreshold, 44, 220, C.accent, 21, 'left');
      const flight = this._inFlight(session);
      this._text(flight ? '飞行段' : '护送落地', W - 44, 186, flight ? C.gold : C.accent, 22, 'right');
    }
  }

  _drawJudgmentFeedback(app, session) {
    if (!session.judgmentFeed || session.judgmentFeed.length === 0) return;
    const latest = session.judgmentFeed[session.judgmentFeed.length - 1];
    const note = session.notes[latest.noteIndex];
    if (!note) return;
    const elapsed = session.timeMs - note.time;
    if (elapsed < -50 || elapsed > 420) return;
    const ctx = this.ctx;
    const alpha = Math.max(0, 1 - Math.max(0, elapsed) / 420);
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.fillStyle = GRADE_TEXT_COLORS[latest.grade] || C.white;
    ctx.font = 'bold 34px sans-serif';
    ctx.fillText(latest.grade, W / 2, JUDGE_Y - 70);
    if (latest.deviationMs !== null && latest.deviationMs !== undefined) {
      ctx.font = '20px sans-serif';
      ctx.fillStyle = C.dim;
      ctx.fillText((latest.deviationMs >= 0 ? '+' : '') + Math.round(latest.deviationMs) + ' ms', W / 2, JUDGE_Y - 36);
    }
    ctx.restore();
  }

  // ---------- 结算 ----------
  _drawResult(app) {
    const ctx = this.ctx;
    this._bg(app, false);
    const r = app.result;
    if (!r) {
      this._title('结算', 110, 46);
      return;
    }
    const title = r.demo ? '自动演示' : r.finishReason === 'shieldDepleted' ? '护盾耗尽' : '挑战结束';
    this._title(title, 100, 48);
    this._text(SONGS[r.songId].title + ' · ' + (r.difficulty === 'normal' ? '普通' : '困难') + ' · ' + this._modeName(r.mode), W / 2, 158, C.dim, 24);
    this._text(String(r.score), W / 2, 250, C.gold, 76);
    this._text('得分', W / 2, 310, C.dim, 22);
    this._text('Perfect+ ' + r.counts['Perfect+'] + '　Perfect ' + r.counts.Perfect + '　Great ' + r.counts.Great + '　Good ' + r.counts.Good + '　Miss ' + r.counts.Miss, W / 2, 370, C.white, 22);
    this._text('最大连击 ' + r.maxCombo + '　谱面音符 ' + r.totalNotes, W / 2, 415, C.dim, 22);
    const items = r.items;
    const itemTotal = items.UP + items.DOWN + items.LEFT + items.RIGHT;
    this._text('收集物品 ×' + itemTotal + '（上 ' + items.UP + ' / 下 ' + items.DOWN + ' / 左 ' + items.LEFT + ' / 右 ' + items.RIGHT + '）', W / 2, 470, C.accent, 22);
    if (r.deviation && r.deviation.count > 0) {
      this._text('平均偏差 ' + r.deviation.meanMs.toFixed(1) + ' ms　平均绝对偏差 ' + r.deviation.meanAbsMs.toFixed(1) + ' ms', W / 2, 520, C.dim, 22);
    }
    let y = 580;
    if (r.modeResult && r.mode === 'boss') {
      const b = r.modeResult;
      this._text('Boss 剩余生命 ' + b.bossHP + '/' + b.bossMaxHP + ' · 护盾 ' + b.shield + ' · 阶段 ' + b.phase + ' · 反击 ' + b.counters, W / 2, y, C.white, 22);
      y += 44;
      this._text(b.defeated ? 'Boss 已击败，碎片被背包吸收' : 'Boss 未被击败', W / 2, y, b.defeated ? C.gold : C.dim, 22);
      y += 44;
    }
    if (r.rescue) {
      const res = r.rescue;
      this._text('接猫 ' + res.caught + ' · 送达 ' + res.delivered + ' · 待送 ' + res.pending + ' · 丢失 ' + res.lost, W / 2, y, C.gold, 24);
      y += 44;
      this._text('护盾 ' + res.shield + ' · 牵引 ' + res.traction + ' · 磁爪 ' + res.claws, W / 2, y, C.accent, 22);
      y += 44;
    }
    if (r.mode === 'triple') {
      this._text('路线奖励：左侧 ' + r.routeRewards.left + ' · 右侧 ' + r.routeRewards.right + ' · 三路 ' + r.routeRewards.three, W / 2, y, C.accent, 22);
      y += 44;
    }
    if (r.resonanceTriggers > 0) {
      this._text('星光共鸣触发 ' + r.resonanceTriggers + ' 次', W / 2, y, C.gold, 22);
      y += 44;
    }
    if (r.demo) {
      this._text('自动演示不写入成绩、物品、图鉴与学习值', W / 2, y, C.gold, 22);
      y += 40;
    }
    if (app.saveFailed) {
      this._text('存储失败：本次记录未保存，旧记录未被清零', W / 2, y, C.danger, 22);
    }
    const ev = app.resultEvaluation;
    if (ev && r.demo === false) {
      const parts = [];
      if (ev.normal.reason === 'updated') parts.push('普通校准 ' + (ev.normal.deltaMs >= 0 ? '+' : '') + ev.normal.deltaMs + ' ms');
      if (ev.chain.reason === 'updated') parts.push('连滑校准 ' + (ev.chain.deltaMs >= 0 ? '+' : '') + ev.chain.deltaMs + ' ms');
      if (parts.length) this._text('局后学习：' + parts.join('，') + '（下局生效）', W / 2, 930, C.accent, 21);
    }
  }

  // ---------- 通用按钮 ----------
  _drawButtons(app) {
    const ctx = this.ctx;
    const buttons = app.getButtons();
    buttons.forEach((b) => {
      if (b.kind === 'cat') return;
      if (b.kind === 'primary' || b.kind === 'normal' || b.kind === 'small') {
        ctx.fillStyle = b.kind === 'primary' ? rgba(C.accent, 0.28) : 'rgba(255,255,255,0.1)';
        ctx.fillRect(b.x, b.y, b.w, b.h);
        ctx.strokeStyle = b.kind === 'primary' ? C.accent : 'rgba(255,255,255,0.3)';
        ctx.lineWidth = 3;
        ctx.strokeRect(b.x + 2, b.y + 2, b.w - 4, b.h - 4);
        this._text(b.label, b.x + b.w / 2, b.y + b.h / 2, C.white, b.kind === 'small' ? 26 : 32);
      } else if (b.kind === 'choice') {
        let selected = false;
        if (b.id.indexOf('diff_') === 0) selected = app.settingsDraft.difficulty === b.id.slice(5);
        else if (b.id.indexOf('mode_') === 0) selected = app.settingsDraft.mode === b.id.slice(5);
        else if (b.id === 'rescue_full') selected = app.settingsDraft.rescueEntry === 'full';
        else if (b.id === 'rescue_single') selected = app.settingsDraft.rescueEntry === 'single';
        ctx.fillStyle = selected ? rgba(C.accent, 0.26) : 'rgba(255,255,255,0.08)';
        ctx.fillRect(b.x, b.y, b.w, b.h);
        ctx.strokeStyle = selected ? C.accent : 'rgba(255,255,255,0.25)';
        ctx.lineWidth = selected ? 4 : 2;
        ctx.strokeRect(b.x + 2, b.y + 2, b.w - 4, b.h - 4);
        this._text(b.label, b.x + b.w / 2, b.y + b.h / 2, selected ? C.white : C.dim, 28);
      } else if (b.kind === 'toggle') {
        const on = !!app.sync.settings[b.key];
        ctx.fillStyle = on ? rgba(C.accent, 0.18) : 'rgba(255,255,255,0.06)';
        ctx.fillRect(b.x, b.y, b.w, b.h);
        ctx.strokeStyle = on ? C.accent : 'rgba(255,255,255,0.2)';
        ctx.lineWidth = 2;
        ctx.strokeRect(b.x + 2, b.y + 2, b.w - 4, b.h - 4);
        this._text(b.label, b.x + 26, b.y + b.h / 2, C.white, 28, 'left');
        this._text(on ? '开' : '关', b.x + b.w - 26, b.y + b.h / 2, on ? C.accent : C.dim, 28, 'right');
      } else if (b.kind === 'skill') {
        ctx.fillStyle = rgba(C.accent, 0.16);
        ctx.fillRect(b.x, b.y, b.w, b.h);
        ctx.strokeStyle = C.accent;
        ctx.lineWidth = 3;
        ctx.strokeRect(b.x + 2, b.y + 2, b.w - 4, b.h - 4);
        this._text(b.label, b.x + b.w / 2, b.y + 48, C.white, 32);
        this._text(b.desc, b.x + b.w / 2, b.y + 104, C.dim, 24);
      } else if (b.kind === 'partner') {
        const partner = CONFIG.PARTNERS.find((p) => p.id === b.partnerId);
        const unlocked = app.sync.partnersUnlocked.indexOf(b.partnerId) >= 0;
        const selected = app.sync.selectedPartner === b.partnerId;
        ctx.fillStyle = selected ? rgba(C.accent, 0.22) : unlocked ? 'rgba(255,255,255,0.08)' : 'rgba(255,255,255,0.03)';
        ctx.fillRect(b.x, b.y, b.w, b.h);
        ctx.strokeStyle = selected ? C.accent : unlocked ? 'rgba(255,255,255,0.3)' : 'rgba(255,255,255,0.12)';
        ctx.lineWidth = selected ? 4 : 2;
        ctx.strokeRect(b.x + 2, b.y + 2, b.w - 4, b.h - 4);
        this._text(partner.name, b.x + 24, b.y + b.h / 2, unlocked ? C.white : C.dim, 26, 'left');
        this._text(partner.effect, b.x + 160, b.y + b.h / 2, unlocked ? C.accent : C.dim, 22, 'left');
        this._text(selected ? '已携带' : unlocked ? '解锁' : '送达 ' + partner.unlockDelivered + ' 只解锁', b.x + b.w - 20, b.y + b.h / 2, selected ? C.gold : C.dim, 20, 'right');
      }
    });
    if (app.screen === 'shelter') {
      this._text('已携带：' + (app.sync.selectedPartner ? (CONFIG.PARTNERS.find((p) => p.id === app.sync.selectedPartner) || {}).name : '无'), W / 2, 390, C.gold, 22);
    }
  }

  _drawNotice(app) {
    if (!app.notice) return;
    const ctx = this.ctx;
    ctx.fillStyle = 'rgba(5,8,20,0.88)';
    ctx.fillRect(60, 1180, W - 120, 64);
    ctx.strokeStyle = rgba(C.gold, 0.7);
    ctx.lineWidth = 2;
    ctx.strokeRect(62, 1182, W - 124, 60);
    this._text(app.notice, W / 2, 1212, C.gold, 24);
  }
}

module.exports = { Renderer, traceArrow, rgba };
