# App Store and Google Play readiness

No one can promise approval; Apple and Google review each build. This is the state of the app against their main rules.

## Done
- Complete app without sign-in, so reviewers can use every feature. "Try it with samples" gives them content.
- Privacy policy, terms and open source licenses inside the app. Erase everything in Settings.
- Photos are chosen through the system picker, so no broad photo permission is needed.
- No ads, analytics or tracking. The page's security policy blocks connections to any other server.
- Works offline after the reader has downloaded once.
- Light and dark, English and Tagalog, safe areas, labels for screen readers, reduced motion, 44 px targets.
- Sample content uses invented names and brands. Models and libraries allow commercial use.
- 1024 px icon in `store/`.
- Android app with the reader's files bundled and no internet permission. Sorting, search, back button, restart and backup sharing checked on an Android 15 emulator.

## Left
- iOS app, which needs a Mac to build. A signed release build for Google Play; only a test build exists so far.
- Test on real phones: speed, memory with large libraries, share sheet, back button, HEIC photos.
- iOS: native touches such as a share extension, so review doesn't see a repackaged website (guideline 4.2).
- Support email and a public privacy policy address. Both stores ask for them.
- Data safety form (Play) and privacy labels (Apple): no data collected.
- Screenshots, description, age rating. Check that the name Snapphire is free.
- Accounts: Google Play and Apple Developer. New personal Play accounts must run a closed test first.
