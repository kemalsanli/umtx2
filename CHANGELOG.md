# Changelog

All notable changes to this project will be documented in this file.

This is a custom fork of [idlesauce/umtx2](https://github.com/idlesauce/umtx2). Changes listed here are specific to this fork.

## [Unreleased]

### Changed
- **Fewer and clearer offline-cache updates.** The full payload list and the payload `metadata.json` files are no longer in the AppCache: the page loads the cached `payload_map_offline.js` (offline payloads only) and the full list from the network. A payload release that does not touch an offline payload (like PS5 Linux Loader) no longer makes every console download and save the whole offline copy again; in the last 60 days that would have removed about a quarter of the full updates. The manifest went from 104 to 68 entries (about 13 s less download per full update on GitHub Pages) and is generated in a fixed order. A failed GitHub lookup in the payload updater keeps the last known license and firmware list instead of changing the lists.
- **Update messages say what to do.** File count while downloading ("Updating the offline copy: 23 of 68 files"); before the save phase, which blocks the page for about 11 s on a PS5 (measured), the message says that the page may stop responding and that this is normal; success only when the update is really saved. The page then restarts into the new version by itself (once per browser session, never after a jailbreak started). The Jailbreak button is never locked, so the jailbreak works even if this logic goes wrong.

- **An already jailbroken console is recognised before any exploit runs.** On page open the page loads a small icon from Payload Manager's web UI (127.0.0.1:8084, only there on a jailbroken console; 40-300 ms on a PS5). If it answers, the landing page says "This console is already jailbroken." and offers one button, "Go to payloads", which opens our payload list in sender-only mode in about 80 ms without the log console; the auto jailbreak starts nothing. elfldr itself is not probed this way: a page can only reach a port by sending a request, and elfldr takes that as a payload (0.21 blocks on it, 0.25+ runs the file named in a GET request).
- **The kernel exploit never runs on a jailbroken console, also from the Jailbreak button.** After the WebKit exploit, a running elfldr or a listening homebrew service (8084, 2121, 3232, 10101, 5905; bind() probes, nothing sent) switches to sender-only mode without asking. The old "elfldr seems to be running, skip the kernel exploit?" dialog is gone: answering it wrong ran the kernel exploit twice and crashed the console.
- **No wrong screen for a moment.** The landing buttons and the auto jailbreak screen fade in once that check is done, so "Jailbreak" or "Jailbreaking" never flips to something else in front of the user.

### Planned
- **Phase 2 of the offline cache:** separate caches for the core page and for each offline payload, so a code change or one payload update saves only its own bytes instead of all ~15 MB (the save time is proportional to the bytes). Needs a PS5 prototype first (an iframe per cache and a postMessage bridge for the payload bytes).

### Added
- **PS5 Linux Loader** — boots Linux on the PS5 through HV exploits, by theflow, c0w and the ps5-linux contributors (GPL-3.0, release binaries v1.0–v2.5, FW 3.00–5.50 in this host). Loaded from the host, not in the offline set. Its description warns that it must not run together with etaHEN or kstuff. Requested in kemalsanli/umtx2-self-hosted

## [2.2.0] - 2026-12-01

### Fixed
- **Offline jailbreak and payloads now work.** The in-browser elfldr (`payloads/elfldr/latest/`) was never in the AppCache, so without internet the jailbreak could not load elfldr and every payload failed. It is now always cached. Verified on a PS5 with the host unreachable
- **Smaller, reliable AppCache.** The cache held the default version of every payload (~45 MB) and failed to install on the console. It now holds a fixed offline set of ~15.5 MB: Payload Manager, ShadowMountPlus, kstuff-ng, ftpsrv and etaHEN. Other payloads still load from the host when online
- A browser crash after the kernel exploit no longer re-runs the exploit on reload (the autorun flag is cleared as soon as the kernel exploit succeeds)

### Added
- **Add UMTX2 to Media** — after the jailbreak, one tap adds a UMTX2 tile to the PS5 Media tab that opens this site. Repeat taps are safe ("UMTX2 is in Media") and restore a removed tile. Replaces the PKG, which is no longer recommended: its release was removed and the file moved to `obsolete/` (credit to u/Mashm4n kept)
- **UMTX2 Launcher payload** (`payload/umtx2-launcher`, GPL-3.0) — the payload behind the button; built with the PS5 Payload SDK and committed, never built in CI; a generic version for any URL is published as [ps5-shortcut-payload-creator](https://github.com/kemalsanli/ps5-shortcut-payload-creator)
- **nanoDNS available offline** — added to the offline set (~0.13 MB) so a DNS proxy that blocks PSN/update domains can be started without internet
- **kstuff-ng** — FPKG enabler by EchoStretch with drakmor's integrated work (FW 1.00–13.60)
- **Run Payload Manager after jailbreak** — switch on the landing page; sends Payload Manager after a fresh jailbreak so its own autoload list runs. Payload Manager now goes out as soon as elfldr accepts on port 9021, before the payload list is drawn
- **Jailbreak as soon as the page opens** — optional, shown under the Payload Manager switch. The page starts the jailbreak by itself on a simple progress screen ("Jailbreaking", then "Loading payload") and opens Payload Manager: about 3.5 s from opening the page on a PS5 (4.03). It waits only while a site update downloads, then reloads into the new version, because an exploit running beside a download took 13.5 s instead of ~1.5 s. Turn it off with "Auto jailbreak is on · Turn off" above the payload list. Safety: the kernel exploit never runs twice in a browser session; if elfldr or a homebrew service (ports 8084, 2121, 3232, 10101, 5905) is listening the page opens sender-only mode; automatic attempts stop after 3 failures in a row. Reviewed by Fable and GLM 5.4
- **Offline tags** — payloads available offline are tagged and listed first
- **`offlineCache` / `deprecated` flags** in `.github/payloads.yaml`
- **Sonic Loader** — Web-based PS5 management dashboard by soniciso. Launch games, manage cheats, install homebrew and PKGs, transfer files, fan control, and offline account activation from a browser UI on port 6969. Self-contained — bundles voidwhisper's Lapy JB Daemon, so etaHEN is no longer required for app jailbreaking. Version 1.5.6 included

### Changed
- Payload order: Payload Manager, ShadowMountPlus, kstuff-ng, ftpsrv, etaHEN first; ELF Loader is hidden (it is loaded automatically)
- Clear error when a payload outside the offline set is sent without internet; payload downloads time out after 20 s instead of blocking the queue
- ps5debug-NG source moved to `Pharaoh2k/ps5debug-NG`

### Updater
- Downloads are retried on network errors and accepted only if they are ELF files and match the release's `.sha256` when one is published
- Known versions and zip-only releases are no longer re-queried on every run (ShadowMountPlus alone went from 55 API calls per run to 0)
- `deprecated` payloads are never fetched; `kstuff-lite-1200-only` is deprecated (its release asset returns 404)
- The deploy fails instead of publishing an AppCache over the 16 MB budget measured on the console


### Notes
- Sonic Loader is hosted on a Gitea instance (`git.earthonion.com`) behind an Anubis anti-bot gate, so it cannot be auto-updated by the twice-daily workflow. It is configured as a `direct` payload and must be bumped manually when new releases land

### Credits
- Thanks to soniciso and the earthonion PS5 community for Sonic Loader, and to VoidWhisper for the Lapy JB Daemon
- Thanks to EchoStretch, sleirsgoevy, drakmor, AsakuraFuuko, zecoxao, flatz, idlesauce, buzzer-re, Al-Azif and ArkSama for kstuff-ng
- Thanks to itsPLK and owendswang for Payload Manager, the base of the offline workflow
- UMTX2 Launcher: the app install approach comes from ftpsrv's `install-ps5.c` by John Törnblom; the Media category and the install-only-when-needed behaviour follow Payload Manager's `app_installer.c` by itsPLK. Built with the PS5 Payload SDK by John Törnblom. The icon uses Inter (SIL Open Font License) by Rasmus Andersson
- README credits added for payloads that were already shipped: ps5debug-NG (OpenSourcereR-dev), ps5-hen (cragson), kstuff-toggle (EchoStretch, john-tornblom), ps5-versions (SiSTR0), ps5-remoteplay-get-pin (idlesauce)

---

## [2.1.1] - 2026-04-03

### Added
- **PS5 fPKG Package** — Install UMTX 2 directly on your PS5 home screen (`PPSX43000-KemalSanli UMTX 2.pkg`)
- **PKG Install instructions** — Added "Option B: PKG Install" to README

### Credits
- Thanks to [u/Mashm4n](https://www.reddit.com/u/Mashm4n) for creating the PS5 fPKG

---

## [2.1.0] - 2026-03-30

### Added
- **ShadowMountPlus** — Automatic game image mounter (`.ffpkg`, `.exfat`, `.ffpfs`). 16 versions included, supports FW 3.xx–5.xx
- **kstuff-lite (drakmor fork)** — Performance optimized FPKG enabler with 1.5–2x speed improvement. Hidden from UI via `willHideEveryTime` (loaded internally by etaHEN)
- **`willHideEveryTime` payload hiding mechanism** — New metadata property that permanently hides a payload from the UI, regardless of user settings or developer mode. Used for payloads that are loaded internally by other tools and should not be sent manually

### Changed
- **README** — Added ShadowMountPlus and kstuff-lite to payload list, added developer notes section documenting `willHideEveryTime`

---

## [2.0.0] - 2026-03-29

### Added
- **Modern PS5 UI** - Complete redesign with PS5-style interface
- **Top Bar** - Settings icon, profile avatar, live clock
- **Runtime Payload Updates** - GitHub API-based auto-update system
- **Tinfoil Developer Challenge** - Konami code unlock with progress indicator
- **Developer Settings** - Dedicated settings panel with gear icon
- **Credits Display** - Link to original UMTX2 by idlesauce

### Changed
- **Modular Architecture** - Refactored from monolithic to 11 modules
- **README** - Rewritten with user-friendly tone
- **Workflow** - Payload updates twice daily (06:00/18:00 UTC)
- **Pre-release Toggle** - Default enabled for bleeding-edge payloads

### Fixed
- Unicode character rendering (replaced with SVG icons)
- Settings grid layout inconsistencies
- Badge positioning in post-JB view

### Removed
- Test mode bypasses and debug code

---

**Note:** For the original UMTX2 features (PS5 jailbreak, payload loading, firmware detection), see [idlesauce/umtx2](https://github.com/idlesauce/umtx2).

[2.1.1]: https://github.com/kemalsanli/umtx2/releases/tag/v2.1.1
[2.1.0]: https://github.com/kemalsanli/umtx2/releases/tag/v2.1.0
[2.0.0]: https://github.com/kemalsanli/umtx2/releases/tag/v2.0.0
