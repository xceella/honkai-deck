export function initStarfield(canvasId = 'starfield-canvas') {
  const canvas = document.getElementById(canvasId);
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  let width = 0;
  let height = 0;
  let stars = [];
  let glints = [];
  let rafId = null;

  function resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    width = window.innerWidth;
    height = window.innerHeight;
    canvas.width = Math.floor(width * dpr);
    canvas.height = Math.floor(height * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const density = Math.min(240, Math.max(95, Math.floor((width * height) / 7200)));
    stars = Array.from({ length: density }, () => ({
      x: Math.random() * width,
      y: Math.random() * height,
      r: Math.random() * 1.45 + 0.35,
      baseAlpha: Math.random() * 0.58 + 0.18,
      speed: Math.random() * 0.015 + 0.004,
      phase: Math.random() * Math.PI * 2,
      hue: Math.random() > 0.76 ? '#f4dfb4' : Math.random() > 0.5 ? '#c8e4ff' : '#ffffff'
    }));

    glints = Array.from({ length: 14 }, () => ({
      x: Math.random() * width,
      y: Math.random() * height,
      size: Math.random() * 6 + 4,
      phase: Math.random() * Math.PI * 2,
      speed: Math.random() * 0.01 + 0.004
    }));
  }

  function drawFourPointStar(x, y, size, alpha) {
    ctx.save();
    ctx.translate(x, y);
    ctx.fillStyle = `rgba(242, 223, 179, ${alpha})`;
    ctx.beginPath();
    ctx.moveTo(0, -size);
    ctx.quadraticCurveTo(size * 0.12, -size * 0.12, size, 0);
    ctx.quadraticCurveTo(size * 0.12, size * 0.12, 0, size);
    ctx.quadraticCurveTo(-size * 0.12, size * 0.12, -size, 0);
    ctx.quadraticCurveTo(-size * 0.12, -size * 0.12, 0, -size);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  function render(time = 0) {
    ctx.clearRect(0, 0, width, height);

    for (const s of stars) {
      const twinkle = prefersReduced ? 1 : 0.65 + 0.35 * Math.sin(time * s.speed * 0.06 + s.phase);
      ctx.globalAlpha = s.baseAlpha * twinkle;
      ctx.fillStyle = s.hue;
      ctx.beginPath();
      ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.globalAlpha = 1;
    for (const g of glints) {
      const pulse = prefersReduced ? 0.45 : 0.18 + 0.42 * (0.5 + 0.5 * Math.sin(time * g.speed * 0.06 + g.phase));
      drawFourPointStar(g.x, g.y, g.size, pulse);
    }

    if (!prefersReduced) {
      rafId = requestAnimationFrame(render);
    }
  }

  resize();
  render(0);

  window.addEventListener('resize', () => {
    resize();
    if (prefersReduced) render(0);
  });

  document.addEventListener('visibilitychange', () => {
    if (prefersReduced) return;
    if (document.hidden && rafId) {
      cancelAnimationFrame(rafId);
      rafId = null;
    } else if (!document.hidden && !rafId) {
      rafId = requestAnimationFrame(render);
    }
  });
}
