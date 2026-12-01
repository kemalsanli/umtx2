// @ts-check

/**
 * Shared constants and mutable state for the UMTX2 UI.
 * All constants and state are attached to `window` for global scope access.
 * No ES6 module syntax — PS5 WebKit compatibility.
 */

// ── localStorage keys ───────────────────────────────────────
window.LOCALSTORE_REDIRECTOR_LAST_URL_KEY = "redirector_last_url";
window.SESSIONSTORE_ON_LOAD_AUTORUN_KEY = "on_load_autorun";
window.MAINLOOP_EXECUTE_PAYLOAD_REQUEST = "mainloop_execute_payload_request";
window.SETTINGS_PAYLOAD_VISIBILITY = "payload_visibility";
window.SETTINGS_PAYLOAD_VERSIONS = "payload_versions";
window.SETTINGS_DEV_MODE = "dev_mode";
window.SETTINGS_AUTOLAUNCH_PLDMGR = "autolaunch_payload_manager";
window.SETTINGS_AUTO_JAILBREAK = "auto_jailbreak";

// Auto jailbreak bookkeeping, per browser session (sessionStorage): kernel
// attempts started without a button press, and a flag set once the kernel
// exploit ran.
window.SESSIONSTORE_AUTO_JB_ATTEMPTS = "auto_jb_attempts";
window.SESSIONSTORE_KERNEL_EXPLOITED = "kernel_exploited";
// Set by "Go to payloads", so its retry reload keeps the same quiet path
window.SESSIONSTORE_GO_TO_PAYLOADS = "go_to_payloads";
// Set when the page restarted itself into an updated offline copy: at most
// once per browser session (see restartForUpdate in js/app.js)
window.SESSIONSTORE_APPCACHE_RELOADED_KEY = "appcache_reloaded";
window.AUTO_JB_MAX_ATTEMPTS = 3;

// customAction of the "Browser appcache remover" entry (handled in main.js)
window.CUSTOM_ACTION_APPCACHE_REMOVE = "appcache-remove";

// Payload sent automatically after a jailbreak when the setting is on
window.PAYLOAD_MANAGER_ID = "payload-manager";

// Our launcher payload (payload/umtx2-launcher): adds a UMTX2 tile to the
// PS5 Media tab. Sent by the "Add UMTX2 to Media" button, not listed.
window.MEDIA_LAUNCHER_ID = "umtx2-launcher";

// Display order of payload lists. Payloads available offline always come
// first (see getOrderedPayloads); ids not listed here follow in payload_map
// order.
window.PAYLOAD_DISPLAY_ORDER = [
    "payload-manager", "shadowmountplus", "kstuff-ng", "ftpsrv",
    "etahen", "websrv", "ps5debug-ng", "nanodns", "backpork", "byepervisor",
    "ps5-hen", "kstuff-toggle-ps5", "kstuff-toggle-ps4", "kstuff-toggle-both",
    "kstuff-lite", "kstuff-echostretch", "libhijacker", "shsrv", "gdbsrv",
    "klogsrv", "ps5debug", "ps5debug-dizz", "rp-get-pin", "ps5-versions",
    "elf-arsenal", "sonicloader", "voidshell", "uds-trophy-unlocker",
    "ps5-dpi-v2", "appcache-remove"
];

// ── Toast timeouts ─────────────────────────────────────────
window.TOAST_SUCCESS_TIMEOUT = 2000;
window.TOAST_ERROR_TIMEOUT = 5000;

// ── Konami code sequences ──────────────────────────────────
// PS5 Controller: Up=12, Down=13, Left=14, Right=15 (directions only — Cross/Circle interact with browser)
window.KONAMI_CODE = [12, 12, 13, 13, 14, 15, 14, 15];
window.KONAMI_CODE_KEYBOARD = ['ArrowUp', 'ArrowUp', 'ArrowDown', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'ArrowLeft', 'ArrowRight'];

// ── Mutable shared state ───────────────────────────────────
window.devOptions = {
    bypassFirmware: false,
    showAllPayloads: false,
    showPreRelease: true,
    debugMode: false
};

// ── Exploit state ──────────────────────────────────────────
window.exploitStarted = false;

// ── Settings mode state ────────────────────────────────────
window.settingsMode = false;
