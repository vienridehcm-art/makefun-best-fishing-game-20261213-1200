// render-fish-species.js — every species drawn from its catalog row:
// shape (slim/round/flat/long/eel), body + belly colours and pattern
// (stripes, spots, scales, rainbow, koi blotches, glow) all differ per fish.
export function drawFish(ctx, x, y, len, dir, s, opts = {}) {
  const { alpha = 1, angle = 0, wiggle = 0, silhouette = false } = opts;
  const hRatio = { slim: 0.30, round: 0.44, flat: 0.62, long: 0.24, eel: 0.16 }[s.shape] || 0.34;
  const h = len * hRatio;
  ctx.save();
  ctx.translate(x, y); ctx.rotate(angle); ctx.scale(dir, 1);
  ctx.globalAlpha = alpha;
  const body = silhouette ? 'rgba(10,30,50,0.55)' : s.body;
  const belly = silhouette ? 'rgba(10,30,50,0.35)' : s.belly;
  const tailWag = Math.sin(wiggle) * len * 0.06;

  // tail fin
  ctx.fillStyle = body;
  ctx.beginPath();
  ctx.moveTo(-len * 0.42, 0);
  ctx.quadraticCurveTo(-len * 0.62, -h * 0.75 + tailWag, -len * 0.66, -h * 0.85 + tailWag);
  ctx.quadraticCurveTo(-len * 0.56, tailWag, -len * 0.66, h * 0.85 + tailWag);
  ctx.quadraticCurveTo(-len * 0.62, h * 0.75 + tailWag, -len * 0.42, 0);
  ctx.fill();
  // dorsal fin
  ctx.beginPath();
  ctx.moveTo(-len * 0.18, -h * 0.42);
  ctx.quadraticCurveTo(len * 0.02, -h * 0.95, len * 0.22, -h * 0.40);
  ctx.quadraticCurveTo(0, -h * 0.30, -len * 0.18, -h * 0.42);
  ctx.fill();

  // body
  const grad = ctx.createLinearGradient(0, -h / 2, 0, h / 2);
  grad.addColorStop(0, body); grad.addColorStop(0.55, body); grad.addColorStop(1, belly);
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.moveTo(-len * 0.48, 0);
  ctx.quadraticCurveTo(-len * 0.1, -h * 0.62, len * 0.34, -h * 0.34);
  ctx.quadraticCurveTo(len * 0.52, -h * 0.08, len * 0.52, 0);
  ctx.quadraticCurveTo(len * 0.52, h * 0.10, len * 0.34, h * 0.36);
  ctx.quadraticCurveTo(-len * 0.1, h * 0.62, -len * 0.48, 0);
  ctx.fill();

  if (!silhouette) {
    ctx.save(); ctx.clip();
    if (s.pattern === 'stripes') {
      ctx.fillStyle = 'rgba(20,30,40,0.35)';
      for (let i = 0; i < 5; i++) ctx.fillRect(-len * 0.34 + i * len * 0.17, -h, len * 0.07, h * 2);
    } else if (s.pattern === 'spots') {
      ctx.fillStyle = 'rgba(20,30,40,0.4)';
      const pts = [[-.3,-.15],[-.12,.18],[.02,-.22],[.16,.12],[.3,-.1],[-.22,.28],[.08,.3]];
      for (const [px, py] of pts) { ctx.beginPath(); ctx.arc(px * len, py * h, len * 0.045, 0, 7); ctx.fill(); }
    } else if (s.pattern === 'scales') {
      ctx.strokeStyle = 'rgba(255,255,255,0.35)'; ctx.lineWidth = Math.max(1, len * 0.012);
      for (let r = -1; r <= 1; r++) for (let i = 0; i < 6; i++) {
        ctx.beginPath(); ctx.arc(-len * 0.36 + i * len * 0.14 + (r % 2) * len * 0.07, r * h * 0.3, len * 0.075, 0.2, Math.PI - 0.2); ctx.stroke();
      }
    } else if (s.pattern === 'rainbow') {
      const bands = ['#e84d4d', '#f2a03d', '#f7d94d', '#57c96b', '#4da8e8'];
      bands.forEach((c, i) => { ctx.fillStyle = c + 'aa'; ctx.fillRect(-len / 2, -h / 2 + i * h / 5, len, h / 5); });
    } else if (s.pattern === 'koi') {
      ctx.fillStyle = '#e84d2f';
      for (const [px, py, r] of [[-.25,-.1,.16],[.05,.18,.2],[.32,-.14,.13]]) {
        ctx.beginPath(); ctx.ellipse(px * len, py * h, r * len * 0.6, r * h * 0.8, 0.4, 0, 7); ctx.fill();
      }
    } else if (s.pattern === 'glow') {
      ctx.fillStyle = '#bffbff';
      for (let i = 0; i < 6; i++) {
        ctx.beginPath(); ctx.arc(-len * 0.36 + i * len * 0.15, h * 0.18, len * 0.035, 0, 7); ctx.fill();
      }
      ctx.shadowColor = '#7ae8ff'; ctx.shadowBlur = 14;
      ctx.beginPath(); ctx.arc(len * 0.1, 0, len * 0.1, 0, 7); ctx.fill();
      ctx.shadowBlur = 0;
    }
    ctx.restore();
    // pectoral fin + gill + eye + mouth
    ctx.fillStyle = body;
    ctx.beginPath();
    ctx.moveTo(len * 0.12, h * 0.18);
    ctx.quadraticCurveTo(len * 0.0, h * 0.62, -len * 0.1, h * 0.55);
    ctx.quadraticCurveTo(len * 0.02, h * 0.3, len * 0.12, h * 0.18);
    ctx.fill();
    ctx.strokeStyle = 'rgba(20,30,40,0.35)'; ctx.lineWidth = Math.max(1, len * 0.014);
    ctx.beginPath(); ctx.arc(len * 0.3, 0, h * 0.42, -1.1, 1.1); ctx.stroke();
    ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(len * 0.4, -h * 0.14, len * 0.045, 0, 7); ctx.fill();
    ctx.fillStyle = '#14202e'; ctx.beginPath(); ctx.arc(len * 0.415, -h * 0.14, len * 0.026, 0, 7); ctx.fill();
    ctx.strokeStyle = 'rgba(20,30,40,0.55)';
    ctx.beginPath(); ctx.arc(len * 0.5, h * 0.06, len * 0.05, 2.6, 3.8); ctx.stroke();
  }
  ctx.restore();
}
export const fishLenFor = (s, kg) => 46 + Math.min(150, Math.pow(kg, 0.42) * 34) + s.rarity * 5;
