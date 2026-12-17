# Unit 3 Revision – "Is Technology Good or Bad?" (Grade 4)

An interactive 3D presentation and a 100-question game for Cambridge Primary Path 4, Unit 3, made for Bilingual Learning School.

## Open it

The page loads ES modules and 3D models, so it must be served over http (double-clicking `index.html` will not load the 3D models).

```bash
cd unit3-presentation
python3 -m http.server 8000
```

Then open http://localhost:8000 . Any static host (GitHub Pages, Netlify, school web server) also works. Fonts load from Google Fonts. Everything else is in this folder.

## Single downloadable file

`dist/Unit3-Technology-Presentation.html` is the whole presentation in one file (scripts, styles, 3D models and logo included). Download it and double-click to open it in Chrome, Edge, Firefox or Safari. No server or Internet connection is needed (without Internet it uses system fonts). To rebuild it after editing:

```bash
npm install esbuild
node tools/build-single.cjs
```

## What's inside

- **20 slides** in a live three.js scene with bloom lighting, a robot that reacts, a delivery drone, a phone and the school logo in 3D. The camera moves to a new view on every slide.
- **Interactive parts on the slides**: flip cards that say each word aloud, quick checks, a *Have you ever…?* question builder, long-o spelling words, the ELSA diary tabs, and the worksheet (Parts A–D) with answers you can reveal.
- **Robot Quest game**: 100 questions in 5 levels of 20, plus a 100-question Marathon. You can play solo or as 2 teams, with a 20s/30s/no timer, 50:50 and +10s power-ups, read-aloud, streak bonuses, confetti, a review of missed questions and a saved best score.
- **Sound**: all sound effects and background music are made in the browser with the Web Audio API, and words are read aloud with speech synthesis. Use the top bar to turn them on or off.

Keys: `←` `→` change slides • in the game: `1`–`4` / `A`–`D` answer, `Enter` next question, `Esc` back to the slides.

## Files

| Path | What it is |
| --- | --- |
| `index.html`, `style.css` | page and styling |
| `js/main.js` | 3D scene, camera views, robot animation and slide engine |
| `js/slides.js` | slide content (edit text here) |
| `js/questions.js` | the 100 game questions (edit or add questions here) |
| `js/game.js` | Robot Quest game logic |
| `js/sfx.js` | sound effects, music and text-to-speech |
| `blender/build_models.py` | Blender script that builds `assets/models/*.glb` |
| `blender/pack_models.py` | packs the GLB files into `assets/models/models.js`, which is what the page loads |
| `vendor/` | copy of three.js r188 and the add-ons it uses |

## Rebuild the 3D models in Blender

```bash
blender -b -P blender/build_models.py -- assets/models && python3 blender/pack_models.py
# or, with the bpy module:  pip install bpy && python blender/build_models.py assets/models
```
