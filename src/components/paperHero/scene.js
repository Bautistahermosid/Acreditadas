import * as THREE from 'three';

/*
 * Intro 3D de "Acreditadas": cada letra es un recorte de papel (malla
 * deformable) que alterna entre un bollo arrugado y una hoja alisada.
 * La deformación vive en el vertex shader (uCrumple 0 = plano, 1 = bollo),
 * así que animar o interactuar es solo mover un uniform por letra.
 */

const FONTS = {
  playfair: (s) => `900 ${s}px "Playfair Display", Georgia, serif`,
  abril:    (s) => `400 ${s}px "Abril Fatface", Georgia, serif`,
  slab:     (s) => `400 ${s}px "Alfa Slab One", Rockwell, serif`,
  archivo:  (s) => `400 ${s}px "Archivo Black", "Arial Black", sans-serif`,
};

const WORD = [
  { ch: 'A', w: 1.08, h: 1.32, bg: '#f1e6cf', fg: '#c8462b', font: 'playfair', frame: '#c8462b' },
  { ch: 'c', w: 0.86, h: 1.12, bg: '#3f6ea8', fg: '#f4ead6', font: 'archivo', dots: true },
  { ch: 'r', w: 0.80, h: 1.18, bg: '#efe9dc', fg: '#1f2a44', font: 'abril', lines: true },
  { ch: 'e', w: 0.88, h: 1.10, bg: '#b9a3c9', fg: '#2b2233', font: 'slab' },
  { ch: 'd', w: 0.90, h: 1.24, bg: '#e2b13c', fg: '#1e1b17', font: 'archivo', lines: true },
  { ch: 'i', w: 0.62, h: 1.20, bg: '#1f2f4a', fg: '#f7f1e3', font: 'playfair' },
  { ch: 't', w: 0.76, h: 1.16, bg: '#d4512f', fg: '#f6e7c8', font: 'slab', dots: true },
  { ch: 'a', w: 0.88, h: 1.08, bg: '#2f8a85', fg: '#f3ead2', font: 'abril' },
  { ch: 'd', w: 0.90, h: 1.22, bg: '#e7a3b1', fg: '#6b1e2e', font: 'playfair', lines: true },
  { ch: 'a', w: 0.86, h: 1.12, bg: '#a9c9d8', fg: '#1f2a44', font: 'archivo' },
  { ch: 's', w: 0.84, h: 1.16, bg: '#233250', fg: '#f2e3c4', font: 'slab', frame: '#f2e3c4' },
];

const ROWS_WIDE = [[0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10]];
const ROWS_TALL = [[0, 1, 2, 3, 4, 5], [6, 7, 8, 9, 10]];

const BG_COLOR = 0xb48857;
const FOV = 28;
const CAM_Z = 14;
const REST_Z = 0.06;

/* ── Helpers ─────────────────────────────────────── */

function mulberry32(seed) {
  let a = seed;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function hash3(x, y, z) {
  let h = Math.imul(x, 374761393) ^ Math.imul(y, 668265263) ^ Math.imul(z, 1442695041);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  h ^= h >>> 16;
  return (h >>> 0) / 4294967295;
}

// Value noise 3D en [-1, 1]
function noise(x, y, z) {
  const xi = Math.floor(x), yi = Math.floor(y), zi = Math.floor(z);
  const xf = x - xi, yf = y - yi, zf = z - zi;
  const u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf), w = zf * zf * (3 - 2 * zf);
  const lerp = (a, b, t) => a + (b - a) * t;
  const c = (dx, dy, dz) => hash3(xi + dx, yi + dy, zi + dz);
  const x00 = lerp(c(0, 0, 0), c(1, 0, 0), u), x10 = lerp(c(0, 1, 0), c(1, 1, 0), u);
  const x01 = lerp(c(0, 0, 1), c(1, 0, 1), u), x11 = lerp(c(0, 1, 1), c(1, 1, 1), u);
  return lerp(lerp(x00, x10, v), lerp(x01, x11, v), w) * 2 - 1;
}

const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
const wrapAngle = (a) => Math.atan2(Math.sin(a), Math.cos(a));

/* ── Texturas ────────────────────────────────────── */

function cutPolygon(W, H, rand) {
  const pts = [];
  const inset = () => 8 + rand() * 16;
  const corners = [
    [inset(), inset()], [W - inset(), inset()],
    [W - inset(), H - inset()], [inset(), H - inset()],
  ];
  for (let i = 0; i < 4; i++) {
    const [ax, ay] = corners[i];
    const [bx, by] = corners[(i + 1) % 4];
    pts.push([ax, ay]);
    for (let k = 1; k <= 2; k++) {
      const t = k / 3 + (rand() - 0.5) * 0.12;
      pts.push([ax + (bx - ax) * t + (rand() - 0.5) * 10, ay + (by - ay) * t + (rand() - 0.5) * 10]);
    }
  }
  return pts;
}

function makeLetterTexture(spec, rand, maxAniso) {
  const H = 512;
  const W = Math.round((H * spec.w) / spec.h);
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');

  const poly = cutPolygon(W, H, rand);
  ctx.beginPath();
  poly.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
  ctx.closePath();
  ctx.fillStyle = spec.bg;
  ctx.fill();

  ctx.save();
  ctx.clip();

  // Grano de papel
  for (let i = 0; i < 1600; i++) {
    ctx.fillStyle = rand() > 0.5 ? 'rgba(0,0,0,0.05)' : 'rgba(255,255,255,0.06)';
    ctx.fillRect(rand() * W, rand() * H, 1 + rand() * 2, 1 + rand() * 2);
  }

  // Restos de impresión de revista
  if (spec.lines) {
    ctx.fillStyle = 'rgba(0,0,0,0.07)';
    for (let y = 18; y < H; y += 14) {
      let x = 10 + rand() * 20;
      while (x < W - 10) {
        const len = 8 + rand() * 30;
        ctx.fillRect(x, y, len, 4);
        x += len + 5 + rand() * 6;
      }
    }
  }
  if (spec.dots) {
    ctx.fillStyle = 'rgba(255,255,255,0.10)';
    for (let y = 6; y < H; y += 12) {
      for (let x = (y / 12) % 2 ? 6 : 12; x < W; x += 12) {
        ctx.beginPath();
        ctx.arc(x, y, 2.4, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }

  if (spec.frame) {
    ctx.strokeStyle = spec.frame;
    ctx.lineWidth = 7;
    ctx.strokeRect(34, 34, W - 68, H - 68);
  }

  // Letra centrada según su caja real de tinta
  const font = FONTS[spec.font];
  let size = H * 0.8;
  ctx.font = font(size);
  let m = ctx.measureText(spec.ch);
  const gw = m.actualBoundingBoxLeft + m.actualBoundingBoxRight;
  const gh = m.actualBoundingBoxAscent + m.actualBoundingBoxDescent;
  size *= Math.min((W * 0.7) / gw, (H * 0.64) / gh);
  ctx.font = font(size);
  m = ctx.measureText(spec.ch);
  const x = W / 2 + (m.actualBoundingBoxLeft - m.actualBoundingBoxRight) / 2;
  const y = H / 2 + (m.actualBoundingBoxAscent - m.actualBoundingBoxDescent) / 2;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
  ctx.fillStyle = 'rgba(0,0,0,0.18)';
  ctx.fillText(spec.ch, x + 4, y + 5);
  ctx.fillStyle = spec.fg;
  ctx.fillText(spec.ch, x, y);

  ctx.restore();

  // Borde blanco del corte de tijera
  ctx.strokeStyle = 'rgba(255,255,255,0.55)';
  ctx.lineWidth = 5;
  ctx.stroke();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAniso;
  return tex;
}

function makeKraftTexture() {
  const W = 2048, H = 1152;
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');
  const rand = mulberry32(77);

  const base = ctx.createRadialGradient(W * 0.5, H * 0.45, 100, W * 0.5, H * 0.5, W * 0.7);
  base.addColorStop(0, '#c99f6d');
  base.addColorStop(1, '#9c7246');
  ctx.fillStyle = base;
  ctx.fillRect(0, 0, W, H);

  for (let i = 0; i < 40; i++) {
    const g = ctx.createRadialGradient(0, 0, 0, 0, 0, 1);
    const tone = rand() > 0.5 ? '255,235,200' : '70,40,15';
    g.addColorStop(0, `rgba(${tone},0.07)`);
    g.addColorStop(1, `rgba(${tone},0)`);
    ctx.save();
    ctx.translate(rand() * W, rand() * H);
    ctx.scale(80 + rand() * 300, 60 + rand() * 200);
    ctx.fillStyle = g;
    ctx.fillRect(-1, -1, 2, 2);
    ctx.restore();
  }

  // Pliegues: pares de línea clara/oscura
  ctx.filter = 'blur(4px)';
  for (let i = 0; i < 26; i++) {
    const x = rand() * W, y = rand() * H;
    const a = rand() * Math.PI;
    const len = 200 + rand() * 1100;
    const dx = Math.cos(a) * len, dy = Math.sin(a) * len;
    const bend = (rand() - 0.5) * 160;
    const draw = (off, style, width) => {
      ctx.strokeStyle = style;
      ctx.lineWidth = width;
      ctx.beginPath();
      ctx.moveTo(x - dx / 2 + off, y - dy / 2 + off);
      ctx.quadraticCurveTo(x + bend, y - bend, x + dx / 2 + off, y + dy / 2 + off);
      ctx.stroke();
    };
    draw(0, 'rgba(255,240,215,0.10)', 4 + rand() * 6);
    draw(5, 'rgba(60,35,12,0.10)', 4 + rand() * 6);
  }
  ctx.filter = 'none';

  for (let i = 0; i < 5000; i++) {
    ctx.strokeStyle = rand() > 0.5 ? 'rgba(60,35,12,0.05)' : 'rgba(255,240,215,0.05)';
    ctx.lineWidth = 1;
    const x = rand() * W, y = rand() * H, a = rand() * Math.PI, l = 3 + rand() * 9;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l);
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/* ── Geometría: plano alisado + bollo arrugado ───── */

function makeLetterGeometry(w, h, seed, rand, segs) {
  const geo = new THREE.PlaneGeometry(w, h, segs[0], segs[1]);
  const pos = geo.attributes.position;
  const crumpled = new Float32Array(pos.count * 3);
  const crease = new Float32Array(pos.count * 3);
  const R = 0.3 * ((w + h) / 2);

  // Pliegues que quedan marcados aun con el papel alisado
  const folds = Array.from({ length: 7 }, () => {
    const a = rand() * Math.PI;
    return { nx: Math.cos(a), ny: Math.sin(a), c: (rand() - 0.5) * w * 0.8, k: (rand() - 0.5) * 0.05 };
  });

  let creaseSum = 0;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i), y = pos.getY(i);
    let z = 0;
    for (const f of folds) z += f.k * Math.abs(f.nx * x + f.ny * y - f.c);
    crease[i * 3 + 2] = z;
    creaseSum += z;

    const nx = x / (w / 2), ny = y / (h / 2);
    const r = Math.min(1, Math.hypot(nx, ny) / Math.SQRT2);
    const phi = Math.atan2(ny, nx);
    const theta = r * Math.PI * 0.94 + noise(nx * 1.7, ny * 1.7, seed) * 0.35;
    const rad = R * (1 + 0.22 * noise(nx * 2.3, ny * 2.3, seed + 5));
    let px = rad * Math.sin(theta) * Math.cos(phi);
    let py = rad * Math.sin(theta) * Math.sin(phi);
    let pz = rad * Math.cos(theta);
    const f1 = 0.16 * R, f2 = 0.07 * R;
    px += f1 * noise(nx * 3.1, ny * 3.1, seed + 11) + f2 * noise(nx * 7, ny * 7, seed + 21);
    py += f1 * noise(nx * 3.1, ny * 3.1, seed + 13) + f2 * noise(nx * 7, ny * 7, seed + 23);
    pz += f1 * noise(nx * 3.1, ny * 3.1, seed + 17) + f2 * noise(nx * 7, ny * 7, seed + 27);
    crumpled[i * 3] = px;
    crumpled[i * 3 + 1] = py;
    crumpled[i * 3 + 2] = pz;
  }
  const creaseMean = creaseSum / pos.count;
  for (let i = 0; i < pos.count; i++) crease[i * 3 + 2] -= creaseMean;

  geo.setAttribute('aCrumpled', new THREE.BufferAttribute(crumpled, 3));
  geo.setAttribute('aCrease', new THREE.BufferAttribute(crease, 3));
  return { geo, R };
}

function patchVertex(src) {
  return src
    .replace(
      '#include <common>',
      `#include <common>
      attribute vec3 aCrumpled;
      attribute vec3 aCrease;
      uniform float uCrumple;`,
    )
    .replace(
      '#include <begin_vertex>',
      `vec3 transformed = mix(position + aCrease, aCrumpled, uCrumple);
      transformed.z += sin(clamp(uCrumple, 0.0, 1.0) * PI) * aCrease.z * 5.0;`,
    );
}

/* ── Escena ──────────────────────────────────────── */

export async function createPaperHero(container, { reducedMotion = false } = {}) {
  await Promise.race([
    Promise.all(Object.values(FONTS).map((f) => document.fonts.load(f(80), 'Acreditadas'))),
    new Promise((r) => setTimeout(r, 2500)),
  ]);

  const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
  const isSmall = Math.min(window.innerWidth, window.innerHeight) < 600;
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, isSmall ? 1.5 : 2));
  renderer.setClearColor(BG_COLOR);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  container.appendChild(renderer.domElement);

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(FOV, 1, 0.1, 100);
  camera.position.set(0, 0, CAM_Z);

  const hemi = new THREE.HemisphereLight(0xfff4e2, 0x5a4330, 1.6);
  const sun = new THREE.DirectionalLight(0xfff1dc, 2.0);
  sun.position.set(-5, 7, 10);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  sun.shadow.bias = -0.0006;
  sun.shadow.normalBias = 0.02;
  sun.shadow.radius = 5;
  sun.shadow.camera.near = 1;
  sun.shadow.camera.far = 40;
  scene.add(hemi, sun, sun.target);

  const kraftTex = makeKraftTexture();
  const backdrop = new THREE.Mesh(
    new THREE.PlaneGeometry(1, 1),
    new THREE.MeshStandardMaterial({ map: kraftTex, roughness: 1, metalness: 0 }),
  );
  backdrop.position.z = -0.02;
  backdrop.receiveShadow = true;

  // El parallax inclina el papel de fondo junto con las letras
  const tiltRoot = new THREE.Group();
  const group = new THREE.Group();
  tiltRoot.add(backdrop, group);
  scene.add(tiltRoot);

  const maxAniso = renderer.capabilities.getMaxAnisotropy();
  const segs = isSmall ? [18, 22] : [30, 36];
  const disposables = [kraftTex, backdrop.geometry, backdrop.material];

  const letters = WORD.map((spec, i) => {
    const rand = mulberry32(1000 + i * 97);
    const { geo, R } = makeLetterGeometry(spec.w, spec.h, i * 31 + 3, rand, segs);
    const tex = makeLetterTexture(spec, rand, maxAniso);
    const uniforms = { uCrumple: { value: reducedMotion ? 0 : 1 } };

    const mat = new THREE.MeshStandardMaterial({
      map: tex, alphaTest: 0.5, side: THREE.DoubleSide, flatShading: true, roughness: 0.9, metalness: 0,
    });
    mat.onBeforeCompile = (sh) => {
      sh.uniforms.uCrumple = uniforms.uCrumple;
      sh.vertexShader = patchVertex(sh.vertexShader);
      // El dorso del recorte es papel de diario liso
      sh.fragmentShader = sh.fragmentShader.replace(
        '#include <map_fragment>',
        `#include <map_fragment>
        if (!gl_FrontFacing) diffuseColor.rgb = mix(vec3(0.86, 0.82, 0.74), diffuseColor.rgb, 0.15);`,
      );
    };
    const depthMat = new THREE.MeshDepthMaterial({
      depthPacking: THREE.RGBADepthPacking, map: tex, alphaTest: 0.5, side: THREE.DoubleSide,
    });
    depthMat.onBeforeCompile = (sh) => {
      sh.uniforms.uCrumple = uniforms.uCrumple;
      sh.vertexShader = patchVertex(sh.vertexShader);
    };

    const mesh = new THREE.Mesh(geo, mat);
    mesh.customDepthMaterial = depthMat;
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    mesh.frustumCulled = false;
    const holder = new THREE.Group();
    holder.add(mesh);
    group.add(holder);
    disposables.push(geo, tex, mat, depthMat);

    return {
      spec, R, mesh, holder, uniforms,
      w: spec.w,
      jy: (rand() - 0.5) * 0.12,
      rot: (rand() - 0.5) * 0.14,
      z: REST_Z + (i % 2) * 0.006,
      home: { x: 0, y: 0 },
      p: { x: 0, y: 0 }, v: { x: 0, y: 0 },
      c: reducedMotion ? 0 : 1, cv: 0,
      tumble: { x: rand() * 6, y: rand() * 6 },
      spin: { x: 0, y: 0 },
      delay: 0.3 + i * 0.09,
      startX: (rand() - 0.5) * 1.2,
      phase: rand() * Math.PI * 2,
      drift: 0.3 + rand() * 0.6,
      hover: false, dragging: false,
      grab: { x: 0, y: 0 },
      pulseUntil: 0, releaseAt: 0,
    };
  });

  /* ── Layout y tamaño ─────────────────────────── */

  const GAP = -0.04;
  const LINE_H = 1.42;
  let rows = null;
  let wordW = 1, wordH = 1, scale = 1;
  const view = { w: 1, h: 1 };

  function layout(nextRows, snap) {
    rows = nextRows;
    wordW = 0;
    nextRows.forEach((row, r) => {
      const total = row.reduce((s, i) => s + letters[i].w, 0) + GAP * (row.length - 1);
      wordW = Math.max(wordW, total + (nextRows.length > 1 ? 0.5 : 0));
      const shift = nextRows.length > 1 ? (r === 0 ? -0.25 : 0.25) : 0;
      let x = -total / 2 + shift;
      row.forEach((i) => {
        const L = letters[i];
        L.home.x = x + L.w / 2;
        L.home.y = ((nextRows.length - 1) / 2) * LINE_H - r * LINE_H + L.jy;
        if (snap) { L.p.x = L.home.x; L.p.y = L.home.y; }
        x += L.w + GAP;
      });
    });
    wordH = nextRows.length * LINE_H;
  }

  function resize() {
    const w = container.clientWidth || 1;
    const h = container.clientHeight || 1;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();

    const aspect = w / h;
    const nextRows = aspect < 0.85 ? ROWS_TALL : ROWS_WIDE;
    if (nextRows !== rows) layout(nextRows, rows === null);

    view.h = 2 * Math.tan(THREE.MathUtils.degToRad(FOV / 2)) * CAM_Z;
    view.w = view.h * aspect;
    scale = Math.min((view.w * 0.84) / wordW, (view.h * 0.6) / wordH);
    group.scale.setScalar(scale);
    group.position.y = view.h * 0.02;
    backdrop.scale.set(view.w * 1.3, view.h * 1.3, 1);

    const sc = sun.shadow.camera;
    const ext = Math.max(view.w, view.h) * 0.7;
    sc.left = -ext; sc.right = ext; sc.top = ext; sc.bottom = -ext;
    sc.updateProjectionMatrix();
  }
  resize();

  // Arranque de la intro: bollos fuera de cuadro, arriba
  for (const L of letters) {
    if (reducedMotion) continue;
    L.p.x = L.home.x + L.startX;
    L.p.y = L.home.y + view.h / scale + 1.5;
  }

  /* ── Puntero ─────────────────────────────────── */

  const canvas = renderer.domElement;
  const ndc = new THREE.Vector2();
  const ray = new THREE.Raycaster();
  const zPlane = new THREE.Plane(new THREE.Vector3(0, 0, 1), 0);
  const hit = new THREE.Vector3();
  const pointer = { x: 0, y: 0, inside: false, nx: 0, ny: 0 };
  const drag = { L: null, startX: 0, startY: 0, startT: 0, moved: false, lastX: 0, lastY: 0, lastT: 0, vx: 0, vy: 0 };

  function toLocal(e) {
    const rect = canvas.getBoundingClientRect();
    pointer.nx = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    pointer.ny = -((e.clientY - rect.top) / rect.height) * 2 + 1;
    ndc.set(pointer.nx, pointer.ny);
    ray.setFromCamera(ndc, camera);
    ray.ray.intersectPlane(zPlane, hit);
    pointer.x = (hit.x - group.position.x) / scale;
    pointer.y = (hit.y - group.position.y) / scale;
  }

  function pick() {
    for (let i = letters.length - 1; i >= 0; i--) {
      const L = letters[i];
      const ball = clamp(L.uniforms.uCrumple.value, 0, 1);
      const dx = pointer.x - L.p.x, dy = pointer.y - L.p.y;
      const cos = Math.cos(-L.holder.rotation.z), sin = Math.sin(-L.holder.rotation.z);
      const lx = dx * cos - dy * sin, ly = dx * sin + dy * cos;
      const hw = THREE.MathUtils.lerp(L.w / 2, L.R, ball);
      const hh = THREE.MathUtils.lerp(L.spec.h / 2, L.R, ball);
      if (Math.abs(lx) < hw && Math.abs(ly) < hh) return L;
    }
    return null;
  }

  function setHover(L) {
    for (const o of letters) {
      if (o === L && !o.hover) o.cv += 2.5; // susurro de papel al entrar
      o.hover = o === L;
    }
    canvas.style.cursor = drag.L ? 'grabbing' : L ? 'grab' : '';
  }

  function onMove(e) {
    toLocal(e);
    pointer.inside = true;
    if (drag.L) {
      const now = performance.now();
      const dt = Math.max(1, now - drag.lastT) / 1000;
      drag.vx = THREE.MathUtils.lerp(drag.vx, (pointer.x - drag.lastX) / dt, 0.5);
      drag.vy = THREE.MathUtils.lerp(drag.vy, (pointer.y - drag.lastY) / dt, 0.5);
      drag.lastX = pointer.x; drag.lastY = pointer.y; drag.lastT = now;
      if (Math.hypot(e.clientX - drag.startX, e.clientY - drag.startY) > 6) {
        drag.moved = true;
        drag.L.dragging = true;
      }
    } else {
      setHover(pick());
    }
  }

  function onDown(e) {
    toLocal(e);
    const L = pick();
    if (!L) return;
    e.preventDefault();
    drag.L = L;
    drag.startX = e.clientX; drag.startY = e.clientY;
    drag.startT = drag.lastT = performance.now();
    drag.lastX = pointer.x; drag.lastY = pointer.y;
    drag.vx = drag.vy = 0;
    drag.moved = false;
    L.grab.x = pointer.x - L.p.x;
    L.grab.y = pointer.y - L.p.y;
    canvas.setPointerCapture?.(e.pointerId);
    setHover(L);
  }

  function onUp() {
    const L = drag.L;
    if (!L) return;
    const now = performance.now();
    if (!drag.moved) {
      // Click: se hace un bollo y se vuelve a abrir
      L.pulseUntil = now + 450;
      L.spin.x = (Math.random() - 0.5) * 16;
      L.spin.y = (Math.random() - 0.5) * 16;
    } else {
      L.v.x = clamp(drag.vx, -40, 40);
      L.v.y = clamp(drag.vy, -40, 40);
      L.releaseAt = now + 300;
    }
    L.dragging = false;
    drag.L = null;
    setHover(pointer.inside ? pick() : null);
  }

  function onLeave() {
    pointer.inside = false;
    if (!drag.L) setHover(null);
  }

  canvas.addEventListener('pointermove', onMove);
  canvas.addEventListener('pointerdown', onDown);
  canvas.addEventListener('pointerup', onUp);
  canvas.addEventListener('pointercancel', onUp);
  canvas.addEventListener('pointerleave', onLeave);

  /* ── Loop ────────────────────────────────────── */

  let raf = 0;
  let visible = true;
  let last = performance.now();
  const start = last;
  const tilt = { x: 0, y: 0 };

  function step(L, i, t, now, dt, scrollP) {
    const intro = !reducedMotion && t < L.delay;

    let ct = 0;
    if (!reducedMotion && t < L.delay + 0.6) ct = 1;
    if (L.hover) ct = Math.max(ct, 0.3);
    if (L.dragging || now < L.releaseAt) ct = Math.max(ct, 0.8);
    if (now < L.pulseUntil) ct = 1;

    let tx = L.home.x, ty = L.home.y;
    if (L.dragging) { tx = pointer.x - L.grab.x; ty = pointer.y - L.grab.y; }

    if (!intro) {
      const k = L.dragging ? 380 : 70;
      const c = L.dragging ? 30 : 8;
      L.v.x += ((tx - L.p.x) * k - L.v.x * c) * dt;
      L.v.y += ((ty - L.p.y) * k - L.v.y * c) * dt;
      L.p.x += L.v.x * dt;
      L.p.y += L.v.y * dt;
    }
    L.cv += ((ct - L.c) * 110 - L.cv * 12) * dt;
    L.c += L.cv * dt;

    L.spin.x *= 1 - Math.min(1, dt * 2.5);
    L.spin.y *= 1 - Math.min(1, dt * 2.5);
    L.tumble.x = wrapAngle(L.tumble.x + (-L.v.y * 1.1 + L.spin.x) * dt);
    L.tumble.y = wrapAngle(L.tumble.y + (L.v.x * 1.1 + L.spin.y) * dt);

    const sc = reducedMotion ? 0 : clamp(scrollP * 1.9 - i * 0.05, 0, 1);
    const eff = clamp(Math.max(L.c, sc), -0.06, 1);
    const ball = clamp(eff, 0, 1);
    if (ball < 0.15 && !L.dragging) {
      L.tumble.x *= 1 - Math.min(1, dt * 3);
      L.tumble.y *= 1 - Math.min(1, dt * 3);
    }
    L.uniforms.uCrumple.value = eff;

    const sway = reducedMotion ? 0 : Math.sin(t * 0.9 + L.phase) * 0.015 * (1 - ball);
    const bob = reducedMotion ? 0 : Math.sin(t * 1.1 + L.phase) * 0.012 * (1 - ball);
    L.holder.position.set(L.p.x, L.p.y + bob + sc * L.drift, L.z + L.R * ball + (L.dragging ? 0.3 : 0));
    L.holder.rotation.z = L.rot * (1 - ball) + sway;
    L.mesh.rotation.x = L.tumble.x * ball;
    L.mesh.rotation.y = L.tumble.y * ball;
  }

  function frame(now) {
    raf = requestAnimationFrame(frame);
    const dt = Math.min(1 / 30, (now - last) / 1000);
    last = now;
    const t = (now - start) / 1000;

    const rect = container.getBoundingClientRect();
    const scrollP = clamp(-rect.top / Math.max(1, rect.height), 0, 1);

    // Substeps para que los resortes no exploten con dt grandes
    const sub = 2;
    letters.forEach((L, i) => {
      for (let s = 0; s < sub; s++) step(L, i, t, now, dt / sub, scrollP);
    });

    if (!reducedMotion) {
      const tx = pointer.inside ? pointer.ny * -0.07 : 0;
      const ty = pointer.inside ? pointer.nx * 0.1 : 0;
      tilt.x += (tx - tilt.x) * Math.min(1, dt * 3);
      tilt.y += (ty - tilt.y) * Math.min(1, dt * 3);
      tiltRoot.rotation.x = tilt.x;
      tiltRoot.rotation.y = tilt.y;
    }

    renderer.render(scene, camera);
  }

  function setRunning(on) {
    if (on && !raf) {
      last = performance.now();
      raf = requestAnimationFrame(frame);
    } else if (!on && raf) {
      cancelAnimationFrame(raf);
      raf = 0;
    }
  }

  const ro = new ResizeObserver(resize);
  ro.observe(container);
  const io = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    setRunning(visible);
  });
  io.observe(container);
  setRunning(visible);

  return {
    dispose() {
      setRunning(false);
      ro.disconnect();
      io.disconnect();
      canvas.removeEventListener('pointermove', onMove);
      canvas.removeEventListener('pointerdown', onDown);
      canvas.removeEventListener('pointerup', onUp);
      canvas.removeEventListener('pointercancel', onUp);
      canvas.removeEventListener('pointerleave', onLeave);
      disposables.forEach((d) => d.dispose());
      renderer.dispose();
      canvas.remove();
    },
  };
}
