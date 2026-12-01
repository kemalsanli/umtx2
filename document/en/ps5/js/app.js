// @ts-check

/**
 * App entry point - initialization and event handlers.
 * This file should be loaded LAST (after all other modules).
 * Depends on: all other modules
 */

// =====================================================
// === PS5 CLOCK ===
// =====================================================

function updateClock() {
    var clock = document.getElementById('ps5-clock');
    if (clock) {
        var now = new Date();
        var hours = String(now.getHours()).padStart(2, '0');
        var minutes = String(now.getMinutes()).padStart(2, '0');
        clock.textContent = hours + ':' + minutes;
    }
}

// Update every 60 seconds
setInterval(updateClock, 60000);
// Initial call
updateClock();

// =====================================================
// === RUN / EXPLOIT ENTRY POINT ===
// =====================================================

async function run(wkonly, animate) {
    if (wkonly === undefined) wkonly = false;
    if (animate === undefined) animate = true;

    if (window.exploitStarted) {
        return;
    }
    if (window.appCacheUpdating && !window.autoJailbreakStarted) {
        // never blocked: if the update logic is wrong, the jailbreak must still work
        showToast("An update is still being saved, the jailbreak may be slower.", TOAST_SUCCESS_TIMEOUT);
    }
    window.exploitStarted = true;

    // Auto mode keeps its progress screen and "Go to payloads" its landing
    // page; the log console is for a manual jailbreak
    if (!document.documentElement.classList.contains("auto-jb") && !window.alreadyJailbroken) {
        await switchPage("console-view", animate);
    }

    // not setting it in the catch since we want to retry both on a handled error and on a browser crash.
    // "auto" sends the reload back through startAutoJailbreak() and its attempt cap.
    sessionStorage.setItem(SESSIONSTORE_ON_LOAD_AUTORUN_KEY,
        window.autoJailbreakStarted ? "auto" : (wkonly ? "wkonly" : "kernel"));

    try {
        if (!animate) {
            // hack but waiting a bit seems to help
            // this only gets hit when auto-running on page load
            await new Promise(function (resolve) { setTimeout(resolve, 100); });
        }
        await run_psfree(fw_str);

    } catch (error) {
        log("Webkit exploit failed: " + error, LogLevel.ERROR);

        autoJbStep(null, "The WebKit exploit failed, retrying...");
        alreadyJailbrokenStatus("Could not open the payloads, retrying...");
        log("Retrying in 2 seconds...", LogLevel.LOG);
        await new Promise(function (resolve) { setTimeout(resolve, 2000); });
        window.location.reload();
        return; // this is necessary
    }

    try {
        await main(window.p, wkonly); // if all goes well, this should block forever
    } catch (error) {
        log("Kernel exploit/main() failed: " + error, LogLevel.ERROR);
        // p.write8(new int64(0,0), 0); // crash
    }

    autoJbStep(null, "The jailbreak failed, retrying...");
    alreadyJailbrokenStatus("Could not open the payloads, retrying...");
    log("Retrying in 4 seconds...", LogLevel.LOG);
    await new Promise(function (resolve) { setTimeout(resolve, 4000); });
    window.location.reload();
}


// =====================================================
// === AUTO JAILBREAK ===
// =====================================================

/**
 * Auto jailbreak progress screen: two phases, "Jailbreaking" (webkit,
 * kernel, loader) and "Loading payload" (pldmgr, done), each with a bar and
 * one status line. step may be null to change only the status line.
 * No-op outside auto mode.
 */
var AUTO_JB_PHASES = {
    webkit: { title: "Jailbreaking", progress: 0.15, text: "Exploiting WebKit..." },
    kernel: { title: "Jailbreaking", progress: 0.45, text: "Exploiting the kernel..." },
    loader: { title: "Jailbreaking", progress: 0.85, text: "Starting the ELF loader..." },
    pldmgr: { title: "Loading payload", progress: 0.5, text: "Payload Manager" },
    sender: { title: "Already jailbroken", progress: 0.5, text: "Opening the payload list..." },
    done: { title: "Loading payload", progress: 1, text: "" }
};
function autoJbStep(step, status) {
    if (!document.documentElement.classList.contains("auto-jb")) {
        return;
    }
    var phase = step ? AUTO_JB_PHASES[step] : null;
    if (phase) {
        var title = document.getElementById("auto-jb-title");
        var newPhase = title && title.textContent !== phase.title;
        if (title) {
            title.textContent = phase.title;
        }
        var fill = document.getElementById("auto-jb-bar-fill");
        if (fill) {
            if (newPhase) {
                // a new phase starts its bar from zero, without animating back
                fill.style.transition = "none";
                fill.style.width = "0";
                void fill.offsetWidth;
                fill.style.transition = "";
            }
            fill.style.width = Math.round(phase.progress * 100) + "%";
        }
        if (status === undefined) {
            status = phase.text;
        }
    }
    if (status !== undefined) {
        var statusElem = document.getElementById("auto-jb-status");
        if (statusElem) {
            statusElem.textContent = status;
        }
    }
}

/**
 * Start the jailbreak without a button press (setting "Jailbreak as soon as
 * the page opens"), on the progress screen instead of the log console.
 *
 * It starts at once. The only wait is for the appcache: while the check is
 * running (normally over by the time the page has loaded) and while an
 * update downloads; an exploit running beside a download took 13.5 s
 * instead of ~1.5 s. A finished update reloads into the new version first.
 *
 * If the kernel exploit already ran in this browser session, it opens the
 * payload list in sender-only mode instead (where auto mode can be turned
 * off). Kernel attempts are limited to AUTO_JB_MAX_ATTEMPTS per session.
 */
function startAutoJailbreak() {
    if (window.autoJbTimedOut) {
        return; // the failsafe already showed the landing page
    }
    var senderOnly = !!sessionStorage.getItem(SESSIONSTORE_KERNEL_EXPLOITED);
    var attempts = parseInt(sessionStorage.getItem(SESSIONSTORE_AUTO_JB_ATTEMPTS) || "0", 10);
    if (attempts >= AUTO_JB_MAX_ATTEMPTS) {
        showLandingPage();
        showToast("Auto jailbreak stopped after " + attempts + " attempts. Press Jailbreak to try again.", TOAST_ERROR_TIMEOUT);
        return;
    }

    var MAX_CHECK_MS = 5000; // a stalled update check must not block forever
    var MAX_DOWNLOAD_MS = 90000; // nor a stalled update download
    var t0 = Date.now();
    var downloadPercent = -1;
    if (window.applicationCache) {
        window.applicationCache.addEventListener("progress", function (e) {
            if (e.total) {
                downloadPercent = e.loaded >= e.total - 1 ? 99 : Math.round((e.loaded / e.total) * 100);
            }
        }, false);
    }

    function go() {
        window.autoJbWaiting = false;
        window.autoJailbreakStarted = true;
        sessionStorage.setItem(SESSIONSTORE_AUTO_JB_ATTEMPTS, String(attempts + 1));
        // A run that neither finishes nor fails: say so instead of hanging silently
        setTimeout(function () {
            autoJbStep(null, "Taking longer than usual. Restart the browser if nothing happens.");
        }, 60000);
        if (senderOnly) {
            autoJbStep("sender");
            run(true, false);
            return;
        }
        autoJbStep("webkit", attempts > 0 ? "Retrying..." : undefined);
        run(false, false);
    }

    function poll() {
        var cache = window.applicationCache;
        var status = cache && document.documentElement.hasAttribute("manifest") ? cache.status : -1;
        if (status === 4 && canRestartForUpdate()) { // UPDATEREADY: switch to the new version first
            autoJbStep(null, "Update saved, restarting...");
            if (restartForUpdate()) {
                return;
            }
        }
        var elapsed = Date.now() - t0;
        var checking = status === 2; // CHECKING
        var downloading = status === 3; // DOWNLOADING: ends in updateready or error
        if ((!downloading || elapsed >= MAX_DOWNLOAD_MS) && (!checking || elapsed >= MAX_CHECK_MS)) {
            go();
            return;
        }
        window.autoJbWaiting = true;
        if (downloading) {
            autoJbStep(null, downloadPercent >= 99
                ? "Saving the update. The page may stop responding for up to a minute; the jailbreak starts right after."
                : "Updating UMTX2" + (downloadPercent >= 0 ? " (" + downloadPercent + "%)" : "") +
                    ", the jailbreak starts right after...");
        }
        setTimeout(poll, 50);
    }

    poll();
}

// =====================================================
// === EVENT HANDLERS ===
// =====================================================

/**
 * Offline-copy (AppCache) updates, written for users who will press
 * anything: every message says what is going on and what to do, and the
 * page does what it can by itself. Nothing is ever locked: if this logic
 * goes wrong, the Jailbreak button must still work.
 * - Progress shows "23 of 68 files" (the browser does not say which file).
 *   The save phase blocks the page itself (WebKit stores the cache on the
 *   main thread; no timer runs, measured ~11 s for 15 MB on a PS5), so the
 *   message says up front that the page may stop responding, and a CSS
 *   spinner (transform animation, which can keep running while scripts are
 *   blocked) shows activity where the console allows it.
 * - When the update is in place, the page restarts into it by itself, if no
 *   jailbreak started and only once per browser session (after a deploy CDN
 *   edges can disagree for minutes, and repeated reloads crashed a console
 *   in testing). Otherwise the new version is used next time.
 */
/** Restart into the new offline copy if it is certainly safe (see above). */
function canRestartForUpdate() {
    try {
        if (sessionStorage.getItem(SESSIONSTORE_APPCACHE_RELOADED_KEY)) return false;
        var pending = sessionStorage.getItem(SESSIONSTORE_ON_LOAD_AUTORUN_KEY);
        if (pending && pending != "auto") return false; // a manual jailbreak is retrying
    } catch (err) {
        return false;
    }
    var landing = document.getElementById("pre-jb-view");
    return !window.exploitStarted && !!landing && landing.classList.contains("selected");
}

function restartForUpdate() {
    try {
        sessionStorage.setItem(SESSIONSTORE_APPCACHE_RELOADED_KEY, "1");
    } catch (err) {
        return false; // without the once-per-session flag a reload could loop
    }
    window.location.reload();
    return true;
}

function registerAppCacheEventHandlers() {
    var appCache = window.applicationCache;
    if (!appCache) {
        return; // browsers without AppCache (desktop testing)
    }

    var toast;
    var toastTimeout; // Track the timeout ID

    function createOrUpdateAppCacheToast(message, timeout) {
        if (timeout === undefined) timeout = -1;

        if (!toast) {
            toast = showToast(message, timeout);
        } else {
            updateToastMessage(toast, message);
        }

        // Clear any existing timeout before setting a new one
        if (toastTimeout) {
            clearTimeout(toastTimeout);
            toastTimeout = null;
        }

        if (timeout > 0) {
            toastTimeout = setTimeout(function () {
                removeToast(toast);
                toast = null;
                toastTimeout = null;
            }, timeout);
        }
    }

    /** Dismiss the current cache toast with a final message, then auto-remove. */
    function finishAppCacheToast(message, delay) {
        if (delay === undefined) delay = 2000;
        createOrUpdateAppCacheToast(message, delay);
    }

    // window.appCacheUpdating: an update is downloading or being saved (run()
    // only warns about it). window.appCacheSaving: the blocking save phase.
    function setBusy(on) {
        if (toast) {
            if (on) {
                toast.classList.add("toast-busy");
            } else {
                toast.classList.remove("toast-busy");
            }
        }
    }
    function updating(on) {
        window.appCacheUpdating = !!on;
        if (!on) {
            window.appCacheSaving = false;
            setBusy(false);
        }
    }
    function startSaving() {
        if (window.appCacheSaving) return;
        window.appCacheSaving = true;
        createOrUpdateAppCacheToast("Saving the offline copy. This can take up to a minute and the page may stop responding meanwhile; that is normal, please wait.");
        setBusy(true);
    }

    if (document.documentElement.hasAttribute("manifest")) {
        if (!navigator.onLine) {
            createOrUpdateAppCacheToast("No internet: using the copy saved on this console.", 3000);
        }
    }

    // First visit: everything is saved now
    appCache.addEventListener('cached', function (e) {
        updating(false);
        finishAppCacheToast("UMTX2 is saved on this console. It now works without internet too.", 4000);
    }, false);

    appCache.addEventListener('checking', function (e) {
        createOrUpdateAppCacheToast("Checking for updates...");
    }, false);

    appCache.addEventListener('downloading', function (e) {
        updating(true);
        createOrUpdateAppCacheToast("Updating the offline copy...");
        setBusy(true);
    }, false);

    appCache.addEventListener('error', function (e) {
        updating(false);
        if (navigator.onLine) {
            finishAppCacheToast("Could not check for updates. You can still jailbreak with the saved copy.", 5000);
        } else {
            finishAppCacheToast("No internet: using the copy saved on this console.", 3000);
        }
    }, false);

    appCache.addEventListener('noupdate', function (e) {
        updating(false);
        finishAppCacheToast("Up to date.", 1500);
    }, false);

    // The saved copy was deleted because the host no longer lists it (404/410)
    appCache.addEventListener('obsolete', function (e) {
        updating(false);
        if (canRestartForUpdate() && restartForUpdate()) {
            finishAppCacheToast("Restarting the page to save it again...", 3000);
            return;
        }
        finishAppCacheToast("The saved copy was removed. Close and reopen this page to save it again.", 10000);
    }, false);

    // WebKit posts 'progress' when an entry STARTS downloading, so the last
    // one (loaded == total - 1) covers the last download plus storing the
    // whole cache, which can take many seconds. loaded == total comes only
    // right before updateready/cached, which report the result.
    var stallTimer = null;
    appCache.addEventListener('progress', function (e) {
        if (stallTimer) {
            clearTimeout(stallTimer);
            stallTimer = null;
        }
        updating(true);
        if (!e.total) {
            createOrUpdateAppCacheToast("Updating the offline copy...");
            return;
        }
        if (e.loaded >= e.total - 1) {
            // last file, then the browser stores everything without events
            startSaving();
            return;
        }
        createOrUpdateAppCacheToast("Updating the offline copy: " + (e.loaded + 1) + " of " + e.total + " files");
        setBusy(true);
        stallTimer = setTimeout(function () {
            createOrUpdateAppCacheToast("The update is slow. You can still jailbreak; if nothing changes for a minute, close and reopen the page.");
        }, 60000);
    }, false);
    ['cached', 'updateready', 'noupdate', 'error', 'obsolete'].forEach(function (name) {
        appCache.addEventListener(name, function () {
            if (stallTimer) {
                clearTimeout(stallTimer);
                stallTimer = null;
            }
        }, false);
    });

    appCache.addEventListener('updateready', function (e) {
        if (window.applicationCache.status != window.applicationCache.UPDATEREADY) {
            return;
        }
        updating(false); // the save is over: drop the spinner before the final message
        if (window.autoJbWaiting) {
            return; // startAutoJailbreak() restarts the page itself
        }
        if (canRestartForUpdate()) {
            createOrUpdateAppCacheToast("Update saved. Restarting the page...", -1);
            setTimeout(function () {
                if (!canRestartForUpdate() || !restartForUpdate()) {
                    updating(false);
                    finishAppCacheToast("Update saved. It is used the next time you open this page.", 6000);
                }
            }, 1500);
            return;
        }
        updating(false);
        finishAppCacheToast("Update saved. It is used the next time you open this page.", 6000);
    }, false);
}

function registerL2ButtonHandler() {
    document.addEventListener("keydown", async function (event) {
        // Circle button (keyCode 1) - Go back (context-aware)
        if (event.keyCode === 1) {
            var versionView = document.getElementById('version-selection-view');
            if (versionView && versionView.classList.contains('selected')) {
                event.preventDefault();
                if (window.settingsMode) {
                    // In settings mode: version-selection → settings-view
                    populateSettingsGrid();
                    await switchPage("settings-view");
                } else {
                    // In post-JB mode: version-selection → payloads-view
                    await switchPage("payloads-view");
                }
                return;
            }

            // If on settings view, go back to pre-jb
            var settingsView = document.getElementById('settings-view');
            if (settingsView && settingsView.classList.contains('selected')) {
                event.preventDefault();
                closeSettings();
                return;
            }
        }

        // L2 button (keyCode 118) - Redirect
        if (event.keyCode === 118) {
            var lastRedirectorValue = localStorage.getItem(LOCALSTORE_REDIRECTOR_LAST_URL_KEY) || "http://";
            var redirectorValue = prompt("Enter url", lastRedirectorValue);

            // pressing cancel works as expected, but pressing the back button unfortunately is the same as pressing ok
            if (redirectorValue && redirectorValue !== "http://") {
                localStorage.setItem(LOCALSTORE_REDIRECTOR_LAST_URL_KEY, redirectorValue);
                window.location.href = redirectorValue;
            }
        }

        // R2 button (keyCode 119) - Licences modal toggle
        if (event.keyCode === 119) {
            event.preventDefault();

            // Visual feedback on the licences button
            var licensesBtn = document.querySelector('.licenses-btn');
            if (licensesBtn) {
                licensesBtn.classList.add('pressed');
                setTimeout(function () {
                    licensesBtn.classList.remove('pressed');
                }, 200);
            }

            // Toggle licenses modal
            var licensesModal = document.getElementById('licenses-modal');
            if (licensesModal && licensesModal.classList.contains('show')) {
                closeLicenses();
            } else {
                openLicenses();
            }
            return;
        }
    });
}

// Export to global scope
window.run = run;
window.registerAppCacheEventHandlers = registerAppCacheEventHandlers;
window.startAutoJailbreak = startAutoJailbreak;
/**
 * The full payload list (payload_map.js, loaded from the network after the
 * cached offline list) has arrived: redraw what shows payloads right now.
 * A redraw only rebuilds DOM; queued sends hold their own copies.
 */
window.onFullPayloadMap = function () {
    var payloadsView = document.getElementById("payloads-view");
    if (payloadsView && payloadsView.firstChild && window.payloadsViewMode !== undefined) {
        populatePayloadsPage(window.payloadsViewMode);
    }
    var settingsView = document.getElementById("settings-view");
    if (window.settingsMode && settingsView && settingsView.classList.contains("selected")) {
        populateSettingsGrid();
    }
    var licenses = document.getElementById("licenses-modal");
    if (licenses && licenses.classList.contains("show")) {
        populateLicensesContent();
    }
    renderAutoLaunchCard();
};

/**
 * Exploit-free check whether this console is already jailbroken.
 *
 * A normal page cannot test elfldr: browsers only reach a port by sending a
 * request, and elfldr takes what it receives as a payload. The bundled
 * elfldr (0.21) reads until the connection closes, so a probe would keep
 * it busy and then hand it the request text; newer elfldr builds (0.25+)
 * even run the file named in a GET request. elfldr is therefore checked
 * only after the WebKit exploit, by trying to bind its port (no data sent).
 *
 * What a page can test safely is a homebrew web UI: Payload Manager serves
 * one on 127.0.0.1:8084 only on a jailbroken console. If its icon loads,
 * the console is certainly jailbroken; if not, nothing is known and the
 * usual checks after the WebKit exploit apply.
 */
var PAYLOAD_MANAGER_URL = "http://127.0.0.1:8084/";

function detectRunningPayloadManager(callback) {
    var done = false;
    function finish(running) {
        if (done) return;
        done = true;
        callback(running);
    }
    try {
        var img = new Image();
        img.onload = function () { finish(true); };
        img.onerror = function () { finish(false); };
        setTimeout(function () { finish(false); }, 1500);
        // cache-buster: a cached icon must not look like a running server
        img.src = PAYLOAD_MANAGER_URL + "favicon.svg?t=" + Date.now();
    } catch (e) {
        finish(false);
    }
}

/**
 * Landing page for a console that is already jailbroken: one button, to our
 * payload list (sender-only mode, no kernel exploit). Payload Manager is
 * only the signal here, not a destination. A second kernel exploit would
 * crash the console, so the Jailbreak button is not offered.
 */
function showAlreadyJailbroken() {
    if (window.exploitStarted) return;
    window.alreadyJailbroken = true;
    var note = document.getElementById("already-jb-note");
    if (note) note.style.display = "";
    var jb = document.getElementById("run-jb");
    if (jb) {
        jb.textContent = "Go to payloads";
        jb.onclick = function () {
            if (window.exploitStarted) return;
            jb.textContent = "Opening payloads...";
            sessionStorage.setItem(SESSIONSTORE_GO_TO_PAYLOADS, "1");
            run(true);
        };
    }
    var wk = document.getElementById("run-wk-only");
    if (wk) wk.style.display = "none";
}

/** Status line of the "already jailbroken" landing page (failures). */
function alreadyJailbrokenStatus(text) {
    if (!window.alreadyJailbroken) return;
    var note = document.getElementById("already-jb-note");
    if (note) note.textContent = text;
}

/** Fade the landing buttons in once the check above is done. */
function revealLandingButtons() {
    document.documentElement.classList.remove("jb-checking");
}

/** Leave the auto jailbreak screen for the landing page. */
function showLandingPage() {
    document.documentElement.classList.remove("auto-jb");
}
window.registerL2ButtonHandler = registerL2ButtonHandler;
