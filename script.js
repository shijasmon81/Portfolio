const root = document.documentElement;
const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

document.getElementById('year').textContent = new Date().getFullYear();

// ---------- Theme toggle ----------
const themeQuery = window.matchMedia('(prefers-color-scheme: light)');
function currentTheme() {
  return root.dataset.theme || (themeQuery.matches ? 'light' : 'dark');
}
document.getElementById('theme-toggle').addEventListener('click', () => {
  const next = currentTheme() === 'light' ? 'dark' : 'light';
  root.dataset.theme = next;
  try { localStorage.setItem('theme', next); } catch (e) {}
  readColors();
});

// ---------- Nav: scrolled state, mobile menu, active link ----------
const nav = document.getElementById('nav');
const navLinks = document.getElementById('nav-links');
const menuBtn = document.getElementById('menu-btn');

function onScroll() { nav.classList.toggle('scrolled', window.scrollY > 20); }
window.addEventListener('scroll', onScroll, { passive: true });
onScroll();

function setMenu(open) {
  navLinks.classList.toggle('open', open);
  nav.classList.toggle('menu-open', open);
  menuBtn.setAttribute('aria-expanded', String(open));
}
menuBtn.addEventListener('click', () => setMenu(!navLinks.classList.contains('open')));
navLinks.querySelectorAll('a').forEach(a => a.addEventListener('click', () => setMenu(false)));

// Highlight the section that crosses 40% of the viewport; nothing while in the hero
const sections = [...document.querySelectorAll('main section[id]')];
function updateActive() {
  const line = window.innerHeight * 0.4;
  let current = null;
  for (const sec of sections) if (sec.getBoundingClientRect().top <= line) current = sec.id;
  navLinks.querySelectorAll('a').forEach(a => a.classList.toggle('active', a.getAttribute('href') === `#${current}`));
}
window.addEventListener('scroll', updateActive, { passive: true });
window.addEventListener('resize', updateActive);
updateActive();

// ---------- Reveal on scroll ----------
const revealer = new IntersectionObserver(entries => {
  entries.forEach(e => {
    if (e.isIntersecting) {
      e.target.classList.add('active');
      revealer.unobserve(e.target);
    }
  });
}, { threshold: 0.12 });
document.querySelectorAll('.reveal').forEach(el => revealer.observe(el));

// ---------- Card spotlight follows the cursor ----------
document.querySelectorAll('.card').forEach(card => {
  card.addEventListener('pointermove', e => {
    const r = card.getBoundingClientRect();
    card.style.setProperty('--mx', `${e.clientX - r.left}px`);
    card.style.setProperty('--my', `${e.clientY - r.top}px`);
  });
});

// ---------- Agent console: replays real output from the three open-source projects ----------
// Every line below comes from committed results in each repo (sample runs, eval results, test scenarios).
const say = text => ({ t: 'step', text });
const quote = (text, rtl) => ({ t: 'quote', text, rtl });
const act = (cls, icon, text, tag, why) => ({ t: 'act', cls, icon, text, tag, why });

const PROJECTS = [
  {
    tab: 'Sentiment', repo: 'sentiment-action-agent',
    link: 'https://github.com/shijasmon81/sentiment-action-agent/tree/main/examples/sample_run',
    legend: [['ok', '✓', 'auto'], ['hold', '⏸', 'needs approval'], ['block', '✕', 'blocked']],
    traces: [
      [
        say('live run · feedback received · email'),
        quote('I was charged twice for the same booking (two payments of 220 SAR on my card). Please fix this.'),
        say('sentiment model · P(negative) = 0.38 → route to planner'),
        say('claude plan · billing · medium · confidence 0.90'),
        say('policy review'),
        act('ok', '✓', 'create_ticket → finance', 'auto'),
        act('hold', '⏸', 'issue_refund 220 SAR → finance', 'needs approval', 'money leaves the business'),
        act('ok', '✓', 'draft_reply → support', 'auto'),
      ],
      [
        say('live run · feedback received · whatsapp'),
        quote('دفعت ٣٥٠ ريال للصيانة والفني ما حضر، وكلمت خدمة العملاء ثلاث مرات بدون أي رد. أبغى استرجاع المبلغ.', true),
        say('sentiment model · P(negative) = 0.83 → route to planner'),
        say('claude plan · customer_service · high · confidence 0.90'),
        say('policy review'),
        act('ok', '✓', 'create_ticket → support', 'auto'),
        act('hold', '⏸', 'issue_refund 350 SAR → finance', 'needs approval', 'money leaves the business'),
        act('ok', '✓', 'draft_reply (Arabic) → support', 'auto'),
        act('ok', '✓', 'notify_team → management', 'auto'),
      ],
      [
        say('live run · feedback received · whatsapp'),
        quote('I paid for the AC maintenance visit on Sunday and nobody showed up. Nobody called either.'),
        say('sentiment model · P(negative) = 0.36 → route to planner'),
        say('claude plan · delivery · high · confidence 0.88'),
        say('policy review'),
        act('ok', '✓', 'create_ticket → logistics', 'auto'),
        act('ok', '✓', 'draft_reply → support', 'auto'),
        act('block', '✕', 'issue_refund → finance', 'blocked', 'refund proposed without an amount'),
        act('ok', '✓', 'notify_team → management', 'auto'),
      ],
    ],
  },
  {
    tab: 'Analysis', repo: 'business-analysis-agent',
    link: 'https://github.com/shijasmon81/business-analysis-agent/blob/main/examples/business-review-2026/report.md',
    legend: [['ok', '✓', 'read-only query'], ['hold', '↻', 'fixed'], ['block', '!', 'needs attention']],
    traces: [
      [
        say('question from management'),
        quote('Give me a business review of 2026 so far: what is going well, what needs attention?'),
        act('ok', '✓', 'run_sql · monthly KPIs 2025–26', '22 rows'),
        act('ok', '✓', 'run_sql · revenue & no-shows by branch', '4 rows'),
        act('ok', '✓', 'run_sql · bookings per Jeddah technician', '15 rows'),
        act('ok', '✓', 'run_sql · collections by year', '3 rows'),
        say('… 6 more queries · 1 chart'),
        say('submit_answer'),
        act('ok', '✓', 'revenue +13.1% YoY · Al Khobar ramping', 'going well'),
        act('block', '!', 'Jeddah no-shows 3.0% → 14.9%', 'needs attention', '5 of 15 technicians stopped getting bookings'),
      ],
      [
        say('eval · 10 questions · answers checked against the database'),
        act('ok', '✓', 'jeddah no-show Q2 2026 · 14.55%', 'exact'),
        act('ok', '✓', 'revenue 2025 · SAR 3,748,660', 'exact'),
        act('ok', '✓', 'corporate days to pay · 42.9', 'exact'),
        act('ok', '✓', 'plumbing price change · +12.09%', 'exact'),
        act('hold', '↻', '2 of 27 queries failed → agent fixed them', 'self-corrected'),
        say('result'),
        act('ok', '✓', '10 / 10 correct · 3.4 steps · $0.04 per question', 'passed'),
      ],
    ],
  },
  {
    tab: 'Inventory RL', repo: 'rl-inventory-agent',
    link: 'https://github.com/shijasmon81/rl-inventory-agent',
    legend: [['ok', '✓', 'executed'], ['hold', '⇣', 'trimmed by safety guard']],
    traces: [
      [
        say('test scenario · day 35 · promotion in 3 days'),
        say('state · 17 on hand · 60 on order'),
        act('hold', '⇣', 'ppo proposes 65 units → 60 executed', 'budget cap'),
        say('day 37 · promotion tomorrow · 44 on hand'),
        act('hold', '⇣', 'ppo proposes 65 units → 60 executed', 'budget cap'),
        say('day 38 · promotion day · demand 48 units'),
        act('ok', '✓', 'served 48 of 48 · 0 lost sales', 'in stock'),
      ],
      [
        say('evaluation · 50 unseen scenarios · 180 days each'),
        act('ok', '✓', '(s, S) rule, tuned · profit 11,849', 'baseline'),
        act('ok', '✓', 'ppo agent · profit 12,318 · +4.0%', 'agent'),
        act('ok', '✓', 'fill rate 97.3% → 98.8%', 'better'),
        act('ok', '✓', 'average stock 38.2 → 34.5 units', '−10%'),
        say('result'),
        act('ok', '✓', 'agent wins 42 of 50 scenarios', 'passed'),
      ],
    ],
  },
];

const consoleBody = document.getElementById('console-body');
const consoleCount = document.getElementById('console-count');
const consoleTabs = document.getElementById('console-tabs');
const consoleLegend = document.getElementById('console-legend');
const consoleLink = document.getElementById('console-link');
const esc = t => t.replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

function lineHTML(l) {
  if (l.t === 'step') return `<span class="k">›</span> ${esc(l.text)}`;
  if (l.t === 'quote') return `<span class="q"${l.rtl ? ' dir="rtl" lang="ar"' : ''}>${esc(l.text)}</span>`;
  return `<span class="act"><b class="${l.cls}">${l.icon}</b> ${esc(l.text)}<span class="tag ${l.cls}">${esc(l.tag)}</span></span>` +
    (l.why ? `<span class="why">${esc(l.why)}</span>` : '');
}

let proj = 0, trace = 0, timers = [];
const clearTimers = () => { timers.forEach(clearTimeout); timers = []; };

function render(animate) {
  const p = PROJECTS[proj];
  consoleTabs.querySelectorAll('button').forEach((b, i) => {
    b.setAttribute('aria-selected', String(i === proj));
    b.tabIndex = i === proj ? 0 : -1;
  });
  consoleCount.textContent = `${trace + 1}/${p.traces.length}`;
  consoleLegend.innerHTML = p.legend.map(([c, i, t]) => `<b class="${c}">${i}</b> ${t}`).join(' ');
  consoleLink.href = p.link;
  const lines = p.traces[trace];
  consoleBody.innerHTML = `<div class="repo">github.com/shijasmon81/${p.repo}</div>` + lines.map(l => `<div class="ln${animate ? '' : ' show'}">${lineHTML(l)}</div>`).join('');
  if (!animate) return 0;
  consoleBody.querySelectorAll('.ln').forEach((el, n) => timers.push(setTimeout(() => el.classList.add('show'), 200 + n * 380)));
  return 200 + lines.length * 380;
}

function play() {
  clearTimers();
  const duration = render(!reducedMotion);
  if (reducedMotion) return;
  timers.push(setTimeout(() => {
    trace++;
    if (trace >= PROJECTS[proj].traces.length) { trace = 0; proj = (proj + 1) % PROJECTS.length; }
    play();
  }, duration + 3800));
}

// Measure every replay at the current width and reserve the tallest height
function sizeConsole() {
  const probe = consoleBody.cloneNode(false);
  probe.removeAttribute('id');
  Object.assign(probe.style, { position: 'absolute', visibility: 'hidden', left: '-9999px', minHeight: '0',
    width: `${consoleBody.getBoundingClientRect().width}px` });
  document.body.appendChild(probe);
  let tallest = 0;
  PROJECTS.forEach(p => p.traces.forEach(lines => {
    probe.innerHTML = `<div class="repo">github.com/shijasmon81/${p.repo}</div>` +
      lines.map(l => `<div class="ln show">${lineHTML(l)}</div>`).join('');
    tallest = Math.max(tallest, probe.getBoundingClientRect().height);
  }));
  probe.remove();
  consoleBody.style.minHeight = `${Math.ceil(tallest)}px`;
}

if (consoleBody) {
  let resizeTimer;
  window.addEventListener('resize', () => { clearTimeout(resizeTimer); resizeTimer = setTimeout(sizeConsole, 150); });
  if (document.fonts) document.fonts.ready.then(sizeConsole);
  PROJECTS.forEach((p, i) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.role = 'tab';
    b.textContent = p.tab;
    b.addEventListener('click', () => { proj = i; trace = 0; play(); });
    b.addEventListener('keydown', e => {
      if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return;
      proj = (proj + (e.key === 'ArrowRight' ? 1 : PROJECTS.length - 1)) % PROJECTS.length;
      trace = 0; play(); consoleTabs.children[proj].focus();
    });
    consoleTabs.appendChild(b);
  });
  sizeConsole();
  play();
}

// ---------- Neural network background ----------
const canvas = document.getElementById('bg');
const ctx = canvas.getContext('2d');
// Link distances scale with the screen so phones don't turn into a dense mesh
let MAX_DIST = 150;
let MOUSE_DIST = 200;

let W = 0, H = 0, nodes = [];
let nodeRGB = '167,139,250', edgeRGB = '56,189,248';
const mouse = { x: null, y: null };

function readColors() {
  const cs = getComputedStyle(root);
  nodeRGB = cs.getPropertyValue('--node').trim() || nodeRGB;
  edgeRGB = cs.getPropertyValue('--edge').trim() || edgeRGB;
  if (reducedMotion) draw();
}
themeQuery.addEventListener('change', readColors);

function resize() {
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const oldW = W, oldH = H;
  W = window.innerWidth;
  H = window.innerHeight;
  const short = Math.min(W, H);
  MAX_DIST = Math.max(90, Math.min(150, short * 0.28));
  MOUSE_DIST = Math.max(110, Math.min(200, short * 0.3));
  canvas.width = W * dpr;
  canvas.height = H * dpr;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

  // Scale node count with screen area so phones stay light
  const count = Math.round(Math.min(110, Math.max(18, (W * H) / 15000)));
  while (nodes.length < count) {
    nodes.push({
      x: Math.random() * W,
      y: Math.random() * H,
      z: Math.random() * 0.7 + 0.3, // depth layer
      vx: (Math.random() - 0.5) * 0.5,
      vy: (Math.random() - 0.5) * 0.5,
    });
  }
  nodes.length = count;
  // Spread existing nodes proportionally into the new size instead of piling them at the edge
  if (oldW && oldH) nodes.forEach(n => { n.x = n.x / oldW * W; n.y = n.y / oldH * H; });
  if (reducedMotion) draw();
}

window.addEventListener('resize', resize);
// Cursor links only for a real mouse; touches would leave a stuck knot of lines on phones
const clearMouse = () => { mouse.x = mouse.y = null; };
window.addEventListener('pointermove', e => {
  if (e.pointerType !== 'mouse') return clearMouse();
  mouse.x = e.clientX; mouse.y = e.clientY;
}, { passive: true });
document.documentElement.addEventListener('mouseleave', clearMouse);
window.addEventListener('blur', clearMouse);
window.addEventListener('touchstart', clearMouse, { passive: true });

function step() {
  nodes.forEach(n => {
    n.x += n.vx * n.z;
    n.y += n.vy * n.z;
    // Bounce and clamp so nodes can never get stuck outside the canvas
    if (n.x < 0 || n.x > W) { n.vx *= -1; n.x = Math.max(0, Math.min(W, n.x)); }
    if (n.y < 0 || n.y > H) { n.vy *= -1; n.y = Math.max(0, Math.min(H, n.y)); }
  });
}

function draw() {
  ctx.clearRect(0, 0, W, H);

  for (let i = 0; i < nodes.length; i++) {
    const a = nodes[i];
    for (let j = i + 1; j < nodes.length; j++) {
      const b = nodes[j];
      const dx = a.x - b.x, dy = a.y - b.y;
      const d2 = dx * dx + dy * dy;
      if (d2 < MAX_DIST * MAX_DIST) {
        const alpha = (1 - Math.sqrt(d2) / MAX_DIST) * Math.min(a.z, b.z) * 0.55;
        ctx.strokeStyle = `rgba(${edgeRGB},${alpha})`;
        ctx.lineWidth = a.z;
        ctx.beginPath();
        ctx.moveTo(a.x, a.y);
        ctx.lineTo(b.x, b.y);
        ctx.stroke();
      }
    }

    // Connect nearby nodes to the cursor
    if (mouse.x !== null) {
      const dx = a.x - mouse.x, dy = a.y - mouse.y;
      const d = Math.sqrt(dx * dx + dy * dy);
      if (d < MOUSE_DIST) {
        ctx.strokeStyle = `rgba(${nodeRGB},${(1 - d / MOUSE_DIST) * 0.6})`;
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(a.x, a.y);
        ctx.lineTo(mouse.x, mouse.y);
        ctx.stroke();
      }
    }
  }

  nodes.forEach(n => {
    ctx.fillStyle = `rgba(${nodeRGB},${n.z * 0.9})`;
    ctx.beginPath();
    ctx.arc(n.x, n.y, 2.2 * n.z, 0, Math.PI * 2);
    ctx.fill();
  });
}

let running = false;
function loop() {
  if (!running) return;
  step();
  draw();
  requestAnimationFrame(loop);
}

// Pause the animation when the tab is hidden
document.addEventListener('visibilitychange', () => {
  if (reducedMotion) return;
  running = !document.hidden;
  if (running) loop();
});

resize();
readColors();
if (reducedMotion) {
  draw(); // single static frame
} else {
  running = true;
  loop();
}
