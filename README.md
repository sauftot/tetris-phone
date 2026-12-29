# Tetris Mobile (iPhone & Android)

A native mobile Tetris game built for **iPhone (primary)** and **Android** using **Expo / React Native + TypeScript** — distributed directly via **TestFlight** and **Android APK sideloading / Firebase App Distribution** with **no public app stores required**.

## Features

- **Authentic Modern Tetris (Guideline SRS)**
  - 10×20 visible playfield + 4 hidden spawn buffer rows
  - **7-Bag Randomizer** (no unfair piece droughts)
  - **Super Rotation System (SRS)** with full official wall-kick tables for `I` and `J/L/S/T/Z`
  - **T-Spin Detection** (3-corner rule: Mini, Single, Double, Triple)
  - **Back-to-Back (×1.5)** bonuses, **Combo** streaks, and **Perfect Clear** bonuses
  - **Ghost Piece**, **Hold Piece**, and **Next 3** queue
  - **500ms Lock Delay** with up to 15 move/rotation resets
- **Designed for iPhone First (+ Android)**
  - Dark OLED high-contrast aesthetic with luminous beveled blocks & hard-drop bounce
  - Dynamic Island / Notch / Home Indicator safe-area layout across all iPhone & Android sizes
  - **iPhone Taptic Engine Haptics** (`expo-haptics`) for moves, rotations, drops, Tetrises, and level-ups
  - **Synthesized Sound Effects** (`expo-audio`) that respect the iPhone mute switch and mix nicely with background music
  - Auto-pause when switching apps or receiving a call
- **Dual Seamless Controls**
  - **Direct Board Touch Gestures**: Drag left/right to slide, tap right/left to rotate CW/CCW, drag down to soft drop, quick flick down to hard drop, swipe up to hold
  - **Ergonomic Thumb Control Pad**: Arcade-grade **DAS (140ms) + ARR (40ms)** repeat, toggleable on/off, with a **Left-Handed** layout option and adjustable drag sensitivity
  - **Local High Scores & Settings**: Persisted on-device via AsyncStorage

---

## Install on Your Phone (No App Stores!)

### Android — Direct APK Install (1-Tap)

No Google Play Store needed:

1. Open this repository's **[Releases](../../releases/latest)** page on your Android phone.
2. Download **`tetris-android.apk`**.
3. Tap the downloaded file → if prompted, tap **Settings** and enable **Install unknown apps** for your browser/files app → tap **Install**.

*(Optional Android "TestFlight" experience: set `FIREBASE_APP_ID` and `FIREBASE_TOKEN` in GitHub Secrets so every push automatically notifies testers via **Firebase App Distribution**.)*

---

### iPhone — TestFlight Install

1. Install Apple's free **[TestFlight](https://apps.apple.com/app/testflight/id899247664)** app on your iPhone.
2. Open your TestFlight invite link (from App Store Connect → TestFlight → Internal or External Testing) and tap **Install**.

#### Instant Free iPhone Preview (No Apple Developer Account Needed)
Want to play on your iPhone right now without TestFlight?
1. Install **Expo Go** from the iOS App Store.
2. Run locally on your computer:
   ```bash
   npm install
   npm start
   ```
3. Scan the QR code with your iPhone Camera to launch immediately (use `npx expo start --tunnel` if your phone and computer are on different networks).

---

## Automated GitHub Actions CI/CD (APK + TestFlight)

The included workflow ([`.github/workflows/build-release.yml`](.github/workflows/build-release.yml)) runs automatically on GitHub Actions:
- **Public repos** get **unlimited free GitHub Actions minutes** (both Linux and macOS runners!).
- **Private repos with GitHub Student Developer Pack (GitHub Pro)** include **3,000 free Actions minutes/month** (plenty for both Android APK builds and macOS TestFlight builds).

### What Runs Automatically
| Trigger | What Happens |
| --- | --- |
| Every push / PR | TypeScript check (`npm run typecheck`) + Tetris SRS unit tests (`npm test`) |
| Push to `main` or tag `v*` | Builds standalone **`tetris-android.apk`**, uploads as artifact, and attaches it to **GitHub Releases** |
| Tag `v*` or manual **Run workflow** (`deploy_ios: true`) | Builds iOS `.ipa` and uploads directly to **Apple TestFlight** |

### Enabling Automated TestFlight Uploads

Pick **either** option below in **GitHub Repo → Settings → Secrets and variables → Actions**:

#### Option 1: Easiest (Expo EAS Cloud — Auto-manages Apple Certificates)
1. Create a free Expo account and run once locally:
   ```bash
   npx eas-cli login
   npx eas-cli init
   npx eas-cli build --platform ios --profile testflight --auto-submit
   ```
   *(First run walks you through linking your Apple Developer account & creating signing credentials automatically.)*
2. Generate an Expo Access Token at https://expo.dev/settings/access-tokens and add it as a GitHub Secret:
   - `EXPO_TOKEN`
3. Now every git tag (`git tag v1.0.1 && git push --tags`) or manual workflow dispatch builds and pushes straight to TestFlight!

#### Option 2: 100% Native GitHub `macos-15` Runner (No Expo Account Required)
Add these GitHub Repository Secrets from your Apple Developer & App Store Connect accounts:
- `APPLE_TEAM_ID` — Your 10-character Apple Developer Team ID
- `APPLE_CERTIFICATE_BASE64` — Base64-encoded Apple Distribution `.p12` certificate (`base64 -w 0 cert.p12`)
- `APPLE_CERTIFICATE_PASSWORD` — Password for the `.p12` file
- `APPLE_PROVISIONING_PROFILE_BASE64` — Base64-encoded App Store provisioning profile for `com.dary.tetrisphone`
- `APPLE_PROVISIONING_PROFILE_NAME` — Exact profile name
- `APP_STORE_CONNECT_API_KEY_ID` — App Store Connect API Key ID
- `APP_STORE_CONNECT_API_ISSUER_ID` — App Store Connect API Issuer ID
- `APP_STORE_CONNECT_API_PRIVATE_KEY` — Contents of your `AuthKey_<ID>.p8` file

*(Export compliance is already handled via `ITSAppUsesNonExemptEncryption: false` in `app.json`, so uploaded builds appear immediately in TestFlight.)*

---

## Controls

| Action | Touch Gesture (Board) | Thumb Pad | Web Keyboard |
| --- | --- | --- | --- |
| Move Left / Right | Drag Left / Right | `◀` / `▶` (hold for DAS/ARR) | `←` / `→` or `A` / `D` |
| Rotate Clockwise | Tap right 2/3 of board | `↻ CW` | `↑` or `X` |
| Rotate Counter-CW | Tap left 1/3 of board | `↺ CCW` | `Z` |
| Soft Drop | Drag down slowly | `▼ SOFT` | `↓` or `S` |
| Hard Drop | Quick flick down | `⤓ DROP` | `Space` |
| Hold Piece | Quick swipe up (or tap Hold box) | `⇄ HOLD` | `C` or `Shift` |
| Pause | Top-right `❚❚` button | — | `P` or `Esc` |

---

## Local Development

```bash
# Install dependencies
npm install

# Run Tetris SRS engine unit tests
npm test

# Type-check TypeScript
npm run typecheck

# Start Expo dev server (iPhone Expo Go / Android / Web)
npm start

# Build a standalone sideloadable Android APK locally (requires JDK 17 + Android SDK)
npm run build:android-apk
```

See [DISTRIBUTION.md](DISTRIBUTION.md) for additional distribution notes (Ad Hoc `.ipa`, Firebase App Distribution, etc.).
