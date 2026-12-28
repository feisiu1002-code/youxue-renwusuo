import * as THREE from "/js/vendor/three.module.js";

const STOPS = [
  { index: 1, name: "三趟快車博物館", x: -9.2, z: -1.2, ax: -9.2, az: 2.6 },
  { index: 2, name: "南頭古城*", x: 0.2, z: -8.4, ax: 0.2, az: -4.6 },
  { index: 3, name: "大型書店", x: 9.4, z: -0.6, ax: 9.4, az: 3.0 },
];

const ROLE_COLORS = {
  econhistory: 0xff7659,
  heritagearch: 0x1f7a6c,
  livelihood: 0xe0a21a,
  reading: 0x3d7ea6,
};

const PATHS = [
  [{ x: 0, z: 10.2 }, { x: -3.2, z: 7.4 }, { x: -7.4, z: 4.6 }, { x: -9.2, z: 2.6 }],
  [{ x: -9.2, z: 2.6 }, { x: -6.2, z: 0.4 }, { x: -3.4, z: -2.4 }, { x: 0.2, z: -4.6 }],
  [{ x: 0.2, z: -4.6 }, { x: 3.6, z: -2.2 }, { x: 6.8, z: 0.6 }, { x: 9.4, z: 3.0 }],
  [{ x: 0, z: 10.2 }, { x: 3.4, z: 7.6 }, { x: 7.2, z: 5.2 }, { x: 9.4, z: 3.0 }],
];
const WATER = { x: -1.2, z: 5.6, rx: 4.45, rz: 2.8 };

const worlds = {};

let seed = 20261228;
function rnd() {
  seed = (seed * 1664525 + 1013904223) % 4294967296;
  return seed / 4294967296;
}
function rr(a, b) { return a + (b - a) * rnd(); }

function mat(color, extra) {
  return new THREE.MeshStandardMaterial(Object.assign({ color, roughness: 0.82, metalness: 0.02 }, extra || {}));
}

function box(w, h, d, color, x, y, z, extra) {
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat(color, extra));
  mesh.position.set(x, y, z);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return mesh;
}

function cyl(rt, rb, h, color, x, y, z, seg) {
  const mesh = new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, seg || 12), mat(color));
  mesh.position.set(x, y, z);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return mesh;
}

function distToSegment(px, pz, a, b) {
  const dx = b.x - a.x;
  const dz = b.z - a.z;
  const l2 = dx * dx + dz * dz || 1;
  let t = ((px - a.x) * dx + (pz - a.z) * dz) / l2;
  t = Math.max(0, Math.min(1, t));
  return Math.hypot(px - (a.x + dx * t), pz - (a.z + dz * t));
}

function distToPaths(x, z) {
  let best = Infinity;
  PATHS.forEach((pts) => {
    for (let i = 0; i < pts.length - 1; i += 1) best = Math.min(best, distToSegment(x, z, pts[i], pts[i + 1]));
  });
  return best;
}

function inWater(x, z, pad) {
  const dx = (x - WATER.x) / (WATER.rx + (pad || 0));
  const dz = (z - WATER.z) / (WATER.rz + (pad || 0));
  return dx * dx + dz * dz < 1;
}

const BOARD_SPOTS = [
  { x: STOPS[0].x - 5.0, z: STOPS[0].z + 3.8 },
  { x: STOPS[1].x + 5.0, z: STOPS[1].z + 3.4 },
  { x: STOPS[2].x - 5.3, z: STOPS[2].z + 3.4 },
];
function nearBoard(x, z, r) {
  return BOARD_SPOTS.some((b) => Math.hypot(x - b.x, z - b.z) < r);
}

function nearLandmark(x, z, pad) {
  return STOPS.some((s) => Math.hypot(x - s.x, z - s.z) < 4.6 + (pad || 0) || Math.hypot(x - s.ax, z - s.az) < 2.6 + (pad || 0));
}

/* ---------- ground textures ---------- */
function grassTexture() {
  const c = document.createElement("canvas");
  c.width = 1024;
  c.height = 1024;
  const g = c.getContext("2d");
  g.fillStyle = "#4f8f4a";
  g.fillRect(0, 0, 1024, 1024);
  for (let i = 0; i < 260; i += 1) {
    const x = Math.random() * 1024;
    const y = Math.random() * 1024;
    const r = 30 + Math.random() * 120;
    const tone = Math.random();
    const col = tone < 0.34 ? "rgba(38,92,44," : tone < 0.68 ? "rgba(104,150,70," : "rgba(70,122,52,";
    const grad = g.createRadialGradient(x, y, 0, x, y, r);
    grad.addColorStop(0, col + (0.22 + Math.random() * 0.2) + ")");
    grad.addColorStop(1, col + "0)");
    g.fillStyle = grad;
    g.beginPath();
    g.arc(x, y, r, 0, Math.PI * 2);
    g.fill();
  }
  for (let i = 0; i < 26000; i += 1) {
    const x = Math.random() * 1024;
    const y = Math.random() * 1024;
    const light = Math.random() > 0.5;
    g.strokeStyle = light ? "rgba(150,190,96,0.35)" : "rgba(28,70,34,0.35)";
    g.lineWidth = 1 + Math.random();
    g.beginPath();
    g.moveTo(x, y);
    g.lineTo(x + (Math.random() - 0.5) * 3, y - 2 - Math.random() * 4);
    g.stroke();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(9, 9);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

function stoneTexture() {
  const c = document.createElement("canvas");
  c.width = 512;
  c.height = 512;
  const g = c.getContext("2d");
  g.fillStyle = "#6f6a60";
  g.fillRect(0, 0, 512, 512);
  const tones = ["#b9b1a0", "#c6bdab", "#aaa292", "#d0c7b4", "#a39b8c", "#bcb3a1"];
  const rows = 6;
  const h = 512 / rows;
  for (let r = 0; r < rows; r += 1) {
    const off = (r % 2) * 42;
    for (let x = -90; x < 560; x += 86) {
      g.fillStyle = tones[Math.floor(Math.random() * tones.length)];
      const x0 = x + off + 3;
      const y0 = r * h + 3;
      g.fillRect(x0, y0, 80, h - 6);
      g.fillStyle = "rgba(255,255,255,0.10)";
      g.fillRect(x0, y0, 80, 4);
      g.fillStyle = "rgba(0,0,0,0.12)";
      g.fillRect(x0, y0 + h - 10, 80, 4);
      for (let k = 0; k < 40; k += 1) {
        g.fillStyle = Math.random() > 0.5 ? "rgba(0,0,0,0.06)" : "rgba(255,255,255,0.07)";
        g.fillRect(x0 + Math.random() * 78, y0 + Math.random() * (h - 8), 2, 2);
      }
    }
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

function brickTexture() {
  const c = document.createElement("canvas");
  c.width = 256;
  c.height = 256;
  const g = c.getContext("2d");
  g.fillStyle = "#4a4742";
  g.fillRect(0, 0, 256, 256);
  const rows = 10;
  const h = 256 / rows;
  for (let r = 0; r < rows; r += 1) {
    const off = (r % 2) * 16;
    for (let x = -40; x < 270; x += 32) {
      const v = 95 + Math.floor(Math.random() * 40);
      g.fillStyle = "rgb(" + v + "," + (v - 4) + "," + (v - 10) + ")";
      g.fillRect(x + off + 1.5, r * h + 1.5, 29, h - 3);
    }
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(3, 2);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function skyTexture() {
  const c = document.createElement("canvas");
  c.width = 4;
  c.height = 256;
  const g = c.getContext("2d");
  const grad = g.createLinearGradient(0, 0, 0, 256);
  grad.addColorStop(0, "#6fb4d8");
  grad.addColorStop(0.55, "#a9d3df");
  grad.addColorStop(1, "#d9e6cf");
  g.fillStyle = grad;
  g.fillRect(0, 0, 4, 256);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/* ---------- vegetation ---------- */
function makeTree(x, z, scale, tint, kind) {
  const g = new THREE.Group();
  if (kind === "palm") {
    const trunk = cyl(0.12 * scale, 0.2 * scale, 3.2 * scale, 0x8a6a45, 0, 1.6 * scale, 0, 7);
    trunk.rotation.z = 0.06;
    g.add(trunk);
    for (let i = 0; i < 7; i += 1) {
      const frond = new THREE.Mesh(new THREE.ConeGeometry(0.32 * scale, 2.3 * scale, 4), mat(i % 2 ? 0x3f8a3c : 0x4f9a42));
      frond.scale.z = 0.35;
      const a = (i / 7) * Math.PI * 2;
      frond.position.set(Math.cos(a) * 0.9 * scale, 3.05 * scale, Math.sin(a) * 0.9 * scale);
      frond.rotation.z = Math.cos(a) * 1.25;
      frond.rotation.x = -Math.sin(a) * 1.25;
      frond.castShadow = true;
      g.add(frond);
    }
  } else {
    const trunk = cyl(0.17 * scale, 0.28 * scale, 1.7 * scale, 0x5e412c, 0, 0.85 * scale, 0, 7);
    g.add(trunk);
    const base = new THREE.Color(tint);
    const blobs = kind === "tall"
      ? [[0, 2.6, 0, 1.05], [0.45, 2.0, 0.2, 0.85], [-0.4, 2.1, -0.2, 0.85], [0.1, 3.3, 0, 0.75]]
      : [[0, 2.35, 0, 1.25], [0.85, 2.05, 0.25, 0.9], [-0.8, 2.1, -0.2, 0.95], [0.2, 2.2, 0.8, 0.85], [-0.15, 2.15, -0.8, 0.85], [0.1, 3.05, 0.05, 0.9]];
    blobs.forEach((b, i) => {
      const col = base.clone();
      col.offsetHSL((i % 3 - 1) * 0.012, 0.02, (i % 2 ? 0.05 : -0.04));
      const m = new THREE.Mesh(new THREE.IcosahedronGeometry(b[3] * scale, 1), new THREE.MeshStandardMaterial({ color: col, roughness: 0.9, flatShading: true }));
      m.position.set(b[0] * scale, b[1] * scale, b[2] * scale);
      m.rotation.set(rnd() * 3, rnd() * 3, rnd() * 3);
      m.castShadow = true;
      m.receiveShadow = true;
      g.add(m);
    });
  }
  g.position.set(x, 0, z);
  g.rotation.y = rnd() * Math.PI * 2;
  return g;
}

function makeBush(x, z, s, tint) {
  const g = new THREE.Group();
  const col = new THREE.Color(tint || 0x3d7f3a);
  [[0, 0.42, 0, 0.62], [0.42, 0.34, 0.12, 0.44], [-0.38, 0.32, -0.1, 0.42], [0.05, 0.36, 0.4, 0.4]].forEach((b, i) => {
    const c = col.clone();
    c.offsetHSL(0, 0, (i % 2 ? 0.05 : -0.03));
    const m = new THREE.Mesh(new THREE.IcosahedronGeometry(b[3] * s, 1), new THREE.MeshStandardMaterial({ color: c, roughness: 0.92, flatShading: true }));
    m.position.set(b[0] * s, b[1] * s, b[2] * s);
    m.scale.y = 0.8;
    m.castShadow = true;
    m.receiveShadow = true;
    g.add(m);
  });
  g.position.set(x, 0, z);
  return g;
}

function makeRock(x, z, s) {
  const m = new THREE.Mesh(new THREE.DodecahedronGeometry(0.42 * s, 0), new THREE.MeshStandardMaterial({ color: 0x8f8c82, roughness: 0.95, flatShading: true }));
  m.position.set(x, 0.2 * s, z);
  m.rotation.set(rnd(), rnd() * 3, rnd());
  m.scale.set(1.2, 0.8, 1);
  m.castShadow = true;
  m.receiveShadow = true;
  return m;
}

function makeLamp(x, z) {
  const g = new THREE.Group();
  g.add(cyl(0.16, 0.22, 0.18, 0x2c3a36, 0, 0.09, 0, 8));
  g.add(cyl(0.06, 0.08, 2.6, 0x24332f, 0, 1.4, 0, 8));
  const arm = box(0.7, 0.07, 0.07, 0x24332f, 0.25, 2.66, 0);
  g.add(arm);
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.2, 12, 10), new THREE.MeshStandardMaterial({ color: 0xfff1c2, emissive: 0xffc95a, emissiveIntensity: 0.9, roughness: 0.4 }));
  head.position.set(0.55, 2.52, 0);
  g.add(head);
  const cap = cyl(0.05, 0.26, 0.16, 0x24332f, 0.55, 2.72, 0, 8);
  g.add(cap);
  g.position.set(x, 0, z);
  g.rotation.y = rnd() * Math.PI * 2;
  return g;
}

function makeReeds(x, z) {
  const g = new THREE.Group();
  for (let i = 0; i < 7; i += 1) {
    const h = rr(0.7, 1.3);
    const blade = new THREE.Mesh(new THREE.ConeGeometry(0.05, h, 4), mat(i % 2 ? 0x5d8f3c : 0x6f9f44));
    blade.position.set(rr(-0.3, 0.3), h / 2, rr(-0.3, 0.3));
    blade.rotation.z = rr(-0.2, 0.2);
    blade.castShadow = true;
    g.add(blade);
  }
  g.position.set(x, 0, z);
  return g;
}

function makeFlowers(x, z) {
  const g = new THREE.Group();
  const cols = [0xff7f9a, 0xffd34e, 0xf4f1e6, 0xc58be0];
  for (let i = 0; i < 6; i += 1) {
    const f = new THREE.Mesh(new THREE.SphereGeometry(0.09, 6, 5), mat(cols[i % cols.length]));
    f.position.set(rr(-0.4, 0.4), 0.22, rr(-0.4, 0.4));
    g.add(f);
    const stem = cyl(0.015, 0.015, 0.22, 0x3f7a35, f.position.x, 0.11, f.position.z, 4);
    stem.castShadow = false;
    g.add(stem);
  }
  g.position.set(x, 0, z);
  return g;
}

/* ---------- paths ---------- */
function addPath(scene, points, stoneTex) {
  const curve = new THREE.CatmullRomCurve3(points.map((p) => new THREE.Vector3(p.x, 0, p.z)), false, "catmullrom", 0.4);
  const len = curve.getLength();
  const width = 2.1;
  const segs = Math.max(12, Math.round(len * 4));
  const pos = [];
  const uv = [];
  const idx = [];
  for (let i = 0; i <= segs; i += 1) {
    const t = i / segs;
    const p = curve.getPointAt(t);
    const tan = curve.getTangentAt(t);
    const nx = -tan.z;
    const nz = tan.x;
    const wob = 1 + Math.sin(t * 9 + points[0].x) * 0.04;
    pos.push(p.x + nx * width * 0.5 * wob, 0.07, p.z + nz * width * 0.5 * wob);
    pos.push(p.x - nx * width * 0.5 * wob, 0.07, p.z - nz * width * 0.5 * wob);
    uv.push(0, (t * len) / 2.4, 1, (t * len) / 2.4);
    if (i < segs) {
      const a = i * 2;
      idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2);
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  geo.setIndex(idx);
  geo.computeVertexNormals();
  const tex = stoneTex.clone();
  tex.needsUpdate = true;
  const mesh = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ map: tex, roughness: 0.9, side: THREE.DoubleSide }));
  mesh.receiveShadow = true;
  scene.add(mesh);

  // kerb stones along both edges
  const kerbGeo = new THREE.BoxGeometry(0.34, 0.16, 0.5);
  const kerbMat = mat(0x8a8478);
  const count = Math.round(len / 0.52);
  const kerbs = new THREE.InstancedMesh(kerbGeo, kerbMat, count * 2 + 2);
  kerbs.castShadow = true;
  kerbs.receiveShadow = true;
  const m4 = new THREE.Matrix4();
  const q = new THREE.Quaternion();
  let k = 0;
  for (let i = 0; i <= count; i += 1) {
    const t = i / count;
    const p = curve.getPointAt(t);
    const tan = curve.getTangentAt(t);
    const ang = Math.atan2(tan.x, tan.z);
    [-1, 1].forEach((side) => {
      const nx = -tan.z * side;
      const nz = tan.x * side;
      q.setFromAxisAngle(new THREE.Vector3(0, 1, 0), ang);
      m4.compose(new THREE.Vector3(p.x + nx * (width * 0.5 + 0.16), 0.08, p.z + nz * (width * 0.5 + 0.16)), q, new THREE.Vector3(1, 1, 1));
      kerbs.setMatrixAt(k, m4);
      k += 1;
    });
  }
  kerbs.count = k;
  scene.add(kerbs);
  return curve;
}

/* ---------- photo boards ---------- */
function photoBoard(texture, w, h) {
  const g = new THREE.Group();
  const frame = box(w + 0.34, h + 0.34, 0.2, 0x10352f, 0, 0, 0);
  const trim = box(w + 0.12, h + 0.12, 0.22, 0xfff8e8, 0, 0, 0.01);
  trim.castShadow = false;
  const picture = new THREE.Mesh(
    new THREE.PlaneGeometry(w, h),
    new THREE.MeshBasicMaterial({ map: texture || null, color: texture ? 0xffffff : 0xd7efe8, toneMapped: false })
  );
  picture.position.z = 0.13;
  g.add(frame, trim, picture);
  const legH = 1.9;
  const postL = box(0.16, legH + h * 0.5, 0.16, 0x4e3a2a, -w * 0.36, -h * 0.5 - legH * 0.5 + h * 0.25, -0.05);
  const postR = box(0.16, legH + h * 0.5, 0.16, 0x4e3a2a, w * 0.36, -h * 0.5 - legH * 0.5 + h * 0.25, -0.05);
  g.add(postL, postR);
  return g;
}

/* ---------- landmarks ---------- */
function makeTrainMuseum(texture) {
  const g = new THREE.Group();
  // platform
  const platform = box(10.4, 0.55, 3.2, 0xb8b2a4, 0, 0.27, 1.9);
  g.add(platform);
  const edge = box(10.4, 0.08, 0.32, 0xe2c34a, 0, 0.57, 0.45);
  edge.castShadow = false;
  g.add(edge);
  const platTop = box(10.2, 0.02, 3.0, 0xc9c3b5, 0, 0.555, 1.9);
  platTop.castShadow = false;
  g.add(platTop);
  // ballast and rails
  const ballast = box(11.2, 0.12, 2.6, 0x6d6a64, 0, 0.06, -1.2);
  ballast.castShadow = false;
  g.add(ballast);
  for (let i = -10; i <= 10; i += 1) {
    const sleeper = box(0.22, 0.1, 2.1, 0x4a3b30, i * 0.52, 0.16, -1.2);
    sleeper.castShadow = false;
    g.add(sleeper);
  }
  [-0.72, 0.72].forEach((dz) => {
    const rail = box(11.2, 0.12, 0.09, 0x9a9a98, 0, 0.26, -1.2 + dz, { metalness: 0.6, roughness: 0.35 });
    g.add(rail);
  });
  // two green carriages with yellow stripes (like the museum train)
  const cars = [[-2.55, 4.9], [2.75, 4.9]];
  cars.forEach(([cx, len], ci) => {
    const under = box(len, 0.4, 1.9, 0x2a2d2e, cx, 0.62, -1.2);
    g.add(under);
    const body = box(len, 2.25, 2.25, 0x1f5142, cx, 1.85, -1.2);
    g.add(body);
    const stripeTop = box(len + 0.02, 0.14, 2.29, 0xe2b23a, cx, 2.62, -1.2);
    stripeTop.castShadow = false;
    g.add(stripeTop);
    const stripeBot = box(len + 0.02, 0.1, 2.29, 0xe2b23a, cx, 1.12, -1.2);
    stripeBot.castShadow = false;
    g.add(stripeBot);
    const roof = box(len + 0.1, 0.26, 2.3, 0x8d9490, cx, 3.08, -1.2);
    g.add(roof);
    const roofTop = cyl(0.55, 0.55, len - 0.4, 0x7c847f, cx, 3.2, -1.2, 12);
    roofTop.rotation.z = Math.PI / 2;
    roofTop.scale.y = 1;
    roofTop.scale.x = 0.45;
    g.add(roofTop);
    const nWin = 5;
    for (let i = 0; i < nWin; i += 1) {
      const wx = cx - len / 2 + 0.55 + i * ((len - 1.1) / (nWin - 1));
      [1.14, -1.14].forEach((side) => {
        const frame = box(0.66, 0.78, 0.04, 0xd9dde0, wx, 2.05, -1.2 + side * 1.0);
        frame.castShadow = false;
        g.add(frame);
        const win = box(0.54, 0.64, 0.05, 0x2c4654, wx, 2.05, -1.2 + side * 1.005, { roughness: 0.2, metalness: 0.3 });
        win.castShadow = false;
        g.add(win);
      });
    }
    const door = box(0.62, 1.7, 0.05, 0x183f34, cx + (ci ? -len / 2 + 0.1 : len / 2 - 0.1), 1.75, -1.2 + 1.14);
    door.castShadow = false;
    g.add(door);
    [-len / 2 + 0.8, len / 2 - 0.8].forEach((dx) => {
      [-0.75, 0.75].forEach((dz) => {
        const wheel = cyl(0.36, 0.36, 0.16, 0x1b1d1e, cx + dx, 0.4, -1.2 + dz, 14);
        wheel.rotation.x = Math.PI / 2;
        g.add(wheel);
      });
    });
  });
  // canopy over platform
  [-4.4, 4.4].forEach((px) => {
    g.add(cyl(0.1, 0.12, 3.2, 0x2f5d52, px, 2.15, -3.0, 8));
  });
  const canopy = box(10.2, 0.16, 1.6, 0x2f6b5c, 0, 3.8, -3.0);
  canopy.rotation.x = 0.08;
  g.add(canopy);
  const canopyEdge = box(10.3, 0.22, 0.12, 0xe2b23a, 0, 3.7, -2.25);
  g.add(canopyEdge);
  // platform lamps
  [-1.6, 1.8].forEach((px) => {
    const lamp = makeLamp(px, 2.9);
    lamp.position.y = 0.56;
    lamp.scale.setScalar(0.8);
    g.add(lamp);
  });
  // bench and lamp on platform
  const bench = box(1.6, 0.12, 0.5, 0x8a5a36, -3.6, 1.0, 2.9);
  g.add(bench);
  g.add(box(0.1, 0.45, 0.4, 0x3a3a3a, -4.2, 0.78, 2.9));
  g.add(box(0.1, 0.45, 0.4, 0x3a3a3a, -3.0, 0.78, 2.9));

  const board = photoBoard(texture, 3.7, 2.78);
  board.userData.photoBoard = true;
  board.position.set(-5.0, 2.35, 3.8);
  board.userData.wide = [-5.0, 3.8];
  board.userData.narrow = [-3.3, 4.6];
  board.userData.narrowY = 3.5;
  g.add(board);
  return g;
}

function makeNantou(texture, brickTex) {
  const g = new THREE.Group();
  const brick = () => new THREE.MeshStandardMaterial({ map: brickTex, color: 0xbdb8ae, roughness: 0.95 });
  const wall = (w, h, d, x, y, z) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), brick());
    m.position.set(x, y, z);
    m.castShadow = true;
    m.receiveShadow = true;
    return m;
  };
  // walls with crenellations
  [[-4.0, 4.6], [4.0, 4.6]].forEach(([cx, w]) => {
    g.add(wall(w, 3.3, 1.5, cx, 1.65, 0));
    const n = Math.floor(w / 0.7);
    for (let i = 0; i < n; i += 1) {
      if (i % 2) continue;
      g.add(wall(0.42, 0.5, 0.4, cx - w / 2 + 0.35 + i * 0.7, 3.55, 0.55));
    }
    const walk = box(w, 0.12, 1.6, 0x6b675f, cx, 3.36, 0);
    g.add(walk);
  });
  // side walls going back
  [-6.1, 6.1].forEach((sx) => {
    g.add(wall(1.4, 3.1, 4.2, sx, 1.55, -2.2));
  });
  // gate block
  g.add(wall(3.4, 4.3, 1.7, 0, 2.15, 0));
  // arched opening: dark tunnel + stone arch ring
  const tunnel = new THREE.Mesh(new THREE.CylinderGeometry(1.05, 1.05, 1.9, 20, 1, false, 0, Math.PI), mat(0x1d1c1a));
  tunnel.rotation.z = Math.PI / 2;
  tunnel.rotation.y = Math.PI / 2;
  tunnel.position.set(0, 1.25, 0);
  g.add(tunnel);
  const opening = box(2.1, 1.3, 1.9, 0x1d1c1a, 0, 0.65, 0);
  opening.castShadow = false;
  g.add(opening);
  const arch = new THREE.Mesh(new THREE.TorusGeometry(1.12, 0.2, 8, 22, Math.PI), mat(0x8d8478));
  arch.position.set(0, 1.25, 0.87);
  arch.castShadow = true;
  g.add(arch);
  [-1.12, 1.12].forEach((sx) => g.add(box(0.36, 1.25, 0.2, 0x8d8478, sx, 0.62, 0.87)));
  // plaque above gate
  const plaque = box(1.7, 0.5, 0.08, 0x2b2a28, 0, 3.25, 0.9);
  g.add(plaque);
  // gate tower
  const towerBase = box(4.2, 0.3, 2.6, 0x5a5650, 0, 4.45, 0);
  g.add(towerBase);
  const tower = wall(3.4, 1.7, 2.0, 0, 5.4, 0);
  g.add(tower);
  [-1.0, 0, 1.0].forEach((wx) => {
    const win = box(0.42, 0.8, 0.06, 0x3a1f1a, wx, 5.45, 1.02);
    win.castShadow = false;
    g.add(win);
  });
  [-1.75, 1.75].forEach((cx) => {
    g.add(cyl(0.12, 0.12, 1.7, 0x6e2f26, cx, 5.4, 1.05, 8));
  });
  // curved tiled roof: two slopes
  const roofMat = mat(0x8a3b2c, { roughness: 0.7 });
  [-1, 1].forEach((side) => {
    const slope = new THREE.Mesh(new THREE.BoxGeometry(5.2, 0.16, 1.9), roofMat);
    slope.position.set(0, 6.75, side * 0.78);
    slope.rotation.x = side * 0.42;
    slope.castShadow = true;
    slope.receiveShadow = true;
    g.add(slope);
  });
  const ridge = box(5.4, 0.22, 0.26, 0x5e261d, 0, 7.15, 0);
  g.add(ridge);
  [-2.6, 2.6].forEach((ex) => {
    const tip = box(0.3, 0.3, 0.3, 0x5e261d, ex, 7.25, 0);
    tip.rotation.z = ex > 0 ? -0.5 : 0.5;
    g.add(tip);
  });
  // lower eave roof over gate front
  const eave = box(4.6, 0.14, 1.0, 0x7a3428, 0, 4.05, 1.25);
  eave.rotation.x = 0.3;
  g.add(eave);
  // stone paving in front of gate
  const fore = box(5.0, 0.06, 2.6, 0xb3ab9b, 0, 0.04, 2.0);
  fore.castShadow = false;
  fore.receiveShadow = true;
  g.add(fore);

  const board = photoBoard(texture, 3.6, 2.7);
  board.userData.photoBoard = true;
  board.position.set(5.0, 2.35, 3.4);
  board.userData.wide = [5.0, 3.4];
  board.userData.narrow = [3.3, 4.6];
  board.userData.narrowY = 3.5;
  g.add(board);
  return g;
}

function makeBookstore(texture) {
  const g = new THREE.Group();
  // plaza
  const plaza = box(8.6, 0.08, 3.4, 0xcfc8ba, 0, 0.04, 3.2);
  plaza.castShadow = false;
  plaza.receiveShadow = true;
  g.add(plaza);
  // tall modern block
  const body = box(6.4, 7.2, 4.2, 0xe9e6de, 0, 3.6, 0);
  g.add(body);
  const side = box(0.5, 7.4, 4.4, 0x2d6f78, -3.3, 3.7, 0);
  g.add(side);
  const side2 = box(0.5, 7.4, 4.4, 0x2d6f78, 3.3, 3.7, 0);
  g.add(side2);
  const roof = box(7.2, 0.4, 4.8, 0x3a4a4c, 0, 7.4, 0);
  g.add(roof);
  const roofBox = box(2.2, 0.8, 1.6, 0x8d9694, -1.4, 8.0, -0.6);
  g.add(roofBox);
  // glass curtain wall with bookshelf windows on upper floors
  const glass = box(5.6, 4.6, 0.08, 0x9fd0dc, 0, 4.6, 2.2, { roughness: 0.12, metalness: 0.35, transparent: true, opacity: 0.28, depthWrite: false });
  glass.castShadow = false;
  g.add(glass);
  const bookCols = [0xd9534f, 0x3d7ea6, 0xe0b13a, 0x4f9d78, 0xf0ece0, 0x8a5a9e, 0xff7659, 0x2f5d52];
  for (let floor = 0; floor < 3; floor += 1) {
    const fy = 3.0 + floor * 1.45;
    const shelf = box(5.2, 0.08, 0.3, 0xb58a55, 0, fy - 0.55, 2.0);
    shelf.castShadow = false;
    g.add(shelf);
    for (let b = 0; b < 22; b += 1) {
      const bh = rr(0.62, 0.95);
      const bk = box(0.19, bh, 0.22, bookCols[(b + floor * 3) % bookCols.length], -2.45 + b * 0.235, fy - 0.5 + bh / 2, 2.02);
      bk.castShadow = false;
      g.add(bk);
    }
    const slab = box(5.8, 0.12, 0.2, 0xf4f1ea, 0, fy + 0.72, 2.18);
    slab.castShadow = false;
    g.add(slab);
  }
  // vertical mullions
  for (let i = -2; i <= 2; i += 1) {
    const mul = box(0.08, 4.6, 0.1, 0xe9e6de, i * 1.35, 4.6, 2.2);
    mul.castShadow = false;
    g.add(mul);
  }
  // ground floor entrance
  const lobby = box(5.6, 2.1, 0.08, 0x24383c, 0, 1.1, 2.12, { roughness: 0.15, metalness: 0.3 });
  lobby.castShadow = false;
  g.add(lobby);
  const door = box(1.5, 1.9, 0.1, 0xbfe3ea, 0, 0.98, 2.18, { roughness: 0.1, metalness: 0.3 });
  door.castShadow = false;
  g.add(door);
  const canopy = box(4.2, 0.16, 1.6, 0xff7659, 0, 2.45, 2.9);
  canopy.rotation.x = 0.06;
  g.add(canopy);
  const signBand = box(5.8, 0.5, 0.14, 0x10352f, 0, 2.75, 2.2);
  g.add(signBand);
  // planters
  [-3.9, 3.9].forEach((px) => {
    g.add(box(1.1, 0.5, 1.1, 0x8d8478, px, 0.25, 3.4));
    const bush = makeBush(px, 3.4, 0.8, 0x3f8a3c);
    bush.position.y = 0.45;
    g.add(bush);
  });

  const board = photoBoard(texture, 3.7, 2.78);
  board.userData.photoBoard = true;
  board.position.set(-5.3, 2.35, 3.4);
  board.userData.wide = [-5.3, 3.4];
  board.userData.narrow = [-3.4, 4.6];
  board.userData.narrowY = 3.5;
  g.add(board);
  return g;
}

/* ---------- character ---------- */
function makeCharacter() {
  const g = new THREE.Group();
  const shadow = new THREE.Mesh(
    new THREE.CircleGeometry(0.62, 24),
    new THREE.MeshBasicMaterial({ color: 0x0c2418, transparent: true, opacity: 0.32 })
  );
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = 0.1;
  g.add(shadow);
  const ring = new THREE.Mesh(
    new THREE.RingGeometry(0.66, 0.8, 32),
    new THREE.MeshBasicMaterial({ color: 0xfff8e8, transparent: true, opacity: 0.85, side: THREE.DoubleSide })
  );
  ring.rotation.x = -Math.PI / 2;
  ring.position.y = 0.105;
  g.add(ring);

  const body = new THREE.Group();
  const torso = cyl(0.34, 0.42, 0.9, 0xff7659, 0, 1.08, 0, 14);
  const belt = cyl(0.41, 0.41, 0.1, 0x10352f, 0, 0.68, 0, 14);
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.36, 18, 14), mat(0xf2c7a4));
  head.position.y = 1.86;
  head.castShadow = true;
  const cap = new THREE.Mesh(new THREE.SphereGeometry(0.38, 16, 10, 0, Math.PI * 2, 0, Math.PI / 2), mat(0x10352f));
  cap.position.y = 1.94;
  cap.castShadow = true;
  const brim = cyl(0.46, 0.46, 0.06, 0x10352f, 0, 1.93, 0.14, 16);
  brim.scale.z = 1.25;
  const pack = box(0.48, 0.58, 0.26, 0xffd34e, 0, 1.15, -0.44);
  const mkLeg = (sx) => {
    const leg = new THREE.Group();
    leg.position.set(sx, 0.66, 0);
    const l = box(0.2, 0.56, 0.22, 0x24443e, 0, -0.28, 0);
    const shoe = box(0.22, 0.12, 0.34, 0x3b2a20, 0, -0.58, 0.05);
    leg.add(l, shoe);
    return leg;
  };
  const mkArm = (sx) => {
    const arm = new THREE.Group();
    arm.position.set(sx, 1.46, 0);
    const a = box(0.16, 0.6, 0.16, 0xff7659, 0, -0.3, 0);
    const hand = new THREE.Mesh(new THREE.SphereGeometry(0.1, 8, 6), mat(0xf2c7a4));
    hand.position.y = -0.62;
    arm.add(a, hand);
    return arm;
  };
  const legL = mkLeg(-0.17);
  const legR = mkLeg(0.17);
  const armL = mkArm(-0.46);
  const armR = mkArm(0.46);
  body.add(torso, belt, head, cap, brim, pack, legL, legR, armL, armR);
  g.add(body);
  g.scale.setScalar(1.35);
  g.userData = { body, legL, legR, armL, armR, torso, pack, cap, ring };
  return g;
}

function makeCluePost(n) {
  const g = new THREE.Group();
  const base = cyl(0.26, 0.32, 0.16, 0x6b6258, 0, 0.08, 0, 8);
  const pole = cyl(0.08, 0.1, 1.5, 0x5c4636, 0, 0.85, 0, 8);
  const gem = new THREE.Mesh(new THREE.OctahedronGeometry(0.36, 0), mat(0xffd34e, { emissive: 0x8a6a10, emissiveIntensity: 0.45 }));
  gem.position.y = 1.85;
  gem.castShadow = true;
  g.add(base, pole, gem);
  g.userData.gem = gem;
  g.userData.n = n;
  return g;
}

function createWorld(canvas, labelsEl, options) {
  seed = 20261228;
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: false });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.08;
  renderer.setClearColor(0xa9d3df, 1);

  const scene = new THREE.Scene();
  scene.fog = new THREE.Fog(0xc3dcd6, 34, 78);
  scene.background = skyTexture();

  const camera = new THREE.PerspectiveCamera(40, 1, 0.1, 160);
  const hemi = new THREE.HemisphereLight(0xeaf6ff, 0x4a6a38, 0.72);
  scene.add(hemi);
  const sun = new THREE.DirectionalLight(0xfff1d6, 2.1);
  sun.position.set(9, 16, 7);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  sun.shadow.camera.near = 1;
  sun.shadow.camera.far = 60;
  sun.shadow.camera.left = -20;
  sun.shadow.camera.right = 20;
  sun.shadow.camera.top = 20;
  sun.shadow.camera.bottom = -20;
  sun.shadow.bias = -0.0006;
  sun.shadow.normalBias = 0.02;
  scene.add(sun);
  scene.add(sun.target);
  const fill = new THREE.DirectionalLight(0xcfe6ff, 0.35);
  fill.position.set(-8, 7, -6);
  scene.add(fill);

  // ground: large textured plane so the close camera never sees an empty rim
  const ground = new THREE.Mesh(
    new THREE.PlaneGeometry(140, 140),
    new THREE.MeshStandardMaterial({ map: grassTexture(), roughness: 0.95 })
  );
  ground.rotation.x = -Math.PI / 2;
  ground.receiveShadow = true;
  scene.add(ground);

  // distant hills
  [[-30, -34, 9, 0x4d7f55], [-14, -40, 12, 0x446f52], [6, -38, 10, 0x527f58], [26, -34, 11, 0x3f6a4c], [40, -20, 9, 0x4a7550], [-42, -18, 10, 0x456f4e]].forEach((h) => {
    const hill = new THREE.Mesh(new THREE.SphereGeometry(h[2], 18, 12), mat(h[3]));
    hill.position.set(h[0], -h[2] * 0.45, h[1]);
    hill.scale.y = 0.55;
    scene.add(hill);
  });

  // water with stone edge
  const water = new THREE.Mesh(
    new THREE.CircleGeometry(1, 48),
    new THREE.MeshStandardMaterial({ color: 0x2f8fb0, roughness: 0.12, metalness: 0.35, transparent: true, opacity: 0.92 })
  );
  water.rotation.x = -Math.PI / 2;
  water.position.set(WATER.x, 0.05, WATER.z);
  water.scale.set(WATER.rx - 0.35, WATER.rz - 0.3, 1);
  scene.add(water);
  const bed = new THREE.Mesh(new THREE.CircleGeometry(1, 40), mat(0x2a6f7a));
  bed.rotation.x = -Math.PI / 2;
  bed.position.set(WATER.x, 0.02, WATER.z);
  bed.scale.set(WATER.rx, WATER.rz, 1);
  scene.add(bed);
  const bank = new THREE.Mesh(new THREE.RingGeometry(0.93, 1.12, 56), mat(0xcdb98f));
  bank.rotation.x = -Math.PI / 2;
  bank.position.set(WATER.x, 0.03, WATER.z);
  bank.scale.set(WATER.rx, WATER.rz, 1);
  bank.receiveShadow = true;
  scene.add(bank);
  for (let i = 0; i < 34; i += 1) {
    const a = (i / 34) * Math.PI * 2;
    const s = rr(0.55, 0.95);
    const rock = makeRock(WATER.x + Math.cos(a) * WATER.rx * 1.02, WATER.z + Math.sin(a) * WATER.rz * 1.03, s);
    rock.position.y = 0.1;
    scene.add(rock);
  }
  for (let i = 0; i < 9; i += 1) {
    const a = rr(0, Math.PI * 2);
    scene.add(makeReeds(WATER.x + Math.cos(a) * WATER.rx * 1.16, WATER.z + Math.sin(a) * WATER.rz * 1.2));
  }
  // lily pads
  for (let i = 0; i < 6; i += 1) {
    const pad = new THREE.Mesh(new THREE.CircleGeometry(rr(0.22, 0.36), 10, 0.4, Math.PI * 1.8), mat(0x3f8a45));
    pad.rotation.x = -Math.PI / 2;
    pad.position.set(WATER.x + rr(-2.6, 2.6), 0.07, WATER.z + rr(-1.5, 1.5));
    scene.add(pad);
  }

  const stoneTex = stoneTexture();
  PATHS.forEach((pts) => addPath(scene, pts, stoneTex));

  const startPad = cyl(1.35, 1.35, 0.1, 0xd9ccae, 0, 0.08, 10.2, 24);
  startPad.castShadow = false;
  scene.add(startPad);

  const loader = new THREE.TextureLoader();
  const textures = {};
  const photos = options.photos || {};
  Object.keys(photos).forEach((key) => {
    if (!photos[key]) return;
    loader.load(photos[key], (tex) => {
      tex.colorSpace = THREE.SRGBColorSpace;
      tex.anisotropy = 4;
      textures[key] = tex;
      rebuildLandmarks();
    });
  });

  const brickTex = brickTexture();
  const landmarkRoot = new THREE.Group();
  scene.add(landmarkRoot);
  const clueRoot = new THREE.Group();
  scene.add(clueRoot);

  function rebuildLandmarks() {
    while (landmarkRoot.children.length) landmarkRoot.remove(landmarkRoot.children[0]);
    const a = makeTrainMuseum(textures[1]);
    a.position.set(STOPS[0].x, 0, STOPS[0].z);
    a.rotation.y = 0.12;
    const b = makeNantou(textures[2], brickTex);
    b.position.set(STOPS[1].x, 0, STOPS[1].z);
    const c = makeBookstore(textures[3]);
    c.position.set(STOPS[2].x, 0, STOPS[2].z);
    c.rotation.y = -0.12;
    landmarkRoot.add(a, b, c);
  }
  rebuildLandmarks();

  // vegetation scatter
  const occluders = [];
  const greens = [0x2f6e36, 0x3a7d3a, 0x2a6334, 0x467f38, 0x356f3f, 0x52863a];
  let placed = 0;
  let tries = 0;
  while (placed < 120 && tries < 4000) {
    tries += 1;
    const x = rr(-30, 30);
    const z = rr(-30, 26);
    if (distToPaths(x, z) < 2.3) continue;
    if (inWater(x, z, 1.6)) continue;
    if (nearLandmark(x, z, 0.4)) continue;
    if (nearBoard(x, z, 2.6)) continue;
    if (Math.hypot(x, z - 10.2) < 2.6) continue;
    const edge = Math.hypot(x, z) > 17;
    const kind = rnd() < 0.3 ? "tall" : "round";
    const s = (edge ? rr(1.0, 1.6) : rr(0.75, 1.2));
    const tree = makeTree(x, z, s, greens[Math.floor(rnd() * greens.length)], kind);
    tree.userData.base = s;
    occluders.push(tree);
    scene.add(tree);
    placed += 1;
  }
  let bushes = 0;
  tries = 0;
  while (bushes < 90 && tries < 4000) {
    tries += 1;
    const x = rr(-26, 26);
    const z = rr(-26, 22);
    const dp = distToPaths(x, z);
    if (dp < 1.5 || dp > 5.5) continue;
    if (inWater(x, z, 1.0)) continue;
    if (nearLandmark(x, z, -0.6)) continue;
    if (nearBoard(x, z, 2.6)) continue;
    const bush = makeBush(x, z, rr(0.6, 1.1), greens[Math.floor(rnd() * greens.length)]);
    occluders.push(bush);
    scene.add(bush);
    bushes += 1;
  }
  let rocks = 0;
  tries = 0;
  while (rocks < 30 && tries < 2000) {
    tries += 1;
    const x = rr(-22, 22);
    const z = rr(-22, 20);
    if (distToPaths(x, z) < 1.6) continue;
    if (inWater(x, z, 1.2)) continue;
    if (nearLandmark(x, z, -0.4)) continue;
    if (nearBoard(x, z, 2.6)) continue;
    scene.add(makeRock(x, z, rr(0.6, 1.4)));
    rocks += 1;
  }
  let flowers = 0;
  tries = 0;
  while (flowers < 40 && tries < 2000) {
    tries += 1;
    const x = rr(-20, 20);
    const z = rr(-20, 18);
    const dp = distToPaths(x, z);
    if (dp < 1.6 || dp > 4.2) continue;
    if (inWater(x, z, 0.8)) continue;
    if (nearLandmark(x, z, -0.8)) continue;
    if (nearBoard(x, z, 2.6)) continue;
    scene.add(makeFlowers(x, z));
    flowers += 1;
  }
  // grass tufts (instanced) for ground texture
  const tuftGeo = new THREE.ConeGeometry(0.09, 0.42, 4);
  tuftGeo.translate(0, 0.2, 0);
  const tufts = new THREE.InstancedMesh(tuftGeo, mat(0x5f9a45), 900);
  const m4 = new THREE.Matrix4();
  const q = new THREE.Quaternion();
  let tk = 0;
  tries = 0;
  while (tk < 900 && tries < 6000) {
    tries += 1;
    const x = rr(-24, 24);
    const z = rr(-24, 22);
    if (distToPaths(x, z) < 1.35) continue;
    if (inWater(x, z, 0.3)) continue;
    if (nearLandmark(x, z, -1.2)) continue;
    const s = rr(0.7, 1.5);
    q.setFromAxisAngle(new THREE.Vector3(0, 1, 0), rnd() * 6);
    m4.compose(new THREE.Vector3(x, 0, z), q, new THREE.Vector3(s, s, s));
    tufts.setMatrixAt(tk, m4);
    tk += 1;
  }
  tufts.count = tk;
  tufts.castShadow = true;
  scene.add(tufts);

  // lamps along paths
  const lampSpots = [];
  PATHS.forEach((pts, pi) => {
    const curve = new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(p.x, 0, p.z)), false, "catmullrom", 0.4);
    [0.3, 0.72].forEach((t, ti) => {
      const p = curve.getPointAt(t);
      const tan = curve.getTangentAt(t);
      const side = (pi + ti) % 2 ? 1 : -1;
      const lx = p.x - tan.z * side * 1.75;
      const lz = p.z + tan.x * side * 1.75;
      if (inWater(lx, lz, 0.8)) return;
      if (lampSpots.some((s) => Math.hypot(s[0] - lx, s[1] - lz) < 2)) return;
      lampSpots.push([lx, lz]);
      scene.add(makeLamp(lx, lz));
    });
  });

  const character = makeCharacter();
  character.position.set(0, 0, 10.2);
  scene.add(character);

  const marker = new THREE.Group();
  const markerRing = new THREE.Mesh(
    new THREE.RingGeometry(0.7, 1.1, 32),
    new THREE.MeshBasicMaterial({ color: 0xffd34e, transparent: true, opacity: 0.95, side: THREE.DoubleSide })
  );
  markerRing.rotation.x = -Math.PI / 2;
  const markerDot = new THREE.Mesh(
    new THREE.CircleGeometry(0.16, 18),
    new THREE.MeshBasicMaterial({ color: 0xff7659, transparent: true, opacity: 0.95, side: THREE.DoubleSide })
  );
  markerDot.rotation.x = -Math.PI / 2;
  markerDot.position.y = 0.005;
  const markerPin = new THREE.Mesh(
    new THREE.ConeGeometry(0.46, 1.0, 12),
    new THREE.MeshStandardMaterial({ color: 0xff7659, emissive: 0x7a2a18, emissiveIntensity: 0.4 })
  );
  markerPin.rotation.x = Math.PI;
  markerPin.position.y = 1.45;
  const markerBeam = new THREE.Mesh(
    new THREE.CylinderGeometry(0.1, 0.22, 2.6, 10, 1, true),
    new THREE.MeshBasicMaterial({ color: 0xffd34e, transparent: true, opacity: 0.7, depthWrite: false, side: THREE.DoubleSide })
  );
  markerBeam.position.y = 1.1;
  marker.add(markerRing, markerDot, markerPin, markerBeam);
  marker.position.y = 0.12;
  marker.visible = false;
  scene.add(marker);
  let markerAge = 0;
  let markerHold = 0;

  const rings = STOPS.map((stop) => {
    const ring = new THREE.Mesh(
      new THREE.RingGeometry(1.35, 1.65, 32),
      new THREE.MeshBasicMaterial({ color: 0xffd34e, transparent: true, opacity: 0.85, side: THREE.DoubleSide })
    );
    ring.rotation.x = -Math.PI / 2;
    ring.position.set(stop.ax, 0.11, stop.az);
    scene.add(ring);
    return ring;
  });

  const cluePosts = [];
  STOPS.forEach((stop) => {
    const offsets = [
      [-1.7, 1.5],
      [0, 2.15],
      [1.7, 1.5],
    ];
    offsets.forEach((off, i) => {
      const post = makeCluePost(i);
      post.position.set(stop.ax + off[0], 0, stop.az + off[1] * 0.15 + 0.4);
      post.userData.stop = stop.index;
      post.userData.clue = i;
      clueRoot.add(post);
      cluePosts.push(post);
    });
  });

  const obstacles = [
    { x: STOPS[0].x, z: STOPS[0].z, r: 2.5 },
    { x: STOPS[1].x, z: STOPS[1].z, r: 2.7 },
    { x: STOPS[2].x, z: STOPS[2].z, r: 2.4 },
    { x: WATER.x, z: WATER.z, r: 3.5, water: true },
  ];

  const state = {
    mode: options.mode,
    x: 0,
    z: 10.2,
    tx: 0,
    tz: 10.2,
    moving: false,
    facing: Math.PI,
    current: 1,
    unlocked: 1,
    cleared: 0,
    opened: [false, false, false],
    arrived: false,
    roleKey: "",
    keys: {},
    active: false,
  };

  const listeners = { arrive: [], clue: [] };

  function blocked(x, z) {
    if (Math.hypot(x, z) > 21) return true;
    for (const o of obstacles) {
      const rx = o.water ? 4.3 : o.r;
      const rz = o.water ? 2.7 : o.r;
      const dx = (x - o.x) / rx;
      const dz = (z - o.z) / rz;
      if (dx * dx + dz * dz < 1) return true;
    }
    return false;
  }

  function nearestFree(x, z) {
    if (!blocked(x, z)) return { x, z };
    for (let r = 0.4; r < 6; r += 0.35) {
      for (let a = 0; a < Math.PI * 2; a += Math.PI / 8) {
        const nx = x + Math.cos(a) * r;
        const nz = z + Math.sin(a) * r;
        if (!blocked(nx, nz)) return { x: nx, z: nz };
      }
    }
    return { x: state.x, z: state.z };
  }

  function setDestination(x, z) {
    const free = nearestFree(x, z);
    state.tx = free.x;
    state.tz = free.z;
    state.moving = true;
    marker.position.x = free.x;
    marker.position.z = free.z;
    marker.visible = true;
    markerAge = 0;
    markerHold = 0;
  }

  function distToStop(index) {
    const stop = STOPS[index - 1];
    return Math.hypot(state.x - stop.ax, state.z - stop.az);
  }

  function checkArrival() {
    const near = distToStop(state.current) < 2.7;
    if (near && !state.arrived) {
      state.arrived = true;
      listeners.arrive.forEach((fn) => fn(state.current));
    } else if (!near && state.arrived) {
      state.arrived = false;
      listeners.arrive.forEach((fn) => fn(0));
    }
  }

  function applyRole(key) {
    state.roleKey = key || "";
    const color = ROLE_COLORS[key] || 0xff7659;
    character.userData.torso.material.color.setHex(color);
    character.userData.armL.children[0].material.color.setHex(color);
    character.userData.armR.children[0].material.color.setHex(color);
  }

  function syncRings() {
    rings.forEach((ring, i) => {
      const index = i + 1;
      const locked = index > state.unlocked;
      const cleared = index <= state.cleared;
      ring.material.color.setHex(cleared ? 0x79ddc8 : locked ? 0x8a918c : current(index) ? 0xff7659 : 0xffd34e);
      ring.material.opacity = locked ? 0.35 : 0.9;
    });
    cluePosts.forEach((post) => {
      const mine = post.userData.stop === state.current;
      const open = mine && state.opened[post.userData.clue];
      post.userData.gem.material.color.setHex(open ? 0x79ddc8 : mine ? 0xffd34e : 0xcfc6a8);
      post.visible = false;
    });
  }
  function current(index) { return index === state.current; }

  const labelNodes = STOPS.map((stop) => {
    const el = document.createElement("div");
    el.className = "world-label";
    el.dataset.stop = String(stop.index);
    el.innerHTML = "<strong></strong><span></span>";
    el.querySelector("strong").textContent = stop.name;
    if (labelsEl) labelsEl.appendChild(el);
    return el;
  });
  const youLabel = document.createElement("div");
  youLabel.className = "world-label world-you";
  youLabel.textContent = "角色";
  if (labelsEl) labelsEl.appendChild(youLabel);

  function rectSafe() {
    return canvas.getBoundingClientRect();
  }

  function project(x, y, z) {
    const v = new THREE.Vector3(x, y, z).project(camera);
    const rect = canvas.getBoundingClientRect();
    return {
      x: (v.x * 0.5 + 0.5) * rect.width,
      y: (-v.y * 0.5 + 0.5) * rect.height,
      visible: v.z < 1,
    };
  }

  const LABEL_Y = [6.2, 8.2, 8.6];
  function updateLabels() {
    const box = rectSafe();
    STOPS.forEach((stop, i) => {
      const el = labelNodes[i];
      const p = project(stop.x, LABEL_Y[i], stop.z);
      const half = (el.offsetWidth || 110) / 2 + 6;
      const inside = p.x > -half && p.x < box.width + half && p.y < box.height + 60;
      p.x = Math.min(box.width - half, Math.max(half, p.x));
      p.y = Math.min(box.height - 6, Math.max(el.offsetHeight + 58, p.y));
      el.style.transform = "translate(-50%, -100%) translate(" + p.x + "px," + p.y + "px)";
      el.hidden = !p.visible || !inside;
      const locked = stop.index > state.unlocked;
      const cleared = stop.index <= state.cleared;
      el.classList.toggle("is-locked", locked);
      el.classList.toggle("is-cleared", cleared);
      el.classList.toggle("is-current", stop.index === state.current && !cleared);
      const tag = el.querySelector("span");
      if (cleared) tag.textContent = "已過關";
      else if (locked) tag.textContent = "未解鎖";
      else if (stop.index === state.current) tag.textContent = "本關";
      else tag.textContent = "可以進入";
    });
    const me = project(state.x, 3.35, state.z);
    youLabel.style.transform = "translate(-50%, -100%) translate(" + me.x + "px," + me.y + "px)";
  }

  function resize() {
    const rect = canvas.getBoundingClientRect();
    const w = Math.max(1, Math.round(rect.width));
    const h = Math.max(1, Math.round(rect.height));
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.fov = camera.aspect < 0.85 ? 58 : 40;
    camera.updateProjectionMatrix();
  }

  const raycaster = new THREE.Raycaster();
  const pointer = new THREE.Vector2();
  const groundPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);

  function hitFromEvent(event) {
    const rect = canvas.getBoundingClientRect();
    pointer.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
    pointer.y = -((event.clientY - rect.top) / rect.height) * 2 + 1;
    raycaster.setFromCamera(pointer, camera);
    const posts = cluePosts.filter((p) => p.visible);
    const hits = raycaster.intersectObjects(posts, true);
    if (hits.length) {
      let obj = hits[0].object;
      while (obj && obj.userData.stop == null) obj = obj.parent;
      if (obj) return { type: "clue", stop: obj.userData.stop, clue: obj.userData.clue };
    }
    const point = new THREE.Vector3();
    raycaster.ray.intersectPlane(groundPlane, point);
    if (!point) return null;
    let nearest = null;
    let best = 2.4;
    STOPS.forEach((stop) => {
      const d = Math.hypot(point.x - stop.x, point.z - stop.z);
      const d2 = Math.hypot(point.x - stop.ax, point.z - stop.az);
      const m = Math.min(d, d2);
      if (m < best) {
        best = m;
        nearest = stop;
      }
    });
    if (nearest) return { type: "stop", stop: nearest.index, x: nearest.ax, z: nearest.az };
    return { type: "ground", x: point.x, z: point.z };
  }

  let down = null;
  canvas.addEventListener("pointerdown", (event) => {
    down = { x: event.clientX, y: event.clientY, id: event.pointerId };
  });
  canvas.addEventListener("pointerup", (event) => {
    if (!down || down.id !== event.pointerId) return;
    const moved = Math.hypot(event.clientX - down.x, event.clientY - down.y);
    down = null;
    if (moved > 12) return;
    const hit = hitFromEvent(event);
    if (!hit) return;
    if (hit.type === "clue") {
      const stop = STOPS[hit.stop - 1];
      if (hit.stop !== state.current || distToStop(hit.stop) >= 2.7) {
        setDestination(stop.ax, stop.az);
        return;
      }
      listeners.clue.forEach((fn) => fn(hit.clue, hit.stop));
      return;
    }
    setDestination(hit.x, hit.z);
  });

  window.addEventListener("keydown", (event) => {
    if (!state.active) return;
    const key = event.key;
    if (["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", "w", "a", "s", "d", "W", "A", "S", "D"].includes(key)) {
      state.keys[key.toLowerCase()] = true;
      event.preventDefault();
    }
  });
  window.addEventListener("keyup", (event) => {
    state.keys[event.key.toLowerCase()] = false;
  });

  const clock = new THREE.Clock();
  let walkPhase = 0;

  function stepKeys(dt) {
    let dx = 0;
    let dz = 0;
    if (state.keys.arrowup || state.keys.w) dz -= 1;
    if (state.keys.arrowdown || state.keys.s) dz += 1;
    if (state.keys.arrowleft || state.keys.a) dx -= 1;
    if (state.keys.arrowright || state.keys.d) dx += 1;
    if (!dx && !dz) return false;
    const len = Math.hypot(dx, dz) || 1;
    const speed = 5.2;
    const nx = state.x + (dx / len) * speed * dt;
    const nz = state.z + (dz / len) * speed * dt;
    if (!blocked(nx, state.z)) state.x = nx;
    if (!blocked(state.x, nz)) state.z = nz;
    state.facing = Math.atan2(dx, dz);
    state.moving = true;
    state.tx = state.x;
    state.tz = state.z;
    marker.visible = false;
    return true;
  }

  function cameraOffset() {
    const portrait = camera.aspect < 0.85;
    return portrait ? new THREE.Vector3(1.6, 8.4, 10.2) : new THREE.Vector3(2.6, 8.0, 9.6);
  }

  function placeCamera(snap, dt) {
    const off = cameraOffset();
    const desired = new THREE.Vector3(state.x + off.x, off.y, state.z + off.z);
    if (snap) camera.position.copy(desired);
    else camera.position.lerp(desired, 1 - Math.pow(0.002, dt));
    camera.lookAt(state.x, 1.1, state.z - 1.6);
  }

  // Shrink trees and bushes that stand between the camera and the character,
  // so the close follow camera never hides the character behind foliage.
  function updateOccluders(dt) {
    const cx = camera.position.x;
    const cz = camera.position.z;
    const dx = state.x - cx;
    const dz = state.z - cz;
    const len2 = dx * dx + dz * dz || 1;
    const k = Math.min(1, dt * 8);
    for (const o of occluders) {
      const ox = o.position.x - cx;
      const oz = o.position.z - cz;
      let t = (ox * dx + oz * dz) / len2;
      let target = 1;
      if (t > 0.05 && t < 0.98) {
        const px = ox - dx * t;
        const pz = oz - dz * t;
        const d = Math.hypot(px, pz);
        if (d < 2.6) target = 0.12;
      } else if (t >= 0.98 && Math.hypot(o.position.x - state.x, o.position.z - state.z) < 1.6) {
        target = 0.12;
      }
      if (target === 1) {
        for (const bs of BOARD_SPOTS) {
          const bx = bs.x - cx;
          const bz = bs.z - cz;
          const bl2 = bx * bx + bz * bz || 1;
          const tb = (ox * bx + oz * bz) / bl2;
          if (tb > 0.05 && tb < 1.05) {
            const d = Math.hypot(ox - bx * tb, oz - bz * tb);
            if (d < 2.4) { target = 0.12; break; }
          }
        }
      }
      const cur = o.userData.vis == null ? 1 : o.userData.vis;
      const next = cur + (target - cur) * k;
      o.userData.vis = next;
      o.scale.setScalar(Math.max(0.001, next));
      o.visible = next > 0.03;
    }
  }

  const boardWorld = new THREE.Vector3();
  function tick() {
    const dt = Math.min(0.25, clock.getDelta());
    if (state.active) {
      const keyed = stepKeys(dt);
      if (!keyed && state.moving) {
        const dx = state.tx - state.x;
        const dz = state.tz - state.z;
        const dist = Math.hypot(dx, dz);
        if (dist < 0.08) {
          state.moving = false;
          markerHold = 1.4;
        } else {
          const speed = 5.4;
          const step = Math.min(dist, speed * dt);
          const nx = state.x + (dx / dist) * step;
          const nz = state.z + (dz / dist) * step;
          if (!blocked(nx, nz)) {
            state.x = nx;
            state.z = nz;
          } else if (!blocked(nx, state.z)) {
            state.x = nx;
          } else if (!blocked(state.x, nz)) {
            state.z = nz;
          } else {
            state.moving = false;
            marker.visible = false;
          }
          state.facing = Math.atan2(dx, dz);
        }
      }
      const walking = state.moving || keyed;
      if (walking) walkPhase += dt * 11;
      const swing = walking ? Math.sin(walkPhase) * 0.6 : 0;
      character.userData.legL.rotation.x = swing;
      character.userData.legR.rotation.x = -swing;
      character.userData.armL.rotation.x = -swing * 0.75;
      character.userData.armR.rotation.x = swing * 0.75;
      character.userData.body.position.y = walking ? Math.abs(Math.sin(walkPhase)) * 0.07 : Math.sin(clock.elapsedTime * 2) * 0.015;
      character.position.set(state.x, 0, state.z);
      let turn = state.facing - character.rotation.y;
      while (turn > Math.PI) turn -= Math.PI * 2;
      while (turn < -Math.PI) turn += Math.PI * 2;
      character.rotation.y += turn * Math.min(1, dt * 10);
      checkArrival();

      placeCamera(false, dt);
      sun.position.set(state.x + 9, 16, state.z + 7);
      sun.target.position.set(state.x, 0, state.z);

      landmarkRoot.traverse((obj) => {
        if (obj.userData && obj.userData.photoBoard) {
          const spot = camera.aspect < 0.85 ? obj.userData.narrow : obj.userData.wide;
          if (spot) obj.position.set(spot[0], camera.aspect < 0.85 ? (obj.userData.narrowY || 3.5) : 2.35, spot[1]);
          obj.getWorldPosition(boardWorld);
          obj.lookAt(camera.position.x, boardWorld.y, camera.position.z);
        }
      });
      cluePosts.forEach((post, i) => {
        post.userData.gem.rotation.y += dt * 1.4;
        post.userData.gem.position.y = 1.85 + Math.sin(clock.elapsedTime * 2 + i) * 0.08;
      });
      if (marker.visible && !state.moving && markerHold > 0) {
        markerHold -= dt;
        if (markerHold <= 0) marker.visible = false;
      }
      if (marker.visible) {
        markerAge += dt;
        markerRing.rotation.z += dt * 1.5;
        const pulse = 1 + Math.sin(markerAge * 8) * 0.12;
        markerRing.scale.set(pulse, pulse, 1);
        markerPin.position.y = 1.45 + Math.abs(Math.sin(markerAge * 6)) * 0.35;
      }
      updateOccluders(dt);
      updateLabels();
      renderer.render(scene, camera);
    }
    requestAnimationFrame(tick);
  }

  resize();
  placeCamera(true, 0);
  tick();

  const api = {
    canvas,
    setActive(on) {
      state.active = Boolean(on);
      if (on) {
        resize();
        placeCamera(true, 0);
      }
    },
    resize,
    resetPlayer() {
      state.x = 0;
      state.z = 10.2;
      state.tx = 0;
      state.tz = 10.2;
      state.moving = false;
      state.arrived = false;
      marker.visible = false;
      character.position.set(0, 0, 10.2);
      placeCamera(true, 0);
    },
    setProgress(info) {
      if (info.current) state.current = info.current;
      if (info.unlocked) state.unlocked = info.unlocked;
      if (typeof info.cleared === "number") state.cleared = info.cleared;
      if (info.opened) state.opened = info.opened.slice();
      if (info.roleKey != null) applyRole(info.roleKey);
      state.arrived = distToStop(state.current) < 2.7;
      syncRings();
    },
    walkToStop(index) {
      const stop = STOPS[index - 1];
      if (!stop) return;
      setDestination(stop.ax, stop.az);
    },
    nudge(dx, dz) {
      setDestination(state.x + dx, state.z + dz);
    },
    onArrive(fn) { listeners.arrive.push(fn); },
    onClue(fn) { listeners.clue.push(fn); },
    debug() {
      return {
        x: state.x,
        z: state.z,
        moving: state.moving,
        arrived: state.arrived,
        current: state.current,
        unlocked: state.unlocked,
        cleared: state.cleared,
        dist: distToStop(state.current),
        active: state.active,
        marker: marker.visible,
        markerAt: [Math.round(marker.position.x * 10) / 10, Math.round(marker.position.z * 10) / 10], markerWorld: marker.getWorldPosition(new THREE.Vector3()).toArray().map((v) => Math.round(v * 10) / 10), markerKids: marker.children.map((c) => c.getWorldPosition(new THREE.Vector3()).toArray().map((v) => Math.round(v * 10) / 10)),
        cam: camera.position.toArray().map((v) => Math.round(v * 10) / 10),
      };
    },
    screenOfStop(index) {
      const stop = STOPS[index - 1];
      const p = project(stop.ax, 0.1, stop.az);
      const rect = canvas.getBoundingClientRect();
      return { x: rect.left + p.x, y: rect.top + p.y };
    },
    screenOfGround(x, z) {
      const p = project(x, 0.05, z);
      const rect = canvas.getBoundingClientRect();
      return { x: rect.left + p.x, y: rect.top + p.y };
    },
  };
  return api;
}

window.SzeClear3D = {
  ensure(mode, photos) {
    if (worlds[mode]) return worlds[mode];
    const canvas = document.getElementById("phone-canvas");
    const labels = document.getElementById("phone-labels");
    if (!canvas) return null;
    worlds[mode] = createWorld(canvas, labels, { mode, photos });
    return worlds[mode];
  },
  get(mode) {
    return worlds[mode] || null;
  },
};

window.dispatchEvent(new Event("sze-clear-3d-ready"));
