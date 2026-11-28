# Clan & Conquer

Sengoku-period grand strategy in the browser: lead one of fourteen clans across Japan, 1550–1615. You raise armies, take castles and command every battle yourself.

This repository builds two things from the same game file:

- **An Android app** (`app/`): a full-screen WebView shell. GitHub Actions builds the APK for you.
- **A web version** (`web/`): an installable, offline-capable web app, published with GitHub Pages.

```
game/src/          the game, split into modules (edit these)
game/build.sh      joins the modules into web/index.html
web/               the playable page plus manifest, service worker and icons (GitHub Pages serves this)
app/               Android project; web/index.html is copied into the APK on every build
.github/workflows/ build-apk.yml (Android) and pages.yml (web)
```

## 1. Put it on GitHub

1. Create a new, empty repository on GitHub, for example `clan-and-conquer`.
2. From this folder, run:
   ```sh
   git init
   git add .
   git commit -m "Clan & Conquer 1.6"
   git branch -M main
   git remote add origin https://github.com/YOUR-NAME/clan-and-conquer.git
   git push -u origin main
   ```

## 2. Get the APK

Every push to `main` runs **Build Android app**: open the **Actions** tab and wait for the green tick (about 3–5 minutes).

1. Open the finished run and scroll down to **Artifacts**.
2. Download **clan-and-conquer-debug-apk**. It is a zip with the APK inside.
3. Copy the APK to your phone and open it. Android will ask you to allow installs from that app (your browser or file manager) once.

The debug APK is fine for playing and for sharing with friends. You only need a signed release for Google Play, or so that updates install over each other on any device.

## 3. Signed release (optional, needed for Google Play)

1. Create a keystore once, keep it safe and never commit it. Losing it means you can never update the app on Play.
   ```sh
   keytool -genkeypair -v -keystore clan-and-conquer.jks -alias clanconquer -keyalg RSA -keysize 2048 -validity 10000
   base64 -w0 clan-and-conquer.jks > keystore.base64.txt     # macOS: base64 -i clan-and-conquer.jks -o keystore.base64.txt
   ```
2. In the repository, go to **Settings → Secrets and variables → Actions → New repository secret** and add:

   | Secret | Value |
   |---|---|
   | `CQ_KEYSTORE_BASE64` | the contents of `keystore.base64.txt` |
   | `CQ_KEYSTORE_PASSWORD` | the keystore password |
   | `CQ_KEY_ALIAS` | `clanconquer` (or the alias you chose) |
   | `CQ_KEY_PASSWORD` | the key password |

3. The next run also builds **clan-and-conquer-release**, containing a signed `app-release.apk` and `app-release.aab`. Upload the `.aab` to the Play Console.
4. To publish a GitHub Release with the APKs attached, push a tag:
   ```sh
   git tag v1.6 && git push origin v1.6
   ```

- **Version code:** the GitHub run number, so every build is higher than the last. To override it, set the `CQ_VERSION_CODE` and `CQ_VERSION_NAME` environment variables.
- **Play requirements:** the app targets Android 16 (API 36), which Google Play requires for new apps and updates from 31 August 2026. It runs on Android 7.0 (API 24) and up.

## 4. Web version on GitHub Pages (optional)

1. Go to **Settings → Pages** and set **Source** to **GitHub Actions**.
2. The **Publish web version to GitHub Pages** workflow then deploys `web/` on every push. The game is at `https://YOUR-NAME.github.io/clan-and-conquer/`.
3. In Chrome on Android, use **Add to Home screen** to install it. It works offline after the first visit.

## Changing the game

1. Edit the modules in `game/src/` (`02-data.js` holds the clans, units and provinces; `01b-geo.js` holds the map).
2. Run `sh game/build.sh` to rebuild `web/index.html`, then open it in a browser to test.
3. Bump `VERSION` in `web/sw.js` so web players pick up the new build.
4. Commit and push. Both workflows rebuild from `game/src`, and the Android build copies `web/` into the app automatically (`syncWebAssets` in `app/build.gradle`).

## Building locally (optional)

- **Android Studio:** open this folder, let Gradle sync, then use **Run** or **Build → Build APK(s)**.
- **Command line:** `./gradlew assembleDebug` with JDK 17 and the Android SDK (platform 36) installed.

## How the app works

- `MainActivity` serves the bundled `assets/www/index.html` at `https://appassets.androidplatform.net` through `WebViewAssetLoader`, so saves (localStorage) and the map cache (IndexedDB) persist between sessions.
- The app is landscape, full screen (immersive) and keeps the screen on.
- **Back button:** closes a dialog, pauses a battle, closes the side panel or clears the selection (through the game's `window.ccBack()`). When there is nothing left to back out of, it asks before quitting.
- **Internet:** the only use is loading the Google Fonts. Offline, the game falls back to built-in fonts and plays normally.
- **Links** to other sites open in the browser.
