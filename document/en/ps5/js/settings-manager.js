// @ts-check

/**
 * Payload visibility settings (payloadId → boolean).
 * @type {Object<string, boolean>}
 */
let payloadVisibility = {};

/**
 * Payload version overrides (payloadId → versionString).
 * @type {Object<string, string>}
 */
let payloadVersions = {};

/**
 * Load settings from localStorage.
 */
function loadSettings() {
    try {
        const visibility = localStorage.getItem(window.SETTINGS_PAYLOAD_VISIBILITY);
        const versions = localStorage.getItem(window.SETTINGS_PAYLOAD_VERSIONS);
        payloadVisibility = visibility ? JSON.parse(visibility) : {};
        payloadVersions = versions ? JSON.parse(versions) : {};
    } catch (e) {
        console.error("Error loading settings:", e);
        payloadVisibility = {};
        payloadVersions = {};
    }
}

/**
 * Save settings to localStorage.
 */
function saveSettings() {
    try {
        localStorage.setItem(window.SETTINGS_PAYLOAD_VISIBILITY, JSON.stringify(payloadVisibility));
        localStorage.setItem(window.SETTINGS_PAYLOAD_VERSIONS, JSON.stringify(payloadVersions));
    } catch (e) {
        console.error("Error saving settings:", e);
    }
}

/**
 * Check if a payload is visible.
 * Developer mode override allows showing all payloads.
 * @param {string} payloadId
 * @returns {boolean}
 */
function isPayloadVisible(payloadId) {
    if (window.devOptions.showAllPayloads) {
        return true;
    }
    return payloadVisibility[payloadId] !== false;
}

/**
 * Set payload visibility.
 * @param {string} payloadId
 * @param {boolean} visible
 */
function setPayloadVisible(payloadId, visible) {
    payloadVisibility[payloadId] = visible;
    saveSettings();
}

/**
 * Get selected version for a payload.
 * @param {string} payloadId
 * @returns {string|null}
 */
function getSelectedVersion(payloadId) {
    return payloadVersions[payloadId] || null;
}

/**
 * Set selected version for a payload.
 * @param {string} payloadId
 * @param {string} version
 */
function setSelectedVersion(payloadId, version) {
    if (version) {
        payloadVersions[payloadId] = version;
    } else {
        // Clear stale selection by removing the key entirely
        delete payloadVersions[payloadId];
    }
    saveSettings();
}

/**
 * Whether Payload Manager is sent automatically after a jailbreak.
 * Off by default.
 * @returns {boolean}
 */
function isAutoLaunchPayloadManager() {
    try {
        return localStorage.getItem(window.SETTINGS_AUTOLAUNCH_PLDMGR) === "true";
    } catch (e) {
        return false;
    }
}

/**
 * @param {boolean} enabled
 */
function setAutoLaunchPayloadManager(enabled) {
    try {
        localStorage.setItem(window.SETTINGS_AUTOLAUNCH_PLDMGR, enabled ? "true" : "false");
    } catch (e) {
        console.error("Error saving auto-launch setting:", e);
    }
}

/**
 * Whether the page starts the jailbreak on its own when it opens. Only in
 * effect together with the Payload Manager auto-launch. Off by default.
 * @returns {boolean}
 */
function isAutoJailbreak() {
    try {
        return isAutoLaunchPayloadManager() &&
            localStorage.getItem(window.SETTINGS_AUTO_JAILBREAK) === "true";
    } catch (e) {
        return false;
    }
}

/**
 * @param {boolean} enabled
 */
function setAutoJailbreak(enabled) {
    try {
        localStorage.setItem(window.SETTINGS_AUTO_JAILBREAK, enabled ? "true" : "false");
    } catch (e) {
        console.error("Error saving auto jailbreak setting:", e);
    }
}

/**
 * Whether the active version of a payload is in the offline (app)cache:
 * the payload is marked offlineCache and its default version is selected.
 * @param {Object} payload
 * @returns {boolean}
 */
function isAvailableOffline(payload) {
    if (!payload.offlineCache || !payload.versions) return false;
    var active = resolveActiveVersion(payload).version;
    var def = payload.versions.find(function (v) { return v.isDefault; });
    return !!def && def.version === active;
}

/**
 * payload_map in display order: payloads available offline first, then the
 * rest; inside each group by PAYLOAD_DISPLAY_ORDER, unknown ids last in
 * payload_map order.
 * @returns {Object[]}
 */
function getOrderedPayloads() {
    var order = window.PAYLOAD_DISPLAY_ORDER || [];
    var keyed = payload_map.map(function (p, index) {
        var rank = order.indexOf(p.id);
        return {
            payload: p,
            offline: isAvailableOffline(p) ? 0 : 1,
            rank: rank === -1 ? order.length : rank,
            index: index
        };
    });
    keyed.sort(function (a, b) {
        return (a.offline - b.offline) || (a.rank - b.rank) || (a.index - b.index);
    });
    return keyed.map(function (k) { return k.payload; });
}

/**
 * Resolve the active version info for a payload.
 * Returns filePath (new v2 format) with fallback to fileName (legacy).
 * @param {Object} payload
 * @returns {{version: string, fileName: string, filePath: string}}
 */
function resolveActiveVersion(payload) {
    if (payload.versions && payload.versions.length > 0) {
        const selectedVer = getSelectedVersion(payload.id);
        let verData = null;

        if (selectedVer) {
            verData = payload.versions.find(v => v.version === selectedVer);
        }

        if (!verData) {
            verData = payload.versions.find(v => v.isDefault) || payload.versions[0];
        }

        if (verData) {
            // v2 format: use filePath; fallback to "payloads/" + fileName for legacy
            const filePath = verData.filePath || ("payloads/" + verData.fileName);
            return {
                version: verData.version,
                fileName: verData.fileName,
                filePath: filePath
            };
        }
    }

    // Legacy fallback (should not happen with v2 payload_map.js)
    return {
        version: payload.version || "",
        fileName: payload.fileName || "",
        filePath: payload.fileName ? ("payloads/" + payload.fileName) : ""
    };
}

// Export to global scope
window.loadSettings = loadSettings;
window.saveSettings = saveSettings;
window.isPayloadVisible = isPayloadVisible;
window.setPayloadVisible = setPayloadVisible;
window.getSelectedVersion = getSelectedVersion;
window.setSelectedVersion = setSelectedVersion;
window.resolveActiveVersion = resolveActiveVersion;
window.isAutoLaunchPayloadManager = isAutoLaunchPayloadManager;
window.setAutoLaunchPayloadManager = setAutoLaunchPayloadManager;
window.isAutoJailbreak = isAutoJailbreak;
window.setAutoJailbreak = setAutoJailbreak;
window.isAvailableOffline = isAvailableOffline;
window.getOrderedPayloads = getOrderedPayloads;

// Load settings on script init
loadSettings();
