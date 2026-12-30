# TK777 Android Trusted Web Activity

- App name: TK777
- Application ID: `com.tk777.app`
- Website: `https://tk777.7bd.workers.dev/`
- Runtime: Android Browser Helper Trusted Web Activity (TWA), not a WebView.
- Launcher icon source: the existing website asset `public/tk777-icon.svg`; the build workflow renders it without recoloring and pads the adaptive foreground to avoid launcher cropping.

## Build

The workflow `.github/workflows/build-tk777-android.yml` builds a debug APK and uploads it as an artifact. A debug APK is installable for testing. A production release must use a stable private signing keystore stored outside the public repository.

## Domain verification

A TWA appears in verified full-screen mode only when the website serves `/.well-known/assetlinks.json` with:
- relation `delegate_permission/common.handle_all_urls`
- package name `com.tk777.app`
- SHA-256 fingerprint of the APK signing certificate

The fingerprint must match the exact certificate used for the installed APK. Do not publish a placeholder fingerprint. Until a stable signing certificate is chosen and the file is deployed, Android will use a browser Custom Tab fallback.

## Push notifications

The website already contains a service worker, VAPID subscription flow and server-side Web Push. TWA relies on Chrome's service-worker push support. Users/admins must grant notification permission and register a subscription. Backend event handlers still need to send admin pushes for deposit, withdrawal and customer-service events.
