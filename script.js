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

const linkFor = id => navLinks.querySelector(`a[href="#${id}"]`);
const spy = new IntersectionObserver(entries => {
  entries.forEach(e => {
    const link = linkFor(e.target.id);
    if (e.isIntersecting && link) {
      navLinks.querySelectorAll('a').forEach(a => a.classList.remove('active'));
      link.classList.add('active');
    }
  });
}, { rootMargin: '-45% 0px -50% 0px' });
document.querySelectorAll('main section[id]').forEach(s => spy.observe(s));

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

// ---------- Neural network background ----------
const canvas = document.getElementById('bg');
const ctx = canvas.getContext('2d');
const MAX_DIST = 150;
const MOUSE_DIST = 200;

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
  W = window.innerWidth;
  H = window.innerHeight;
  canvas.width = W * dpr;
  canvas.height = H * dpr;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

  // Scale node count with screen area so phones stay light
  const count = Math.round(Math.min(110, Math.max(35, (W * H) / 14000)));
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
  nodes.forEach(n => { n.x = Math.min(n.x, W); n.y = Math.min(n.y, H); });
  if (reducedMotion) draw();
}

window.addEventListener('resize', resize);
window.addEventListener('pointermove', e => { mouse.x = e.clientX; mouse.y = e.clientY; }, { passive: true });
document.addEventListener('pointerleave', () => { mouse.x = mouse.y = null; });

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
