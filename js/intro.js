(() => {
  'use strict';

  const dialog = document.getElementById('portfolio-intro');
  if (!dialog?.showModal) return;
  const canvas = dialog.querySelector('canvas');
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  const blocks = [];
  const letter = [
    '  ###  ',
    ' ##### ',
    '##   ##',
    '##   ##',
    '#######',
    '##   ##',
    '##   ##',
  ];
  for (const offset of [-4, 4]) {
    letter.forEach((row, i) => {
      [...row].forEach((cell, j) => {
        if (cell !== '#') return;
        const x = offset + j - 3, y = 3 - i;
        blocks.push({ x, y, gold: x === 4 && y === -1, lift: 0 });
      });
    });
  }

  let start, previous, frame, timer, drag, pointer, exit;
  let yaw, pitch, targetYaw, targetPitch;
  const clamp = value => Math.min(1, Math.max(0, value));

  function draw(time) {
    const elapsed = motion.matches ? 1500 : time - start;
    const ease = motion.matches ? 1 : 1 - Math.exp(-Math.min(32, Math.max(0, time - previous)) / 62);
    previous = time;
    yaw += (targetYaw - yaw) * ease;
    pitch += (targetPitch - pitch) * ease;
    const angle = yaw + 0.85 * (1 - clamp(elapsed / 1100)) ** 3;
    const c = Math.cos(angle), s = Math.sin(angle);
    const up = Math.sin(pitch), front = Math.cos(pitch);
    const unit = Math.min(canvas.width / 18, canvas.height / 17);
    ctx.setTransform(unit, 0, 0, unit, canvas.width / 2, canvas.height * 0.46);
    ctx.clearRect(-canvas.width, -canvas.height, 2 * canvas.width, 2 * canvas.height);

    function project(x, y, z) {
      const depth = z * c - x * s;
      return [x * c + z * s, depth * up - y * front, depth * front + y * up];
    }

    // A dotted drafting plane keeps the two letters grounded as they turn.
    ctx.fillStyle = getComputedStyle(dialog).color;
    for (let x = -15; x <= 15; x++) {
      for (let z = -10; z <= 10; z++) {
        const [u, v] = project(x, -3.65, z);
        ctx.globalAlpha = .34 * clamp(1 - (x / 15) ** 2 - (z / 10) ** 2);
        ctx.fillRect(u - .027, v - .027, .054, .054);
      }
    }
    ctx.globalAlpha = 1;

    // Project the contact shadows onto the same plane as the dots.
    for (const foot of [-6.5, -1.5, 1.5, 6.5]) {
      const [u, v] = project(foot, -3.65, -.45);
      ctx.save();
      ctx.transform(c, -s * up, s, c * up, u, v);
      const shade = ctx.createRadialGradient(0, 0, 0, 0, 0, 2.9);
      shade.addColorStop(0, 'rgba(1,36,24,.35)');
      shade.addColorStop(1, 'rgba(1,36,24,0)');
      ctx.globalAlpha = clamp(elapsed / 800);
      ctx.fillStyle = shade;
      ctx.fillRect(-3, -3, 6, 6);
      ctx.restore();
    }

    let moving = false;
    const cubes = blocks.map((block, i) => {
      const { x, y, gold } = block;
      const delay = (x + 7) * 17 + (y + 3) * 21;
      const forming = (1 - clamp((elapsed - delay) / 730)) ** 3;
      const leaving = exit ? clamp((exit.currentTime - delay * .28) / 305) ** 2 : 0;
      const spread = Math.max(forming, leaving);
      const [u, v, depth] = project(x * (1 + spread * .45), y + spread * Math.sin(i * 5) * 7, spread * Math.cos(i * 9) * 8);
      const reach = pointer ? clamp(1 - Math.hypot(u - pointer.x / unit, v - pointer.y / unit) / 2.65) : 0;
      block.lift += (reach - block.lift) * ease;
      if (Math.abs(reach - block.lift) > .001) moving = true;
      const lift = block.lift;
      return { u: u + lift * u * .08, v: v - lift * .88, depth: depth + lift, gold, y, spread, lift };
    });
    cubes.sort((a, b) => a.depth - b.depth);
    const dx = Math.sign(-s) || 1;
    const dz = Math.sign(c) || 1;
    const corner = (x, y, z) => project(x * dx * .48, y * .48, z * dz * .48);
    const a = corner(1, 1, 1), b = corner(-1, 1, 1), d = corner(1, 1, -1);
    const e = corner(1, -1, 1), f = corner(-1, -1, 1), h = corner(1, -1, -1);
    const back = corner(-1, 1, -1);

    function face(u, v, points, fill) {
      ctx.beginPath();
      for (const [x, y] of points) ctx.lineTo(u + x, v + y);
      ctx.closePath();
      ctx.fillStyle = fill;
      if (solid) ctx.fill();
      ctx.stroke();
    }

    ctx.lineJoin = 'round';
    ctx.lineWidth = .018;
    let solid;
    for (const { u, v, y, gold, spread, lift } of cubes) {
      ctx.globalAlpha = 1 - spread * .72;
      solid = spread < .36;
      ctx.strokeStyle = solid ? 'rgba(214,255,237,.65)' : '#18b889';
      const light = 32 + y * 3 + lift * 18;
      const enamel = ctx.createLinearGradient(u - .3, v - .52, u + .3, v + .52);
      const tone = light - Math.abs(s) * 11;
      enamel.addColorStop(0, `hsl(160 80% ${tone + 9}%)`);
      enamel.addColorStop(1, `hsl(166 88% ${tone - 5}%)`);
      face(u, v, [a, b, back, d], gold ? '#fff0ae' : `hsl(159 73% ${light + 37}%)`);
      face(u, v, [a, d, h, e], gold ? '#bc6712' : `hsl(166 82% ${light - 13 + Math.abs(s) * 12}%)`);
      face(u, v, [a, b, f, e], gold ? '#ffb32e' : enamel);
    }
    ctx.globalAlpha = 1;
    if (exit || moving || elapsed < 1100 || Math.abs(targetYaw - yaw) + Math.abs(targetPitch - pitch) > .001) {
      frame = requestAnimationFrame(draw);
    } else {
      frame = 0;
    }
  }

  function resize() {
    const density = Math.min(devicePixelRatio, 2);
    canvas.width = Math.max(1, Math.round(canvas.clientWidth * density));
    canvas.height = Math.max(1, Math.round(canvas.clientHeight * density));
    if (!frame) frame = requestAnimationFrame(draw);
  }

  function close() {
    if (!dialog.open) return;
    clearTimeout(timer);
    cancelAnimationFrame(frame);
    frame = drag = pointer = null;
    window.removeEventListener('resize', resize);
    dialog.close();
    canvas.width = canvas.height = 1;
    exit?.cancel();
    exit = null;
  }

  function finish(automatic = false) {
    if (!dialog.open) return;
    if (exit) return close();
    clearTimeout(timer);
    if (motion.matches || !dialog.animate) return close();
    if (automatic) dialog.dispatchEvent(new Event('intro-exit'));
    exit = dialog.animate([{ opacity: 1 }, { opacity: 0 }], {
      duration: automatic ? 430 : 150, easing: 'cubic-bezier(.23, 1, .32, 1)', fill: 'forwards',
    });
    exit.onfinish = close;
    if (!frame) frame = requestAnimationFrame(draw);
  }

  function scheduleExit() {
    clearTimeout(timer);
    timer = setTimeout(() => finish(true), 2450);
  }

  function open() {
    yaw = targetYaw = -.31;
    pitch = targetPitch = .34;
    blocks.forEach(block => { block.lift = 0; });
    start = previous = performance.now();
    dialog.showModal();
    resize();
    window.addEventListener('resize', resize);
    scheduleExit();
  }

  canvas.addEventListener('pointerdown', event => {
    if (event.button !== 0 || drag) return;
    if (exit) return close();
    event.preventDefault();
    canvas.setPointerCapture(event.pointerId);
    drag = { id: event.pointerId, x: event.clientX, y: event.clientY, yaw: targetYaw, pitch: targetPitch, moved: false };
    clearTimeout(timer);
  });
  canvas.addEventListener('pointermove', event => {
    if (drag && drag.id !== event.pointerId) return;
    if (!motion.matches) {
      pointer = {
        x: (event.offsetX / canvas.clientWidth - .5) * canvas.width,
        y: (event.offsetY / canvas.clientHeight - .46) * canvas.height,
      };
    }
    if (drag) {
      const dx = event.clientX - drag.x;
      const dy = event.clientY - drag.y;
      if (Math.hypot(dx, dy) >= 8) drag.moved = true;
      if (drag.moved) {
        targetYaw = drag.yaw + dx * 5 / canvas.clientWidth;
        targetPitch = Math.max(.08, Math.min(1.2, drag.pitch - dy * 4 / canvas.clientHeight));
      }
    }
    if (!frame) frame = requestAnimationFrame(draw);
  });
  canvas.addEventListener('pointerleave', () => {
    pointer = null;
    if (dialog.open && !frame) frame = requestAnimationFrame(draw);
  });
  canvas.addEventListener('pointerup', event => {
    if (drag?.id === event.pointerId && !drag.moved) finish();
  });
  canvas.addEventListener('lostpointercapture', event => {
    if (drag?.id !== event.pointerId) return;
    drag = null;
    if (dialog.open && !exit) scheduleExit();
  });
  dialog.addEventListener('keydown', event => {
    if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k') return close();
    if (event.key === 'Enter') {
      event.preventDefault();
      finish();
      return;
    }
    if (!event.key.startsWith('Arrow')) return;
    event.preventDefault();
    if (!drag) scheduleExit();
    if (!frame) frame = requestAnimationFrame(draw);
    if (event.key === 'ArrowLeft') targetYaw -= Math.PI / 6;
    if (event.key === 'ArrowRight') targetYaw += Math.PI / 6;
    if (event.key === 'ArrowUp') targetPitch = Math.min(1.2, targetPitch + .15);
    if (event.key === 'ArrowDown') targetPitch = Math.max(.08, targetPitch - .15);
  });
  dialog.addEventListener('cancel', event => {
    event.preventDefault();
    finish();
  });
  window.addEventListener('pagehide', close);
  window.addEventListener('beforeprint', close);
  motion.addEventListener('change', close);

  if (motion.matches || location.hash || location.search || performance.getEntriesByType('navigation')[0]?.type === 'back_forward') return;
  try {
    if (sessionStorage.getItem('scst1133_intro')) return;
    sessionStorage.setItem('scst1133_intro', 'seen');
  } catch {
    return;
  }
  open();
})();
