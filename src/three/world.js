import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { INK, LEGENDS, N, activity, braces, code, containers, enterKey, keyboard, wireframe } from './formations.js';

const { clamp, lerp, smoothstep } = THREE.MathUtils;
const KEYS = 0, DRAW = 1, CODE = 2, SHIP = 3, WORK = 4, GRAPH = 5, ENTER = 6;

/* Which formation is on stage at each scroll position (sections start on whole numbers) */
const CUES = [[0, KEYS], [0.14, KEYS], [0.92, DRAW], [1.1, DRAW], [1.31, CODE], [1.44, CODE], [1.64, SHIP], [1.76, SHIP], [2.03, WORK], [2.97, WORK], [3.22, GRAPH], [4.45, GRAPH], [4.95, ENTER], [5, ENTER]];

/* Where the camera stands for each: target, direction, and the size it must fit */
const SHOTS = [
  { at: [0, 0, 0.75], dir: [0, 0.9, 0.5], w: 17, pw: 9.2, h: 9, ph: 0, side: 0, up: -0.02 },
  { at: [0, 0, 0], dir: [0.34, 0.1, 1], w: 22, pw: 12.4, h: 10.5, ph: 0, side: 1, up: 0 },
  { at: [0, 0, 0], dir: [-0.42, 0.16, 1], w: 23, pw: 13.4, h: 11, ph: 0, side: 1, up: 0 },
  { at: [0, 0, 0], dir: [0.3, 0.45, 1], w: 19, pw: 11, h: 10.5, ph: 0, side: 1, up: 0 },
  { at: [0, 0, 0], dir: [0, 0.02, 1], w: 22.5, pw: 12.6, h: 9.5, ph: 0, side: 1, up: 0 },
  { at: [0, 7.5, 0], dir: [0, 0.12, 1], w: 21, pw: 13, h: 15, ph: 24, side: 0, up: 0 },
  { at: [0, 0.6, 0], dir: [0.24, 0.86, 0.66], w: 18, pw: 10, h: 10, ph: 0, side: 1.45, up: 0 },
];
const GROUND = ['#2336e6', '#1a29b4', INK, '#0b5750', null, INK, '#b8164a'];
const PROJECT_GROUND = ['#6e2a1c', '#5a2036', '#0f4c4a', '#8a4a10', '#1a2a6c', '#0c4552', '#262b63'];

const track = (list, t) => {
  let i = 0;
  while (i < list.length - 2 && t > list[i + 1][0]) i++;
  const [a, va] = list[i], [b, vb] = list[i + 1];
  return [va, vb, clamp((t - a) / (b - a), 0, 1)];
};

export async function createWorld(canvas, shots, { still = false } = {}) {
  await Promise.all([document.fonts.load("850 100px 'Anybody Variable'", 'RANAFTHI'), document.fonts.load("600 60px 'Geist Mono Variable'", '{}')]).catch(() => {});
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  renderer.toneMapping = THREE.NeutralToneMapping;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  const small = Math.min(window.innerWidth, window.innerHeight) < 600;
  let dpr = Math.min(window.devicePixelRatio || 1, small ? 1.75 : 1.75);

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(GROUND[0]);
  const camera = new THREE.PerspectiveCamera(32, 1, 0.5, 300);
  const pmrem = new THREE.PMREMGenerator(renderer);
  const env = pmrem.fromScene(new RoomEnvironment(), 0.04);
  scene.environment = env.texture;
  scene.environmentIntensity = 0.55;
  const sun = new THREE.DirectionalLight('#fff4e4', 2.3);
  sun.position.set(-7, 15, 9);
  sun.castShadow = true;
  sun.shadow.mapSize.set(small ? 1024 : 2048, small ? 1024 : 2048);
  Object.assign(sun.shadow.camera, { left: -15, right: 15, top: 13, bottom: -13, near: 1, far: 45 });
  sun.shadow.normalBias = 0.03;
  sun.shadow.radius = 4;
  scene.add(sun);
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(120, 120).rotateX(-Math.PI / 2), new THREE.ShadowMaterial({ opacity: 0.3 }));
  floor.position.y = -0.32;
  floor.receiveShadow = true;
  scene.add(floor);

  /* Blocks: one rounded box whose corners stay round at any size */
  const geo = new RoundedBoxGeometry(1, 1, 1, 3, 0.2);
  geo.deleteAttribute('uv');
  const aSize = new THREE.InstancedBufferAttribute(new Float32Array(N * 3), 3);
  const aLook = new THREE.InstancedBufferAttribute(new Float32Array(N * 3), 3); // taper, legend cell, legend opacity
  geo.setAttribute('aSize', aSize);
  geo.setAttribute('aLook', aLook);
  const shapeGLSL = `
    float rr = min(.11, min(aSize.x, min(aSize.y, aSize.z)) * .42);
    vec3 transformed = sign(position) * (aSize * .5 - rr) + normal * rr;
    float hi = smoothstep(-.5, .5, transformed.y / aSize.y);
    transformed.xz -= sign(transformed.xz) * min(abs(transformed.xz), vec2(.11 * aLook.x * hi));`;
  const shape = (s) => {
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec3 aSize, aLook; varying vec2 vLeg; varying vec3 vInfo;')
      .replace('#include <begin_vertex>', `${shapeGLSL}\nvLeg = transformed.xz / min(aSize.x, aSize.z); vInfo = vec3(aLook.yz, normal.y);`);
  };
  const mat = new THREE.MeshStandardMaterial({ roughness: 0.42 });
  const atlas = legendAtlas(renderer);
  mat.onBeforeCompile = (s) => {
    shape(s);
    s.uniforms.tLeg = { value: atlas };
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec2 vLeg; varying vec3 vInfo; uniform sampler2D tLeg;')
      .replace('#include <color_fragment>', `#include <color_fragment>
      if (vInfo.z > .6 && vInfo.y > .01 && abs(vLeg.x) < .5 && abs(vLeg.y) < .5) {
        float cell = floor(vInfo.x + .5); vec2 uv = (vec2(mod(cell, 8.), floor(cell / 8.)) + vLeg + .5) / 8.;
        float ink = textureGrad(tLeg, uv, dFdx(vLeg) / 8., dFdy(vLeg) / 8.).a * vInfo.y;
        diffuseColor.rgb = mix(diffuseColor.rgb, cell > 43.5 && cell < 50.5 ? vec3(1., .97, .92) : vec3(.012, .013, .025), ink);
      }`);
  };
  const depth = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking });
  depth.onBeforeCompile = shape;
  const blocks = new THREE.InstancedMesh(geo, mat, N);
  blocks.customDepthMaterial = depth;
  blocks.castShadow = blocks.receiveShadow = true;
  blocks.frustumCulled = false;
  scene.add(blocks);

  /* Project screens */
  const loader = new THREE.TextureLoader();
  const frameGeo = new RoundedBoxGeometry(8.3, 5.3, 0.28, 3, 0.12), faceGeo = new THREE.PlaneGeometry(8, 5);
  const frameMat = new THREE.MeshStandardMaterial({ color: INK, roughness: 0.35 });
  const screens = shots.map((src) => {
    const g = new THREE.Group();
    const face = new THREE.Mesh(faceGeo, new THREE.MeshBasicMaterial({ color: '#2a2d3d', toneMapped: false }));
    face.position.z = 0.146;
    const frame = new THREE.Mesh(frameGeo, frameMat);
    g.add(frame, face);
    g.visible = false;
    scene.add(g);
    loader.load(src, (tex) => {
      tex.colorSpace = THREE.SRGBColorSpace;
      tex.anisotropy = 8;
      face.material.map = tex;
      face.material.color.set('#ffffff');
      face.material.needsUpdate = true;
    });
    return g;
  });

  /* Per-block character, so nothing moves in lockstep */
  const wild = Array.from({ length: N }, (_, i) => {
    const h = (n) => { const v = Math.sin(i * 12.9898 + n * 78.233) * 43758.5453; return v - Math.floor(v); };
    return { delay: h(1), x: h(2) - 0.5, y: h(3) - 0.5, z: h(4), spin: (h(5) - 0.5) * 7, ph: h(6) * 6.28 };
  });
  Object.assign(wild[0], { delay: 0.3, x: 0, y: 0, z: 0, spin: 0 }); // the big back plate glides, never tumbles
  const press = new Float32Array(N);
  const typed = new Float32Array(N);
  let sets = [], portrait = null, W = 1, H = 1;
  const grounds = GROUND.map((c) => c && new THREE.Color(c));
  const projectGrounds = PROJECT_GROUND.map((c) => new THREE.Color(c));

  function resize() {
    W = canvas.clientWidth; H = canvas.clientHeight;
    if (!W || !H) return;
    renderer.setPixelRatio(dpr);
    renderer.setSize(W, H, false);
    camera.aspect = W / H;
    const p = W / H < 0.95;
    if (p !== portrait) {
      portrait = p;
      sets = [keyboard(p), wireframe(), code(), containers(), braces(), activity(), enterKey()].map((set) => set.map((b) => ({
        side: 0, r: [0, 0, 0], ...b, t: b.t || 0, col: new THREE.Color(b.c), g: b.g ? LEGENDS.indexOf(b.g) : -1,
      })));
    }
  }

  const pointer = { x: 0, y: 0, sx: 0, sy: 0, active: false };
  const state = { t: 0, p: 0, ct: 0, cp: 0 };
  const ray = new THREE.Raycaster(), plane = new THREE.Plane(new THREE.Vector3(0, 1, 0), -0.7), hit = new THREE.Vector3(), ndc = new THREE.Vector2();
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), pos = new THREE.Vector3(), one = new THREE.Vector3(1, 1, 1), col = new THREE.Color();
  const eye = new THREE.Vector3(), aim = new THREE.Vector3(), eyeB = new THREE.Vector3(), aimB = new THREE.Vector3();
  const k = 2 * Math.tan((32 * Math.PI) / 360);

  const stand = (i, eyeOut, aimOut) => {
    const s = SHOTS[i];
    const d = Math.max((portrait ? s.pw : s.w) / (k * camera.aspect), (portrait ? s.ph : s.h) / k);
    aimOut.fromArray(s.at);
    if (portrait && i === GRAPH) aimOut.y = 11.5;
    eyeOut.fromArray(s.dir).normalize().multiplyScalar(d).add(aimOut);
  };

  function frame(time, dt) {
    const ease = still ? 1 : 1 - Math.exp(-dt * 8);
    state.ct = lerp(state.ct, state.t, ease);
    state.cp = lerp(state.cp, state.p, ease);
    pointer.sx = lerp(pointer.sx, pointer.x, ease * 0.5);
    pointer.sy = lerp(pointer.sy, pointer.y, ease * 0.5);
    const clock = still ? 0 : time;
    const [a, b, f] = track(CUES, state.ct);
    const A = sets[a], B = sets[b], n = screens.length;

    // Projects: shut at the halfway points between them, so `{}` closes and reopens
    const cp = clamp(state.cp, 0, n - 1), cur = Math.round(cp), off = cp - cur;
    const open = 1 - smoothstep(Math.abs(off), 0.24, 0.47);
    const stage = (id) => (a === id ? 1 - f : 0) + (b === id ? f : 0);
    const work = a === b ? (a === WORK ? 1 : 0) : stage(WORK);

    // Ground colour
    const gi = Math.floor(cp), pg = col.copy(projectGrounds[gi]).lerp(projectGrounds[Math.min(n - 1, gi + 1)], smoothstep(cp - gi, 0.3, 0.7));
    const ga = a === WORK ? pg : grounds[a], gb = b === WORK ? pg : grounds[b];
    scene.background.copy(ga).lerp(gb, smoothstep(f, 0.1, 0.9));

    // Camera
    const cf = smoothstep(f, 0, 1);
    stand(a, eye, aim); stand(b, eyeB, aimB);
    eye.lerp(eyeB, cf); aim.lerp(aimB, cf);
    if (!still) {
      eye.x += pointer.sx * 0.9 + Math.sin(clock * 0.3) * 0.12;
      eye.y -= pointer.sy * 0.7;
    }
    camera.position.copy(eye);
    camera.lookAt(aim);
    const side = lerp(SHOTS[a].side, SHOTS[b].side, cf);
    camera.setViewOffset(W, H, portrait ? 0 : -side * 0.18 * W, portrait ? side * (b === ENTER ? lerp(0.2, -0.14, cf) : 0.2) * H : -0.012 * H * stageOr(a, b, f, KEYS), W, H);
    camera.updateMatrixWorld();

    // Pointer on the keys
    const flat = stageOr(a, b, f, KEYS) + stageOr(a, b, f, ENTER);
    floor.visible = flat > 0.02;
    floor.material.opacity = 0.34 * flat;
    let touch = false;
    if (pointer.active && flat > 0.6 && !still) {
      ray.setFromCamera(ndc.set(pointer.x, -pointer.y), camera);
      touch = !!ray.ray.intersectPlane(plane, hit);
    }

    // A slow hand types the name while nobody else is
    const beat = clock * 2.4;
    const spin = clock * 0.16 + state.ct * 2;
    const cs = Math.cos(spin), sn = Math.sin(spin);

    const place = (id, s, out) => {
      out.set(s.p[0], s.p[1], s.p[2]);
      if (id === SHIP && !s.still) out.set(s.p[0] * cs + s.p[2] * sn, s.p[1], s.p[2] * cs - s.p[0] * sn);
      if (id === WORK) {
        if (s.side) out.x += s.side * (0.95 + open * 4.35);
        else if (!still) out.y += Math.sin(clock * 0.4 + s.p[0]) * 0.35;
      }
      return out;
    };
    const turn = (id, s) => (id === SHIP && !s.still ? spin : s.r[1]);

    for (let i = 0; i < N; i++) {
      const sa = A[i], sb = B[i], w = wild[i];
      const v = a === b ? 0 : smoothstep((f - w.delay * 0.42) / 0.58, 0, 1);
      place(a, sa, pos);
      if (v > 0) pos.lerp(place(b, sb, eyeB), v);
      const air = Math.sin(v * Math.PI);
      pos.x += air * w.x * 7; pos.y += air * w.y * 6; pos.z += air * (w.z * 5 - 1);

      // Key travel
      let down = 0;
      const isKey = (sa.t && v < 0.5) || (sb.t && v > 0.5);
      if (isKey && !still) {
        if (touch) down = Math.exp(-((pos.x - hit.x) ** 2 + (pos.z - hit.z) ** 2) * 0.75);
        const name = sa.g >= 44 && sa.g <= 50 && a === KEYS ? i - 0 : -1;
        if (name >= 0 && !touch) { const turnOf = (beat - (sa.p[0] + 8) * 0.55 - sa.p[2]) % 14; down = Math.max(down, turnOf > 0 && turnOf < 1 ? Math.sin(turnOf * Math.PI) : 0); }
      }
      typed[i] = Math.max(0, typed[i] - dt * 4.5);
      press[i] = lerp(press[i], Math.max(down, Math.min(1, typed[i] * 1.6)), still ? 1 : 1 - Math.exp(-dt * 20));
      if (isKey) pos.y -= press[i] * 0.34;

      e.set(lerp(sa.r[0], sb.r[0], v) + air * w.spin * 0.5, lerp(turn(a, sa), turn(b, sb), v) + air * w.spin * 0.6, air * w.spin * 0.4);
      blocks.setMatrixAt(i, m.compose(pos, q.setFromEuler(e), one));
      aSize.setXYZ(i, lerp(sa.s[0], sb.s[0], v), lerp(sa.s[1], sb.s[1], v), lerp(sa.s[2], sb.s[2], v));
      const leg = v < 0.5 ? sa : sb;
      aLook.setXYZ(i, lerp(sa.t, sb.t, v), Math.max(0, leg.g), leg.g < 0 ? 0 : clamp(Math.abs(v - 0.5) * 6 - 2, 0, 1));
      blocks.setColorAt(i, eyeColor.copy(sa.col).lerp(sb.col, v));
    }
    blocks.instanceMatrix.needsUpdate = blocks.instanceColor.needsUpdate = aSize.needsUpdate = aLook.needsUpdate = true;

    screens.forEach((g, i) => {
      const s = i === cur ? open * smoothstep(work, 0.55, 1) : 0;
      g.visible = s > 0.004;
      if (!g.visible) return;
      g.scale.set(s, lerp(0.7, 1, s), 1);
      g.rotation.set(still ? 0 : pointer.sy * 0.06, (portrait ? 0 : -0.16) + off * 0.9 + (still ? 0 : pointer.sx * 0.1), 0);
    });
    renderer.render(scene, camera);
  }
  const eyeColor = new THREE.Color();

  /* Loop, with automatic quality: drop resolution before dropping frames */
  let raf = 0, last = 0, slow = 0, seen = 0;
  const tick = (ms) => {
    raf = requestAnimationFrame(tick);
    const dt = Math.min(0.1, (ms - last) / 1000 || 0.016);
    last = ms;
    if (!sets.length) return;
    if (still && seen > 90) return;
    frame(ms / 1000, dt);
    if (++seen > 60) {
      slow = dt > 0.026 ? slow + 1 : Math.max(0, slow - 1);
      if (slow > 40 && dpr > 0.8) { dpr = Math.max(0.8, dpr * 0.8); slow = 0; resize(); }
    }
  };
  const start = () => { if (!raf) { last = performance.now(); raf = requestAnimationFrame(tick); } };
  const stop = () => { cancelAnimationFrame(raf); raf = 0; };
  const onVis = () => (document.hidden ? stop() : start());
  const onMove = (ev) => {
    if (still || ev.pointerType === 'touch') return;
    pointer.active = true;
    pointer.x = (ev.clientX / window.innerWidth) * 2 - 1;
    pointer.y = (ev.clientY / window.innerHeight) * 2 - 1;
  };
  // Click or tap: the key goes down and its neighbours feel it
  const onDown = (ev) => {
    const set = state.ct < 0.3 ? sets[KEYS] : state.ct > 4.8 ? sets[ENTER] : null;
    if (!set || still) return;
    ray.setFromCamera(ndc.set((ev.clientX / window.innerWidth) * 2 - 1, 1 - (ev.clientY / window.innerHeight) * 2), camera);
    if (!ray.ray.intersectPlane(plane, hit)) return;
    set.forEach((s, i) => { if (s.t) typed[i] = Math.max(typed[i], 1.4 * Math.exp(-((s.p[0] - hit.x) ** 2 + (s.p[2] - hit.z) ** 2) * 0.9)); });
  };
  const onLeave = () => { pointer.active = false; };
  // Type on your own keyboard and the one on screen answers
  const onKey = (ev) => {
    const set = state.ct < 0.5 ? sets[KEYS] : state.ct > 4.7 ? sets[ENTER] : null;
    if (!set || still) return;
    const want = ev.key.length === 1 ? ev.key.toUpperCase() : ev.key;
    const alias = { Escape: 'esc', Tab: 'tab', Shift: 'shift', Control: 'ctrl', Alt: 'alt', Backspace: 'del' }[want] || want;
    let idx = set.flatMap((b, i) => (b.g >= 0 && LEGENDS[b.g] === alias ? [i] : []));
    if (!idx.length) idx = [2 + ((ev.key.charCodeAt(0) * 31) % 90)];
    idx.forEach((i) => { typed[i] = 1; });
  };
  const ro = new ResizeObserver(() => { seen = 0; resize(); });
  ro.observe(canvas);
  document.addEventListener('visibilitychange', onVis);
  document.addEventListener('pointerleave', onLeave);
  window.addEventListener('pointermove', onMove, { passive: true });
  window.addEventListener('pointerdown', onDown, { passive: true });
  window.addEventListener('keydown', onKey);
  resize();
  start();

  return {
    scrollTo(t, p, jump) {
      state.t = t; state.p = p; if (still) seen = 0;
      if (jump) { state.ct = t; state.cp = p; }
    },
    enter() { typed[1] = 1.6; },
    dispose() {
      stop(); ro.disconnect();
      document.removeEventListener('visibilitychange', onVis);
      document.removeEventListener('pointerleave', onLeave);
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerdown', onDown);
      window.removeEventListener('keydown', onKey);
      scene.traverse((o) => {
        o.geometry?.dispose();
        for (const x of [o.material].flat()) { x?.map?.dispose(); x?.dispose(); }
      });
      blocks.dispose(); depth.dispose(); atlas.dispose(); env.dispose(); pmrem.dispose(); renderer.dispose();
    },
  };
}

const stageOr = (a, b, f, id) => (a === b ? (a === id ? 1 : 0) : (a === id ? 1 - f : 0) + (b === id ? f : 0));

/* Every legend drawn once into an 8 x 8 sheet */
function legendAtlas(renderer) {
  const u = 256, c = document.createElement('canvas');
  c.width = c.height = u * 8;
  const x = c.getContext('2d');
  x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillStyle = '#fff';
  LEGENDS.forEach((s, i) => {
    const name = i >= 44 && i <= 50;
    let size = name ? 190 : s.length > 2 ? 78 : 104;
    const font = () => { x.font = name ? `850 ${size}px 'Anybody Variable', sans-serif` : `600 ${size}px 'Geist Mono Variable', monospace`; };
    font();
    while (x.measureText(s).width > u * 0.72) { size -= 4; font(); }
    const b = x.measureText(s);
    x.fillText(s, (i % 8 + 0.5) * u, (Math.floor(i / 8) + 0.5) * u + (name ? (b.actualBoundingBoxAscent - b.actualBoundingBoxDescent) / 2 : 6));
  });
  const t = new THREE.CanvasTexture(c);
  t.flipY = false;
  t.anisotropy = renderer.capabilities.getMaxAnisotropy();
  return t;
}
