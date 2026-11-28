# French Fluency Trainer

An offline Windows trainer for turning French grammar into active recall. The first slice covers passé composé with an editable profile, typed and multiple-choice drills, sentence transformations, adaptive review and progress history.

## Run

Use Node 22.15 or newer.

```powershell
npm.cmd ci
npm.cmd run dev
```

Open http://127.0.0.1:1420. This browser preview uses localStorage. The Windows app stores its own independent profile and attempts in SQLite.

## Windows desktop

Run the x64 setup executable to install French Fluency Trainer for the current Windows user. Open it from the Start menu. Training runs offline once WebView2 is available. The app stores its SQLite database at `%APPDATA%\fr.fluency.trainer\trainer.db`. Choose Russian, Ukrainian, English or Polish in the profile and save to change the interface and exercise explanations.

To build from source, install the [Tauri Windows prerequisites](https://v2.tauri.app/start/prerequisites/#windows), including Rust stable MSVC, MSVC Build Tools and WebView2.

```powershell
npm.cmd run tauri -- dev
npm.cmd run tauri -- build
```

The x64 setup executable is written to `src-tauri/target/release/bundle/nsis/`.

## macOS desktop

The universal disk image targets macOS 13 or newer on Apple Silicon and Intel. On a Mac with [Tauri's macOS prerequisites](https://v2.tauri.app/start/prerequisites/#macos), run:

```sh
rustup target add aarch64-apple-darwin x86_64-apple-darwin
npm ci
npm run tauri -- build --target universal-apple-darwin -- --locked
```

Find the `.dmg` in `src-tauri/target/universal-apple-darwin/release/bundle/dmg/`. Open it and drag French Fluency Trainer to Applications.

On GitHub, run **Universal macOS build** from the Actions tab and download the **french-fluency-trainer-macos-universal** artifact. The build uses an ad-hoc signature for local testing. macOS Gatekeeper may block a downloaded copy. Public distribution requires Developer ID signing and notarization.

## Checks

```powershell
npm.cmd run lint
npm.cmd run typecheck
npm.cmd test
npm.cmd run build
npx.cmd playwright install chromium
npx.cmd playwright test
```

For an existing Edge installation, set `$env:FFT_BROWSER_CHANNEL = 'msedge'` before running Playwright.

See [product scope](docs/PRODUCT.md), [architecture](docs/ARCHITECTURE.md), [learning engine](docs/LEARNING_ENGINE.md), [grammar model](docs/GRAMMAR_MODEL.md) and [roadmap](docs/ROADMAP.md).
