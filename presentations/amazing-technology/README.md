# Amazing Technology: 3D presentation

An interactive three.js version of Daniel's "Amazing Technology" deck for Bilingual Learning Schools.

- Open `index.html` in a browser (self-contained: three.js and the logo are bundled in).
- Navigate: ← → / Space / Page Up–Down (works with presentation clickers), 1–8 to jump, F for full screen, swipe on touch.
- Drag to turn the 3D models; click buttons and objects to start animations.

Edit `src/app.js` (scenes) or `src/index.src.html` (text and layout), then rebuild:

```bash
npx -p esbuild@0.24.0 node presentations/amazing-technology/build.mjs
```
