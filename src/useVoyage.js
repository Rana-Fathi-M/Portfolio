import { useEffect, useRef, useState } from 'react';
import Lenis from 'lenis';
import { projects } from './content.js';

const SCENES = ['home', 'skills', 'work', 'path', 'about', 'contact'];
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));

/* Ties page scroll to the 3D world. The page works on its own if WebGL doesn't. */
export function useVoyage() {
  const canvas = useRef(null);
  const [mode, setMode] = useState('loading'); // loading | live | flat

  useEffect(() => {
    const root = document.documentElement;
    const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
    let world, dead = false, lenis, raf = 0, tops = [], cards = [], max = 1, first = true, lastY = 0;
    const clock = document.querySelector('.clock');

    const measure = () => {
      const y = window.scrollY;
      const box = (el) => { const r = el.getBoundingClientRect(); return [r.top + y, r.height]; };
      tops = SCENES.map((id) => box(document.getElementById(id))[0]);
      max = root.scrollHeight - window.innerHeight;
      cards = [...document.querySelectorAll('.project')].map((el) => ({ el: el.firstElementChild, box: box(el) }));
      read();
    };
    const read = () => {
      const y = window.scrollY, vh = window.innerHeight;
      let i = 0;
      while (i < tops.length - 2 && y >= tops[i + 1]) i++;
      // The last section can be shorter than the screen, so it ends where the page does.
      const end = i === tops.length - 2 ? Math.min(tops[i + 1], max) : tops[i + 1];
      const t = i + clamp((y - tops[i]) / Math.max(1, end - tops[i]), 0, 1);
      const [c0, ch] = cards[0].box;
      const p = clamp((y + vh / 2 - c0) / ch - 0.5, 0, projects.length - 1);
      const raw = (y + vh / 2 - c0) / ch - 0.5;
      if (!root.classList.contains('is-flat')) cards.forEach((c, k) => {
        const o = clamp(2.2 - Math.abs(raw - k) * 4.6, 0, 1);
        c.el.style.opacity = o;
        c.el.style.visibility = o ? 'visible' : 'hidden';
      });
      root.classList.toggle('is-dawn', t > 4.62);
      // Long reading sections get the full screen; scrolling up brings the menu back.
      if (Math.abs(y - lastY) > 4) { root.classList.toggle('nav-away', y > lastY && t > 2.98 && t < 4.95); lastY = y; }
      else if (t >= 4.95) root.classList.remove('nav-away');
      const mins = Math.round(17 * 60 + 48 + (t / 5) * (12 * 60 + 24)) % 1440;
      if (clock) clock.textContent = `${String(Math.floor(mins / 60)).padStart(2, '0')}:${String(mins % 60).padStart(2, '0')}`;
      world?.scrollTo(t, p, first);
      first = false;
    };

    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(document.body);
    window.addEventListener('scroll', read, { passive: true });
    window.addEventListener('resize', measure);

    if (!still) {
      lenis = new Lenis({ lerp: 0.1, anchors: true });
      const loop = (ms) => { lenis.raf(ms); raf = requestAnimationFrame(loop); };
      raf = requestAnimationFrame(loop);
    }

    import('./three/world.js').then(({ createWorld }) => {
      if (dead) return;
      world = createWorld(canvas.current, projects.map((p) => p.shot), { still });
      first = true;
      read();
      setMode('live');
    }).catch((err) => {
      console.warn('3D scene unavailable, showing the flat version.', err);
      if (dead) return;
      root.classList.add('is-flat');
      cards.forEach((c) => c.el.removeAttribute('style'));
      setMode('flat');
    });

    return () => {
      dead = true;
      ro.disconnect();
      window.removeEventListener('scroll', read);
      window.removeEventListener('resize', measure);
      cancelAnimationFrame(raf);
      lenis?.destroy();
      world?.dispose();
    };
  }, []);

  return { canvas, mode };
}
