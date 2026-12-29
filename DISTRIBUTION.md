# Distributing Tetris Without App Stores

This project is pre-configured for **iPhone (TestFlight + Expo Go)** and **Android (Direct APK sideloading + Firebase App Distribution)** — no public App Store or Google Play Store publishing required.

---

## 1. iPhone Distribution — TestFlight (from Ubuntu Linux, no Mac required!)

Apple requires iOS binaries (`.ipa`) to be compiled on macOS and signed with an Apple Developer account ($99/yr) to reach **TestFlight**. Because you're on Ubuntu, **Expo Application Services (EAS)** builds on Apple Silicon cloud runners and submits directly to TestFlight for you:

1. Create a free Expo account and log in:
   ```bash
   npx eas-cli login
   ```
2. Initialize the EAS project link (once):
   ```bash
   npx eas-cli init
   ```
3. Build and upload directly to **TestFlight**:
   ```bash
   npx eas-cli build --platform ios --profile testflight --auto-submit
   ```
   - EAS prompts for your Apple Developer credentials (or App Store Connect API key), manages provisioning profiles automatically, compiles on macOS in the cloud, and pushes the build straight to **App Store Connect → TestFlight**.
   - `ITSAppUsesNonExemptEncryption: false` is already set in `app.json` so builds skip the Apple export-compliance review prompt and become installable in the **TestFlight** iOS app immediately!
   - Invite yourself & friends by email in TestFlight (Internal Testing supports up to 100 testers with zero Apple App Review).

### Bonus: Instant iPhone Testing Right Now (Free, No Apple Developer Account)
Install **Expo Go** from the App Store on your iPhone, then run:
```bash
npm start
```
Scan the QR code with your iPhone Camera to play immediately over Wi-Fi (or pass `--tunnel` if on separate networks).

### Alternative: Ad Hoc iPhone Install (No TestFlight)
To generate a direct installable `.ipa` for registered device UDIDs:
```bash
npx eas-cli build --platform ios --profile ios-adhoc
```

---

## 2. Android Distribution — No Google Play Store

Android does **not** require an app store at all. You have three clean options:

### Option A: Direct APK Sideloading (Simplest — already built locally!)
A standalone APK is built locally on Ubuntu and copied to `dist/tetris-android.apk`.
- Send `dist/tetris-android.apk` to any Android phone (USB, AirDrop/LocalSend, Signal/WhatsApp, or direct web download link).
- Tap the `.apk` on Android → allow "Install unknown apps" once → installed!

To rebuild the local Android APK anytime:
```bash
npm run build:android-apk
```

Or build an installable APK via Expo cloud (generates a QR code & download link):
```bash
npx eas-cli build --platform android --profile android-apk
```

### Option B: Firebase App Distribution (Android's Exact Equivalent to TestFlight)
Firebase App Distribution gives Android testers a TestFlight-like app that emails invites, tracks versions, and pushes automatic updates — completely outside the Google Play Store (and free on Firebase Spark plan):
```bash
npm install -g firebase-tools
firebase login
firebase appdistribution:distribute dist/tetris-android.apk \
  --app <YOUR_FIREBASE_ANDROID_APP_ID> \
  --groups "testers" \
  --release-notes "Tetris v1.0.0"
```
Our `.github/workflows/build-release.yml` also supports automatic uploads to Firebase App Distribution whenever `FIREBASE_APP_ID` and `FIREBASE_TOKEN` secrets are set.
