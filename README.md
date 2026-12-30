# Rana Fathi, portfolio

One set of 3D blocks plays every part as you scroll: a keyboard that spells the name, a wireframe, lines of code, containers, a pair of braces around each project, an activity graph, and one big Enter key.

    npm install
    npm run dev

- `src/content.js` holds all the words, links and projects. Start here for updates.
- `src/three/` is the 3D scene. `formations.js` arranges the blocks; the order, cameras and colours are the `CUES`, `SHOTS` and `GROUND` lists in `world.js`.
- `public/work/` holds the project images, 1280 x 800 WebP. Replace a file to change a screen.

Pushing to `main` publishes to GitHub Pages. Without WebGL the page falls back to a flat version, and it follows the reduced-motion setting.
