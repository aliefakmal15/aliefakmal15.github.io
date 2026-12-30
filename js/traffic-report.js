(() => {
  const section = document.getElementById('traffic-report');
  const panel = section.querySelector('.traffic-panel');
  const view = section.querySelector('.traffic-view');
  const canvas = view.querySelector('canvas');
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  const buttons = [...view.querySelectorAll('.traffic-controls button')];
  const progressInput = view.querySelector('input[type="range"]');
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
  car(-78, 4, glass);
  block(-37, 4, 1, 5, 1.6, brass);
  for (const z of [2.3, 4, 5.7]) block(-37, z, 1.05, .65, .6, ceramic, { base: 1.6 });
  car(-23, -4, ceramic);
  car(71, 4, stone);
  car(-70, 68, ceramic);
  for (const x of [19, 24, 29]) block(x, -20, 3.5, 8, 7, glass, { windows: true });
  for (const z of [-33, -39]) block(36, z, 14, 4, 5, stone, { windows: true });
  for (const x of [23, 30, 37]) block(x, 25, 4, 9, 3, ceramic);

  const slug = new URLSearchParams(location.search).get('stage');
  const entry = location.hash === '#traffic-report' ? ['ingest', 'store', 'transform', 'serve'].indexOf(slug) : -1;
  let alignEntry = entry >= 0 && scrollMode.matches && performance.getEntriesByType('navigation')[0]?.type !== 'back_forward';
  let position = Math.max(0, entry);
  let target = position;
  let jumping = false;
  let stage = -1;
  let frame = 0;
  let visible = false;
  let previousTime = 0;
  let turn = 0;
  let turnTarget = 0;
  let drag = null;
  const liftButton = view.querySelector('[data-lift-road]');
  let exploded = false;
  let lift = 0;
  const hotspots = [];
  let shownProgress = -1;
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
    hotspots.length = 0;
    const stage = Math.round(position);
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
    const yaw = mix(a.yaw, b.yaw, t) + turn;
    const pitch = mix(mix(a.pitch, b.pitch, t), .5, lift);
    const centerX = mix(mix(a.x, b.x, t), hazard[0], lift);
    const centerZ = mix(mix(a.z, b.z, t), hazard[1], lift);
    const scale = Math.min(width, height * 1.65) / mix(mix(a.span, b.span, t), 86, lift);
    const cos = Math.cos(yaw), sin = Math.sin(yaw);
    const rise = Math.sin(pitch), verticalScale = Math.cos(pitch);
    function project(x, z, y = 0) {
      const dx = x - centerX, dz = z - centerZ;
      return [width / 2 + (dx * cos - dz * sin) * scale,
        height * .53 + ((dx * sin + dz * cos) * rise - y * verticalScale) * scale];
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
      const nearX = sin >= 0 ? right : left, nearZ = cos >= 0 ? front : back;
      path([project(left, nearZ, top), project(right, nearZ, top), project(right, nearZ, base), project(left, nearZ, base)], colors[2]);
      path([project(nearX, front, top), project(nearX, back, top), project(nearX, back, base), project(nearX, front, base)], colors[1]);
      path(roof, colors[0]);
    }
    function drawCutaway() {
      ctx.save();
      ctx.globalAlpha = lift;
      ctx.fillStyle = '#102e2b';
      ctx.fillRect(0, 0, width, height);
      const road = 12 * lift;
      const data = -9 * lift;
      const left = hazard[0] - 19, right = hazard[0] + 19;
      const label = ([px, py], text) => {
        ctx.font = '600 12px system-ui, sans-serif';
        ctx.textAlign = 'center';
        const w = ctx.measureText(text).width + 16;
        const cx = clamp(px, w / 2 + 4, width - w / 2 - 4);
        const cy = clamp(py, 14, height - 14);
        ctx.fillStyle = '#112d29';
        ctx.fillRect(cx - w / 2, cy - 10, w, 21);
        ctx.fillStyle = '#fff1cd';
        ctx.fillText(text, cx, cy + 5);
      };
      path([project(-40, 4, road), project(-40, 4, data)], '#ffd28a', 2);
      solid(left, right, -3, 11, data - 1.4, data, glass);
      for (const z of [0, 4, 8]) {
        path([project(left + 3, z, data), project(-42, z, data), project(-39, 4, data), project(right - 3, 4, data)], '#356156', 1.5);
      }
      solid(left, right, -3, 11, road - 1.4, road, ['#44665f', '#253e39', '#314f49']);
      for (let x = left + 2; x < right - 2; x += 7) {
        path([project(x, 1, road), project(x + 3, 1, road)], '#e7efda', 2);
      }
      solid(-47, -41, 2.5, 5.5, road, road + 1.4, brass);
      solid(-45.5, -42.5, 3, 5, road + 1.4, road + 2.4, glass);
      solid(-37.5, -36.5, 1.5, 6.5, road, road + 2, brass);
      label(project(-40, 4, road + 8), 'Blocked lane');
      if (stage === 1) {
        const source = project(-40, 4, data);
        const ends = [[width * .29, height * .89], [width * .71, height * .89]];
        ends.forEach(end => path([source, end], '#ffe2a4', 2));
        label(ends[0], 'Redis session');
        label(ends[1], 'Alert archive');
      } else {
        label(project(-40, 4, data), ['Queued report', '', 'Grouped incident', 'Map alert'][stage]);
      }
      ctx.restore();
    }
    if (lift === 1) { drawCutaway(); return; }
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
    if (position > 2.5) {
      const approach = between(position, 2.5, 3);
      path([project(-75, 4, .2), project(mix(-75, -49, approach), 4, .2)], '#84e9ff', Math.max(2, scale));
    }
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
    const depth = o => o.x * sin + o.z * cos;
    const sorted = [...objects].sort((p, q) => depth(p) - depth(q) || (p.base || 0) - (q.base || 0));
    for (const o of sorted) {
      const { x, z, w, d, colors } = o;
      const base = o.base || 0, top = base + o.h;
      const left = x - w / 2, right = x + w / 2, back = z - d / 2, front = z + d / 2;
      const nearX = sin >= 0 ? right : left, nearZ = cos >= 0 ? front : back;
      if (o.tree) {
        const tip = project(x, z, top + 3);
        path([project(left,nearZ,base),project(right,nearZ,base),tip], colors[2]);
        path([project(nearX,front,base),project(nearX,back,base),tip], colors[1]);
        continue;
      }
      solid(left, right, back, front, base, top, colors);
      if (o.windows) {
        for (let floor = 2; floor < o.h - 1; floor += 3.5) {
          path([project(left + 1, nearZ, floor), project(right - 1, nearZ, floor)], '#466c64', Math.max(.6, scale * .55));
          for (let bay = back + 2; bay < front - 2; bay += 3.2) {
            path([project(nearX, bay, floor), project(nearX, bay + 1.5, floor)], '#94b3a3', Math.max(.6, scale * .7));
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
      [[-40, 4, 8, 'Blocked lane', toggleRoad], [4, 4, 0, 'Event queue', () => seek(1)]],
      [[23, -20, 8, 'Redis · live session', toggleRoad], [36, -36, 5, 'Alert archive', () => seek(2)]],
      [[30, 25, 8, 'Grouped incident', () => seek(3)]],
      [[-40, 4, 8, 'Blocked lane · map alert', toggleRoad], [-78, 4, 2, 'Next driver']],
    ];
    ctx.font = '600 12px system-ui, sans-serif';
    labels[stage].forEach(([x, z, y, label, action], i) => {
      const [px, py] = project(x, z, y);
      const boxWidth = Math.ceil(ctx.measureText(label).width) + (action ? 36 : 18);
      const labelOffset = stage === 2 ? 58 : 0;
      const bx = clamp(px + labelOffset - boxWidth / 2, 5, width - boxWidth - 5);
      let by = clamp(i ? py + 28 : py - 62, 8, height - 40);
      const first = hotspots[0];
      if (first && bx < first.bx + first.boxWidth && bx + boxWidth > first.bx && Math.abs(first.by - by) < 48) {
        by = first.by + 48 <= height - 40 ? first.by + 48 : first.by - 48;
      }
      if (action) hotspots.push({ bx, by, boxWidth, px, py, action });
      path([[px, py], [bx + boxWidth / 2, by + 16]], '#ffdc9b', 1.5);
      if (stage < 2) dot([x, z], y, 3.5, '#ffc773');
      ctx.fillStyle = '#102e2b';
      ctx.fillRect(bx, by, boxWidth, 32);
      if (action) {
        ctx.strokeStyle = '#ffdc9b';
        ctx.lineWidth = 1;
        ctx.strokeRect(bx + .5, by + .5, boxWidth - 1, 31);
        ctx.fillStyle = '#ffdc9b';
        ctx.fillText(action === toggleRoad ? '+' : '→', bx + boxWidth - 21, by + 20);
      }
      ctx.fillStyle = '#fff2ce';
      ctx.fillText(label, bx + 9, by + 20);
    });
    if (lift > 0) drawCutaway();
  }

  function syncStage() {
    const value = jumping ? target : position;
    const next = Math.round(value);
    const progress = Math.round(value * 100);
    if (progress !== shownProgress || next !== stage) {
      progressInput.value = String(progress);
      progressInput.setAttribute('aria-valuetext', Math.round(value / 3 * 100) + '%, ' + articles[next].querySelector('h3').textContent);
      shownProgress = progress;
    }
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
    if (position === target) jumping = false;
    turn = motion.matches ? mix(turn, turnTarget, 1 - Math.exp(-delta / 65)) : turnTarget;
    if (Math.abs(turn - turnTarget) < .001) turn = turnTarget;
    const requestedLift = Number(exploded);
    lift = motion.matches ? mix(lift, requestedLift, 1 - Math.exp(-delta / 85)) : requestedLift;
    if (Math.abs(lift - requestedLift) < .002) lift = requestedLift;
    syncStage();
    draw();
    if (position !== target || turn !== turnTarget || lift !== requestedLift) schedule();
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
    if (scrollMode.matches && visible && !alignEntry) {
      const { start, travel } = scrollRange();
      const progress = 3 * between(window.scrollY, start, start + travel);
      const nearestStage = Math.round(progress);
      if (Math.abs(progress - target) * travel / 3 > 1) jumping = false;
      target = Math.abs(progress - nearestStage) * travel / 3 <= 1 ? nearestStage : progress;
    }
    schedule();
  }
  function seek(value) {
    alignEntry = false;
    jumping = position !== value;
    target = value;
    syncStage();
    if (scrollMode.matches) {
      const { start, travel } = scrollRange();
      window.scrollTo({ top: start + travel * value / 3, behavior: 'instant' });
    }
    schedule();
  }
  buttons.forEach((button, i) => button.addEventListener('click', () => seek(i)));
  function toggleRoad() {
    exploded = !exploded;
    liftButton.setAttribute('aria-expanded', String(exploded));
    liftButton.textContent = exploded ? 'Lower road' : 'Lift road';
    view.querySelector('.cutaway-note').hidden = !exploded;
    schedule();
  }
  liftButton.addEventListener('click', toggleRoad);
  progressInput.addEventListener('input', () => {
    position = progressInput.valueAsNumber / 100;
    seek(position);
  });
  view.querySelectorAll('[data-turn]').forEach(button => button.addEventListener('click', () => {
    turnTarget += Number(button.dataset.turn) * Math.PI / 6;
    schedule();
  }));
  view.querySelector('[data-recenter]').addEventListener('click', () => {
    turn = Math.atan2(Math.sin(turn), Math.cos(turn));
    turnTarget = 0;
    schedule();
  });
  function hotspotAt(x, y) {
    if (exploded || lift > 0 || Math.abs(position - target) > .015) return;
    let nearest;
    let distance = 24;
    for (const spot of hotspots) {
      if (x >= spot.bx && x <= spot.bx + spot.boxWidth && y >= spot.by - 6 && y <= spot.by + 38) return spot;
      const d = Math.hypot(x - spot.px, y - spot.py);
      if (d < distance) {
        nearest = spot;
        distance = d;
      }
    }
    return nearest;
  }
  canvas.addEventListener('pointerdown', event => {
    if (!event.isPrimary || event.button !== 0) return;
    drag = { id: event.pointerId, x: event.clientX, y: event.clientY, angle: turn };
    turnTarget = turn;
    canvas.classList.remove('is-actionable');
    canvas.setPointerCapture(event.pointerId);
  });
  canvas.addEventListener('pointermove', event => {
    if (!drag) {
      canvas.classList.toggle('is-actionable', !!hotspotAt(event.offsetX, event.offsetY));
      return;
    }
    if (drag.id !== event.pointerId) return;
    const dx = event.clientX - drag.x;
    if (Math.hypot(dx, event.clientY - drag.y) >= 6) drag.moved = true;
    if (!canvas.classList.contains('is-turning')) {
      if (Math.abs(dx) < 5 || Math.abs(dx) < Math.abs(event.clientY - drag.y)) return;
      canvas.classList.add('is-turning');
    }
    turn = turnTarget = drag.angle + dx * Math.PI * 2 / canvas.clientWidth;
    schedule();
  });
  canvas.addEventListener('pointerup', event => {
    if (!drag || drag.id !== event.pointerId || drag.moved || canvas.classList.contains('is-turning')) return;
    if (Math.hypot(event.clientX - drag.x, event.clientY - drag.y) < 6) {
      hotspotAt(event.offsetX, event.offsetY)?.action();
    }
  });
  canvas.addEventListener('lostpointercapture', event => {
    if (!drag || drag.id !== event.pointerId) return;
    drag = null;
    canvas.classList.remove('is-turning');
  });
  view.hidden = false;
  section.classList.add('is-ready');
  syncStage();
  if (location.hash === '#traffic-report') draw();
  window.addEventListener('pageshow', (event) => {
    if (alignEntry && !event.persisted) {
      requestAnimationFrame(() => {
        if (alignEntry && location.hash === '#traffic-report') seek(entry);
        alignEntry = false;
      });
    }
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
  if (alignEntry) {
    const cancelAlignment = () => { alignEntry = false; };
    for (const type of ['wheel', 'pointerdown', 'keydown', 'touchstart']) {
      window.addEventListener(type, cancelAlignment, { once: true, passive: true });
    }
  }
  new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    if (visible) syncScroll();
  }, { rootMargin: '120px' }).observe(section);
  new ResizeObserver(syncScroll).observe(view);
  window.addEventListener('scroll', () => { if (scrollMode.matches) syncScroll(); }, { passive: true });
  scrollMode.addEventListener('change', () => { target = stage; syncScroll(); });
  motion.addEventListener('change', schedule);
})();
