# Rista website

React, built with Vite. `npm install`, then `npm run dev` opens http://localhost:5183.
`npm run build` makes the `dist` folder to upload to any web host.

- `src/site/content.js`: every word, colour and phone number
- `src/site/stage.js`: the moving water, lighting and pouring effect
- `assets/scenes`: the full-size photos made with Gemini (Nano Banana 3)
- `python scripts/scenes.py`: turns new photos in `assets/scenes` into web files. Keep the bottle in the same place and size.
- `assets/old-3d-site`: files from the earlier 3D version, not used by the site
- `python scripts/fridge.py`: rebuilds the Stock Rista fridge and its fogged glass from the line-up photo
- `python scripts/tagline.py`: repaints the brush-lettered Sinhala tagline in the footer
- `python scripts/compare.py photo.jpg x y h`: measures where the Orange scene's bottle sits in a group photo. Put its numbers at the top of `src/site/Hero.jsx`
- `python scripts/onebottle.py`: made the guide pictures (`assets/refs/one-*.jpg`) that put all seven soft drinks in the same bottle. Gemini re-shot them as `family-v3.jpg`, `family-tall-v3.jpg` and `lineup.jpg` in `assets/scenes`. `python scripts/fixlabel.py` then corrects the Sinhala line on the water label (older photos: `scripts/match.py`, `*-v2.jpg`, `lineup-v1.jpg`)
- `python scripts/family.py`: web files and bottle mask for the opening family photo. If you change that photo, run `compare.py` again
