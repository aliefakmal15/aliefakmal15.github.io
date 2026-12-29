(() => {
  const section = document.getElementById('traffic-report');
  const panel = section.querySelector('.traffic-panel');
  const view = section.querySelector('.traffic-view');
  const canvas = view.querySelector('canvas');
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  const buttons = [...view.querySelectorAll('button')];
  const articles = [...section.querySelectorAll('article')];
  const motion = matchMedia('(prefers-reduced-motion: no-preference)');
  const scrollMode = matchMedia('(min-width: 52rem) and (min-height: 40rem) and (hover: hover) and (prefers-reduced-motion: no-preference)');
  const cameras = [
    { x: -29, z: 3, yaw: .49, pitch: .38, span: 99 },
    { x: 26, z: -25, yaw: .83, pitch: .61, span: 108 },
    { x: 27, z: 25, yaw: 1.09, pitch: .67, span: 105 },
    { x: 0, z: 0, yaw: .74, pitch: .90, span: 390 },
  ];
  const hazard = [-40, 4];
  const queue = [4, 4];
  const incident = [30, 25];
  const route = [hazard, queue, [4, -29], [36, -29], [4, -29], [4, 25], incident, [4, 25], queue, hazard];
  const liveSession = [[4, -29], [4, -20], [23, -20]];
  const nearbyReports = [[11, 13], [40, 13], [43, 37]];
  const objects = [];
  const stone = ['#a7c9bb', '#597f73', '#789c8f'];
  const ceramic = ['#e4e8d3', '#929f8e', '#acbba7'];
  const pine = ['#679e86', '#366c5b', '#47816d'];
  const brass = ['#ffce87', '#c17545', '#e99f5d'];
  const glass = ['#b6e5d9', '#3f827e', '#68a6a0'];
  function block(x, z, w, d, h, colors, options = {}) {
    objects.push({ x, z, w, d, h, colors, ...options });
  }
  for (const x of [-86, -44, -21, 21, 44, 86]) {
    for (const z of [-86, -44, -21, 21, 44, 86]) {
      if ((x > 0 && x < 60 && Math.abs(z) < 60) || (x === -44 && z === 21)) continue;
      const variation = Math.abs(x * 13 + z * 7) % 17;
      const h = 6 + variation;
      block(x, z, 12 + variation / 4, 13, h, variation % 3 ? stone : ceramic, { windows: true, roof: true });
    }
  }
  for (const x of [-53, -12, 12, 53]) {
    for (const z of [-50, -12, 12, 50]) {
      block(x, z, 1, 1, 3, stone);
      block(x, z, 5, 5, 4.2, pine, { base: 3, tree: true });
    }
  }
  function car(x, z, color) {
    block(x, z, 6, 3, 1.4, color, { car: true });
  }
  car(-44, 4, brass);
  car(-23, -4, ceramic);
  car(71, 4, stone);
  car(-70, 68, ceramic);
  for (const x of [19, 24, 29]) block(x, -20, 3.5, 8, 7, glass, { windows: true });
  for (const z of [-33, -39]) block(36, z, 14, 4, 5, stone, { windows: true });
  for (const x of [23, 30, 37]) block(x, 25, 4, 9, 3, ceramic);

  let position = 0;
  let target = 0;
  let stage = -1;
  let frame = 0;
  let visible = false;
  let previousTime = 0;
  const clamp = (value, low, high) => Math.min(high, Math.max(low, value));
  const mix = (a, b, t) => a + (b - a) * t;
  const between = (value, start, end) => clamp((value - start) / (end - start), 0, 1);
  const smooth = t => t * t * (3 - 2 * t);
  const pointBetween = ([x, z], [nextX, nextZ], progress) => [mix(x, nextX, progress), mix(z, nextZ, progress)];

  function traceTo(points, progress) {
    const index = Math.floor(progress);
    const trace = points.slice(0, index + 1);
    if (progress > index) trace.push(pointBetween(points[index], points[index + 1], progress - index));
    return trace;
  }

  function draw() {
    const width = canvas.clientWidth;
    const height = canvas.clientHeight;
    if (!width || !height) return;
    const density = Math.min(window.devicePixelRatio || 1, 2);
    if (canvas.width !== Math.round(width * density) || canvas.height !== Math.round(height * density)) {
      canvas.width = Math.round(width * density);
      canvas.height = Math.round(height * density);
    }
    ctx.setTransform(density, 0, 0, density, 0, 0);
    ctx.clearRect(0, 0, width, height);
    const current = Math.floor(position);
    const a = cameras[current];
    const b = cameras[Math.min(3, current + 1)];
    const t = smooth(position % 1);
    const yaw = mix(a.yaw, b.yaw, t);
    const pitch = mix(a.pitch, b.pitch, t);
    const centerX = mix(a.x, b.x, t);
    const centerZ = mix(a.z, b.z, t);
    const scale = Math.min(width, height * 1.65) / mix(a.span, b.span, t);
    const cos = Math.cos(yaw), sin = Math.sin(yaw);
    const rise = Math.sin(pitch), lift = Math.cos(pitch);
    function project(x, z, y = 0) {
      const dx = x - centerX, dz = z - centerZ;
      return [width / 2 + (dx * cos - dz * sin) * scale,
        height * .53 + ((dx * sin + dz * cos) * rise - y * lift) * scale];
    }
    function path(points, color, weight = 0) {
      ctx.beginPath();
      points.forEach(([x, y], i) => i ? ctx.lineTo(x, y) : ctx.moveTo(x, y));
      if (weight) {
        ctx.strokeStyle = color;
        ctx.lineWidth = weight;
        ctx.stroke();
      } else {
        ctx.closePath();
        ctx.fillStyle = color;
        ctx.fill();
      }
    }
    function ground(x, z, w, d, color) {
      path([project(x, z), project(x + w, z), project(x + w, z + d), project(x, z + d)], color);
    }
    function solid(left, right, back, front, base, top, colors) {
      const roof = [project(left, back, top), project(right, back, top), project(right, front, top), project(left, front, top)];
      path([roof[3], roof[2], project(right, front, base), project(left, front, base)], colors[2]);
      path([roof[2], roof[1], project(right, back, base), project(right, front, base)], colors[1]);
      path(roof, colors[0]);
    }
    for (let i = -180; i <= 180; i += 12) {
      path([project(i, -180), project(i, 180)], '#22423d', .7);
      path([project(-180, i), project(180, i)], '#22423d', .7);
    }
    ground(-101, -101, 202, 202, '#799e88');
    for (const x of [-100, -56, 8, 72]) {
      for (const z of [-100, -56, 8, 72]) {
        const w = Math.abs(x) === 100 || x === 72 ? 28 : 48;
        const d = Math.abs(z) === 100 || z === 72 ? 28 : 48;
        ground(x, z, w, d, '#b9c7af');
        ground(x + 1.5, z + 1.5, w - 3, d - 3, '#83a68d');
      }
    }
    for (const road of [-64, 0, 64]) {
      ground(-101, road - 7, 202, 14, '#314f4b');
      ground(road - 7, -101, 14, 202, '#314f4b');
    }
    for (const road of [-64, 0, 64]) {
      for (let i = -98; i < 98; i += 8) {
        if ([-64, 0, 64].some(cross => Math.abs(cross - i) < 9)) continue;
        ground(i, road, 4, .44, '#b0c8b1');
        ground(road, i, .44, 4, '#b0c8b1');
      }
      for (let stripe = -5; stripe < 6; stripe += 2) {
        ground(road + stripe, 9, 1, 3, '#cfdbc4');
        ground(9, road + stripe, 3, 1, '#cfdbc4');
      }
    }
    const end = between(position, 0, .40) + 2 * between(position, .40, 1)
      + 3 * between(position, 1.08, 1.88) + 3 * between(position, 2.10, 2.85);
    const line = traceTo(route, end);
    const packet = line[line.length - 1];
    const trace = line.map(([x, z]) => project(x, z, .15));
    ctx.lineJoin = 'round';
    path(trace, '#203e39', Math.max(4, scale * 1.9));
    path(trace, '#ffd28a', Math.max(2, scale));
    const branchProgress = 2 * between(position, .67, .96);
    const branch = traceTo(liveSession, branchProgress);
    ctx.setLineDash([5, 4]);
    path(branch.map(([x, z]) => project(x, z, .2)), '#c6f8de', Math.max(2, scale));
    ctx.setLineDash([]);
    for (const o of objects) {
      if (o.base || o.tree) continue;
      const x = o.x - o.w / 2, z = o.z - o.d / 2;
      const offset = o.h * .44;
      path([[x,z], [x+o.w,z], [x+o.w+offset,z+offset], [x+o.w+offset,z+o.d+offset],
        [x+offset,z+o.d+offset], [x,z+o.d]].map(([u,v]) => project(u,v)), 'rgba(19,53,45,.16)');
    }
    const depth = o => (o.x + o.w * .5) * sin + (o.z + o.d * .5) * cos;
    const sorted = [...objects].sort((p, q) => depth(p) - depth(q) || (p.base || 0) - (q.base || 0));
    for (const o of sorted) {
      const { x, z, w, d, colors } = o;
      const base = o.base || 0, top = base + o.h;
      const left = x - w / 2, right = x + w / 2, back = z - d / 2, front = z + d / 2;
      if (o.tree) {
        const tip = project(x, z, top + 3);
        path([project(left,front,base),project(right,front,base),tip], colors[2]);
        path([project(right,front,base),project(right,back,base),tip], colors[1]);
        continue;
      }
      solid(left, right, back, front, base, top, colors);
      if (o.windows) {
        for (let floor = 2; floor < o.h - 1; floor += 3.5) {
          path([project(left + 1, front, floor), project(right - 1, front, floor)], '#466c64', Math.max(.6, scale * .55));
          for (let bay = back + 2; bay < front - 2; bay += 3.2) {
            path([project(right, bay, floor), project(right, bay + 1.5, floor)], '#94b3a3', Math.max(.6, scale * .7));
          }
        }
      }
      if (o.roof || o.car) {
        const rw = o.car ? 1.65 : 2.6, rd = o.car ? 1.2 : 2;
        const cap = top + (o.car ? 1 : 1.7);
        solid(x - rw, x + rw, z - rd, z + rd, top, cap, o.car ? glass : stone);
      }
    }
    function dot([x, z], elevation, radius, color) {
      const [px, py] = project(x, z, elevation);
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.arc(px, py, radius, 0, Math.PI * 2);
      ctx.fill();
      return [px, py];
    }
    if (branchProgress > 0 && position < 1.45) {
      dot(branch[branch.length - 1], 7, 4, '#c6f8de');
    }
    const merge = smooth(between(position, 1.55, 2));
    const reportsVisible = between(position, 1.36, 1.60) * (1 - merge);
    if (reportsVisible > 0) {
      ctx.globalAlpha = reportsVisible;
      for (const report of nearbyReports) {
        dot(pointBetween(report, incident, merge), 7, 4, '#ffd28a');
      }
      ctx.globalAlpha = 1;
    }
    const [packetX, packetY] = dot(packet, 8, 8, '#163b32');
    const [roadX, roadY] = project(...packet);
    path([[roadX, roadY], [packetX, packetY]], '#ffd28a', 1.5);
    dot(packet, 8, 5, '#ffd28a');
    if (position >= 2) {
      const pinSize = 1 + 4 * between(position, 2.85, 3);
      path([[packetX - 5, packetY + 3], [packetX + 5, packetY + 3],
        [packetX, packetY + 7 + pinSize]], '#ffd28a');
      dot(packet, 8, 2, '#163b32');
    }
    const labels = [
      [[-42, 4, 3, 'Blocked lane'], [4, 4, 0, 'Event queue']],
      [[23, -20, 8, 'Live session'], [36, -36, 5, 'Alert archive']],
      [[30, 25, 8, 'Grouped incident']],
      [[-40, 4, 8, 'Live map alert']],
    ];
    ctx.font = '600 12px system-ui, sans-serif';
    labels[stage].forEach(([x, z, y, label], i) => {
      const [px, py] = project(x, z, y);
      const boxWidth = Math.ceil(ctx.measureText(label).width) + 18;
      const labelOffset = stage === 2 ? 58 : 0;
      const bx = clamp(px + labelOffset - boxWidth / 2, 5, width - boxWidth - 5);
      const by = clamp(i ? py + 28 : py - 58, 5, height - 29);
      path([[px, py], [bx + boxWidth / 2, by + 12]], '#ffdc9b', 1.5);
      if (stage < 2) dot([x, z], y, 3.5, '#ffc773');
      ctx.fillStyle = '#102e2b';
      ctx.fillRect(bx, by, boxWidth, 24);
      ctx.fillStyle = '#fff2ce';
      ctx.fillText(label, bx + 9, by + 16);
    });
  }

  function syncStage() {
    const next = Math.round(position);
    if (stage === next) return;
    stage = next;
    articles.forEach((article, i) => { article.hidden = i !== stage; });
    buttons.forEach((button, i) => button.setAttribute('aria-pressed', String(i === stage)));
  }
  function paint(time) {
    frame = 0;
    const delta = clamp(time - previousTime, 8, 64);
    previousTime = time;
    position = motion.matches ? mix(position, target, 1 - Math.exp(-delta / 75)) : target;
    if (Math.abs(position - target) < .002) position = target;
    syncStage();
    draw();
    if (position !== target) schedule();
  }
  function schedule() {
    if (!frame && visible) frame = requestAnimationFrame(paint);
  }
  function scrollRange() {
    const top = parseFloat(getComputedStyle(panel).top);
    return { start: section.getBoundingClientRect().top + window.scrollY - top,
      travel: Math.max(1, section.offsetHeight - panel.offsetHeight) };
  }
  function syncScroll() {
    if (scrollMode.matches && visible) {
      const { start, travel } = scrollRange();
      const progress = 3 * between(window.scrollY, start, start + travel);
      const nearestStage = Math.round(progress);
      target = Math.abs(progress - nearestStage) * travel / 3 <= 1 ? nearestStage : progress;
    }
    schedule();
  }
  buttons.forEach((button, i) => button.addEventListener('click', () => {
    if (scrollMode.matches) {
      const { start, travel } = scrollRange();
      window.scrollTo({ top: start + travel * i / 3, behavior: 'instant' });
    }
    target = i;
    schedule();
  }));
  view.hidden = false;
  section.classList.add('is-ready');
  syncStage();
  if (location.hash === '#traffic-report') draw();
  window.addEventListener('pageshow', (event) => {
    let card;
    try {
      card = JSON.parse(sessionStorage.getItem('traffic-card-entry'));
      sessionStorage.removeItem('traffic-card-entry');
    } catch { return; }
    if (!card || event.persisted || !motion.matches || location.hash !== '#traffic-report' || Date.now() - card.time > 8000) return;
    requestAnimationFrame(() => {
      const rect = view.getBoundingClientRect();
      if (rect.bottom <= 0 || rect.top >= innerHeight || !rect.width || !rect.height) return;
      const x = card.left + card.width / 2 - rect.left - rect.width / 2;
      const y = card.top + card.height / 2 - rect.top - rect.height / 2;
      const scale = Math.min(card.width / rect.width, card.height / rect.height);
      view.animate([
        { transform: `translate(${x}px, ${y}px) scale(${scale})`, opacity: .55 },
        { transform: 'none', opacity: 1 },
      ], { duration: 360, easing: 'cubic-bezier(.2,.7,.2,1)' });
    });
  }, { once: true });
  new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    if (visible) syncScroll();
  }, { rootMargin: '120px' }).observe(section);
  new ResizeObserver(syncScroll).observe(view);
  window.addEventListener('scroll', () => { if (scrollMode.matches) syncScroll(); }, { passive: true });
  scrollMode.addEventListener('change', () => { target = stage; syncScroll(); });
  motion.addEventListener('change', schedule);
})();
