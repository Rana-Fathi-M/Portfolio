import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import glyphs from './glyphs.json';

/* Tileable water normals: a sum of whole-number waves always wraps cleanly. */
export function waterNormals(size = 256) {
  let seed = 7;
  const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  const waves = Array.from({ length: 34 }, () => {
    const k = 1 + Math.floor(rnd() ** 1.6 * 15);
    const a = rnd() * Math.PI * 2;
    return [Math.round(Math.cos(a) * k), Math.round(Math.sin(a) * k), rnd() * 6.28, 1 / (k + 1.5)];
  });
  const data = new Uint8Array(size * size * 4);
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      let dx = 0, dy = 0;
      for (const [kx, ky, ph, amp] of waves) {
        const c = Math.cos(((kx * x + ky * y) / size) * Math.PI * 2 + ph) * amp;
        dx += kx * c; dy += ky * c;
      }
      const i = (y * size + x) * 4;
      data[i] = Math.max(0, Math.min(255, 127.5 + dx * 24));
      data[i + 1] = Math.max(0, Math.min(255, 127.5 + dy * 24));
      data[i + 2] = data[i + 3] = 255;
    }
  }
  const t = new THREE.DataTexture(data, size, size);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.minFilter = THREE.LinearMipmapLinearFilter;
  t.magFilter = THREE.LinearFilter;
  t.generateMipmaps = true;
  t.anisotropy = 8;
  t.needsUpdate = true;
  return t;
}

export function letter(char) {
  const { w, d } = glyphs[char];
  const p = new THREE.ShapePath();
  for (const [op, ...a] of d) {
    if (op === 'M') p.moveTo(...a);
    else if (op === 'L') p.lineTo(...a);
    else if (op === 'Q') p.quadraticCurveTo(...a);
    else if (op === 'C') p.bezierCurveTo(...a);
  }
  // In this font outer contours run counter-clockwise, counters the other way.
  const outer = [], holes = [];
  for (const s of p.subPaths) (THREE.ShapeUtils.isClockWise(s.getPoints()) ? holes : outer).push(s);
  const shapes = outer.map((s) => {
    const shape = new THREE.Shape(s.getPoints(10));
    shape.holes = holes.map((h) => new THREE.Path(h.getPoints(10)));
    return shape;
  });
  const g = new THREE.ExtrudeGeometry(shapes, { depth: 0.2, bevelEnabled: true, bevelSize: 0.008, bevelThickness: 0.012, bevelSegments: 2, curveSegments: 10 });
  g.translate(-w / 2, 0, -0.1);
  return { geometry: g, width: w };
}

/* ---------- The lighthouse: square, octagon, cylinder, flame ---------- */

export const LAMP_Y = 29.2;

const at = (g, x, y, z, ry = 0) => {
  const n = g.index ? g.toNonIndexed() : g;
  if (ry) n.rotateY(ry);
  n.translate(x, y, z);
  n.deleteAttribute('uv');
  return n;
};
const box = (w, h, d, x, y, z, ry) => at(new THREE.BoxGeometry(w, h, d), x, y, z, ry);
const prism = (rt, rb, h, seg, y, ry = 0) => at(new THREE.CylinderGeometry(rt, rb, h, seg), 0, y + h / 2, 0, ry);

function archWindow(w, h, x, y, z, ry) {
  const s = new THREE.Shape();
  s.moveTo(-w / 2, 0); s.lineTo(w / 2, 0); s.lineTo(w / 2, h);
  s.absarc(0, h, w / 2, 0, Math.PI, false); s.lineTo(-w / 2, 0);
  const g = new THREE.ExtrudeGeometry(s, { depth: 0.16, bevelEnabled: false, curveSegments: 8 });
  g.translate(x, y, z);
  g.rotateY(ry);
  g.deleteAttribute('uv');
  return g.index ? g.toNonIndexed() : g;
}

export function lighthouseGeometry() {
  const R2 = Math.SQRT2;
  const stone = [
    box(12.5, 1.2, 12.5, 0, 2.2, 0),
    box(10.6, 0.8, 10.6, 0, 3.2, 0),
    prism(3.3 * R2, 4.2 * R2, 12, 4, 3.6, Math.PI / 4),
    box(7.9, 0.55, 7.9, 0, 15.8, 0),
    box(7.3, 0.7, 7.3, 0, 16.4, 0),
    prism(2.2, 2.75, 6.6, 8, 16.7, Math.PI / 8),
    prism(2.95, 2.6, 0.7, 8, 23.3, Math.PI / 8),
    prism(1.55, 1.75, 3.4, 20, 24),
    prism(2.35, 1.9, 0.5, 20, 27.4),
    prism(1.75, 1.75, 0.35, 20, 30.6),
    prism(0.25, 1.65, 1.5, 20, 30.95),
    prism(0.05, 0.12, 1.9, 6, 32.4),
  ];
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    stone.push(box(1.1, 1.7, 1.1, sx * 3.35, 17.2, sz * 3.35), at(new THREE.ConeGeometry(0.75, 1, 4), sx * 3.35, 18.5, sz * 3.35, 0));
  }
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    stone.push(box(0.24, 2.8, 0.24, Math.cos(a) * 1.45, 29.2, Math.sin(a) * 1.45));
  }
  for (let i = 0; i < 28; i++) {
    const a = (i / 28) * Math.PI * 2;
    stone.push(box(0.09, 0.8, 0.09, Math.cos(a) * 2.2, 28.2, Math.sin(a) * 2.2));
  }
  const glow = [];
  for (let s = 0; s < 4; s++) {
    const ry = (s * Math.PI) / 2;
    for (let row = 0; row < 3; row++) {
      const y = 6.4 + row * 3;
      const face = 4.2 - ((y - 3.6) / 12) * 0.9;
      for (const x of row === 0 ? [-2.1, 2.1] : [-1.9, 0, 1.9]) glow.push(archWindow(0.7, 1.05, x, y, face - 0.16, ry));
    }
    glow.push(archWindow(1.7, 2.1, 0, 3.6, 4.12, ry));
  }
  for (let s = 0; s < 8; s++) glow.push(archWindow(0.55, 1.2, 0, 18.6 + (s % 2) * 1.6, 2.42 - (s % 2) * 0.13, (s * Math.PI) / 4));
  return { stone: mergeGeometries(stone), glow: mergeGeometries(glow) };
}

export function island() {
  const g = new THREE.IcosahedronGeometry(1, 9);
  const p = g.attributes.position;
  const v = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i);
    const n = Math.sin(v.x * 7 + 1) * Math.cos(v.z * 6) * 0.09 + Math.sin(v.x * 17 + v.z * 13) * 0.05 + Math.sin(v.z * 29 - v.x * 23) * 0.025;
    const s = 1 + n;
    p.setXYZ(i, v.x * 13.5 * s, Math.min(v.y * 4.6 * s, 2 + n * 3) - 0.3, v.z * 12.5 * s);
  }
  g.computeVertexNormals();
  return g;
}
