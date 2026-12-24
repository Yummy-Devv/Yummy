(() => {
  const cv = document.getElementById('net');
  if (!cv) return;
  const ctx = cv.getContext('2d');
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const LINK = 150, MOUSE = 180;
  const mouse = { x: -9999, y: -9999 };
  let W = 0, H = 0, P = [], raf = 0;
  const dpr = Math.min(window.devicePixelRatio || 1, 2);

  function size() {
    W = innerWidth; H = innerHeight;
    cv.width = W * dpr; cv.height = H * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const n = Math.min(110, Math.max(36, Math.round((W * H) / 15000)));
    P = Array.from({ length: n }, () => ({
      x: Math.random() * W, y: Math.random() * H,
      vx: (Math.random() - 0.5) * 0.4, vy: (Math.random() - 0.5) * 0.4
    }));
  }

  function line(a, b, alpha, rgb) {
    ctx.strokeStyle = `rgba(${rgb},${alpha.toFixed(3)})`;
    ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
  }

  function frame() {
    const rgb = document.documentElement.dataset.theme === 'light' ? '0,0,0' : '255,255,255';
    ctx.clearRect(0, 0, W, H);
    ctx.lineWidth = 0.8;
    for (const p of P) {
      p.x += p.vx; p.y += p.vy;
      if (p.x < 0 || p.x > W) p.vx *= -1;
      if (p.y < 0 || p.y > H) p.vy *= -1;
    }
    for (let i = 0; i < P.length; i++) {
      const a = P[i];
      for (let j = i + 1; j < P.length; j++) {
        const b = P[j], d = Math.hypot(a.x - b.x, a.y - b.y);
        if (d < LINK) line(a, b, (1 - d / LINK) * 0.35, rgb);
      }
      const m = Math.hypot(a.x - mouse.x, a.y - mouse.y);
      if (m < MOUSE) line(a, mouse, (1 - m / MOUSE) * 0.6, rgb);
    }
    ctx.fillStyle = `rgba(${rgb},0.6)`;
    for (const p of P) { ctx.beginPath(); ctx.arc(p.x, p.y, 1.2, 0, Math.PI * 2); ctx.fill(); }
    if (!reduce) raf = requestAnimationFrame(frame);
  }

  let rt;
  addEventListener('resize', () => { clearTimeout(rt); rt = setTimeout(() => { size(); if (reduce) frame(); }, 150); });
  addEventListener('pointermove', e => { mouse.x = e.clientX; mouse.y = e.clientY; });
  addEventListener('pointerleave', () => { mouse.x = mouse.y = -9999; });
  size();
  frame();
})();
