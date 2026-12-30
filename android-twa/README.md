# TK777 Android Trusted Web Activity

- App name: TK777
- Application ID: `com.tk777.app`
- Website: `https://tk777.7bd.workers.dev/`
- Runtime: Android Browser Helper Trusted Web Activity (TWA), not a WebView.
- Launcher icon source: the exact existing website asset `public/tk777-icon.svg`; the build workflow renders it without recoloring and pads the adaptive foreground to avoid launcher cropping.

## Build

The workflow `.github/workflows/build-tk777-android.yml` builds an installable debug APK and uploads it as a private GitHub Actions artifact. The APK is signed with a test key for direct installation/testing.

## Keep the signing key safe

The matching key is included in the `TK777-Android-debug` workflow artifact as `tk777-signing.keystore`. Keep a private backup. The generated key currently uses alias `tk777debug`, store password `android`, and key password `android`.

For future APK builds, save the keystore as a Base64 value in the GitHub repository Actions secret named `TK777_KEYSTORE_BASE64`. The workflow will reuse it. If that secret is absent, the workflow generates a new key; that new APK will not match the current website verification fingerprint and will not update an app signed with the old key.

## Domain verification

The website serves `/.well-known/assetlinks.json` with:
- relation `delegate_permission/common.handle_all_urls`
- package name `com.tk777.app`
- SHA-256 fingerprint matching the APK's signing certificate

The website file and APK certificate must remain paired. If the signing key is changed, update the fingerprint and redeploy the website.

## Push notifications and offline behavior

The website's service worker and VAPID Web Push flow are retained. Admin push notifications are sent for new Deposit requests (existing behavior), Withdrawal requests and Customer Service messages. The admin must log in, allow notifications and keep the admin push subscription registered. The Android TWA uses Chrome's service-worker push support, including when the app is closed.

A branded offline fallback page is cached by the service worker for failed page navigations. The website's actual games, account actions and other live functions still require an internet connection.
