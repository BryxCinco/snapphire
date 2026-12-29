# Snapphire mobile test

A small Expo app that checks two things before the real screens are built: syncing with the phone's gallery, and sorting with native code. Android only for now.

```
node scripts/setup-ai.mjs          # once, in the main project
cd mobile && npm install
node scripts/setup.mjs             # copies the photo model in
npx expo prebuild --platform android
cd android && ./gradlew assembleRelease
```

On Windows, keep the project in a short path such as `C:\snapphire`, or the native build fails.

- `modules/photo-reader`: Kotlin code that runs the image model (ONNX Runtime) and reads words and QR codes (ML Kit)
- `src/library.ts`: compares the gallery with what is already sorted, then sorts only new or edited photos
- The sorting rules come from `../src/lib`, shared with the web app
