/* One set of blocks plays every part on the page: keyboard, wireframe, code,
   containers, braces, activity graph, and the Enter key at the end.
   Each formation lists, per block: p position, s size, c colour,
   g legend (or null), t taper (1 = keycap), r rotation. */

export const N = 176;
export const INK = '#12131c';
const CREAM = '#f3eee4', ROSE = '#e01f5f', SUN = '#ffc83d', MINT = '#4fd6a8', SKY = '#74b8ff';
const TOKENS = [ROSE, SUN, MINT, SKY, CREAM];

let seed = 11;
const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);

export const LEGENDS = [
  '{', '}', '(', ')', '[', ']', '<', '>', '/', '=>', ';', ':', '=', '+', '&&', '||', '!', '?', '#', '$', '*', '@',
  'if', 'for', 'let', 'const', 'async', 'await', 'return', 'null', 'true', 'npm', 'git', 'tab', 'esc', 'fn', 'ctrl', 'alt', 'shift', 'del', '0', '1', '</>', '...',
  'R', 'A', 'N', 'F', 'T', 'H', 'I', 'Enter',
];
const CODE = LEGENDS.slice(0, 44);
const hidden = (y = -0.6) => ({ p: [(rnd() - 0.5) * 6, y, (rnd() - 0.5) * 2], s: [0.02, 0.02, 0.02], c: CREAM });
const fill = (list, y) => { while (list.length < N) list.push(hidden(y)); return list.slice(0, N); };

const key = (x, z, w, d, legend, c = CREAM, h = 0.72) => ({ p: [x, h / 2, z], s: [w - 0.1, h, d - 0.1], c, g: legend, t: 1 });
let ci = 0;
const codeKey = (x, z, w = 1, d = 1) => {
  const g = CODE[(ci++ * 7) % CODE.length];
  const c = { esc: MINT, '</>': SKY, git: SUN, npm: SKY, '=>': MINT }[g] || CREAM;
  return key(x, z, w, d, g, c);
};

/* The name takes the middle of the board; code keys run off every side. */
export function keyboard(portrait) {
  ci = 0;
  const out = [{ p: [0, -0.16, portrait ? 0 : -0.4], s: portrait ? [15, 0.3, 10.2] : [27, 0.3, 6.4], c: INK }];
  const line = (z, d, half, off = 0) => { for (let x = -half + off; x <= half; x++) out.push(codeKey(x, z, 1, d)); };
  const word = (w, z, u, x0) => [...w].forEach((ch, i) => out.push(key(x0 + (i + 0.5) * u, z, u, u, ch, ROSE, 1)));
  if (portrait) {
    [-4.3, -3.3].forEach((z, i) => line(z, 1, 6, i * 0.5));
    word('RANA', -1.75, 2.05, -4.1);
    word('FATHI', 0.13, 1.64, -4.1);
    for (const s of [-1, 1]) for (const [z, d] of [[-1.75, 2.05], [0.13, 1.64]]) for (let i = 0; i < 2; i++) out.push(codeKey(s * (4.65 + i), z, 1, d));
    [1.5, 2.5, 3.5].forEach((z, i) => line(z, 1, 6, (i % 2) * 0.5));
  } else {
    [-3, -2, -1].forEach((z, i) => line(z, 1, 12, [0, 0.5, 0.25][i]));
    word('RANA', 0.33, 1.64, -7.7);
    word('FATHI', 0.33, 1.64, -0.5);
    out.push(codeKey(-0.82, 0.33, 0.6, 1.64));
    for (const s of [-1, 1]) for (let i = 0; i < 4; i++) out.push(codeKey(s * (8.25 + i) + (s < 0 ? 0 : 0.02), 0.33, 1, 1.64));
    for (let i = 0; i < 9; i++) out.push(codeKey(-11.5 + i, 1.68));
    out.push(key(0.25, 1.68, 6.5, 1, null));
    out.push(key(4.65, 1.68, 2.3, 1, 'Enter', SUN));
    for (let i = 0; i < 6; i++) out.push(codeKey(6.3 + i, 1.68));
  }
  return fill(out, -0.3);
}

/* Design: a page drawn in one colour over a dot grid */
export function wireframe() {
  const paper = '#eef1ff', soft = '#9fb0ff', out = [];
  const b = (x, y, w, h, c = paper, z = 0.12) => out.push({ p: [x, y, z], s: [w, h, 0.1], c });
  out.push({ p: [0, 0, -0.25], s: [11.2, 7.6, 0.12], c: '#3a50f5' });
  b(-4.6, 3.2, 0.9, 0.34); for (let i = 0; i < 3; i++) b(1.6 + i * 1.05, 3.2, 0.8, 0.16, soft); b(4.75, 3.2, 1.1, 0.4, SUN);
  b(-3, 1.9, 4.1, 0.5); b(-3.45, 1.2, 3.2, 0.5); b(-3.2, 0.55, 3.7, 0.16, soft); b(-3.6, 0.26, 2.9, 0.16, soft);
  b(-4.4, -0.35, 1.3, 0.48, SUN); b(-2.9, -0.35, 1.3, 0.48, soft);
  b(2.75, 0.95, 5, 2.9, soft); b(2.75, 0.95, 1, 1, paper, 0.3); b(4.4, 1.85, 0.6, 0.6, SUN, 0.3);
  for (let i = 0; i < 3; i++) {
    const x = -3.52 + i * 3.52;
    b(x, -2.25, 3.2, 2.3, soft); b(x, -1.8, 2.8, 1.1, paper, 0.26); b(x - 0.45, -2.72, 1.9, 0.18, paper, 0.26); b(x - 0.75, -3.05, 1.3, 0.14, paper, 0.26);
  }
  for (let i = 0; out.length < N; i++) out.push({ p: [-6.6 + (i % 17) * 1.02, 5 - Math.floor(i / 17) * 1.19, -1], s: [0.09, 0.09, 0.05], c: '#8b9bff' });
  return out.slice(0, N);
}

/* Build: the same blocks as highlighted code in an editor */
export function code() {
  seed = 23;
  const out = [{ p: [0, 0, -0.3], s: [12.4, 8.4, 0.2], c: '#1f2233' }];
  [ROSE, SUN, MINT].forEach((c, i) => out.push({ p: [-5.7 + i * 0.36, 3.8, 0], s: [0.2, 0.2, 0.16], c }));
  const indent = [0, 0, 0, 1, 1, 2, 2, 3, 3, 2, 1, 1, 2, 2, 1, 0];
  indent.forEach((ind, row) => {
    const y = 3.2 - row * 0.45;
    out.push({ p: [-5.7, y, 0], s: [0.22, 0.14, 0.08], c: '#4a5070' });
    let x = -5.1 + ind * 0.65;
    const n = row === 2 || row === 15 ? 1 : 4 + Math.floor(rnd() * 6);
    for (let i = 0; i < n && x < 4.9; i++) {
      const w = 0.28 + rnd() * 1.05;
      out.push({ p: [x + w / 2, y, 0.05], s: [w, 0.25, 0.24], c: TOKENS[i === 0 ? 0 : Math.floor(rnd() * 5)] });
      x += w + 0.16;
    }
  });
  while (out.length < N) out.push({ p: [-5 + rnd() * 17, (rnd() - 0.5) * 13, -2.5 - rnd() * 4], s: [0.3 + rnd() * 0.9, 0.2, 0.16], c: '#343a55' });
  return out.slice(0, N);
}

/* Ship: containers, stacked and ready */
export function containers() {
  seed = 5;
  const out = [];
  for (let x = 0; x < 5; x++) for (let y = 0; y < 5; y++) for (let z = 0; z < 5; z++) {
    if (x > 0 && x < 4 && y > 0 && y < 4 && z > 0 && z < 4) continue;
    const r = rnd();
    out.push({ p: [(x - 2) * 1.16, (y - 2) * 1.16, (z - 2) * 1.16], s: [1.04, 1.04, 1.04], c: r < 0.5 ? CREAM : TOKENS[Math.floor(rnd() * 4)] });
  }
  while (out.length < N) {
    out.push({ still: true, p: [-4.5 + rnd() * 14, (rnd() - 0.5) * 12, -5 - rnd() * 4], s: Array(3).fill(0.14 + rnd() * 0.24), c: TOKENS[Math.floor(rnd() * 5)] });
  }
  return out;
}

/* Work: a pair of giant braces that open around each project.
   `side` says which way a block travels when they part. */
export function braces() {
  seed = 31;
  const shape = ['##...', '.##..', '..#..', '..#..', '..##.', '...##', '..##.', '..#..', '..#..', '.##..', '##...'];
  const out = [], u = 0.56;
  for (const side of [-1, 1]) shape.forEach((row, y) => [...row].forEach((ch, x) => {
    if (ch !== '#') return;
    for (const z of [0, 1]) out.push({ p: [side * (x - 1) * u, (5 - y) * u, (z - 0.5) * u], s: [u * 0.94, u * 0.94, u * 0.94], c: side < 0 ? SUN : ROSE, side });
  }));
  while (out.length < N) {
    const s = 0.1 + rnd() ** 2 * 0.5;
    out.push({ p: [-5 + rnd() * 20, (rnd() - 0.5) * 17, -3 - rnd() * 9], s: [s, s, s], c: TOKENS[Math.floor(rnd() * 5)], side: 0, r: [rnd() * 3, rnd() * 3, 0] });
  }
  return out;
}

/* Experience: a contribution graph with real height, kept dim behind the text */
export function activity() {
  seed = 77;
  const tint = ['#191b28', '#16282b', '#163834', '#17493f', '#1a5b4c'];
  return Array.from({ length: N }, (_, i) => {
    const x = i % 22, z = Math.floor(i / 22), v = Math.min(4, Math.floor(rnd() ** 1.7 * 5.2)), h = 0.16 + v * 0.42;
    return { p: [(x - 10.5) * 1, h / 2, (z - 3.5) * 1], s: [0.86, h, 0.86], c: tint[v] };
  });
}

/* Contact: one enormous Enter key */
export function enterKey() {
  ci = 0;
  const out = [{ p: [0, -0.16, 0], s: [17, 0.3, 11], c: INK }, key(0, 0, 5, 3, 'Enter', SUN, 1.5)];
  for (let z = -4; z <= 4; z++) for (let x = -7; x <= 7; x++) if (Math.abs(x) > 2 || Math.abs(z) > 1) out.push(codeKey(x, z));
  return fill(out, -0.3);
}
