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
    window.exploitStarted = true;

    // Auto mode keeps its progress screen; the log console is for manual runs
    if (!document.documentElement.classList.contains("auto-jb")) {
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
                downloadPercent = Math.round((e.loaded / e.total) * 100);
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
        if (status === 4) { // UPDATEREADY: switch to the new version first
            autoJbStep(null, "Update ready, restarting...");
            window.location.reload();
            return;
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
            autoJbStep(null, "Updating UMTX2" + (downloadPercent >= 0 ? " (" + downloadPercent + "%)" : "") +
                ", the jailbreak starts right after...");
        }
        setTimeout(poll, 50);
    }

    poll();
}

// =====================================================
// === EVENT HANDLERS ===
// =====================================================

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

    if (document.documentElement.hasAttribute("manifest")) {
        if (!navigator.onLine) {
            createOrUpdateAppCacheToast('Offline.', 2000);
        }
    }

    appCache.addEventListener('cached', function (e) {
        finishAppCacheToast('Finished caching site.', 2000);
    }, false);

    appCache.addEventListener('checking', function (e) {
        createOrUpdateAppCacheToast("Checking for updates...");
    }, false);

    appCache.addEventListener('downloading', function (e) {
        createOrUpdateAppCacheToast('Downloading new cache...');
    }, false);

    appCache.addEventListener('error', function (e) {
        // only show error toast if we're online
        if (navigator.onLine) {
            finishAppCacheToast('Error while caching site.', 5000);
        } else {
            finishAppCacheToast('Offline.', 2000);
        }
    }, false);

    appCache.addEventListener('noupdate', function (e) {
        finishAppCacheToast('Cache is up-to-date.', 1500);
    }, false);

    appCache.addEventListener('obsolete', function (e) {
        finishAppCacheToast('Site is obsolete.', 5000);
    }, false);

    appCache.addEventListener('progress', function (e) {
        var percentage = Math.round((e.loaded / e.total) * 100);

        if (e.loaded == e.total) {
            // Download complete, dismiss toast — remaining processing is background work
            finishAppCacheToast('Cache downloaded successfully.', 2000);
        } else {
            createOrUpdateAppCacheToast('Downloading new cache... ' + percentage + '%');
        }
    }, false);

    appCache.addEventListener('updateready', function (e) {
        if (window.applicationCache.status == window.applicationCache.UPDATEREADY) {
            finishAppCacheToast('The site was updated. Refresh to switch to updated version.', 10000);
        }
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
/** Leave the auto jailbreak screen for the landing page. */
function showLandingPage() {
    document.documentElement.classList.remove("auto-jb");
}
window.registerL2ButtonHandler = registerL2ButtonHandler;
