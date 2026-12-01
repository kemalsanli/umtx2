// @ts-check

/**
 * Post-JB payloads view.
 * Populates the payloads grid after jailbreak and dispatches payload execution.
 * Version selection is done in Settings, not here - this view only displays the selected version.
 * Depends on: constants, settings-manager, firmware-compat, toast-notifications
 */

/**
 * Populate the post-jailbreak payloads grid.
 * Only shows VISIBLE payloads with their selected versions.
 * Clicking a payload DISPATCHES it for execution (original behavior).
 * Version selection is done in Settings - here we only show the selected version.
 * @param {boolean} [wkOnlyMode=false]
 */
function populatePayloadsPage(wkOnlyMode) {
    if (wkOnlyMode === undefined) wkOnlyMode = false;

    var payloadsView = document.getElementById('payloads-view');

    while (payloadsView.firstChild) {
        payloadsView.removeChild(payloadsView.firstChild);
    }

    // "Add UMTX2 to Media": one tap sends the launcher payload, which adds a
    // UMTX2 tile to the Media tab (or reports that it is already there).
    var launcher = payload_map.find(function (p) { return p.id === MEDIA_LAUNCHER_ID; });
    var mediaRow = null;
    if (launcher || isAutoJailbreak()) {
        mediaRow = document.createElement("div");
        mediaRow.className = "media-launcher-row";
        payloadsView.appendChild(mediaRow);
    }

    // Auto jailbreak on: the way to turn it off after a jailbreak (the
    // landing page with its switches is skipped in auto mode)
    if (isAutoJailbreak()) {
        var autoOff = document.createElement("a");
        autoOff.className = "media-launcher-btn auto-jb-off-btn";
        autoOff.tabIndex = 0;
        autoOff.textContent = "Auto jailbreak is on \u00b7 Turn off";
        autoOff.addEventListener("click", function () {
            setAutoJailbreak(false);
            renderAutoLaunchCard();
            if (autoOff.parentNode) {
                autoOff.parentNode.removeChild(autoOff);
            }
            showToast("Auto jailbreak off. Next time the page waits for the Jailbreak button.", TOAST_SUCCESS_TIMEOUT);
        });
        mediaRow.appendChild(autoOff);
    }

    if (launcher) {
        // Small pill on the right of a full-width row, styled like the
        // settings "Refresh" button

        var mediaButton = document.createElement("a");
        mediaButton.className = "media-launcher-btn";
        mediaButton.tabIndex = 0;
        mediaButton.title = "Adds a UMTX2 tile to the PS5 Media tab that opens this site";

        var plus = document.createElementNS("http://www.w3.org/2000/svg", "svg");
        plus.setAttribute("viewBox", "0 0 24 24");
        plus.setAttribute("width", "16");
        plus.setAttribute("height", "16");
        plus.setAttribute("fill", "none");
        plus.setAttribute("stroke", "currentColor");
        plus.setAttribute("stroke-width", "2.5");
        plus.setAttribute("stroke-linecap", "round");
        var plusPath = document.createElementNS("http://www.w3.org/2000/svg", "path");
        plusPath.setAttribute("d", "M12 5v14M5 12h14");
        plus.appendChild(plusPath);

        var mediaLabel = document.createElement("span");
        mediaLabel.textContent = "Add UMTX2 to Media";

        mediaButton.appendChild(plus);
        mediaButton.appendChild(mediaLabel);
        mediaRow.appendChild(mediaButton);
        mediaButton.addEventListener("click", function () {
            if (mediaButton.classList.contains("busy")) {
                return;
            }
            mediaButton.classList.add("busy");
            setTimeout(function () {
                mediaButton.classList.remove("busy");
            }, 5000);
            var version = resolveActiveVersion(launcher);
            var detail = {};
            for (var key in launcher) {
                detail[key] = launcher[key];
            }
            detail.version = version.version;
            detail.fileName = version.fileName;
            detail.filePath = version.filePath;
            window.dispatchEvent(new CustomEvent(MAINLOOP_EXECUTE_PAYLOAD_REQUEST, { detail: detail }));
        });
    }

    var orderedPayloads = getOrderedPayloads();
    for (var i = 0; i < orderedPayloads.length; i++) {
        var payload = orderedPayloads[i];

        if (wkOnlyMode && !payload.toPort && !payload.customAction) {
            continue;
        }

        // Use isFirmwareCompatible which respects dev mode bypass
        if (!isFirmwareCompatible(payload)) {
            continue;
        }

        // Skip payloads marked as willHideEveryTime - never show in UI under any circumstance
        if (payload.willHideEveryTime) {
            continue;
        }

        // Skip hidden payloads - they don't show in post-JB view
        if (!isPayloadVisible(payload.id)) {
            continue;
        }

        // Resolve active version
        var versionInfo = resolveActiveVersion(payload);
        var activeVersion = versionInfo.version;
        var activeFileName = versionInfo.fileName;
        var activeFilePath = versionInfo.filePath;

        var payloadButton = document.createElement("a");
        payloadButton.classList.add("btn");
        payloadButton.classList.add("w-100");
        payloadButton.tabIndex = 0;
        payloadButton.style.position = "relative";

        var payloadTitle = document.createElement("p");
        payloadTitle.classList.add("payload-btn-title");
        payloadTitle.textContent = payload.displayTitle;

        // Always show selected version as inline text badge
        // Version selection is done in Settings, not here
        var fwVersion = document.createElement("span");
        fwVersion.className = "fw-version";
        fwVersion.textContent = "v" + activeVersion;
        payloadTitle.appendChild(fwVersion);

        // Offline badge: this version is in the appcache and works without internet
        if (isAvailableOffline(payload)) {
            var offlineTag = document.createElement("span");
            offlineTag.className = "offline-badge offline-badge-inline";
            offlineTag.textContent = "Offline";
            payloadTitle.appendChild(offlineTag);
        }

        var payloadDescription = document.createElement("p");
        payloadDescription.classList.add("payload-btn-description");
        payloadDescription.textContent = payload.description;

        var payloadInfo = document.createElement("p");
        payloadInfo.classList.add("payload-btn-info");
        payloadInfo.textContent = payload.author;

        payloadButton.appendChild(payloadTitle);
        payloadButton.appendChild(payloadDescription);
        payloadButton.appendChild(payloadInfo);

        // Store active version as data attributes for dispatch
        payloadButton.setAttribute("data-active-version", activeVersion);
        payloadButton.setAttribute("data-active-filename", activeFileName);
        payloadButton.setAttribute("data-active-filepath", activeFilePath);

        // Click → DISPATCH PAYLOAD FOR EXECUTION (original behavior)
        // Read the currently active version from data attributes (may have been changed by dropdown)
        (function (p) {
            payloadButton.addEventListener("click", function () {
                var btn = this;
                var resolvedVer = btn.getAttribute("data-active-version") || activeVersion;
                var resolvedFn = btn.getAttribute("data-active-filename") || activeFileName;
                var resolvedFp = btn.getAttribute("data-active-filepath") || activeFilePath;

                // Create a copy with resolved version/fileName/filePath for dispatch
                var resolvedPayload = {};
                for (var key in p) {
                    resolvedPayload[key] = p[key];
                }
                resolvedPayload.version = resolvedVer;
                resolvedPayload.fileName = resolvedFn;
                resolvedPayload.filePath = resolvedFp;
                window.dispatchEvent(new CustomEvent(MAINLOOP_EXECUTE_PAYLOAD_REQUEST, { detail: resolvedPayload }));
            });
        })(payload);

        payloadsView.appendChild(payloadButton);
    }
}

// Export to global scope
window.populatePayloadsPage = populatePayloadsPage;
