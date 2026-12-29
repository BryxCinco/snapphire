# Snapphire

Sorts screenshots and photos into albums on the device itself. No server, no account.

```
npm install
node scripts/setup-ai.mjs   # once: puts the photo reader's files in public/ai
npm run build && npm run preview
```

Open http://localhost:4180. `npm test` runs the sorting tests; `node scripts/test-sorting.mjs clip <folder>` scores a folder of photos named `Album__name.jpg`.

## Publishing on Vercel

Import this repository in Vercel and press Deploy. `vercel.json` holds every setting, and the build downloads the photo reader's files itself.

## Where things are

- `src/lib/extract.ts` and `decide.ts`: reading details and choosing the album
- `src/lib/gem.ts`: the cut stones used for albums and the first screen
- `scripts/render-logo.mjs`: renders the 3D logo; `node scripts/make-icons.mjs` puts it in every icon
- `src/ai`: image model (CLIP) and text recognition (Tesseract), both running in workers
- `android`: the Android app. After a build, run `npx cap sync android`, then `gradlew assembleDebug` in that folder
- `CREDITS.md`: where the sample photos come from
- `STORE.md`: what is ready for the app stores and what is left
