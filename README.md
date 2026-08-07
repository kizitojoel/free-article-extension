# Free Article Reader

A Manifest V3 Chrome extension that re-opens the current article through a **fallback chain** of archive/reader services. Manual, on-demand — it never redirects you automatically.

## Chain (in order)
1. **archive.today** — newest existing snapshot (`https://<mirror>/newest/<url>`). Mirror is selectable; if one is blocked/down, switch to another.
2. **Wayback Machine** — checks `archive.org/wayback/available` and jumps to a real snapshot, else `web.archive.org/web/2/<url>`.
3. **Freedium** — shown only on Medium articles (`freedium.cfd/<url>`).
4. **12ft.io** — tertiary proxy.
5. **🔨 Archive it now** *(last resort)* — asks archive.today's server to fetch & archive the page *right now* (`?run=1&url=<url>`), then serves the fresh copy. Works even when nobody has archived the URL yet. **Slow** (~15s–few min) and may show a CAPTCHA, so it's a separate button, not an automatic fallback.

## Install / activate
1. Open `chrome://extensions`.
2. Turn on **Developer mode** (top-right).
3. Click **Load unpacked** and select this folder.
4. Pin the toolbar icon.
5. *(Optional)* Set the keyboard shortcut at `chrome://extensions/shortcuts` (default `Ctrl+Shift+U` / `Cmd+Shift+U`).

No Web Store submission is needed for personal use.

## Use
- **Toolbar icon** → opens the popup: one button per service, plus the mirror selector and the "Archive it now" last resort.
- **Keyboard shortcut** → instantly opens the current page via archive.today (the primary).
- **Right-click** a page or a link → *Unlock this article* / *Unlock linked article*.

## How it works / caveats
- These services serve **archived snapshots** — they are not guaranteed to have every article, which is exactly why there's a chain.
- archive.today intentionally blocks automated availability checks, so its button is "open and see". The chain exists for its misses; Wayback is the most reliable backstop.
- archive.today's fetcher sees pages as an anonymous visitor — great for soft/metered paywalls, best-effort for hard ones.
- **Google Cache** was discontinued by Google in 2024 and is deliberately omitted.
- Prior art: **Bypass Paywalls Clean** unlocks client-side (no redirect). This extension takes the redirect approach instead — simpler, more transparent, and it doesn't need to inject scripts into every page.

## Files
| File | Role |
|---|---|
| `manifest.json` | MV3 config: action, background worker, command, permissions |
| `background.js` | Context menus, keyboard shortcut, primary-unlock action |
| `lib/services.js` | Shared URL builders, mirror list, Medium detection, the chain |
| `popup.html/.css/.js` | The popup UI |
| `icons/` | Toolbar/store icons |
