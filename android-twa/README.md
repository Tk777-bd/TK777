# TK777 Native Android App

- App name: TK777
- Application ID: `com.tk777.app`
- Website: `https://tk777.7bd.workers.dev/`
- Runtime: Native Android Activity with an embedded WebView.
- Login/session storage: Android WebView's own cookie and storage profile, separate from Chrome.
- Launcher icon source: the exact existing website asset `public/tk777-icon.svg`; the build workflow renders it without recoloring and pads the adaptive foreground to avoid launcher cropping.

## Notifications

The app requests Android 13+ notification permission when first opened. This grants permission to show notifications, but does not itself create a push transport. The current website Web Push implementation relies on Chrome's service worker and is not available as reliable background push inside Android WebView. Do not describe app-closed push as working until a native push transport is added and tested.

## Build

The workflow `.github/workflows/build-tk777-android.yml` builds an installable debug APK and uploads it as a private GitHub Actions artifact. Keep the existing signing key unchanged for future updates.
