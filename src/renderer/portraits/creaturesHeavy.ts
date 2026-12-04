/**
 * 精英与巨构幻想乡兵种程序化半身立绘绘制器（星屑魔导书、非想天则）
 */

import { drawNightBackdrop, INK } from './helpers';

/** 7. 星屑魔导书：凌空展翼紫金硬壳魔典 + 发光星阵羊皮纸页 + 璀璨黄金星瞳 */
export function paintGrimoire(ctx: CanvasRenderingContext2D, s: number): void {
  drawNightBackdrop(ctx, s, {
    topColor: '#09091e',
    bottomColor: '#1d1438',
    glowColor: 'rgba(176, 108, 255, 0.34)',
    glowY: 0.32,
    accentSpark: '#ffe073',
    motif: 'forest',
  });

  // 紫金雕花硬壳封皮（左右展开翼角）
  const coverL = ctx.createLinearGradient(s * 0.08, s * 0.34, s * 0.5, s * 0.88);
  coverL.addColorStop(0, '#6b32b8');
  coverL.addColorStop(1, '#2c1552');
  ctx.fillStyle = coverL;
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2.8;
  ctx.beginPath();
  ctx.moveTo(s * 0.14, s * 0.36);
  ctx.lineTo(s * 0.5, s * 0.48);
  ctx.lineTo(s * 0.5, s * 0.9);
  ctx.lineTo(s * 0.08, s * 0.76);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  const coverR = ctx.createLinearGradient(s * 0.5, s * 0.48, s * 0.92, s * 0.78);
  coverR.addColorStop(0, '#472180');
  coverR.addColorStop(1, '#7c3dd1');
  ctx.fillStyle = coverR;
  ctx.beginPath();
  ctx.moveTo(s * 0.86, s * 0.36);
  ctx.lineTo(s * 0.5, s * 0.48);
  ctx.lineTo(s * 0.5, s * 0.9);
  ctx.lineTo(s * 0.92, s * 0.76);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // 黄铜包角装饰
  ctx.fillStyle = '#e6b84c';
  for (const [cx, cy] of [[0.14, 0.38], [0.86, 0.38], [0.1, 0.74], [0.9, 0.74]]) {
    ctx.beginPath();
    ctx.arc(s * cx, s * cy, s * 0.036, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }

  // 发光羊皮纸双页
  const pageG = ctx.createLinearGradient(s * 0.16, s * 0.32, s * 0.84, s * 0.82);
  pageG.addColorStop(0, '#fff7dc');
  pageG.addColorStop(0.5, '#f0d8a8');
  pageG.addColorStop(1, '#fff2c7');
  ctx.fillStyle = pageG;
  // 左页
  ctx.beginPath();
  ctx.moveTo(s * 0.2, s * 0.32);
  ctx.quadraticCurveTo(s * 0.36, s * 0.34, s * 0.5, s * 0.46);
  ctx.lineTo(s * 0.5, s * 0.84);
  ctx.quadraticCurveTo(s * 0.34, s * 0.72, s * 0.14, s * 0.7);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  // 右页
  ctx.beginPath();
  ctx.moveTo(s * 0.8, s * 0.32);
  ctx.quadraticCurveTo(s * 0.64, s * 0.34, s * 0.5, s * 0.46);
  ctx.lineTo(s * 0.5, s * 0.84);
  ctx.quadraticCurveTo(s * 0.66, s * 0.72, s * 0.86, s * 0.7);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // 书页上的金色星轨六芒阵纹
  ctx.strokeStyle = '#c98e2b';
  ctx.lineWidth = 1.8;
  for (const px of [0.33, 0.67]) {
    ctx.beginPath();
    ctx.ellipse(s * px, s * 0.57, s * 0.09, s * 0.1, px < 0.5 ? -0.25 : 0.25, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(s * px, s * 0.49);
    ctx.lineTo(s * (px + 0.06), s * 0.62);
    ctx.lineTo(s * (px - 0.06), s * 0.62);
    ctx.closePath();
    ctx.stroke();
  }

  // 悬浮黄金星瞳晶核 + 紫金星云环
  const ex = s * 0.5;
  const ey = s * 0.26;
  const starHalo = ctx.createRadialGradient(ex, ey, 4, ex, ey, s * 0.24);
  starHalo.addColorStop(0, 'rgba(255, 240, 150, 0.9)');
  starHalo.addColorStop(0.5, 'rgba(180, 108, 255, 0.38)');
  starHalo.addColorStop(1, 'rgba(180, 108, 255, 0)');
  ctx.fillStyle = starHalo;
  ctx.beginPath();
  ctx.arc(ex, ey, s * 0.24, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = 'rgba(255, 224, 128, 0.75)';
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.ellipse(ex, ey, s * 0.18, s * 0.07, -0.35, 0, Math.PI * 2);
  ctx.stroke();

  // 八芒黄金星体
  ctx.fillStyle = '#ffe066';
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  for (let i = 0; i < 8; i++) {
    const a = (Math.PI * 2 * i) / 8 - Math.PI / 2;
    const rad = i % 2 === 0 ? s * 0.125 : s * 0.048;
    const px = ex + Math.cos(a) * rad;
    const py = ey + Math.sin(a) * rad;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // 魔眼瞳仁
  ctx.fillStyle = '#fff9d6';
  ctx.beginPath();
  ctx.ellipse(ex, ey, s * 0.038, s * 0.048, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#6f22b8';
  ctx.beginPath();
  ctx.ellipse(ex, ey, s * 0.012, s * 0.036, 0, 0, Math.PI * 2);
  ctx.fill();
}

/** 9. 非想天则·试验型：玄铁朱漆重装巨神 + 鎏金黄铜巨肩巴纹 + 炽金核炉 + 新月武士巨盔翠青目镜 */
export function paintHisoutensoku(ctx: CanvasRenderingContext2D, s: number): void {
  drawNightBackdrop(ctx, s, {
    topColor: '#070b18',
    bottomColor: '#1b1626',
    glowColor: 'rgba(255, 178, 56, 0.28)',
    glowY: 0.62,
    accentSpark: '#ff9642',
    motif: 'mountain',
  });

  // 背后双蒸汽烟囱排气管
  ctx.fillStyle = '#736552';
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2.6;
  for (const [tx, rot] of [[0.34, -0.28], [0.72, 0.28]]) {
    ctx.save();
    ctx.translate(s * tx, s * 0.34);
    ctx.rotate(rot);
    ctx.fillRect(-s * 0.03, -s * 0.14, s * 0.06, s * 0.2);
    ctx.strokeRect(-s * 0.03, -s * 0.14, s * 0.06, s * 0.2);
    ctx.restore();
  }

  // 巨型黄铜铆钉双肩甲
  const brassG = ctx.createLinearGradient(s * 0.06, s * 0.36, s * 0.94, s * 0.85);
  brassG.addColorStop(0, '#ffe08a');
  brassG.addColorStop(0.45, '#c48f37');
  brassG.addColorStop(1, '#5e4119');
  ctx.fillStyle = brassG;
  ctx.strokeStyle = INK;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.ellipse(s * 0.16, s * 0.62, s * 0.16, s * 0.22, 0.22, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.beginPath();
  ctx.ellipse(s * 0.84, s * 0.62, s * 0.17, s * 0.22, -0.22, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // 肩甲发光金色巴纹徽记
  for (const sx of [0.16, 0.84]) {
    ctx.fillStyle = '#3b2914';
    ctx.beginPath();
    ctx.arc(s * sx, s * 0.56, s * 0.062, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.strokeStyle = '#ffdf75';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.arc(s * sx, s * 0.56, s * 0.036, 0, Math.PI * 1.65);
    ctx.stroke();
    ctx.strokeStyle = INK;
  }

  // 朱漆重装胸甲主躯
  const armorG = ctx.createLinearGradient(s * 0.25, s * 0.44, s * 0.75, s);
  armorG.addColorStop(0, '#d94545');
  armorG.addColorStop(0.55, '#99262c');
  armorG.addColorStop(1, '#47151b');
  ctx.fillStyle = armorG;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(s * 0.22, s * 0.52);
  ctx.lineTo(s * 0.78, s * 0.52);
  ctx.lineTo(s * 0.72, s);
  ctx.lineTo(s * 0.28, s);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // 玄铁厚重护领环
  ctx.fillStyle = '#40485e';
  ctx.beginPath();
  ctx.roundRect(s * 0.34, s * 0.42, s * 0.32, s * 0.13, 12);
  ctx.fill();
  ctx.stroke();

  // 胸口炽金核动力反应炉（带黑铁栅格与强烈辉光）
  const fx = s * 0.48;
  const fy = s * 0.74;
  const fGlow = ctx.createRadialGradient(fx, fy, s * 0.03, fx, fy, s * 0.24);
  fGlow.addColorStop(0, 'rgba(255, 248, 178, 0.95)');
  fGlow.addColorStop(0.45, 'rgba(255, 168, 42, 0.5)');
  fGlow.addColorStop(1, 'rgba(255, 118, 24, 0)');
  ctx.fillStyle = fGlow;
  ctx.beginPath();
  ctx.arc(fx, fy, s * 0.24, 0, Math.PI * 2);
  ctx.fill();

  const coreGrad = ctx.createRadialGradient(fx, fy, 4, fx, fy, s * 0.11);
  coreGrad.addColorStop(0, '#ffffff');
  coreGrad.addColorStop(0.5, '#ffe066');
  coreGrad.addColorStop(1, '#ff771c');
  ctx.fillStyle = coreGrad;
  ctx.strokeStyle = '#242938';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.roundRect(fx - s * 0.11, fy - s * 0.09, s * 0.22, s * 0.18, 12);
  ctx.fill();
  ctx.stroke();
  // 反应炉竖铁栅栏
  ctx.strokeStyle = '#2c221c';
  ctx.lineWidth = 2.6;
  for (const gx of [-0.055, 0, 0.055]) {
    ctx.beginPath();
    ctx.moveTo(fx + s * gx, fy - s * 0.085);
    ctx.lineTo(fx + s * gx, fy + s * 0.085);
    ctx.stroke();
  }

  // 玄铁武士巨盔头颅 + 翠青光学双目镜 + 黄金新月头冠
  const helmG = ctx.createLinearGradient(s * 0.36, s * 0.16, s * 0.64, s * 0.48);
  helmG.addColorStop(0, '#6a7491');
  helmG.addColorStop(0.55, '#3b4259');
  helmG.addColorStop(1, '#1d2233');
  ctx.fillStyle = helmG;
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2.8;
  ctx.beginPath();
  ctx.ellipse(s * 0.49, s * 0.31, s * 0.145, s * 0.155, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // 朱漆武士面罩与吹返护颊
  ctx.fillStyle = '#bd353f';
  ctx.beginPath();
  ctx.roundRect(s * 0.4, s * 0.34, s * 0.18, s * 0.11, 6);
  ctx.fill();
  ctx.stroke();

  // 翠青发光光学目镜
  ctx.fillStyle = '#121826';
  ctx.fillRect(s * 0.38, s * 0.31, s * 0.22, s * 0.058);
  for (const vx of [0.435, 0.54]) {
    const vg = ctx.createRadialGradient(s * vx, s * 0.34, 1, s * vx, s * 0.34, s * 0.06);
    vg.addColorStop(0, '#ffffff');
    vg.addColorStop(0.45, '#54fff0');
    vg.addColorStop(1, 'rgba(64, 240, 224, 0)');
    ctx.fillStyle = vg;
    ctx.beginPath();
    ctx.arc(s * vx, s * 0.34, s * 0.06, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#85fff5';
    ctx.fillRect(s * vx - s * 0.032, s * 0.326, s * 0.064, s * 0.026);
  }

  // 黄金巨型新月兜饰
  ctx.fillStyle = '#ffd966';
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2.6;
  ctx.beginPath();
  ctx.moveTo(s * 0.48, s * 0.24);
  ctx.bezierCurveTo(s * 0.3, s * 0.22, s * 0.28, s * 0.08, s * 0.38, s * 0.04);
  ctx.bezierCurveTo(s * 0.34, s * 0.12, s * 0.4, s * 0.18, s * 0.48, s * 0.18);
  ctx.bezierCurveTo(s * 0.56, s * 0.18, s * 0.62, s * 0.12, s * 0.58, s * 0.04);
  ctx.bezierCurveTo(s * 0.68, s * 0.08, s * 0.66, s * 0.22, s * 0.48, s * 0.24);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
}
