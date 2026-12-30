import * as THREE from 'three';
import { Reflector } from 'three/examples/jsm/objects/Reflector.js';
import { skyMat, seaShader } from './shaders.js';
import { LAMP_Y, island, letter, lighthouseGeometry, waterNormals } from './parts.js';

const { clamp, lerp, smoothstep, smootherstep } = THREE.MathUtils;
const TAU = Math.PI * 2;
const START = 0.9; // camera angle at the first project
const SLAB_R = 44;

/* The whole page is one evening: 0 golden hour, 1 dusk, 2 night, 3 first light, 4 sunrise. */
const HOURS = [
  { top: '#1f5a70', mid: '#e58a6b', low: '#ffc58f', sun: '#ffd9a0', deep: '#0d4450', hemi: '#ffd8bd', ground: '#4a4a5a', hemiI: 1.9, dirI: 2.6, stars: 0, disc: 1, elev: 0.085 },
  { top: '#123247', mid: '#7a3550', low: '#e2705c', sun: '#ff9d70', deep: '#0a2f3c', hemi: '#c99aa0', ground: '#23303f', hemiI: 1.5, dirI: 1.2, stars: 0.25, disc: 0, elev: -0.03 },
  { top: '#04121b', mid: '#0a2a36', low: '#1b5560', sun: '#2b6a70', deep: '#03161d', hemi: '#6fa3ad', ground: '#0b1c24', hemiI: 1.1, dirI: 0.5, stars: 1, disc: 0, elev: -0.1 },
  { top: '#0f3448', mid: '#7d4358', low: '#ee9c7c', sun: '#ffb088', deep: '#0c3a46', hemi: '#d9b0a8', ground: '#2c3d48', hemiI: 1.6, dirI: 1.2, stars: 0.35, disc: 0, elev: -0.02 },
  { top: '#8cc7cf', mid: '#ffd3bf', low: '#fff0d6', sun: '#ffe3b0', deep: '#2f8d92', hemi: '#fff1e2', ground: '#7d8f92', hemiI: 2.3, dirI: 2.4, stars: 0, disc: 1, elev: 0.1 },
].map((h) => {
  for (const k of ['top', 'mid', 'low', 'sun', 'deep', 'hemi', 'ground']) h[k] = new THREE.Color(h[k]);
  return h;
});

/* Camera keyframes by scroll position; sections start on whole numbers. */
const KEYS = [
  { t: 0, rad: 110, y: 6.5, look: 5, side: 0 },
  { t: 1, rad: 58, y: 9, look: 14, side: 1 },
  { t: 1.45, rad: 50, y: 13, look: 14.5, side: 1 },
  { t: 1.8, rad: 44, y: 24, look: 22, side: 1 },
  { t: 2.02, rad: 0, y: 6, look: 8.2, side: 0.86 }, // rad 0: distance fitted to the screens
  { t: 2.95, rad: 0, y: 6, look: 8.2, side: 0.86 },
  { t: 3.16, rad: 88, y: 26, look: 66, side: 0 },
  { t: 4, rad: 88, y: 26, look: 68, side: 0 },
  { t: 4.4, rad: 92, y: 24, look: 62, side: 0 },
  { t: 5, rad: 118, y: 7, look: 17, side: 1 },
];
const HOUR_AT = [[0, 0], [0.9, 0.55], [1.5, 1.1], [1.9, 2], [3.45, 2], [4, 2.55], [4.5, 3], [5, 4]];

const track = (list, t) => {
  let i = 0;
  while (i < list.length - 2 && t > list[i + 1][0]) i++;
  const [a, va] = list[i], [b, vb] = list[i + 1];
  return lerp(va, vb, clamp((t - a) / (b - a), 0, 1));
};

export function createWorld(canvas, shots, { still = false } = {}) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  const small = Math.min(window.innerWidth, window.innerHeight) < 600;
  let dpr = Math.min(window.devicePixelRatio || 1, small ? 1.6 : 1.75);
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(35, 1, 0.5, 1600);
  scene.fog = new THREE.Fog(0xffffff, 120, 620);

  const U = {
    uTop: { value: new THREE.Color() }, uMid: { value: new THREE.Color() }, uLow: { value: new THREE.Color() },
    uSun: { value: new THREE.Color() }, uSunDir: { value: new THREE.Vector3() },
    uStars: { value: 0 }, uDisc: { value: 1 }, uTime: { value: 0 },
  };

  const dome = new THREE.Mesh(new THREE.SphereGeometry(900, 48, 32), new THREE.ShaderMaterial({ ...skyMat, uniforms: U, side: THREE.BackSide, depthWrite: false, fog: false }));
  dome.frustumCulled = false;
  dome.renderOrder = -1;
  scene.add(dome);

  const sea = new Reflector(new THREE.CircleGeometry(1100, 64), { textureWidth: 512, textureHeight: 512, clipBias: 0.002, multisample: 0, shader: seaShader({}) });
  Object.assign(sea.material.uniforms, U); // shared by reference, so the sea follows the sky
  sea.material.uniforms.tNormal.value = waterNormals();
  sea.material.uniforms.uDeep.value = new THREE.Color();
  sea.rotation.x = -Math.PI / 2;
  scene.add(sea);

  const hemi = new THREE.HemisphereLight(0xffffff, 0x444444, 1);
  const sun = new THREE.DirectionalLight(0xffffff, 1);
  const fill = new THREE.DirectionalLight(0xffffff, 0.8);
  const lamp = new THREE.PointLight('#ffd08a', 0, 90, 1.2);
  lamp.position.set(0, LAMP_Y, 0);
  scene.add(hemi, sun, sun.target, fill, fill.target, lamp);

  /* Lighthouse: solid below the build line, blueprint above it. */
  const B = { uBuild: { value: 40 } };
  const buildable = (mat, brick) => {
    mat.onBeforeCompile = (s) => {
      s.uniforms.uBuild = B.uBuild;
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vP; varying vec3 vN2;')
        .replace('#include <begin_vertex>', '#include <begin_vertex>\nvP = position; vN2 = normal;');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
        varying vec3 vP; varying vec3 vN2; uniform float uBuild;
        float h3(vec3 p){ return fract(sin(dot(p, vec3(12.98,78.23,37.71))) * 43758.54); }`)
        .replace('#include <color_fragment>', `#include <color_fragment>
        float row = floor(vP.y / .62); float along = abs(vN2.x) > abs(vN2.z) ? vP.z : vP.x;
        float u = along / 1.3 + mod(row, 2.) * .5; vec3 cell = vec3(floor(u), row, floor(vN2.x * 2. + vN2.z * 5.));
        float edge = uBuild - (row * .62 + h3(cell) * 3.2);
        if (edge < 0.) discard;
        ${brick ? `float m = min(abs(fract(u) - .5), 9.); float mo = smoothstep(.47, .5, m) + smoothstep(.44, .5, abs(fract(vP.y / .62) - .5));
        diffuseColor.rgb *= 1. - .16 * clamp(mo, 0., 1.) - .12 * h3(cell);` : ''}
        diffuseColor.rgb += vec3(1., .55, .3) * smoothstep(1.1, 0., edge) * step(uBuild, 38.);`);
    };
    return mat;
  };
  const tower = new THREE.Group();
  const geo = lighthouseGeometry();
  const stoneMat = buildable(new THREE.MeshStandardMaterial({ color: '#f3ddc4', roughness: 0.9, flatShading: true, side: THREE.DoubleSide }), true);
  const windowMat = buildable(new THREE.MeshStandardMaterial({ color: '#3b2333', roughness: 0.5, emissive: '#ffb45e', emissiveIntensity: 0 }), false);
  tower.add(new THREE.Mesh(geo.stone, stoneMat), new THREE.Mesh(geo.glow, windowMat));
  const lineMat = new THREE.ShaderMaterial({
    uniforms: { ...B, uInk: { value: new THREE.Color('#fff1dc') } }, transparent: true, depthWrite: false,
    vertexShader: 'varying float y; void main(){ y = position.y; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.); }',
    fragmentShader: 'varying float y; uniform float uBuild; uniform vec3 uInk; void main(){ float a = smoothstep(-1., 2.5, y - uBuild + 2.); if (a < .01) discard; gl_FragColor = vec4(uInk, a * .8); }',
  });
  const lines = new THREE.LineSegments(mergeEdges([geo.stone, geo.glow]), lineMat);
  tower.add(lines);
  const rock = new THREE.Mesh(island(), new THREE.MeshStandardMaterial({ color: '#8a5f5c', roughness: 1, flatShading: true }));
  scene.add(tower, rock);

  /* Lamp, halo and beam */
  const flame = new THREE.Mesh(new THREE.SphereGeometry(0.85, 20, 14), new THREE.MeshBasicMaterial({ color: '#fff0cf', fog: false, transparent: true }));
  flame.position.y = LAMP_Y;
  const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTexture(), color: '#ffcf8f', blending: THREE.AdditiveBlending, depthWrite: false, fog: false, transparent: true }));
  halo.position.y = LAMP_Y;
  const beamGeo = new THREE.CylinderGeometry(10, 0.5, 150, 40, 1, true).translate(0, 75, 0).rotateX(Math.PI / 2);
  const beamMat = new THREE.ShaderMaterial({
    uniforms: { uOn: { value: 0 } }, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending,
    vertexShader: 'varying float d; varying vec3 n, v; void main(){ d = position.z / 150.; n = normalize(normalMatrix * normal); vec4 p = modelViewMatrix * vec4(position,1.); v = normalize(-p.xyz); gl_Position = projectionMatrix * p; }',
    fragmentShader: `varying float d; varying vec3 n, v; uniform float uOn; void main(){ float a = pow(1. - d, 1.7) * pow(abs(dot(normalize(n), v)), 1.6); gl_FragColor = vec4(vec3(1., .8, .52) * a * uOn * .5, 1.);
      #include <colorspace_fragment>
    }`,
  });
  const beam = new THREE.Group();
  beam.position.y = LAMP_Y;
  const b1 = new THREE.Mesh(beamGeo, beamMat), b2 = new THREE.Mesh(beamGeo, beamMat);
  b1.rotation.x = 0.03; b2.rotation.y = Math.PI; b2.rotation.x = 0.03;
  beam.add(b1, b2);
  scene.add(flame, halo, beam);

  /* The name, standing in the water */
  const nameGroup = new THREE.Group();
  const faceMat = new THREE.MeshStandardMaterial({ color: '#d11a55', roughness: 0.42, emissive: '#7a0f35', emissiveIntensity: 0.5 });
  const sideMat = new THREE.MeshStandardMaterial({ color: '#7d1038', roughness: 0.6 });
  const letters = ['RANA', 'FATHI'].flatMap((word, wi) => [...word].map((c, i) => {
    const { geometry, width } = letter(c);
    const mesh = new THREE.Mesh(geometry, [faceMat, sideMat]);
    nameGroup.add(mesh);
    return { mesh, width, wi, i, lift: 0, seed: wi * 4 + i };
  }));
  scene.add(nameGroup);

  /* The work: each project is a screen that rises out of the sea */
  const loader = new THREE.TextureLoader();
  const frameGeo = new THREE.BoxGeometry(16.6, 10.6, 0.6), faceGeo = new THREE.PlaneGeometry(16, 10);
  const frameMat = new THREE.MeshStandardMaterial({ color: '#241420', roughness: 0.4 });
  const slabs = shots.map((src, i) => {
    const g = new THREE.Group();
    const face = new THREE.Mesh(faceGeo, new THREE.MeshBasicMaterial({ color: '#21323a', fog: false }));
    face.position.z = 0.32;
    g.add(new THREE.Mesh(frameGeo, frameMat), face);
    const a = START + (i * TAU) / shots.length;
    g.position.set(Math.sin(a) * SLAB_R, -9, Math.cos(a) * SLAB_R);
    g.rotation.y = a;
    g.visible = false;
    scene.add(g);
    loader.load(src, (tex) => {
      tex.colorSpace = THREE.SRGBColorSpace;
      tex.anisotropy = 8;
      face.material.map = tex;
      face.material.color.set('#ffffff');
      face.material.needsUpdate = true;
    });
    return { g, a };
  });

  let W = 1, H = 1, portrait = false, workDist = 26, heroRad = 110;
  function resize() {
    W = canvas.clientWidth; H = canvas.clientHeight;
    if (!W || !H) return;
    renderer.setPixelRatio(dpr);
    renderer.setSize(W, H, false);
    const aspect = W / H;
    portrait = aspect < 0.95;
    camera.aspect = aspect;
    camera.fov = portrait ? 48 : 35;
    const k = 2 * Math.tan((camera.fov * Math.PI) / 360);
    workDist = portrait ? 18.4 / (k * aspect) : Math.max(24, 30.5 / (k * aspect));
    heroRad = 110;
    const rt = sea.getRenderTarget();
    const q = Math.min(1, (small ? 640 : 1024) / Math.max(W, H));
    rt.setSize(Math.round(W * q), Math.round(H * q));

    // Fit the name: one line either side of the tower, or two stacked rows.
    const z = 66, view = (heroRad - z) * k * aspect;
    const gap = 0.045, rows = [0, 1].map((wi) => letters.filter((l) => l.wi === wi));
    const span = (r) => r.reduce((s, l) => s + l.width, 0) + gap * (r.length - 1);
    const mid = portrait ? 0 : 0.62;
    const s = portrait ? (view * 0.88) / Math.max(...rows.map(span)) : (view * 0.9) / (span(rows[0]) + span(rows[1]) + mid);
    const total = span(rows[0]) + span(rows[1]) + mid;
    rows.forEach((r, wi) => {
      const rs = portrait ? (view * 0.88) / span(r) : s;
      let x = portrait ? -span(r) / 2 : wi === 0 ? -total / 2 : total / 2 - span(r);
      for (const l of r) {
        l.x = (x + l.width / 2) * rs; l.s = rs;
        l.y = portrait && wi === 0 ? ((view * 0.88) / span(rows[1])) * 0.72 : 0;
        l.z = z;
        x += l.width + gap;
      }
    });
  }

  const pointer = { x: 0, y: 0, sx: 0, sy: 0 };
  const state = { t: 0, p: 0, ct: 0, cp: 0 };
  const look = new THREE.Vector3();
  const mix = (a, b, f, out) => out.copy(a).lerp(b, f);

  function frame(time, dt) {
    const ease = still ? 1 : 1 - Math.exp(-dt * 7);
    state.ct = lerp(state.ct, state.t, ease);
    state.cp = lerp(state.cp, state.p, ease);
    pointer.sx = lerp(pointer.sx, pointer.x, ease * 0.5);
    pointer.sy = lerp(pointer.sy, pointer.y, ease * 0.5);
    const t = state.ct, clock = still ? 8 : time;

    // Time of day
    const hour = track(HOUR_AT, t), hi = Math.min(3, Math.floor(hour)), hf = hour - hi;
    const A = HOURS[hi], Z = HOURS[hi + 1];
    mix(A.top, Z.top, hf, U.uTop.value); mix(A.mid, Z.mid, hf, U.uMid.value); mix(A.low, Z.low, hf, U.uLow.value);
    mix(A.sun, Z.sun, hf, U.uSun.value); mix(A.deep, Z.deep, hf, sea.material.uniforms.uDeep.value);
    mix(A.hemi, Z.hemi, hf, hemi.color); mix(A.ground, Z.ground, hf, hemi.groundColor);
    hemi.intensity = lerp(A.hemiI, Z.hemiI, hf);
    sun.color.copy(U.uSun.value); sun.intensity = lerp(A.dirI, Z.dirI, hf);
    U.uStars.value = lerp(A.stars, Z.stars, hf) * (1 - 0.75 * smoothstep(t, 3.1, 3.5)); // quiet behind text
    U.uDisc.value = lerp(A.disc, Z.disc, hf);
    U.uTime.value = clock;
    scene.fog.color.copy(U.uLow.value);
    const night = smoothstep(hour, 1.3, 2) * (1 - smoothstep(hour, 2.35, 2.9));

    // Camera
    const n = slabs.length;
    const pi = Math.floor(clamp(state.cp, 0, n - 1)), pf = clamp(state.cp, 0, n - 1) - pi;
    const held = pi + smootherstep(pf, 0.22, 0.78);
    let k = 0;
    while (k < KEYS.length - 2 && t > KEYS[k + 1].t) k++;
    const a = KEYS[k], b = KEYS[k + 1], f = smoothstep(t, a.t, b.t);
    const radius = (key) => (key.rad ? (key.t === 0 ? heroRad : key.rad * (portrait ? 1.12 : 1)) : SLAB_R + workDist);
    const ang = t < 2 ? smoothstep(t, 0.2, 2) * START : START + (held * TAU) / n + smoothstep(t, 3, 5) * 0.62;
    const rad = lerp(radius(a), radius(b), f), side = lerp(a.side, b.side, f);
    const idle = still ? 0 : Math.sin(clock * 0.25) * 0.006;
    const ca = ang + idle + pointer.sx * 0.035;
    camera.position.set(Math.sin(ca) * rad, lerp(a.y, b.y, f) - pointer.sy * 0.9, Math.cos(ca) * rad);
    const aim = (key) => key.look + (portrait && key.look > 60 ? 26 : 0);
    look.set(0, lerp(aim(a), aim(b), f), 0);
    camera.lookAt(look);
    const sx = portrait ? 0 : side * 0.19, sy = portrait ? side * 0.2 : 0;
    camera.setViewOffset(W, H, -sx * W, sy * H, W, H);
    camera.updateMatrixWorld();

    // Sun stays low in front of the viewer at sunset and at sunrise
    const sa = hour < 2 ? Math.PI + 0.16 : Math.PI + START + (TAU * (n - 1)) / n + 0.62 + 0.13;
    const el = lerp(A.elev, Z.elev, hf);
    U.uSunDir.value.set(Math.sin(sa) * Math.cos(el), Math.sin(el), Math.cos(sa) * Math.cos(el));
    sun.position.copy(U.uSunDir.value).multiplyScalar(100).setY(26);
    fill.position.set(Math.sin(ang - 0.7) * 60, 34, Math.cos(ang - 0.7) * 60);
    fill.color.copy(hemi.color); fill.intensity = lerp(1.5, 0.55, night);
    dome.position.copy(camera.position);
    sea.position.set(camera.position.x, 0, camera.position.z);

    // Tower: built, taken back to a drawing, then built again
    B.uBuild.value = t < 1.12 ? lerp(40, -2, smoothstep(t, 0.55, 1.08)) : lerp(-2, 40, clamp((t - 1.3) / 0.38, 0, 1));
    lines.visible = B.uBuild.value < 38;
    const lit = t < 1.7 ? 0 : smoothstep(t, 1.7, 1.86) * (1 - smoothstep(hour, 3.1, 4));
    windowMat.emissiveIntensity = lit * 2.2;
    lamp.intensity = lit * 260;
    flame.visible = t < 0.7 || lit > 0.01;
    flame.material.opacity = t < 0.7 ? 0.5 : lit;
    halo.material.opacity = lit; halo.scale.setScalar(18 + Math.sin(clock * 2.1) * 0.6);
    beamMat.uniforms.uOn.value = lit * (1 - smoothstep(hour, 2.1, 2.7)) * 0.75; beam.visible = lit > 0.01;
    beam.rotation.y = still ? ang + 0.9 : t < 2.98 && t > 2 ? ang + 0.95 + Math.sin(clock * 0.35) * 0.35 : ang + 0.95 + Math.sin(clock * 0.35) * 0.35;

    // Letters drift with the swell, lift toward the pointer, part as you sail in
    const go = smoothstep(t, 0.08, 0.85);
    nameGroup.visible = go < 0.999;
    for (const l of letters) {
      const near = still ? 0 : Math.exp(-(((l.x / (portrait ? 9 : 24)) - pointer.sx) ** 2) * 14) * (pointer.active ? 1 : 0);
      l.lift = lerp(l.lift, near, ease);
      const dir = l.x === 0 ? 0.3 : Math.sign(l.x), bob = still ? 0 : Math.sin(clock * 0.8 + l.seed * 0.9);
      l.mesh.scale.setScalar(l.s);
      l.mesh.position.set(l.x + dir * go * go * (16 + l.seed), l.y - l.s * 0.06 + bob * 0.09 + l.lift * 0.7 - go * go * (l.y + l.s * 1.1), l.z + go * 6);
      l.mesh.rotation.set(bob * 0.012 - go * 0.5, l.lift * -0.22 * dir + go * dir * -0.7, Math.sin(clock * 0.6 + l.seed) * 0.012 - go * dir * 0.35);
    }

    // Screens
    const inWork = smoothstep(t, 1.86, 2.02), dawn = smoothstep(t, 4.3, 4.9);
    slabs.forEach(({ g, a: sa2 }, i) => {
      // At sunrise the whole fleet turns to face you, leaving the form's side clear
      const clear = !portrait && Math.sin(sa2 - ang) * SLAB_R > -7 ? 1 : 0;
      const d = Math.abs(clamp(state.cp, 0, n - 1) - i);
      const up = Math.max((1 - smoothstep(d, 0.4, 0.92)) * inWork * (1 - smoothstep(t, 3.02, 3.3)), dawn * clear);
      g.visible = up > 0.001;
      g.position.y = lerp(-7.5, 5.7, up) + (still ? 0 : Math.sin(clock * 0.7 + i) * 0.1);
      const lean = (1 - up) * 0.5;
      g.rotation.set(-lean, dawn > 0 ? ang : sa2 + (portrait ? 0 : -0.2) + pointer.sx * 0.08, 0, 'YXZ');
    });
    renderer.render(scene, camera);
  }

  /* Loop, with automatic quality: drop resolution before dropping frames */
  let raf = 0, last = 0, slow = 0, seen = 0;
  const tick = (ms) => {
    raf = requestAnimationFrame(tick);
    const dt = Math.min(0.1, (ms - last) / 1000 || 0.016);
    last = ms;
    if (still && Math.abs(state.t - state.ct) + Math.abs(state.p - state.cp) < 1e-5 && seen > 90) return;
    frame(ms / 1000, dt);
    if (++seen > 60) {
      slow = dt > 0.026 ? slow + 1 : Math.max(0, slow - 1);
      if (slow > 40 && dpr > 0.8) { dpr = Math.max(0.8, dpr * 0.8); slow = 0; resize(); }
    }
  };
  const start = () => { if (!raf) { last = performance.now(); raf = requestAnimationFrame(tick); } };
  const stop = () => { cancelAnimationFrame(raf); raf = 0; };
  const onVis = () => (document.hidden ? stop() : start());
  const onMove = (e) => {
    if (still || e.pointerType === 'touch') return;
    pointer.active = true;
    pointer.x = (e.clientX / window.innerWidth) * 2 - 1;
    pointer.y = (e.clientY / window.innerHeight) * 2 - 1;
  };
  const ro = new ResizeObserver(() => { seen = 0; resize(); });
  ro.observe(canvas);
  document.addEventListener('visibilitychange', onVis);
  window.addEventListener('pointermove', onMove, { passive: true });
  resize();
  start();

  return {
    scrollTo(t, p, jump) {
      state.t = t; state.p = p; if (still) seen = 0;
      if (jump) { state.ct = t; state.cp = p; }
    },
    dispose() {
      stop(); ro.disconnect();
      document.removeEventListener('visibilitychange', onVis);
      window.removeEventListener('pointermove', onMove);
      scene.traverse((o) => {
        o.geometry?.dispose();
        for (const m of [o.material].flat()) { m?.map?.dispose(); m?.dispose(); }
      });
      sea.dispose(); renderer.dispose();
    },
  };
}

function mergeEdges(geos) {
  const arrays = geos.map((g) => new THREE.EdgesGeometry(g, 15).attributes.position.array);
  const out = new Float32Array(arrays.reduce((s, a) => s + a.length, 0));
  let o = 0;
  for (const a of arrays) { out.set(a, o); o += a.length; }
  return new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(out, 3));
}

function glowTexture() {
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const x = c.getContext('2d'), g = x.createRadialGradient(64, 64, 0, 64, 64, 64);
  g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.12, 'rgba(255,255,255,.6)');
  g.addColorStop(0.4, 'rgba(255,255,255,.12)'); g.addColorStop(1, 'rgba(255,255,255,0)');
  x.fillStyle = g; x.fillRect(0, 0, 128, 128);
  return new THREE.CanvasTexture(c);
}
