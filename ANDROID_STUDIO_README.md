# Fake News Detector — Android Studio Setup

## Prerequisites

| Tool | Version |
|------|---------|
| Android Studio | Hedgehog or newer |
| JDK | 17 (bundled with Android Studio) |
| Android SDK | API 34 |
| Node.js | 18 or newer |
| pnpm | 9 or newer (`npm install -g pnpm`) |

---

## Step 1 — Install JavaScript dependencies

From this project root run:

```bash
pnpm install
```

---

## Step 2 — Set environment variables

Create a `.env` file in this folder:

```env
EXPO_PUBLIC_CLERK_PUBLISHABLE_KEY=pk_test_...   # from Replit secrets or Clerk dashboard
EXPO_PUBLIC_DOMAIN=248e3319-250d-4dd8-93b0-774251a0560a-00-3crimwd1w4ma6.sisko.replit.dev
```

> The backend API is already running on Replit at the domain above — no local server needed.

---

## Step 3 — Start the Metro bundler

```bash
npx expo start --android
```

Keep this terminal open. Metro serves the JavaScript bundle to your Android device/emulator.

---

## Step 4 — Open the Android project in Android Studio

1. Open **Android Studio**
2. Choose **Open** (not "New Project")
3. Navigate to and select the **`android/`** subfolder inside this project
4. Wait for Gradle sync to finish (first sync takes a few minutes)

---

## Step 5 — Create a virtual device (if needed)

1. In Android Studio go to **Tools → Device Manager**
2. Click **Create Device**
3. Choose **Pixel 8** → **Next**
4. Select **API 34 (Android 14)** system image → **Download** if needed → **Next → Finish**
5. Click the **Play** button to start the emulator

---

## Step 6 — Run the app

Press the **Run** button (green play triangle) in Android Studio, or from the terminal:

```bash
npx expo run:android
```

The app will install on the emulator, Metro will bundle the JS, and the **login screen** will appear.

---

## Building a release APK

To produce a standalone APK that doesn't need Metro:

```bash
cd android
./gradlew assembleRelease
```

The signed APK appears at:
```
android/app/build/outputs/apk/release/app-release.apk
```

Install it on any device with:
```bash
adb install android/app/build/outputs/apk/release/app-release.apk
```

---

## App features

- **Login / Sign up** — email + password via Clerk (email verification required on sign-up)
- **Scan tab** — paste any article text or URL to get a credibility score with source breakdown
- **History tab** — browse and delete past analyses stored in the cloud database

---

## Troubleshooting

| Problem | Fix |
|---------|-----|
| `SDK location not found` | Create `android/local.properties` with `sdk.dir=/path/to/your/android/sdk` |
| Red screen "Unable to connect to Metro" | Make sure `npx expo start --android` is running in another terminal |
| Login fails | Check that `EXPO_PUBLIC_CLERK_PUBLISHABLE_KEY` is set correctly in `.env` |
| API calls fail | The backend runs on Replit — make sure your device/emulator has internet access |
