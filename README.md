# UMTX2 PS5 Host

> Custom fork of [idlesauce/umtx2](https://github.com/idlesauce/umtx2) with a modern UI and enhanced payload management.

**Disclaimer:** For educational and personal use only. Use at your own risk.

---

## What is this?

A web-based PS5 jailbreak host. Open it in your PS5 browser, pick your firmware, and go. No setup, no installation, no computer needed — just point your PS5 browser to the URL and you're set.

## Features

- **One-click jailbreak** — Select your firmware version, hit the button, done
- **Built-in payload manager** — Browse and send payloads directly from the UI, no extra tools needed
- **Auto-updating payloads** — Stays current with the latest releases from GitHub, updated twice daily
- **Multi-version support** — Pick specific payload versions, not just the latest
- **Firmware compatibility checks** — Warns you if a payload doesn't match your firmware
- **Settings & developer options** — Fine-tune your experience, hide payloads you don't use, enable debug mode
- **PS5-optimized UI** — Designed for DualSense navigation and the PS5 browser
- **Offline support** — After the first load the jailbreak works without internet. Payload Manager, ShadowMountPlus, kstuff-ng, ftpsrv, etaHEN and nanoDNS are cached for offline use (tagged "Offline"); other payloads load from the host when online
- **Run Payload Manager after jailbreak** — Optional switch on the landing page; Payload Manager then runs its own autoload list
- **Jailbreak as soon as the page opens** — Optional, under the Payload Manager switch: open the page (or the UMTX2 tile in Media) and it jailbreaks and starts Payload Manager by itself, in about 3.5 s. Turn it off with "Auto jailbreak is on · Turn off" above the payload list. It recognises an already jailbroken console by elfldr or a running homebrew service (Payload Manager, ftpsrv, klogsrv, ShadowMount+, BFpilot); after a browser restart with none of those running it cannot tell, like the manual Jailbreak button

## Supported Firmwares

1.00 through 5.50

## Payloads

20+ payloads ready to go:

etaHEN, kstuff-ng, elfldr, ftpsrv, websrv, gdbsrv, klogsrv, shsrv, ps5debug, ps5debug-dizz, ps5debug-NG, ps5-hen, byepervisor, backpork, kstuff, kstuff-toggle, libhijacker, ps5-versions, rp-get-pin, ShadowMountPlus, VoidShell, Sonic Loader, Payload Manager, Elf Arsenal, UDS Trophy Unlocker, PS5 DPI v2, nanoDNS, PS5 Linux Loader, and more.

## How to Use

1. Open the host URL on your PS5 browser
2. Tap **Jailbreak** for full kernel exploit, or **Webkit-only** for sender-only mode
3. Select and run payloads from the menu
4. Hit the gear icon (top right) to manage settings — show/hide payloads, pick versions, check cache
5. Press **L2** to open the URL redirector

### Add UMTX2 to your Media tab

After the jailbreak, tap **Add UMTX2 to Media** (top right of the payload list). A UMTX2 tile appears in the PS5 **Media** tab and opens this site in the browser, so next time you start from there. Tapping it again is safe: it confirms that UMTX2 is in Media, and puts the tile back if it was removed.

> **The PKG is no longer recommended** and is no longer published as a release. A PKG install is an older method and is hard to remove cleanly; the Media tile needs nothing installed and is removed like any other tile. If you really need the PKG, it is kept in [`obsolete/`](obsolete/).

## Hosting

Live at: [https://kemalsanli.github.io/umtx2/](https://kemalsanli.github.io/umtx2/)

### Self-hosted

If you'd rather run your own instance (LAN-only, custom domain, or fully offline / air-gapped), use the companion repo:

**[kemalsanli/umtx2-self-hosted](https://github.com/kemalsanli/umtx2-self-hosted)** — Docker scaffolding that mirrors this repo. `docker compose up -d --build` and point your PS5 browser at `http://<your-server>:8080`. An internal cron pulls fresh payload metadata twice a day, so your instance stays in sync without manual updates. For offline servers, every push to this repo automatically produces a self-contained bundle (scaffolding + frozen snapshot) under the [self-hosted releases](https://github.com/kemalsanli/umtx2-self-hosted/releases) — download, extract, run.

## Credits & Special Thanks

**Special thanks to [idlesauce](https://github.com/idlesauce)** for the original UMTX2 host — this project wouldn't exist without their work on the kernel exploit, payload system, and the entire host implementation.

Additional credits to the PS5 homebrew community and all payload developers whose tools make this ecosystem possible:

- **[etaHEN](https://github.com/etaHEN/etaHEN)** — [LightningMods](https://github.com/LightningMods), [Buzzer](https://github.com/Buzzer), [sleirsgoevy](https://github.com/sleirsgoevy), [ChendoChap](https://github.com/ChendoChap), [astrelsky](https://github.com/astrelsky), [illusion](https://github.com/illusion), [CTN](https://github.com/CTN), [SiSTR0](https://github.com/SiSTR0), [Nomadic](https://github.com/Nomadic)
- **ps5-payload-dev** — [john-tornblom](https://github.com/john-tornblom) ([websrv](https://github.com/ps5-payload-dev/websrv), [ftpsrv](https://github.com/ps5-payload-dev/ftpsrv), [klogsrv](https://github.com/ps5-payload-dev/klogsrv), [shsrv](https://github.com/ps5-payload-dev/shsrv), [gdbsrv](https://github.com/ps5-payload-dev/gdbsrv), [elfldr](https://github.com/ps5-payload-dev/elfldr))
- **[ps5debug](https://github.com/idlesauce/ps5debug)** — [SiSTR0](https://github.com/SiSTR0), ctn123, [Dizz](https://github.com/Dizz), [golden](https://github.com/golden), [idlesauce](https://github.com/idlesauce)
- **[ps5debug-NG](https://github.com/Pharaoh2k/ps5debug-NG)** — [OpenSourcereR-dev](https://github.com/OpenSourcereR-dev) (repository now at [Pharaoh2k](https://github.com/Pharaoh2k))
- **[ps5-hen](https://github.com/cragson/ps5-hen)** — [cragson](https://github.com/cragson)
- **[ps5-versions](https://github.com/SiSTR0/ps5-versions)** — [SiSTR0](https://github.com/SiSTR0)
- **[ps5-remoteplay-get-pin](https://github.com/idlesauce/ps5-remoteplay-get-pin)** — [idlesauce](https://github.com/idlesauce)
- **[ps5-kstuff](https://github.com/EchoStretch/kstuff)** — [sleirsgoevy](https://github.com/sleirsgoevy), [EchoStretch](https://github.com/EchoStretch), [john-tornblom](https://github.com/john-tornblom), [LightningMods](https://github.com/LightningMods), [BestPig](https://github.com/BestPig), [zecoxao](https://github.com/zecoxao), [buzzer-re](https://github.com/buzzer-re)
- **[kstuff-lite](https://github.com/drakmor/kstuff-lite)** — [drakmor](https://github.com/drakmor) (Performance optimized fork)
- **[kstuff-ng](https://github.com/EchoStretch/kstuff-ng)** — [EchoStretch](https://github.com/EchoStretch), [sleirsgoevy](https://github.com/sleirsgoevy), [drakmor](https://github.com/drakmor), [AsakuraFuuko](https://github.com/AsakuraFuuko), [zecoxao](https://github.com/zecoxao), [flatz](https://github.com/flatz), [idlesauce](https://github.com/idlesauce), [buzzer-re](https://github.com/buzzer-re), [Al-Azif](https://github.com/Al-Azif), [ArkSama](https://github.com/ArkSama) (FPKG enabler for FW 1.00–13.60)
- **[kstuff-toggle](https://github.com/EchoStretch/kstuff-toggle)** — [EchoStretch](https://github.com/EchoStretch), [john-tornblom](https://github.com/john-tornblom)
- **[ShadowMountPlus](https://github.com/drakmor/ShadowMountPlus)** — [drakmor](https://github.com/drakmor), [VoidWhisper](https://github.com/VoidWhisper), [BestPig](https://github.com/BestPig), [EchoStretch](https://github.com/EchoStretch), [Gezine](https://github.com/Gezine), [earthonion](https://github.com/earthonion), [LightningMods](https://github.com/LightningMods), [john-tornblom](https://github.com/john-tornblom)
- **[nanoDNS](https://github.com/drakmor/nanoDNS)** — [drakmor](https://github.com/drakmor) (PS4/PS5 DNS proxy — blocks PSN/update domains, forwards the rest to upstream resolvers)
- **[PS5 Linux Loader](https://github.com/ps5-linux/ps5-linux-loader)** — [theflow](https://github.com/TheOfficialFloW), [c0w](https://github.com/c0w-ar), with work by resulknad, rmuxnet, fail0verflow, flatz, cragson, john-tornblom, EchoStretch, DeathlySin and gzimbric (boots Linux from USB or M.2; not with etaHEN/kstuff)
- **VoidShell** — [VoidWhisper](https://github.com/VoidWhisper) ([Ko-fi](https://ko-fi.com/voidwhisper))
- **[Sonic Loader](https://git.earthonion.com/soniciso/sonicloader)** — soniciso, [VoidWhisper](https://github.com/VoidWhisper) (Lapy JB Daemon), [earthonion](https://git.earthonion.com/earthonion) (Web-based PS5 management dashboard)
- **[Elf Arsenal](https://git.earthonion.com/soniciso/elf-arsenal)** — soniciso (All-in-one PS5 utility dashboard, successor to Sonic Loader)
- **[UDS Trophy Unlocker](https://git.earthonion.com/soniciso/uds-trophy-unlocker)** — soniciso (All-firmware PS5 trophy unlocker)
- **[PS5 DPI v2](https://git.earthonion.com/soniciso/ps5-dpi-v2)** — soniciso (etaHEN-compatible HTTP package installer)
- **UMTX2 Launcher** (`payload/umtx2-launcher`) — app install approach from [ftpsrv](https://github.com/ps5-payload-dev/ftpsrv) by [john-tornblom](https://github.com/john-tornblom); Media category and file check from [Payload Manager](https://github.com/itsPLK/ps5-payload-manager) by [itsPLK](https://github.com/itsPLK). A generic version for any URL: [ps5-shortcut-payload-creator](https://github.com/kemalsanli/ps5-shortcut-payload-creator)
- **[Payload Manager](https://github.com/itsPLK/ps5-payload-manager)** — [itsPLK](https://github.com/itsPLK), [owendswang](https://github.com/owendswang) (Web-based payload import & autoload dashboard)
- **[Byepervisor](https://github.com/EchoStretch/Byepervisor)** — [SpecterDev](https://github.com/SpecterDev), [ChendoChap](https://github.com/ChendoChap), [flatz](https://github.com/flatz), [fail0verflow](https://github.com/fail0verflow), [Znullptr](https://github.com/Znullptr), [kiwidog](https://github.com/kiwidog), [sleirsgoevy](https://github.com/sleirsgoevy), [EchoStretch](https://github.com/EchoStretch), [LightningMods](https://github.com/LightningMods), [BestPig](https://github.com/BestPig), [zecoxao](https://github.com/zecoxao), [TheOfficialFloW](https://github.com/TheOfficialFloW)
- **[BackPork](https://github.com/BestPig/BackPork)** — [BestPig](https://github.com/BestPig) (System library sideloading)
- **[libhijacker](https://github.com/illusion0001/libhijacker)** — [illusion0001](https://github.com/illusionyy), [astrelsky](https://github.com/astrelsky)
- **PSFree** — obhq (WebKit exploit framework)
- **[Browser AppCache Remover](https://github.com/Storm21CH/PS5_Browser_appCache_remove)** — [Storm21CH](https://github.com/Storm21CH)
- **[Mashm4n](https://www.reddit.com/u/Mashm4n)** — PS5 fPKG creation for UMTX 2 (now kept in [`obsolete/`](obsolete/))
- **[TheOfficialFloW](https://github.com/TheOfficialFloW)**, [sleirsgoevy](https://github.com/sleirsgoevy), [fail0verflow](https://github.com/fail0verflow), [SpecterDev](https://github.com/SpecterDev), [ChendoChap](https://github.com/ChendoChap), [flatz](https://github.com/flatz) — PS5 security research
- **[shahrilnet](https://github.com/shahrilnet)**, n0llptr — UMTX implementations
- **All PS5 homebrew community members**

Individual payloads retain their original licenses. Check the respective GitHub repositories or the Licences button in the app for details.

## License

See [LICENSE](LICENSE) for details.
