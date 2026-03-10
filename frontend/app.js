// ABIS API Configuration
// Point ABIS_API_URL at Flask backend on the VM
const ABIS_API_URL = window.location.origin + '/api';
const TENANT_CODE = 'tech5';

// Backend base URL for helper integration and user profiles.
// This must be the same base as ABIS_API_URL, but without /api.
let BACKEND_BASE_URL = window.location.origin;

// Fingerprint Service Configuration - Windows Machine
// Use localhost if browser is on same PC as scanner, or use LAN IP if on different PC
const FINGERPRINT_SERVICE_URL = 'https://localhost:5001';

// Tablet fingerprint capture (Android + ADB)
const TABLET_DEVICE_ID = '100.92.223.80:5555';
const TABLET_FINGERPRINT_API = 'tablet_fingerprint_api.php';

// Iris Scanner Service Configuration - VPS
const IRIS_SERVICE_URL = window.location.origin + '/iris-api';

// Global state
let faceImageBase64 = null;
let cameraStream = null;
let scannerInitialized = false;
let fingerprintModal = null;
let fingerprintCaptureMode = 'livescanner';
let irisLeftImageBase64 = null;
let irisRightImageBase64 = null;
let captureSource = 'helper'; // 'browser' | 'helper'
let backendUserId = null; // optional mapping to backend user/profile for helper biometrics
const LOCATION_DATA_PATH = 'data/Comelec_Selection.csv';
let locationHierarchy = {};
let provinceLookup = new Map();
let allRegions = [];
let allProvinces = [];
let allCities = [];

// 10-Finger capture state
let capturedFingerprints = {
    RightThumb: null,
    RightIndex: null,
    RightMiddle: null,
    RightRing: null,
    RightLittle: null,
    LeftThumb: null,
    LeftIndex: null,
    LeftMiddle: null,
    LeftRing: null,
    LeftLittle: null
};

const FINGER_POSITIONS = [
    { type: 'RightThumb', label: 'Right Thumb' },
    { type: 'RightIndex', label: 'Right Index' },
    { type: 'RightMiddle', label: 'Right Middle' },
    { type: 'RightRing', label: 'Right Ring' },
    { type: 'RightLittle', label: 'Right Little' },
    { type: 'LeftThumb', label: 'Left Thumb' },
    { type: 'LeftIndex', label: 'Left Index' },
    { type: 'LeftMiddle', label: 'Left Middle' },
    { type: 'LeftRing', label: 'Left Ring' },
    { type: 'LeftLittle', label: 'Left Little' }
];

// DOM Elements
const form = document.getElementById('registrationForm');
const faceVideo = document.getElementById('faceVideo');
const faceCanvas = document.getElementById('faceCanvas');
const facePreview = document.getElementById('facePreview');
const faceImage = document.getElementById('faceImage');
const startFaceCameraBtn = document.getElementById('startFaceCamera');
const captureFaceBtn = document.getElementById('captureFace');
const retakeFaceBtn = document.getElementById('retakeFace');
const loadHelperFaceBtn = document.getElementById('loadHelperFace');
const faceStatus = document.getElementById('faceStatus');
const fingerprintPreview = document.getElementById('fingerprintPreview');
const fingerprintPlaceholder = document.getElementById('fingerprintPlaceholder');
// fingerprintGrid element is accessed dynamically in completeFingerprintCapture()
const captureFingerprintBtn = document.getElementById('captureFingerprint');
const captureFingerprintTabletBtn = document.getElementById('captureFingerprintTablet');
const startHelperCaptureBtn = document.getElementById('startHelperCapture');
const loadHelperFingerprintBtn = document.getElementById('loadHelperFingerprint');
const loadHelperIrisBtn = document.getElementById('loadHelperIris');
const tabletCaptureButtonDefaultHtml = captureFingerprintTabletBtn ? captureFingerprintTabletBtn.innerHTML : '';
const retakeFingerprintBtn = document.getElementById('retakeFingerprint');
const fingerprintStatus = document.getElementById('fingerprintStatus');
const irisPreview = document.getElementById('irisPreview');
const irisPlaceholder = document.getElementById('irisPlaceholder');
const irisLeftImage = document.getElementById('irisLeftImage');
const irisRightImage = document.getElementById('irisRightImage');
const captureIrisBtn = document.getElementById('captureIris');
const retakeIrisBtn = document.getElementById('retakeIris');
const irisStatus = document.getElementById('irisStatus');
const loadingOverlay = document.getElementById('loadingOverlay');
const successModal = document.getElementById('successModal');
const errorModal = document.getElementById('errorModal');
const createBackendProfileBtn = document.getElementById('createBackendProfileBtn');
const backendProfileStatus = document.getElementById('backendProfileStatus');

function getQrRegistrationData() {
    return window.qrRegistrationData || null;
}

function getInputValue(id, fallbackKey = id) {
    const el = document.getElementById(id);
    if (el) {
        return (el.value || '').trim();
    }
    const data = getQrRegistrationData();
    if (!data || data[fallbackKey] === undefined || data[fallbackKey] === null) {
        return '';
    }
    return String(data[fallbackKey]).trim();
}

function getRadioValue(name, fallbackKey = name) {
    const selected = document.querySelector(`input[name="${name}"]:checked`);
    if (selected) {
        return selected.value;
    }
    const data = getQrRegistrationData();
    return data && data[fallbackKey] ? data[fallbackKey] : '';
}

function getCheckboxValue(id, fallbackKey = id) {
    const el = document.getElementById(id);
    if (el) {
        return !!el.checked;
    }
    const data = getQrRegistrationData();
    return !!(data && data[fallbackKey]);
}

function getBirthdateParts() {
    const birthYear = getInputValue('birthYear');
    const birthMonth = getInputValue('birthMonth');
    const birthDay = getInputValue('birthDay');
    return { birthYear, birthMonth, birthDay };
}

// Initialize
document.addEventListener('DOMContentLoaded', () => {
    initializeFormHandlers();
    initializeFaceCapture();
    initializeFingerprintCapture();
    initializeIrisCapture();
    createFingerprintModal();
    loadLocationData();
    // Note: Health check removed due to Chrome Private Network Access blocking localhost from public IPs
    showFingerprintStatus('Choose PC scanner, tablet, or helper app to collect all 10 fingerprints.', 'info');
    initializeCaptureModeControls();
    initializeHelperIntegration();
    initializeBackendProfileControls();
});

// ============================================================================
// LOCATION DATA INITIALIZATION
// ============================================================================

async function loadLocationData() {
    try {
        const response = await fetch(LOCATION_DATA_PATH, { cache: 'no-store' });
        if (!response.ok) {
            throw new Error(`Failed to fetch location data (status: ${response.status})`);
        }
        const csvText = await response.text();
        parseLocationData(csvText);
        initializeLocationSelectors();
    } catch (error) {
        console.error('Unable to load location data from Comelec_Selection.csv:', error);
    }
}

function parseLocationData(csvText) {
    locationHierarchy = {};
    provinceLookup = new Map();
    const regionSet = new Set();
    const provinceSet = new Set();
    const citySet = new Set();

    const lines = csvText.split(/\r?\n/).filter((line) => line.trim().length);
    if (!lines.length) {
        return;
    }

    lines.shift(); // remove header

    lines.forEach((line) => {
        const columns = line.split(',').map((value) => value.trim());
        if (columns.length < 3) {
            return;
        }

        const [region, province, municipality] = columns;
        if (!region || !province || !municipality) {
            return;
        }

        regionSet.add(region);
        provinceSet.add(province);
        citySet.add(municipality);

        if (!locationHierarchy[region]) {
            locationHierarchy[region] = {};
        }
        if (!locationHierarchy[region][province]) {
            locationHierarchy[region][province] = {};
        }
        locationHierarchy[region][province][municipality] = true;

        if (!provinceLookup.has(province)) {
            provinceLookup.set(province, {
                region,
                cities: new Set()
            });
        }
        provinceLookup.get(province).cities.add(municipality);
    });

    allRegions = Array.from(regionSet).sort(localeSort);
    allProvinces = Array.from(provinceSet).sort(localeSort);
    allCities = Array.from(citySet).sort(localeSort);
}

function initializeLocationSelectors() {
    const selectors = [
        {
            regionInputId: 'region',
            provinceInputId: 'province',
            cityInputId: 'cityMunicipality',
            datalistPrefix: 'address'
        },
        {
            regionInputId: 'birthRegion',
            provinceInputId: 'birthProvince',
            cityInputId: 'birthCityMunicipality',
            datalistPrefix: 'birth'
        }
    ];

    selectors.forEach(setupLocationSelector);
}

function setupLocationSelector(config) {
    const { regionInputId, provinceInputId, cityInputId, datalistPrefix } = config;
    const regionInput = document.getElementById(regionInputId);
    const provinceInput = document.getElementById(provinceInputId);
    const cityInput = document.getElementById(cityInputId);

    if (!regionInput && !provinceInput && !cityInput) {
        return;
    }

    const datalists = {
        region: document.getElementById(`${datalistPrefix}RegionOptions`),
        province: document.getElementById(`${datalistPrefix}ProvinceOptions`),
        city: document.getElementById(`${datalistPrefix}CityOptions`)
    };

    updateDatalistOptions(datalists.region, allRegions);

    function getSelectedRegion() {
        return matchFromList(regionInput?.value, allRegions);
    }

    function getSelectedProvince(regionKey) {
        if (!provinceInput) {
            return null;
        }
        const options = regionKey ? getRegionProvinces(regionKey) : allProvinces;
        return matchFromList(provinceInput.value, options);
    }

    function updateProvinceOptions(clearDependents = true) {
        const regionKey = getSelectedRegion();
        if (provinceInput) {
            const provinces = regionKey ? getRegionProvinces(regionKey) : allProvinces;
            updateDatalistOptions(datalists.province, provinces);
            if (clearDependents && !isValueInList(provinceInput.value, provinces)) {
                provinceInput.value = '';
            }
        }
        updateCityOptions(clearDependents, regionKey);
    }

    function updateCityOptions(clearDependents = true, regionOverride = null) {
        const regionKey = regionOverride ?? getSelectedRegion();
        const provinceKey = getSelectedProvince(regionKey);
        if (cityInput) {
            const cities = getCityOptions(regionKey, provinceKey);
            updateDatalistOptions(datalists.city, cities);
            if (clearDependents && !isValueInList(cityInput.value, cities)) {
                cityInput.value = '';
            }
        }
    }

    updateProvinceOptions(false);

    regionInput?.addEventListener('input', () => updateProvinceOptions(true));
    regionInput?.addEventListener('change', () => updateProvinceOptions(true));
    provinceInput?.addEventListener('input', () => updateCityOptions(true));
    provinceInput?.addEventListener('change', () => updateCityOptions(true));
}

function updateDatalistOptions(datalist, options) {
    if (!datalist) {
        return;
    }
    datalist.innerHTML = '';
    const fragment = document.createDocumentFragment();
    options.forEach((option) => {
        const opt = document.createElement('option');
        opt.value = option;
        fragment.appendChild(opt);
    });
    datalist.appendChild(fragment);
}

function matchFromList(value, options) {
    if (!value) {
        return null;
    }
    const normalized = value.trim().toLowerCase();
    return options.find((option) => option.toLowerCase() === normalized) || null;
}

function isValueInList(value, options) {
    if (!value) {
        return false;
    }
    return options.some((option) => option.toLowerCase() === value.trim().toLowerCase());
}

function localeSort(a, b) {
    return a.localeCompare(b);
}

function uniqueSortedArray(values) {
    return Array.from(new Set(values)).sort(localeSort);
}

function getRegionProvinces(regionKey) {
    if (!regionKey || !locationHierarchy[regionKey]) {
        return [];
    }
    return Object.keys(locationHierarchy[regionKey]).sort(localeSort);
}

function getCityOptions(regionKey, provinceKey) {
    if (regionKey && provinceKey && locationHierarchy[regionKey]?.[provinceKey]) {
        return Object.keys(locationHierarchy[regionKey][provinceKey]).sort(localeSort);
    }

    if (provinceKey && provinceLookup.has(provinceKey)) {
        return Array.from(provinceLookup.get(provinceKey).cities).sort(localeSort);
    }

    if (regionKey && locationHierarchy[regionKey]) {
        const cities = [];
        Object.values(locationHierarchy[regionKey]).forEach((cityMap) => {
            cities.push(...Object.keys(cityMap));
        });
        return uniqueSortedArray(cities);
    }

    return allCities;
}

function initializeBackendProfileControls() {
    if (!createBackendProfileBtn) {
        return;
    }

    createBackendProfileBtn.addEventListener('click', async () => {
        if (backendProfileStatus) {
            backendProfileStatus.innerHTML = 'Creating backend profile...';
        }
        try {
            const userId = await ensureBackendUserId();
            if (userId) {
                const message = `Backend profile created. ID: ${userId}. You can now use the Tech5 helper app for biometrics.`;
                if (backendProfileStatus) {
                    backendProfileStatus.innerHTML = `<div style="padding:8px 12px;border-radius:4px;background:#e8f5e9;color:#2e7d32;font-size:14px;">${message}</div>`;
                } else {
                    console.log(message);
                }
            } else {
                const message =
                    'Could not create backend profile. Make sure at least Last Name and First Name are filled and the backend server is reachable.';
                if (backendProfileStatus) {
                    backendProfileStatus.innerHTML = `<div style="padding:8px 12px;border-radius:4px;background:#ffebee;color:#c62828;font-size:14px;">${message}</div>`;
                } else {
                    console.warn(message);
                }
            }
        } catch (error) {
            console.error('Error creating backend profile:', error);
            const message = 'Unexpected error while creating backend profile. See console for details.';
            if (backendProfileStatus) {
                backendProfileStatus.innerHTML = `<div style="padding:8px 12px;border-radius:4px;background:#ffebee;color:#c62828;font-size:14px;">${message}</div>`;
            }
        }
    });
}

// ============================================================================
// 10-FINGER CAPTURE MODAL - WINDOWS LIVESCANNER API
// ============================================================================

function createFingerprintModal() {
    fingerprintModal = document.createElement('div');
    fingerprintModal.id = 'fingerprintModal';
    fingerprintModal.style.cssText = `
        display: none;
        position: fixed;
        top: 0;
        left: 0;
        width: 100%;
        height: 100%;
        background: rgba(0, 0, 0, 0.8);
        z-index: 10000;
        justify-content: center;
        align-items: center;
        overflow-y: auto;
    `;

    const modalContent = document.createElement('div');
    modalContent.style.cssText = `
        background: white;
        border-radius: 12px;
        width: 95%;
        max-width: 1400px;
        max-height: 95vh;
        overflow-y: auto;
        position: relative;
        box-shadow: 0 10px 40px rgba(0,0,0,0.5);
        margin: 20px;
    `;

    modalContent.innerHTML = `
        <div style="padding: 24px; border-bottom: 2px solid #ddd; background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); color: white;">
            <h2 style="margin: 0 0 10px 0; font-size: 28px;">10-Finger Capture</h2>
            <p style="margin: 0; opacity: 0.9;">Capture all 10 fingerprints for complete enrollment</p>
        </div>

        <div id="scannerStatusModal" style="
            margin: 20px;
            padding: 16px;
            border-radius: 8px;
            background: #e3f2fd;
            color: #1976d2;
            border-left: 4px solid #2196f3;
            font-size: 15px;
        ">
            Initializing scanner...
        </div>

        <div style="padding: 20px;">
            <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(200px, 1fr)); gap: 16px; margin-bottom: 20px;">
                ${FINGER_POSITIONS.map(finger => `
                    <div class="finger-card" data-finger="${finger.type}" style="
                        border: 2px solid #ddd;
                        border-radius: 8px;
                        padding: 12px;
                        text-align: center;
                        background: white;
                        transition: all 0.3s;
                        cursor: pointer;
                    ">
                        <div class="finger-preview" style="
                            width: 100%;
                            height: 150px;
                            background: #f5f5f5;
                            border-radius: 4px;
                            margin-bottom: 8px;
                            display: flex;
                            align-items: center;
                            justify-content: center;
                            overflow: hidden;
                        ">
                            <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="#999" stroke-width="2">
                                <path d="M12 11c0 3.517-1.009 6.799-2.753 9.571m-3.44-2.04l.054-.09A13.916 13.916 0 0 0 8 11a4 4 0 1 1 8 0c0 1.017-.07 2.019-.203 3m-2.118 6.844A21.88 21.88 0 0 0 15.171 17m3.839 1.132c.645-2.266.99-4.659.99-7.132A8 8 0 0 0 8 4.07M3 15.364c.64-1.319 1-2.8 1-4.364 0-1.457.39-2.823 1.07-4"></path>
                            </svg>
                        </div>
                        <div style="font-weight: bold; color: #333; margin-bottom: 8px;">${finger.label}</div>
                        <button class="capture-btn" data-finger="${finger.type}" style="
                            width: 100%;
                            padding: 8px 16px;
                            background: #4CAF50;
                            color: white;
                            border: none;
                            border-radius: 4px;
                            cursor: pointer;
                            font-size: 14px;
                            font-weight: bold;
                        ">Capture</button>
                    </div>
                `).join('')}
            </div>

            <div style="text-align: center; padding-top: 20px; border-top: 2px solid #eee;">
                <div style="margin-bottom: 16px;">
                    <strong id="captureProgress">0 / 10 fingers captured</strong>
                </div>
                <div style="display: flex; gap: 12px; justify-content: center;">
                    <button id="completeFingerprintCapture" disabled style="
                        background: #4CAF50;
                        color: white;
                        border: none;
                        padding: 14px 32px;
                        border-radius: 6px;
                        cursor: pointer;
                        font-size: 16px;
                        font-weight: bold;
                        opacity: 0.5;
                    ">Complete & Save</button>
                    <button id="closeFingerprintModal" style="
                        background: #f44336;
                        color: white;
                        border: none;
                        padding: 14px 32px;
                        border-radius: 6px;
                        cursor: pointer;
                        font-size: 16px;
                        font-weight: bold;
                    ">Cancel</button>
                </div>
            </div>
        </div>
    `;

    fingerprintModal.appendChild(modalContent);
    document.body.appendChild(fingerprintModal);

    // Event listeners
    document.getElementById('closeFingerprintModal').addEventListener('click', closeFingerprintModal);
    document.getElementById('completeFingerprintCapture').addEventListener('click', completeFingerprintCapture);

    // Add capture button listeners
    document.querySelectorAll('.capture-btn').forEach(btn => {
        btn.addEventListener('click', (e) => {
            const fingerType = e.target.getAttribute('data-finger');
            captureSingleFinger(fingerType);
        });
    });

    fingerprintModal.addEventListener('click', (e) => {
        if (e.target === fingerprintModal) {
            if (confirm('Are you sure you want to cancel fingerprint capture?')) {
                closeFingerprintModal();
            }
        }
    });
}

async function openFingerprintModal(mode = 'livescanner') {
    fingerprintCaptureMode = mode;
    if (fingerprintModal) {
        fingerprintModal.style.display = 'flex';

        if (mode === 'tablet') {
            setFingerCardButtonsEnabled(false);
            updateScannerStatus('Tablet capture mode active. Complete the 4-4-2 capture on the tablet; this window will update automatically.', 'info');
            return;
        }

        setFingerCardButtonsEnabled(true);
        updateScannerStatus('Checking scanner connection...', 'info');

        // Initialize scanner
        try {
            const response = await fetch(`${FINGERPRINT_SERVICE_URL}/api/scanner/initialize`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' }
            });

            if (response.ok) {
                updateScannerStatus('Scanner ready! Click on any finger to start capturing.', 'success');
                scannerInitialized = true;
            } else {
                throw new Error('Scanner initialization failed');
            }
        } catch (error) {
            console.error('Scanner init error:', error);
            updateScannerStatus(`Error: Cannot connect to scanner service at ${FINGERPRINT_SERVICE_URL}. Make sure LiveScanner is running on Windows PC.`, 'error');
        }
    }
}

async function captureSingleFinger(fingerType) {
    const fingerCard = document.querySelector(`.finger-card[data-finger="${fingerType}"]`);
    const captureBtn = fingerCard.querySelector('.capture-btn');
    const preview = fingerCard.querySelector('.finger-preview');

    updateScannerStatus(`Capturing ${fingerType}... Place finger on scanner.`, 'info');
    captureBtn.disabled = true;
    captureBtn.textContent = 'Capturing...';

    try {
        // Call LiveScanner API to capture this finger
        const response = await fetch(`${FINGERPRINT_SERVICE_URL}/api/scanner/capture`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ captureType: fingerType })
        });

        if (!response.ok) {
            throw new Error(`Capture failed (${response.status})`);
        }

        const data = await response.json();
        console.log(`Captured ${fingerType}:`, data);

        // Store the fingerprint data
        capturedFingerprints[fingerType] = {
            dataUrl: data.dataUrl,
            bmpPath: data.bmpPath,
            wsqPath: data.wsqPath,
            base64: data.dataUrl.split(',')[1] // Extract base64 without prefix
        };

        // Update UI
        preview.innerHTML = `<img src="${data.dataUrl}" style="width: 100%; height: 100%; object-fit: cover;">`;
        fingerCard.style.borderColor = '#4CAF50';
        fingerCard.style.background = '#f1f8f4';
        captureBtn.textContent = 'Recapture';
        captureBtn.style.background = '#FF9800';
        captureBtn.disabled = false;

        updateScannerStatus(`${fingerType} captured successfully!`, 'success');
        updateCaptureProgress();

    } catch (error) {
        console.error(`Error capturing ${fingerType}:`, error);
        updateScannerStatus(`Failed to capture ${fingerType}: ${error.message}`, 'error');
        captureBtn.disabled = false;
        captureBtn.textContent = 'Retry';
        captureBtn.style.background = '#f44336';
    }
}

function updateCaptureProgress() {
    const captured = Object.values(capturedFingerprints).filter(f => f !== null).length;
    document.getElementById('captureProgress').textContent = `${captured} / 10 fingers captured`;

    const completeBtn = document.getElementById('completeFingerprintCapture');
    if (captured >= 10) {
        completeBtn.disabled = false;
        completeBtn.style.opacity = '1';
        completeBtn.style.cursor = 'pointer';
        updateScannerStatus('All 10 fingers captured! Click "Complete & Save" to continue.', 'success');
    } else {
        completeBtn.disabled = true;
        completeBtn.style.opacity = '0.5';
        completeBtn.style.cursor = 'not-allowed';
    }
}

function updateScannerStatus(message, type = 'info') {
    const statusEl = document.getElementById('scannerStatusModal');
    if (!statusEl) return;

    const colors = {
        success: { bg: '#e8f5e9', color: '#2e7d32', border: '#4caf50' },
        error: { bg: '#ffebee', color: '#c62828', border: '#f44336' },
        warning: { bg: '#fff3e0', color: '#e65100', border: '#ff9800' },
        info: { bg: '#e3f2fd', color: '#1565c0', border: '#2196f3' }
    };

    const c = colors[type];
    statusEl.style.background = c.bg;
    statusEl.style.color = c.color;
    statusEl.style.borderLeftColor = c.border;
    // Use innerHTML to render HTML content (safe since we control the source)
    statusEl.innerHTML = message;
}

function closeFingerprintModal() {
    if (fingerprintModal) {
        fingerprintModal.style.display = 'none';
    }
    fingerprintCaptureMode = 'livescanner';
    setFingerCardButtonsEnabled(true);
    // Don't reset captured fingerprints - they might want to reopen and continue
}

async function completeFingerprintCapture() {
    const captured = Object.values(capturedFingerprints).filter(f => f !== null).length;

    if (captured < 10) {
        alert(`Please capture all 10 fingerprints. Currently captured: ${captured}/10`);
        return;
    }

    try {
        updateScannerStatus('Compressing fingerprints to JPEG (like face capture)...', 'info');

        // Compress PNG images to JPEG format (same as face capture)
        // This significantly reduces size: PNG ~200KB → JPEG ~20-50KB per finger
        const compressionPromises = [];

        for (const [fingerType, data] of Object.entries(capturedFingerprints)) {
            if (data && data.dataUrl) {
                const promise = new Promise((resolve, reject) => {
                    const img = new Image();
                    img.onload = () => {
                        // Create canvas to convert PNG to JPEG (same as face capture)
                        const canvas = document.createElement('canvas');
                        canvas.width = img.width;
                        canvas.height = img.height;
                        const ctx = canvas.getContext('2d');
                        ctx.drawImage(img, 0, 0);

                        // Convert to JPEG at 90% quality (same as face capture)
                        const jpegDataUrl = canvas.toDataURL('image/jpeg', 0.9);
                        const jpegBase64 = jpegDataUrl.split(',')[1];

                        // Update with compressed JPEG base64
                        data.base64 = jpegBase64;
                        data.format = 'JPEG';

                        console.log(`${fingerType}: PNG ${data.dataUrl.split(',')[1].length} chars → JPEG ${jpegBase64.length} chars`);
                        resolve();
                    };
                    img.onerror = reject;
                    img.src = data.dataUrl;
                });
                compressionPromises.push(promise);
            }
        }

        await Promise.all(compressionPromises);
        console.log(`All ${compressionPromises.length} fingerprints compressed to JPEG (90% quality)`);

        renderFingerprintGrid();

        // Update buttons
        captureFingerprintBtn.style.display = 'none';
        retakeFingerprintBtn.style.display = 'inline-flex';

        showFingerprintStatus('All 10 fingerprints captured and compressed! (JPEG 90%)', 'success');
        closeFingerprintModal();

    } catch (error) {
        console.error('Error completing capture:', error);
        updateScannerStatus(`Error: ${error.message}`, 'error');
    }
}

function renderFingerprintGrid() {
    const fingerprintGrid = document.getElementById('fingerprintGrid');
    if (!fingerprintGrid) return;

    fingerprintGrid.innerHTML = '';

    // Debug: Log what's in capturedFingerprints
    console.log('🖼️ renderFingerprintGrid - capturedFingerprints keys:', Object.keys(capturedFingerprints));

    FINGER_POSITIONS.forEach((finger) => {
        const fingerInfo = capturedFingerprints[finger.type];
        if (!fingerInfo) return;

        console.log(`🖼️ Rendering ${finger.label} (key: ${finger.type}) - has data: ${!!fingerInfo}`);

        const dataUrl = fingerInfo.dataUrl
            ? fingerInfo.dataUrl
            : `data:image/${fingerInfo.format === 'JPEG' ? 'jpeg' : 'png'};base64,${fingerInfo.base64}`;

        const thumbnail = document.createElement('div');
        thumbnail.style.cssText = `
            text-align: center;
            border: 2px solid #4CAF50;
            border-radius: 4px;
            padding: 4px;
            background: #f9f9f9;
        `;
        thumbnail.innerHTML = `
            <img src="${dataUrl}" style="
                width: 100%;
                height: 80px;
                object-fit: cover;
                border-radius: 2px;
            ">
            <div style="
                font-size: 10px;
                margin-top: 4px;
                color: #333;
                font-weight: 500;
            ">${finger.label}</div>
        `;

        fingerprintGrid.appendChild(thumbnail);
    });
}

// ============================================================================
// FINGERPRINT CAPTURE - MODAL APPROACH
// ============================================================================

function initializeFingerprintCapture() {
    if (!captureFingerprintBtn) return; // Elements don't exist on this page
    captureFingerprintBtn.addEventListener('click', () => {
        if (captureSource === 'helper') {
            startHelperCapture(showFingerprintStatus);
            showFingerprintStatus('Opening Tech5 helper app for fingerprint capture...', 'info');
            return;
        }
        // Open the modal popup instead of API calls
        openFingerprintModal('livescanner');
    });
    if (captureFingerprintTabletBtn) {
        captureFingerprintTabletBtn.addEventListener('click', () => {
            if (captureSource === 'helper') {
                startHelperCapture(showFingerprintStatus);
                showFingerprintStatus('Opening Tech5 helper app for fingerprint capture...', 'info');
                return;
            }
            captureFingerprintsFromTablet();
        });
    }
    if (retakeFingerprintBtn) {
        retakeFingerprintBtn.addEventListener('click', resetFingerprintCapture);
    }
}

function initializeCaptureModeControls() {
    const radios = document.querySelectorAll('input[name="captureMode"]');
    radios.forEach((input) => {
        input.addEventListener('change', (e) => {
            captureSource = e.target.value;
        });
    });
}

function initializeHelperIntegration() {
    if (startHelperCaptureBtn) {
        startHelperCaptureBtn.addEventListener('click', () => startHelperCapture(showFingerprintStatus));
    }
    if (loadHelperFaceBtn) {
        loadHelperFaceBtn.addEventListener('click', () => loadHelperBiometricsFromBackend('face'));
    }
    if (loadHelperFingerprintBtn) {
        loadHelperFingerprintBtn.addEventListener('click', () => loadHelperBiometricsFromBackend('fingerprint'));
    }
    if (loadHelperIrisBtn) {
        loadHelperIrisBtn.addEventListener('click', () => loadHelperBiometricsFromBackend('iris'));
    }
}

function buildBackendUserIdQuery() {
    if (backendUserId === null || backendUserId === undefined || backendUserId === '') {
        return '';
    }
    return `?userId=${encodeURIComponent(backendUserId)}`;
}

async function ensureBackendUserId() {
    try {
        if (backendUserId) {
            return backendUserId;
        }

        const lastName = getInputValue('lastName');
        const firstName = getInputValue('firstName');
        const middleName = getInputValue('middleName');
        const suffix = getInputValue('suffix');

        if (!lastName || !firstName) {
            console.warn('ensureBackendUserId: lastName/firstName are required.');
            return null;
        }

        const nameParts = [lastName, firstName, middleName, suffix].filter((p) => p);
        const fullName = nameParts.join(' ');

        const { birthYear, birthMonth, birthDay } = getBirthdateParts();

        let birthdate = '';
        if (birthYear && birthMonth && birthDay) {
            birthdate = `${birthYear.padStart(4, '0')}-${birthMonth.padStart(2, '0')}-${birthDay.padStart(2, '0')}`;
        }

        const region = (document.getElementById('region')?.value || '').trim();
        const province = (document.getElementById('province')?.value || '').trim();
        const cityMunicipality = (document.getElementById('cityMunicipality')?.value || '').trim();
        const barangay = (document.getElementById('barangay')?.value || '').trim();
        const houseStreet = (document.getElementById('houseStreet')?.value || '').trim();

        const addressParts = [houseStreet, barangay, cityMunicipality, province, region].filter((p) => p);
        const address = addressParts.join(', ');

        const username = `${lastName}_${firstName}_${Date.now()}`;
        const password = `temp-${Math.random().toString(36).slice(2, 10)}`;

        console.log('ensureBackendUserId: creating backend user via /api/users', {
            username,
            hasBirthdate: !!birthdate,
            hasAddress: !!address
        });

        const createRes = await fetch(`${BACKEND_BASE_URL}/api/users`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ username, password })
        });

        if (!createRes.ok) {
            console.error('ensureBackendUserId: /api/users failed', createRes.status);
            return null;
        }

        const createData = await createRes.json();
        const userId = createData.id;
        backendUserId = userId;

        const profilePayload = {};
        if (fullName) profilePayload.full_name = fullName;
        if (birthdate) profilePayload.birthdate = birthdate;
        if (address) profilePayload.address = address;

        if (Object.keys(profilePayload).length > 0) {
            console.log('ensureBackendUserId: updating profile for user', userId, profilePayload);
            await fetch(`${BACKEND_BASE_URL}/api/users/${userId}/profile`, {
                method: 'PATCH',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(profilePayload)
            }).catch((err) => {
                console.warn('Failed to update backend user profile:', err);
            });
        }

        console.log('ensureBackendUserId: using backendUserId', backendUserId);
        return backendUserId;
    } catch (error) {
        console.error('ensureBackendUserId: unexpected error', error);
        return null;
    }
}

function startHelperCapture(statusReporter = showFingerprintStatus) {
    ensureBackendUserId()
        .then((userId) => {
            if (!userId) {
                showError(
                    'Unable to create a backend profile for helper capture. Make sure the backend server is running and reachable, then try again.'
                );
                return;
            }

            if (captureSource !== 'helper') {
                captureSource = 'helper';
            }

            const schemeUrl = `tech5capture://capture?userId=${encodeURIComponent(
                userId
            )}&backendBase=${encodeURIComponent(BACKEND_BASE_URL)}`;

            statusReporter('Attempting to open Tech5 helper app for biometric capture...', 'info');
            window.location.href = schemeUrl;
        })
        .catch((error) => {
            console.error('Failed to prepare backend user for helper capture:', error);
            showError(
                'Unexpected error while preparing backend profile for helper capture. See console for details.'
            );
        });
}

async function loadHelperBiometricsFromBackend(biometricType = 'all') {
    const statusMap = {
        face: showFaceStatus,
        fingerprint: showFingerprintStatus,
        iris: showIrisStatus,
        all: showFingerprintStatus
    };
    const labelMap = {
        face: 'face photo',
        fingerprint: 'fingerprints',
        iris: 'iris scans',
        all: 'biometrics'
    };
    const statusReporter = statusMap[biometricType] || showFingerprintStatus;
    const label = labelMap[biometricType] || 'biometrics';

    try {
        const userId = await ensureBackendUserId();
        if (!userId) {
            showError(
                'Please complete the required personal information (at least Last Name and First Name) before loading from the Tech5 helper app.'
            );
            return;
        }

        // SECURITY: Require birthdate for verification before loading biometrics
        const { birthYear, birthMonth, birthDay } = getBirthdateParts();

        if (!birthYear || !birthMonth || !birthDay) {
            showError(
                'For privacy protection, you must enter your complete birthdate before loading biometric data. Please fill in Year, Month, and Day of birth.'
            );
            return;
        }

        const birthdate = `${birthYear.padStart(4, '0')}-${birthMonth.padStart(2, '0')}-${birthDay.padStart(2, '0')}`;

        if (captureSource !== 'helper') {
            captureSource = 'helper';
        }

        statusReporter(`Loading ${label} from backend (helper capture)...`, 'info');
        let query = buildBackendUserIdQuery();
        if (query === '') {
            query = `?birthdate=${encodeURIComponent(birthdate)}`;
        } else {
            query += `&birthdate=${encodeURIComponent(birthdate)}`;
        }
        const res = await fetch(`${BACKEND_BASE_URL}/api/biometrics-preview${query}`);
        if (!res.ok) {
            if (res.status === 403) {
                const errorData = await res.json();
                throw new Error(errorData.error || 'Birthdate verification failed. Please verify your birthdate is correct.');
            }
            throw new Error(`HTTP ${res.status}`);
        }
        const data = await res.json();

        let hasMatch = false;

        // Face
        if ((biometricType === 'face' || biometricType === 'all') && data.face) {
            faceImageBase64 = data.face;
            faceImage.src = `data:image/jpeg;base64,${data.face}`;
            facePreview.style.display = 'block';
            faceVideo.style.display = 'none';
            startFaceCameraBtn.style.display = 'none';
            captureFaceBtn.style.display = 'none';
            retakeFaceBtn.style.display = 'inline-flex';
            hasMatch = true;
        }

        // Fingers
        if ((biometricType === 'fingerprint' || biometricType === 'all') && data.fingers) {
            Object.entries(data.fingers).forEach(([fingerType, base64]) => {
                if (!capturedFingerprints[fingerType]) {
                    capturedFingerprints[fingerType] = {};
                }
                capturedFingerprints[fingerType].base64 = base64;
                capturedFingerprints[fingerType].dataUrl = `data:image/jpeg;base64,${base64}`;
            });
            renderFingerprintGrid();
            fingerprintPreview.style.display = 'block';
            fingerprintPlaceholder.style.display = 'none';
            captureFingerprintBtn.style.display = 'none';
            retakeFingerprintBtn.style.display = 'inline-flex';
            hasMatch = true;
        }

        // Iris
        if ((biometricType === 'iris' || biometricType === 'all') && data.iris) {
            if (data.iris.Left) {
                irisLeftImageBase64 = data.iris.Left;
                irisLeftImage.src = `data:image/jpeg;base64,${data.iris.Left}`;
                hasMatch = true;
            }
            if (data.iris.Right) {
                irisRightImageBase64 = data.iris.Right;
                irisRightImage.src = `data:image/jpeg;base64,${data.iris.Right}`;
                hasMatch = true;
            }
            if (data.iris.Left || data.iris.Right) {
                irisPreview.style.display = 'block';
                irisPlaceholder.style.display = 'none';
                captureIrisBtn.style.display = 'none';
                retakeIrisBtn.style.display = 'inline-flex';
            }
        }

        if (hasMatch) {
            statusReporter(`${label} loaded from Tech5 helper capture.`, 'success');
        } else {
            statusReporter(`No ${label} found for the selected backend profile.`, 'warning');
        }
    } catch (error) {
        console.error('Error loading helper biometrics:', error);
        statusReporter(`Failed to load ${label} from backend: ${error.message}`, 'error');
    }
}

async function captureFingerprintsFromTablet() {
    if (!captureFingerprintTabletBtn) return;

    openFingerprintModal('tablet');
    setTabletButtonLoading(true, 'Retrieving from tablet...');
    showFingerprintStatus('Preparing tablet capture...', 'info');
    updateScannerStatus('Opening tablet fingerprint app...', 'info');

    try {
        // Record when this session started - only accept captures AFTER this time
        const sessionStartTime = Date.now();
        console.log('Tablet capture session started at:', new Date(sessionStartTime).toISOString());

        showFingerprintStatus('Launching fingerprint capture app on tablet...', 'info');
        updateScannerStatus('Opening fingerprint app on tablet...', 'info');
        await callTabletFingerprintAPI('start-app');

        // Wait a moment for app to fully launch
        await new Promise(resolve => setTimeout(resolve, 2000));

        // Show capture instructions and wait for user confirmation
        showFingerprintStatus('⏳ Waiting for you to complete the capture...', 'warning');

        const instructionsHTML = `
            <div style="padding: 20px; background: #fff3cd; border: 2px solid #ff9800; border-radius: 8px;">
                <strong style="font-size: 18px;">⚠️ CAPTURE SEQUENCE (CRITICAL!):</strong><br><br>

                <div style="background: white; padding: 15px; border-radius: 6px; margin: 10px 0;">
                    <strong style="color: #ff5722; font-size: 16px;">1. Tap "THUMBS" button FIRST</strong><br>
                    <span style="color: #666;">→ Capture both thumbs together</span><br><br>

                    <strong style="color: #2196F3; font-size: 16px;">2. Then tap "RIGHT HAND"</strong><br>
                    <span style="color: #666;">→ Capture 4 fingers (index, middle, ring, pinky)</span><br><br>

                    <strong style="color: #4CAF50; font-size: 16px;">3. Finally tap "LEFT HAND"</strong><br>
                    <span style="color: #666;">→ Capture 4 fingers (index, middle, ring, pinky)</span>
                </div>

                <div style="background: #ffebee; padding: 12px; border-radius: 6px; border-left: 4px solid #f44336; margin: 15px 0;">
                    ⛔ <strong>DO NOT tap "RIGHT HAND" or "LEFT HAND" first!</strong><br>
                    The app will skip thumbs and auto-exit with only 8 fingers.
                </div>

                <div id="tabletCaptureButtonArea" style="text-align: center; margin-top: 20px;">
                    <button id="tabletCaptureDoneBtn" style="
                        background: #4CAF50;
                        color: white;
                        border: none;
                        padding: 15px 40px;
                        border-radius: 8px;
                        font-size: 18px;
                        font-weight: bold;
                        cursor: pointer;
                        box-shadow: 0 4px 12px rgba(76,175,80,0.4);
                    ">✓ I've Completed the Capture - Download Now</button>
                </div>
            </div>
        `;

        updateScannerStatus(instructionsHTML, 'warning');

        // Wait for user to click done button (no timeout - wait forever)
        await new Promise((resolve) => {
            // Keep trying to find and attach to the button
            const attachButton = () => {
                const doneBtn = document.getElementById('tabletCaptureDoneBtn');
                if (doneBtn) {
                    doneBtn.onclick = () => {
                        doneBtn.disabled = true;
                        doneBtn.style.background = '#999';
                        doneBtn.textContent = '⏳ Downloading...';
                        resolve();
                    };
                } else {
                    // Button not found yet, try again in 200ms
                    setTimeout(attachButton, 200);
                }
            };

            // Start trying after a short delay for DOM to update
            setTimeout(attachButton, 100);
        });

        showFingerprintStatus('Searching for the latest capture on tablet...', 'info');
        updateScannerStatus('Looking for complete 10-finger capture (thumbs + right 4 + left 4)...', 'info');
        const listResponse = await callTabletFingerprintAPI('list-captures', { limit: 200 });
        const latestCapture = listResponse?.data?.latest;

        if (!latestCapture || !latestCapture.files || latestCapture.files.length < 10) {
            throw new Error('No complete 10-finger capture found. Make sure you completed all 3 steps (Thumbs → Right 4 → Left 4) on the tablet.');
        }

        const timestamps = latestCapture.timestamps;

        // Validate that at least one timestamp is from THIS session (after we launched the app)
        const allTimestamps = [
            parseInt(timestamps.left),
            parseInt(timestamps.right),
            parseInt(timestamps.thumbs)
        ];
        const newestTimestamp = Math.max(...allTimestamps);

        console.log('Session start:', new Date(sessionStartTime).toISOString());
        console.log('Newest capture:', new Date(newestTimestamp).toISOString());

        if (newestTimestamp < sessionStartTime) {
            throw new Error(
                `These fingerprints are from a previous session!\n\n` +
                `Session started: ${new Date(sessionStartTime).toLocaleTimeString()}\n` +
                `Capture was at: ${new Date(newestTimestamp).toLocaleTimeString()}\n\n` +
                `Please complete a NEW capture on the tablet now, then click the download button again.`
            );
        }

        showFingerprintStatus('Downloading segmented fingerprints from tablet...', 'info');
        updateScannerStatus('Downloading segmented fingerprints...', 'info');
        const pullResponse = await callTabletFingerprintAPI('pull-fingerprints', {
            left_timestamp: timestamps.left,
            right_timestamp: timestamps.right,
            thumbs_timestamp: timestamps.thumbs
        });
        const fingerprintSet = pullResponse?.data?.fingerprints || [];

        if (fingerprintSet.length < 10) {
            throw new Error(`Incomplete fingerprint set received (${fingerprintSet.length}/10).`);
        }

        const handMap = { R: 'Right', L: 'Left' };
        const fingerMap = { thumb: 'Thumb', index: 'Index', middle: 'Middle', ring: 'Ring', pinky: 'Little' };
        const mappedFingerprints = {};

        fingerprintSet.forEach((fp) => {
            const handCode = (fp.hand || '').toUpperCase();
            const fingerCode = (fp.finger || '').toLowerCase();
            const handLabel = handMap[handCode];
            const fingerLabel = fingerMap[fingerCode];

            if (!handLabel || !fingerLabel || !fp.base64) {
                return;
            }

            const canonicalKey = `${handLabel}${fingerLabel}`;
            mappedFingerprints[canonicalKey] = {
                dataUrl: `data:image/png;base64,${fp.base64}`,
                base64: fp.base64,
                source: 'tablet',
                timestamp: fp.timestamp
            };
        });

        const mappedCount = Object.keys(mappedFingerprints).length;
        if (mappedCount < 10) {
            throw new Error(`Expected 10 fingers but mapped ${mappedCount}. Make sure the tablet capture is complete.`);
        }

        Object.keys(capturedFingerprints).forEach((key) => {
            capturedFingerprints[key] = mappedFingerprints[key] || null;
        });

        renderFingerprintGrid();
        fingerprintPreview.style.display = 'block';
        fingerprintPlaceholder.style.display = 'none';
        captureFingerprintBtn.style.display = 'none';
        retakeFingerprintBtn.style.display = 'inline-flex';

        updateCaptureProgress();
        await completeFingerprintCapture();
        showFingerprintStatus('Fingerprints imported from tablet (JPEG 90%).', 'success');
        updateScannerStatus('Fingerprints imported from tablet.', 'success');
    } catch (error) {
        console.error('Tablet fingerprint capture failed:', error);
        showFingerprintStatus(error.message || 'Tablet fingerprint capture failed.', 'error');
        updateScannerStatus(error.message || 'Tablet fingerprint capture failed.', 'error');
    } finally {
        setTabletButtonLoading(false);
    }
}

async function callTabletFingerprintAPI(action, extraParams = {}) {
    const url = new URL(TABLET_FINGERPRINT_API, window.location.href);
    url.searchParams.set('action', action);
    if (TABLET_DEVICE_ID) {
        url.searchParams.set('device', TABLET_DEVICE_ID);
    }

    Object.entries(extraParams).forEach(([key, value]) => {
        if (value !== undefined && value !== null) {
            url.searchParams.set(key, value);
        }
    });

    const response = await fetch(url.toString(), { method: 'GET' });
    if (!response.ok) {
        throw new Error(`Tablet API ${action} failed (${response.status})`);
    }

    const payload = await response.json();
    if (!payload.success) {
        throw new Error(payload.message || 'Tablet API error');
    }

    return payload;
}

function setFingerCardButtonsEnabled(enabled) {
    document.querySelectorAll('#fingerprintModal .capture-btn').forEach((btn) => {
        btn.disabled = !enabled;
        btn.style.opacity = enabled ? '1' : '0.5';
        btn.style.cursor = enabled ? 'pointer' : 'not-allowed';
    });
}

function setTabletButtonLoading(isLoading, message = 'Working...') {
    if (!captureFingerprintTabletBtn) return;
    if (isLoading) {
        captureFingerprintTabletBtn.disabled = true;
        captureFingerprintTabletBtn.innerHTML = `<span style="margin-right:6px;">⏳</span>${message}`;
    } else {
        captureFingerprintTabletBtn.disabled = false;
        captureFingerprintTabletBtn.innerHTML = tabletCaptureButtonDefaultHtml || 'Capture Fingerprint Using Tablet';
    }
}

async function checkFingerprintServiceHealth() {
    try {
        const response = await fetch(`${FINGERPRINT_SERVICE_URL}/api/scanner/status`, {
            method: 'GET',
            mode: 'cors'
        });

        if (response.ok) {
            const data = await response.json();
            console.log('Scanner status:', data);

            if (data.deviceConnected) {
                if (data.initialized) {
                    scannerInitialized = true;
                    showFingerprintStatus('Fingerprint scanner ready - Click to open scanner', 'success');
                } else {
                    showFingerprintStatus('Scanner connected - Click to open scanner', 'warning');
                }
            } else {
                showFingerprintStatus('Scanner not detected. Connect device and click to try.', 'warning');
            }
        } else {
            showFingerprintStatus('Scanner service not running on localhost:5001', 'error');
        }
    } catch (error) {
        console.warn('Fingerprint service not available:', error);
        showFingerprintStatus(
            'LiveScanner.Web service not running. Please start it on Windows PC (https://localhost:5001)',
            'error'
        );
    }
}

function resetFingerprintCapture() {
    // Reset captured fingerprints
    for (const key in capturedFingerprints) {
        capturedFingerprints[key] = null;
    }
    window.allFingerprintData = null;

    fingerprintPreview.style.display = 'none';
    fingerprintPlaceholder.style.display = 'block';
    captureFingerprintBtn.style.display = 'inline-flex';
    retakeFingerprintBtn.style.display = 'none';
    showFingerprintStatus('Use the scanner or tablet button to capture all 10 fingerprints.', 'info');
}

function showFaceStatus(message, type = 'info') {
    if (!faceStatus) {
        return;
    }
    const statusColors = {
        success: '#10b981',
        error: '#ef4444',
        warning: '#f59e0b',
        info: '#3b82f6'
    };

    faceStatus.innerHTML = `
        <div style="
            padding: 8px 12px;
            border-radius: 4px;
            background: ${statusColors[type]}15;
            color: ${statusColors[type]};
            font-size: 14px;
            margin-top: 8px;
        ">
            ${message}
        </div>
    `;
}

function showFingerprintStatus(message, type = 'info') {
    const statusColors = {
        success: '#10b981',
        error: '#ef4444',
        warning: '#f59e0b',
        info: '#3b82f6'
    };

    fingerprintStatus.innerHTML = `
        <div style="
            padding: 8px 12px;
            border-radius: 4px;
            background: ${statusColors[type]}15;
            color: ${statusColors[type]};
            font-size: 14px;
            margin-top: 8px;
        ">
            ${message}
        </div>
    `;
}

// ============================================================================
// FACE CAPTURE (Unchanged)
// ============================================================================

function initializeFormHandlers() {
    if (!form) {
        return;
    }
    document.querySelectorAll('input[name="civilStatus"]').forEach(radio => {
        radio.addEventListener('change', (e) => {
            const spouseNameGroup = document.getElementById('spouseNameGroup');
            spouseNameGroup.style.display = e.target.value === 'Married' ? 'block' : 'none';
        });
    });

    form.addEventListener('submit', handleFormSubmit);

    form.addEventListener('reset', () => {
        resetFaceCapture();
        resetFingerprintCapture();
        faceImageBase64 = null;
        fingerprintImageBase64 = null;
    });
}

function initializeFaceCapture() {
    if (!startFaceCameraBtn) return; // Elements don't exist on this page
    startFaceCameraBtn.addEventListener('click', startCamera);
    captureFaceBtn.addEventListener('click', captureFacePhoto);
    retakeFaceBtn.addEventListener('click', resetFaceCapture);
}

async function startCamera() {
    if (captureSource === 'helper') {
        // In helper mode, delegate to Tech5 helper app instead of using the local camera.
        startHelperCapture(showFaceStatus);
        return;
    }
    try {
        cameraStream = await navigator.mediaDevices.getUserMedia({
            video: {
                width: { ideal: 1280 },
                height: { ideal: 720 },
                facingMode: 'user'
            }
        });

        faceVideo.srcObject = cameraStream;
        faceVideo.style.display = 'block';
        startFaceCameraBtn.style.display = 'none';
        captureFaceBtn.style.display = 'inline-flex';
    } catch (error) {
        console.error('Error accessing camera:', error);
        showError('Unable to access camera. Please ensure you have granted camera permissions.');
    }
}

function captureFacePhoto() {
    if (captureSource === 'helper') {
        // Delegate to Tech5 helper app for face capture when in helper mode.
        startHelperCapture(showFaceStatus);
        return;
    }
    const context = faceCanvas.getContext('2d');
    faceCanvas.width = faceVideo.videoWidth;
    faceCanvas.height = faceVideo.videoHeight;

    context.drawImage(faceVideo, 0, 0);

    faceImageBase64 = faceCanvas.toDataURL('image/jpeg', 0.9).split(',')[1];

    faceImage.src = 'data:image/jpeg;base64,' + faceImageBase64;
    facePreview.style.display = 'block';
    faceVideo.style.display = 'none';

    captureFaceBtn.style.display = 'none';
    retakeFaceBtn.style.display = 'inline-flex';

    stopCamera();
}

function resetFaceCapture() {
    faceImageBase64 = null;
    facePreview.style.display = 'none';
    faceVideo.style.display = 'none';
    startFaceCameraBtn.style.display = 'inline-flex';
    captureFaceBtn.style.display = 'none';
    retakeFaceBtn.style.display = 'none';
    stopCamera();
}

function stopCamera() {
    if (cameraStream) {
        cameraStream.getTracks().forEach(track => track.stop());
        cameraStream = null;
    }
}

// ============================================================================
// FORM SUBMISSION AND ABIS (Rest of the code remains the same)
// ============================================================================

async function handleFormSubmit(e) {
    e.preventDefault();

    const formData = getFormData();

    if (!document.getElementById('lastName') && !window.qrRegistrationConfirmed) {
        showError('Please confirm the QR registration data before submitting.');
        return;
    }

    if (!validateFormData(formData)) {
        return;
    }

    showLoading(true);

    try {
        // If using the Tech5 helper app, delegate enrollment to the backend using
        // images already uploaded to Bio_Images via /api/upload-biometrics.
        if (captureSource === 'helper') {
            const userId = await ensureBackendUserId();
            if (!userId) {
                throw new Error('Unable to create backend profile for helper enrollment.');
            }

            // Verify that biometrics exist on the backend for this profile.
            const statusRes = await fetch(`${BACKEND_BASE_URL}/api/biometrics-status?userId=${encodeURIComponent(userId)}`);
            if (!statusRes.ok) {
                throw new Error(`Failed to check biometrics status (HTTP ${statusRes.status})`);
            }
            const statusData = await statusRes.json();
            if (!statusData.anyBiometrics) {
                throw new Error('No biometrics found for this backend profile. Please capture via the Tech5 helper app and try again.');
            }

            // CHECK FOR DUPLICATE BEFORE ENROLLING (cascade: face first, then fingerprints)
            console.log('🔍 Step 1: Checking for duplicate face via backend...');
            try {
                // Get birthdate for verification
                const { birthYear, birthMonth, birthDay } = getBirthdateParts();
                const birthdate = `${birthYear.padStart(4, '0')}-${birthMonth.padStart(2, '0')}-${birthDay.padStart(2, '0')}`;

                // Get biometrics preview to check face and fingerprints separately
                const previewRes = await fetch(`${BACKEND_BASE_URL}/api/biometrics-preview?userId=${encodeURIComponent(userId)}&birthdate=${encodeURIComponent(birthdate)}`);
                if (previewRes.ok) {
                    const bioData = await previewRes.json();

                    // Step 1: Check face only
                    if (bioData.face) {
                        const faceCheck = await checkForDuplicate(bioData.face);
                        if (faceCheck.isDuplicate) {
                            showLoading(false);
                            showError(
                                `This face is already registered!\n\n` +
                                `Matched Encounter ID: ${faceCheck.matchedEncounterId}\n` +
                                `Match Score: ${faceCheck.matchScore.toFixed(2)}\n` +
                                `Match Type: Face Recognition\n\n` +
                                `Please verify your identity or contact the administrator if this is an error.`
                            );
                            return;
                        }
                        console.log('✅ No duplicate face found');
                    }

                    // Step 2: Check fingerprints only (if face didn't match)
                    console.log('🔍 Step 2: Checking for duplicate fingerprints via backend...');
                    if (bioData.fingers && Object.keys(bioData.fingers).length > 0) {
                        const fingerprintCheck = await checkFingerprintsForDuplicate(bioData.fingers);
                        if (fingerprintCheck.isDuplicate) {
                            showLoading(false);
                            showError(
                                `This person is already registered!\n\n` +
                                `Matched Encounter ID: ${fingerprintCheck.matchedEncounterId}\n` +
                                `Match Score: ${fingerprintCheck.matchScore.toFixed(2)}\n` +
                                `Match Type: Fingerprint\n\n` +
                                `Please verify your identity or contact the administrator if this is an error.`
                            );
                            return;
                        }
                        console.log('✅ No duplicate fingerprints found');
                    }

                    console.log('✅ All duplicate checks passed');
                }
            } catch (dupError) {
                console.log('Duplicate check failed (proceeding with enrollment):', dupError.message);
            }

            console.log('Submitting backend enroll using helper-captured biometrics for userId', userId);

            // Generate encounter ID (no suffix needed)
            const backendPersonId = generatePersonId(formData);
            const backendEncounterId = backendPersonId;

            const enrollRes = await fetch(`${BACKEND_BASE_URL}/api/enroll`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    userId: userId,
                    encounter_id: backendEncounterId
                })
            });
            if (!enrollRes.ok) {
                throw new Error(`Backend enroll failed (HTTP ${enrollRes.status})`);
            }
            const enrollData = await enrollRes.json();

            try {
                const voterData = await saveVoterData(formData, backendEncounterId, backendPersonId);
                showSuccess({
                    success: true,
                    encounterId: backendEncounterId,
                    personId: backendPersonId,
                    transactionId: enrollData.tid || null,
                    voterId: voterData.voterId
                });
            } catch (saveError) {
                console.error('Warning: Enrollment succeeded but voter data save failed:', saveError);
                showSuccess({
                    success: true,
                    encounterId: backendEncounterId,
                    personId: backendPersonId,
                    transactionId: enrollData.tid || null
                });
            }
            return;
        }

        if (!faceImageBase64) {
            // Temporarily suppress the registration error modal for missing face capture.
            showLoading(false);
            console.warn('Face capture required before submitting.');
            return;
        }

        // Check if all 10 fingerprints are captured
        const capturedCount = Object.values(capturedFingerprints).filter(f => f !== null).length;
        if (capturedCount < 10) {
            showError(`Please capture all 10 fingerprints before submitting. Currently captured: ${capturedCount}/10`);
            return;
        }

        // CHECK FOR DUPLICATE FACE FIRST
        console.log('🔍 Step 1: Checking for duplicate face...');
        const faceCheck = await checkForDuplicate(formData.faceImage);

        if (faceCheck.isDuplicate) {
            showLoading(false);
            showError(
                `This face is already registered!\n\n` +
                `Matched Encounter ID: ${faceCheck.matchedEncounterId}\n` +
                `Match Score: ${faceCheck.matchScore.toFixed(2)}\n` +
                `Match Type: Face Recognition\n\n` +
                `Please verify your identity or contact the administrator if this is an error.`
            );
            return;
        }

        console.log('✅ No duplicate face found');

        // CHECK FOR DUPLICATE FINGERPRINTS (if face didn't match)
        console.log('🔍 Step 2: Checking for duplicate fingerprints...');
        try {
            const fingerprintCheck = await checkFingerprintsForDuplicate(formData.fingerprints);

            if (fingerprintCheck.isDuplicate) {
                showLoading(false);
                showError(
                    `This person is already registered!\n\n` +
                    `Matched Encounter ID: ${fingerprintCheck.matchedEncounterId}\n` +
                    `Match Score: ${fingerprintCheck.matchScore.toFixed(2)}\n` +
                    `Match Type: Fingerprint\n\n` +
                    `Please verify your identity or contact the administrator if this is an error.`
                );
                return;
            }

            console.log('✅ No duplicate fingerprints found');
        } catch (fingerprintError) {
            console.warn('⚠️ Fingerprint duplicate check failed, proceeding with enrollment:', fingerprintError);
        }

        console.log('✅ All duplicate checks passed, proceeding with enrollment...');

        // Use ENROLL_ALL to send all biometrics in a single request
        // This ensures proper multimodal linking and better performance
        const personId = generatePersonId(formData);
        const encounterId = personId; // No suffix - just use person ID
        const timestamp = Date.now();

        // Prepare fingerprint data
        const fingerPositionMap = {
            'RightThumb': '1', 'RightIndex': '2', 'RightMiddle': '3', 'RightRing': '4', 'RightLittle': '5',
            'LeftThumb': '6', 'LeftIndex': '7', 'LeftMiddle': '8', 'LeftRing': '9', 'LeftLittle': '10'
        };

        const fingerData = [];
        for (const [fingerType, fingerInfo] of Object.entries(formData.fingerprints)) {
            if (fingerInfo && fingerInfo.base64) {
                fingerData.push({
                    pos: fingerPositionMap[fingerType],
                    data: fingerInfo.base64
                });
            }
        }

        // Prepare iris data (if captured)
        const irisData = [];
        if (formData.irisLeft) {
            irisData.push({
                pos: "1",
                data: formData.irisLeft
            });
        }
        if (formData.irisRight) {
            irisData.push({
                pos: "2",
                data: formData.irisRight
            });
        }

        // ENROLL_ALL - Single request with all biometric modalities
        const enrollAllRequest = {
            tid: `Enroll_All_${timestamp}`,
            encounter_id: encounterId,
            request_type: "Enroll",
            response: true,
            faceThreshold: 6.0,
            fingerThreshold: 0.2,
            irisThreshold: 0.2,
            maxResults: 10.0,
            face_data: [{ pos: "F", data: formData.faceImage }],
            finger_data: {
                live_scan_plain: fingerData
            }
        };

        // Only add iris_data if iris was captured
        if (irisData.length > 0) {
            enrollAllRequest.iris_data = irisData;
        }

        // NOTE: Do NOT pre-create person/encounter records.
        // ABIS creates these records itself during enrollment.
        // Pre-creating causes "Record already exists" errors in ABIS.

        console.log(`Enrolling all biometrics (face + ${fingerData.length} fingers${irisData.length > 0 ? ' + ' + irisData.length + ' iris' : ''})...`);

        const enrollResponse = await fetch(`${ABIS_API_URL}/processRequest`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(enrollAllRequest)
        });

        if (!enrollResponse.ok) {
            throw new Error(`Enrollment failed! status: ${enrollResponse.status}`);
        }

        const enrollResult = await enrollResponse.json();
        if (enrollResult.response !== "true" && enrollResult.response !== true) {
            throw new Error('Enrollment returned error: ' + JSON.stringify(enrollResult));
        }
        console.log('✅ All biometrics enrolled successfully');

        // SAVE VOTER PERSONAL DATA
        try {
            const voterData = await saveVoterData(formData, encounterId, personId);
            showSuccess({
                success: true,
                encounterId: encounterId,
                personId: personId,
                transactionId: enrollResult.tid,
                voterId: voterData.voterId
            });
        } catch (saveError) {
            console.error('Warning: Biometric saved but personal data failed:', saveError);
            showSuccess({
                success: true,
                encounterId: encounterId,
                personId: personId,
                transactionId: enrollResult.tid
            });
        }
    } catch (error) {
        console.error('Enrollment error:', error);
        showError('An error occurred during registration: ' + error.message);
    } finally {
        showLoading(false);
    }
}

function getFormData() {
    return {
        lastName: getInputValue('lastName'),
        firstName: getInputValue('firstName'),
        middleName: getInputValue('middleName'),
        suffix: getInputValue('suffix'),
        region: getInputValue('region'),
        province: getInputValue('province'),
        cityMunicipality: getInputValue('cityMunicipality'),
        barangay: getInputValue('barangay'),
        houseStreet: getInputValue('houseStreet'),
        citizenship: getRadioValue('citizenship'),
        sex: getRadioValue('sex'),
        birthMonth: getInputValue('birthMonth'),
        birthDay: getInputValue('birthDay'),
        birthYear: getInputValue('birthYear'),
        birthRegion: getInputValue('birthRegion'),
        birthProvince: getInputValue('birthProvince'),
        birthCityMunicipality: getInputValue('birthCityMunicipality'),
        residenceYearsCity: getInputValue('residenceYearsCity'),
        residenceMonthsCity: getInputValue('residenceMonthsCity'),
        residenceYearsPH: getInputValue('residenceYearsPH'),
        occupation: getInputValue('occupation'),
        civilStatus: getRadioValue('civilStatus'),
        spouseName: getInputValue('spouseName'),
        fatherName: getInputValue('fatherName'),
        motherMaidenName: getInputValue('motherMaidenName'),
        contactNo: getInputValue('contactNo'),
        email: getInputValue('email'),
        indigenousPeople: getCheckboxValue('indigenousPeople'),
        illiterate: getCheckboxValue('illiterate'),
        seniorCitizen: getCheckboxValue('seniorCitizen'),
        pwd: getCheckboxValue('pwd'),
        faceImage: faceImageBase64,
        fingerprints: capturedFingerprints,  // All 10 fingerprints
        irisLeft: irisLeftImageBase64,
        irisRight: irisRightImageBase64
    };
}

function validateFormData(data) {
    if (!data.birthYear || !data.birthMonth || !data.birthDay) {
        showError('Birthdate is required to continue.');
        return false;
    }
    const birthDate = new Date(data.birthYear, data.birthMonth - 1, data.birthDay);
    const age = calculateAge(birthDate);

    if (age < 18) {
        showError('You must be at least 18 years old to register as a voter.');
        return false;
    }

    if (age > 150) {
        showError('Please enter a valid date of birth.');
        return false;
    }

    return true;
}

function calculateAge(birthDate) {
    const today = new Date();
    let age = today.getFullYear() - birthDate.getFullYear();
    const monthDiff = today.getMonth() - birthDate.getMonth();

    if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < birthDate.getDate())) {
        age--;
    }

    return age;
}

// enrollToABIS function removed - logic moved inline in handleFormSubmit()

async function checkForDuplicate(faceImageBase64) {
    try {
        const identifyRequest = {
            tid: `Identification_${Date.now()}`,
            // Do NOT include encounter_id for Identification - ABIS will reject it
            request_type: "Identification",
            response: true,
            faceThreshold: 6.0,
            fingerThreshold: 0.2,
            irisThreshold: 0.2,
            maxResults: 10,
            face_data: [{ pos: "F", data: faceImageBase64 }]
        };

        console.log('Checking for duplicate face...');
        const response = await fetch(`${ABIS_API_URL}/processRequest`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(identifyRequest)
        });

        if (!response.ok) {
            console.warn('Duplicate check failed, proceeding with enrollment');
            return { isDuplicate: false };
        }

        const result = await response.json();
        console.log('Duplicate check result:', result);

        // Parse the response field (it's a JSON string, not an object)
        let responseData;
        try {
            responseData = typeof result.response === 'string' ? JSON.parse(result.response) : result.response;
        } catch (e) {
            console.error('Failed to parse response:', e);
            return { isDuplicate: false };
        }

        // Check if there are matches - ABIS returns face matches in response.face.FACE_OMNI_MATCH
        // or response.scores.fused_scores (both are objects with encounter_id as key and score as value)
        const faceMatches = responseData?.face?.FACE_OMNI_MATCH || responseData?.scores?.fused_scores;

        if (faceMatches && Object.keys(faceMatches).length > 0) {
            // Get the best match (lowest score = best match in face recognition)
            const entries = Object.entries(faceMatches);
            entries.sort((a, b) => a[1] - b[1]); // Sort by score ascending (lower is better)

            const [matchedEncounterId, matchScore] = entries[0];
            console.log('Found matching face:', matchedEncounterId, 'score:', matchScore);

            // Only consider it a duplicate if score is below threshold
            // In face recognition, LOWER scores mean BETTER matches
            // Using 20.0 threshold to account for varying image quality (webcam, lighting, angles)
            // Note: Scores vary by image quality - lower threshold = more strict matching
            if (matchScore <= 20.0) {
                return {
                    isDuplicate: true,
                    matchedEncounterId: matchedEncounterId,
                    matchScore: matchScore,
                    matchType: 'face'
                };
            } else {
                console.log('Match score', matchScore, 'is above threshold 20.0, not considered duplicate');
            }
        }

        return { isDuplicate: false };
    } catch (error) {
        console.error('Error checking for duplicates:', error);
        // If duplicate check fails, allow enrollment to proceed
        return { isDuplicate: false };
    }
}

async function checkFingerprintsForDuplicate(capturedFingerprints) {
    try {
        // Convert capturedFingerprints object to array format for verify_fingerprint.php
        const fingerData = [];
        const fingerPositionMap = {
            'RightThumb': 1,
            'RightIndex': 2,
            'RightMiddle': 3,
            'RightRing': 4,
            'RightLittle': 5,
            'LeftThumb': 6,
            'LeftIndex': 7,
            'LeftMiddle': 8,
            'LeftRing': 9,
            'LeftLittle': 10
        };

        for (const [fingerType, fingerInfo] of Object.entries(capturedFingerprints)) {
            // Handle both formats:
            // 1. {base64: "...", dataUrl: "..."} from capturedFingerprints
            // 2. "base64string" directly from bioData.fingers
            let base64Data = null;
            if (typeof fingerInfo === 'string') {
                // Format from bioData.fingers (direct base64 string)
                base64Data = fingerInfo;
            } else if (fingerInfo && fingerInfo.base64) {
                // Format from capturedFingerprints object
                base64Data = fingerInfo.base64;
            }

            if (base64Data) {
                fingerData.push({
                    pos: fingerPositionMap[fingerType],
                    data: base64Data
                });
            }
        }

        if (fingerData.length === 0) {
            console.log('No fingerprints to check for duplicates');
            return { isDuplicate: false };
        }

        console.log(`Checking for duplicate fingerprints (${fingerData.length} fingers)...`);

        const response = await fetch('/verify_fingerprint.php', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                fingerprints: fingerData,
                threshold: 15000.0  // Fingerprint threshold
            })
        });

        if (!response.ok) {
            console.warn('Fingerprint duplicate check failed, proceeding with enrollment');
            return { isDuplicate: false };
        }

        const result = await response.json();
        console.log('Fingerprint duplicate check result:', result);

        if (result.success && result.encounterId) {
            // PHP already returns human-readable fingerPosition (e.g., "Right Index")
            // Just use it directly
            const fingerName = result.fingerPosition || 'Unknown finger';

            return {
                isDuplicate: true,
                matchedEncounterId: result.encounterId,
                matchScore: parseFloat(result.score),
                matchType: 'fingerprint',
                fingerPosition: fingerName
            };
        }

        return { isDuplicate: false };
    } catch (error) {
        console.error('Error checking fingerprints for duplicates:', error);
        // If duplicate check fails, allow enrollment to proceed
        return { isDuplicate: false };
    }
}

// Check each fingerprint individually to find which specific fingers matched
async function checkEachFingerprintIndividually(capturedFingerprints) {
    const matchedFingers = [];

    // Debug: Log what fingerprints we're checking
    console.log('🔍 capturedFingerprints keys:', Object.keys(capturedFingerprints));
    console.log('🔍 capturedFingerprints structure:', JSON.stringify(Object.keys(capturedFingerprints).reduce((acc, key) => {
        acc[key] = capturedFingerprints[key] ? 'has data' : 'null';
        return acc;
    }, {}), null, 2));

    const fingerPositionMap = {
        'RightThumb': 1,
        'RightIndex': 2,
        'RightMiddle': 3,
        'RightRing': 4,
        'RightLittle': 5,
        'LeftThumb': 6,
        'LeftIndex': 7,
        'LeftMiddle': 8,
        'LeftRing': 9,
        'LeftLittle': 10
    };

    const fingerPositionNames = {
        'RightThumb': 'Right Thumb',
        'RightIndex': 'Right Index',
        'RightMiddle': 'Right Middle',
        'RightRing': 'Right Ring',
        'RightLittle': 'Right Little',
        'LeftThumb': 'Left Thumb',
        'LeftIndex': 'Left Index',
        'LeftMiddle': 'Left Middle',
        'LeftRing': 'Left Ring',
        'LeftLittle': 'Left Little'
    };

    // Check each fingerprint one by one
    for (const [fingerType, fingerInfo] of Object.entries(capturedFingerprints)) {
        let base64Data = null;
        if (typeof fingerInfo === 'string') {
            base64Data = fingerInfo;
        } else if (fingerInfo && fingerInfo.base64) {
            base64Data = fingerInfo.base64;
        }

        if (!base64Data) continue;

        const posNumber = fingerPositionMap[fingerType];
        console.log(`🔍 Checking ${fingerType} (sending position ${posNumber} to ABIS)...`);

        try {
            // Send only this one fingerprint to ABIS
            const response = await fetch('/verify_fingerprint.php', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    fingerprints: [{
                        pos: posNumber,
                        data: base64Data
                    }],
                    threshold: 15000.0
                })
            });

            if (response.ok) {
                const result = await response.json();
                if (result.success && result.encounterId) {
                    matchedFingers.push({
                        encounterId: result.encounterId,
                        score: result.score,
                        fingerPosition: fingerPositionNames[fingerType]
                    });
                    console.log(`✓ ${fingerPositionNames[fingerType]} matched: ${result.encounterId}`);
                } else {
                    console.log(`✗ ${fingerPositionNames[fingerType]}: no match`);
                }
            }
        } catch (error) {
            console.error(`Error checking ${fingerType}:`, error);
        }
    }

    return matchedFingers;
}

async function saveVoterData(data, encounterId, personId) {
    try {
        // Remove fingerprints from data - they're already saved in ABIS biometrics table
        const { fingerprints, ...voterDataWithoutFingerprints } = data;

        const response = await fetch('/save_voter.php', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                ...voterDataWithoutFingerprints,
                encounterId: encounterId,
                personId: personId
            })
        });

        if (!response.ok) {
            throw new Error(`HTTP error! status: ${response.status}`);
        }

        const result = await response.json();

        if (!result.success) {
            throw new Error(result.error || 'Failed to save voter data');
        }

        return result;
    } catch (error) {
        throw new Error(`Failed to save voter data: ${error.message}`);
    }
}

// checkForDuplicate function removed - not needed for simple integration

function generatePersonId(data) {
    const namePart = `${data.lastName.substring(0, 3)}${data.firstName.substring(0, 3)}`.toUpperCase();
    const datePart = `${data.birthYear}${String(data.birthMonth).padStart(2, '0')}${String(data.birthDay).padStart(2, '0')}`;
    const middleInitial = data.middleName ? data.middleName.substring(0, 1).toUpperCase() : 'X';
    return `${namePart}${datePart}${middleInitial}`;
}

function showLoading(show) {
    loadingOverlay.style.display = show ? 'flex' : 'none';
}

function showQrTestSuccess() {
    const successMessage = document.getElementById('successMessage');
    const successDetails = document.getElementById('successDetails');

    if (successMessage) {
        successMessage.textContent = 'QR test successful.';
    }
    if (successDetails) {
        successDetails.innerHTML = `
            <div class="success-details">
                <p><strong>QR payload decrypted and confirmed.</strong></p>
                <p class="note">No biometrics were captured or submitted in test mode.</p>
            </div>
        `;
    }

    if (successModal) {
        successModal.style.display = 'flex';
    }
}

function showSuccess(result) {
    const successMessage = document.getElementById('successMessage');
    const successDetails = document.getElementById('successDetails');

    // Check if user came from portal
    const portalData = sessionStorage.getItem('portal_registration');
    const fromPortal = !!portalData;

    successMessage.textContent = 'Your voter registration has been submitted successfully!';
    successDetails.innerHTML = `
        <div class="success-details">
            <p><strong>Registration Details:</strong></p>
            <ul>
                ${result.voterId ? `<li><strong>Voter ID:</strong> ${sanitizeHTML(result.voterId)}</li>` : ''}
                <li><strong>Person ID:</strong> ${sanitizeHTML(result.personId)}</li>
                <li><strong>Encounter ID:</strong> ${sanitizeHTML(result.encounterId)}</li>
                <li><strong>Transaction ID:</strong> ${sanitizeHTML(result.transactionId)}</li>
            </ul>
            <p class="note">Please save your ${result.voterId ? 'Voter ID and ' : ''}Person ID for future reference.</p>
            ${fromPortal ? `
                <div style="margin-top: 20px; padding-top: 20px; border-top: 2px solid #e0e0e0;">
                    <p style="margin-bottom: 10px;"><strong>Next Step:</strong> Complete your portal account setup</p>
                    <button onclick="returnToPortal('${sanitizeHTML(result.encounterId)}')"
                            style="background: #0b3a79; color: white; padding: 12px 24px; border: none; border-radius: 8px; font-size: 16px; font-weight: 600; cursor: pointer; width: 100%;">
                        Return to Portal Dashboard
                    </button>
                </div>
            ` : ''}
        </div>
    `;

    successModal.style.display = 'flex';

    setTimeout(() => {
        form.reset();
        resetFaceCapture();
        resetFingerprintCapture();
        resetIrisCapture();
        faceImageBase64 = null;
        irisLeftImageBase64 = null;
        irisRightImageBase64 = null;
    }, 500);
}

// Function to return to portal after successful registration
function returnToPortal(encounterId) {
    try {
        // Get portal registration data
        const portalData = sessionStorage.getItem('portal_registration');
        if (portalData) {
            const data = JSON.parse(portalData);
            // Store the encounter ID linking portal account to voter registration
            data.encounterId = encounterId;

            // TODO: Send to backend API to create portal_users record
            // For now, just store in sessionStorage and redirect
            sessionStorage.setItem('registration_complete', JSON.stringify(data));
            sessionStorage.removeItem('portal_registration');

            // Redirect back to portal
            window.location.href = 'http://103.38.173.74:3000/user-profile?registration=success';
        }
    } catch (error) {
        console.error('Error returning to portal:', error);
        window.location.href = 'http://103.38.173.74:3000';
    }
}

window.returnToPortal = returnToPortal;

function showError(message) {
    const errorMessage = document.getElementById('errorMessage');
    errorMessage.textContent = message;
    errorModal.style.display = 'none';
    console.error(message);
}

function closeModal() {
    successModal.style.display = 'none';
    errorModal.style.display = 'none';
}

window.showQrTestSuccess = showQrTestSuccess;

function sanitizeHTML(str) {
    const div = document.createElement('div');
    div.textContent = str;
    return div.innerHTML;
}

window.addEventListener('beforeunload', () => {
    stopCamera();
});

// ============================================================================
// IRIS CAPTURE - ADB SERVICE
// ============================================================================

function initializeIrisCapture() {
    if (!captureIrisBtn) return; // Elements don't exist on this page
    captureIrisBtn.addEventListener('click', captureIris);
    if (retakeIrisBtn) {
        retakeIrisBtn.addEventListener('click', resetIrisCapture);
    }
    if (irisStatus) {
        showIrisStatus('Click button to capture iris scan', 'info');
    }
}

async function captureIris() {
    try {
        if (captureSource === 'helper') {
            // Delegate iris capture to the Tech5 helper app.
            startHelperCapture(showIrisStatus);
            showIrisStatus(
                'Opening Tech5 helper app for iris capture. Complete the scan there, then click "Load From Helper" to view images.',
                'info'
            );
            return;
        }

        showIrisStatus('Starting iris capture...', 'info');
        captureIrisBtn.disabled = true;

        // Check if device is connected
        const devicesResponse = await fetch(`${IRIS_SERVICE_URL}/api/devices`);
        const devicesData = await devicesResponse.json();

        if (!devicesData.success || devicesData.devices.length === 0) {
            showIrisStatus('No ADB device connected. Please connect the tablet.', 'error');
            captureIrisBtn.disabled = false;
            return;
        }

        const deviceId = devicesData.devices[0].id;
        showIrisStatus(`Found device: ${deviceId}. Starting iris app...`, 'info');

        // Start the iris scan app
        const startResponse = await fetch(`${IRIS_SERVICE_URL}/api/start-scan?device=${deviceId}`, {
            method: 'POST'
        });

        if (!startResponse.ok) {
            throw new Error('Failed to start iris scan app');
        }

        showIrisStatus('Iris app started! Please complete the scan on the device.', 'success');
        showIrisStatus('Waiting for scan to complete (30 seconds)...', 'info');

        // Wait for user to complete the scan
        await new Promise(resolve => setTimeout(resolve, 30000));

        // Get list of files from device
        const filesResponse = await fetch(`${IRIS_SERVICE_URL}/api/device-files?device=${deviceId}`);
        const filesData = await filesResponse.json();

        if (!filesData.success || filesData.files.length === 0) {
            showIrisStatus('No iris scan files found. Please try again.', 'error');
            captureIrisBtn.disabled = false;
            return;
        }

        // Find the most recent iris scan files (le = left eye, re = right eye)
        const irisFiles = filesData.files
            .filter(f => f.name.toLowerCase().endsWith('le.png') || f.name.toLowerCase().endsWith('re.png'))
            .sort((a, b) => b.name.localeCompare(a.name));

        // Find left and right eye files (le = left eye, re = right eye)
        const leftFile = irisFiles.find(f => f.name.toLowerCase().endsWith('le.png'));
        const rightFile = irisFiles.find(f => f.name.toLowerCase().endsWith('re.png'));

        if (!leftFile || !rightFile) {
            showIrisStatus('Could not find both eye scans (le.png and re.png). Please try again.', 'error');
            captureIrisBtn.disabled = false;
            return;
        }

        showIrisStatus('Downloading iris scans...', 'info');
        console.log(`Left eye: ${leftFile.name}, Right eye: ${rightFile.name}`);

        const pullLeft = await fetch(`${IRIS_SERVICE_URL}/api/pull-file?device=${deviceId}`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                remotePath: leftFile.fullPath,
                fileName: leftFile.name
            })
        });

        const pullRight = await fetch(`${IRIS_SERVICE_URL}/api/pull-file?device=${deviceId}`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                remotePath: rightFile.fullPath,
                fileName: rightFile.name
            })
        });

        if (!pullLeft.ok || !pullRight.ok) {
            throw new Error('Failed to download iris scans');
        }

        const leftData = await pullLeft.json();
        const rightData = await pullRight.json();

        // Fetch the actual base64 images
        showIrisStatus('Loading images...', 'info');

        const leftImageResponse = await fetch(`${IRIS_SERVICE_URL}/api/scan-base64/${leftData.fileName}`);
        const rightImageResponse = await fetch(`${IRIS_SERVICE_URL}/api/scan-base64/${rightData.fileName}`);

        if (!leftImageResponse.ok || !rightImageResponse.ok) {
            throw new Error('Failed to load images');
        }

        const leftImageData = await leftImageResponse.json();
        const rightImageData = await rightImageResponse.json();

        // Extract base64 data without data URL prefix (like face capture)
        const leftDataUrl = leftImageData.base64;
        const rightDataUrl = rightImageData.base64;

        // Store only base64 part for ABIS (strip data:image/png;base64, prefix if present)
        irisLeftImageBase64 = leftDataUrl.includes(',') ? leftDataUrl.split(',')[1] : leftDataUrl;
        irisRightImageBase64 = rightDataUrl.includes(',') ? rightDataUrl.split(',')[1] : rightDataUrl;

        // Display the images (need full data URL)
        irisLeftImage.src = leftDataUrl.includes('data:') ? leftDataUrl : 'data:image/png;base64,' + irisLeftImageBase64;
        irisRightImage.src = rightDataUrl.includes('data:') ? rightDataUrl : 'data:image/png;base64,' + irisRightImageBase64;
        irisPlaceholder.style.display = 'none';
        irisPreview.style.display = 'block';
        captureIrisBtn.style.display = 'none';
        retakeIrisBtn.style.display = 'inline-flex';

        showIrisStatus('Iris scans captured successfully!', 'success');

    } catch (error) {
        console.error('Error capturing iris:', error);
        showIrisStatus(`Error: ${error.message}`, 'error');
        captureIrisBtn.disabled = false;
    }
}

function resetIrisCapture() {
    irisLeftImageBase64 = null;
    irisRightImageBase64 = null;
    irisPreview.style.display = 'none';
    irisPlaceholder.style.display = 'block';
    captureIrisBtn.style.display = 'inline-flex';
    captureIrisBtn.disabled = false;
    retakeIrisBtn.style.display = 'none';
    showIrisStatus('Click button to capture iris scan', 'info');
}

function showIrisStatus(message, type = 'info') {
    const statusColors = {
        success: '#10b981',
        error: '#ef4444',
        warning: '#f59e0b',
        info: '#3b82f6'
    };

    irisStatus.innerHTML = `
        <div style="
            padding: 8px 12px;
            border-radius: 4px;
            background: ${statusColors[type]}15;
            color: ${statusColors[type]};
            font-size: 14px;
            font-weight: 500;
            margin-top: 8px;
        ">
            ${message}
        </div>
    `;
}

// Fill Test Data Function - For quick testing without typing
function fillTestData() {
    // Generate random test data with timestamp to ensure uniqueness
    const timestamp = Date.now();
    const randomNum = Math.floor(Math.random() * 1000);

    // Personal Information
    document.getElementById('lastName').value = 'TestLast' + randomNum;
    document.getElementById('firstName').value = 'TestFirst' + randomNum;
    document.getElementById('middleName').value = 'TestMiddle';
    document.getElementById('suffix').value = '';

    // Address
    document.getElementById('region').value = 'Region IV-A';
    document.getElementById('province').value = 'Laguna';
    document.getElementById('cityMunicipality').value = 'Calamba';
    document.getElementById('barangay').value = 'Barangay 1';
    document.getElementById('houseStreet').value = '123 Test Street';

    // Birth Date - Random date between 1980-2005
    const birthYear = 1980 + Math.floor(Math.random() * 25);
    const birthMonth = 1 + Math.floor(Math.random() * 12);
    const birthDay = 1 + Math.floor(Math.random() * 28);

    document.getElementById('birthYear').value = birthYear;
    document.getElementById('birthMonth').value = String(birthMonth).padStart(2, '0');
    document.getElementById('birthDay').value = String(birthDay).padStart(2, '0');

    // Birth Place
    document.getElementById('birthRegion').value = 'Region IV-A';
    document.getElementById('birthProvince').value = 'Laguna';
    document.getElementById('birthCityMunicipality').value = 'Calamba';

    // Residence Period
    document.getElementById('residenceYearsCity').value = '5';
    document.getElementById('residenceMonthsCity').value = '6';
    document.getElementById('residenceYearsPH').value = '20';

    // Occupation
    document.getElementById('occupation').value = 'IT Professional';

    // Civil Status - Set to Single
    document.querySelector('input[name="civilStatus"][value="Single"]').checked = true;
    document.getElementById('spouseNameGroup').style.display = 'none';

    // Parent's Names
    document.getElementById('fatherName').value = 'Test Father';
    document.getElementById('motherMaidenName').value = 'Test Mother';

    // Contact Information
    document.getElementById('contactNo').value = '09171234567';
    document.getElementById('email').value = 'test' + randomNum + '@example.com';

    // Citizenship - Set to By Birth
    document.querySelector('input[name="citizenship"][value="byBirth"]').checked = true;

    // Sex - Randomly choose
    const sex = Math.random() > 0.5 ? 'Male' : 'Female';
    document.querySelector(`input[name="sex"][value="${sex}"]`).checked = true;

    // Show success notification
    alert('✅ Test data filled! Now capture biometrics and submit.');
}

// Database Viewer Function
function openDatabaseViewer() {
    // Open database viewer in a new window
    const width = 1400;
    const height = 800;
    const left = (screen.width - width) / 2;
    const top = (screen.height - height) / 2;

    window.open(
        'db_viewer.html',
        'Database Viewer',
        `width=${width},height=${height},left=${left},top=${top},resizable=yes,scrollbars=yes`
    );
}

// ============================================================================
// SCAN FOR RECORDS - PRE-ENROLLMENT VERIFICATION
// ============================================================================

// Initialize scan for records button
function initializeScanForRecordsButton() {
    const scanBtn = document.getElementById('scanForRecordsBtn');
    if (!scanBtn) return;

    scanBtn.addEventListener('click', scanForRecords);
}

async function scanForRecords() {
    const scanBtn = document.getElementById('scanForRecordsBtn');
    const scanResultsModal = document.getElementById('scanResultsModal');
    const scanResultsContent = document.getElementById('scanResultsContent');
    const scanResultsTitle = document.getElementById('scanResultsTitle');

    try {
        scanBtn.disabled = true;
        scanBtn.innerHTML = `
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" style="animation: spin 1s linear infinite;">
                <circle cx="12" cy="12" r="10"></circle>
                <path d="M12 6v6l4 2"></path>
            </svg>
            Scanning...
        `;

        const results = {
            faceMatch: null,
            fingerprintMatches: []
        };

        // First check if biometrics are already loaded in memory (from browser or helper "Load From Helper")
        const hasFace = !!faceImageBase64;
        const capturedCount = Object.values(capturedFingerprints).filter(f => f !== null).length;
        const hasFingerprints = capturedCount > 0;

        if (hasFace || hasFingerprints) {
            // Use already-loaded biometrics (works for both browser capture and loaded from helper)
            console.log(`Scanning with loaded biometrics: Face=${hasFace}, Fingerprints=${capturedCount}`);

            // Check face
            if (hasFace) {
                console.log('Checking face for matches...');
                const faceCheck = await checkForDuplicate(faceImageBase64);
                if (faceCheck.isDuplicate) {
                    results.faceMatch = faceCheck;
                }
            }

            // Check fingerprints one-by-one to find which specific fingers matched
            if (hasFingerprints) {
                console.log(`Checking ${capturedCount} fingerprints one-by-one for matches...`);
                const matchedFingers = await checkEachFingerprintIndividually(capturedFingerprints);
                if (matchedFingers.length > 0) {
                    // Combine all matched fingers into one result
                    const allMatchedEncounters = {};
                    matchedFingers.forEach(match => {
                        if (!allMatchedEncounters[match.encounterId]) {
                            allMatchedEncounters[match.encounterId] = {
                                encounterId: match.encounterId,
                                score: match.score,
                                fingers: []
                            };
                        }
                        allMatchedEncounters[match.encounterId].fingers.push(match.fingerPosition);
                    });

                    // Add each matched encounter to results
                    Object.values(allMatchedEncounters).forEach(encounter => {
                        results.fingerprintMatches.push({
                            isDuplicate: true,
                            matchedEncounterId: encounter.encounterId,
                            matchScore: parseFloat(encounter.score),
                            matchType: 'fingerprint',
                            fingerPosition: encounter.fingers.join(', ')
                        });
                    });
                }
            }
        } else {
            // No biometrics loaded yet
            displayScanResults({ faceMatch: null, fingerprintMatches: [] }, scanResultsTitle, scanResultsContent, scanResultsModal);
            scanResultsTitle.textContent = '⚠️ No Biometrics to Scan';
            scanResultsTitle.style.color = '#f59e0b';
            scanResultsContent.innerHTML = `
                <div style="background: #fef3c7; border: 2px solid #f59e0b; border-radius: 8px; padding: 16px; text-align: center;">
                    <p style="margin: 0; font-weight: 600; color: #92400e;">Please capture biometrics first.</p>
                    <p style="margin: 8px 0 0 0; color: #92400e; font-size: 14px;">Use "Start Camera" and "Capture Fingerprint" buttons, or use "Open Tech5 Helper" then "Load From Helper".</p>
                </div>
            `;
            return;
        }

        // Display results
        displayScanResults(results, scanResultsTitle, scanResultsContent, scanResultsModal);

    } catch (error) {
        console.error('Scan for records error:', error);
        // Show error in the scan results modal instead of registration failed modal
        displayScanResults({ faceMatch: null, fingerprintMatches: [] }, scanResultsTitle, scanResultsContent, scanResultsModal);
        scanResultsTitle.textContent = '❌ Scan Error';
        scanResultsTitle.style.color = '#ef4444';
        scanResultsContent.innerHTML = `
            <div style="background: #fee2e2; border: 2px solid #ef4444; border-radius: 8px; padding: 16px;">
                <p style="margin: 0; font-weight: 600; color: #991b1b;">Error scanning for records:</p>
                <p style="margin: 8px 0 0 0; color: #991b1b;">${error.message || 'An unexpected error occurred. Please try again.'}</p>
            </div>
        `;
    } finally {
        // Reset button
        scanBtn.disabled = false;
        scanBtn.innerHTML = `
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <circle cx="11" cy="11" r="8"></circle>
                <path d="m21 21-4.35-4.35"></path>
            </svg>
            Scan for Records
        `;
    }
}

function displayScanResults(results, titleEl, contentEl, modalEl) {
    const { faceMatch, fingerprintMatches } = results;

    let html = '';

    if (faceMatch || fingerprintMatches.length > 0) {
        // Found matches
        titleEl.textContent = '⚠️ Matching Records Found';
        titleEl.style.color = '#f59e0b';

        html += '<div style="background: #fef3c7; border: 2px solid #f59e0b; border-radius: 8px; padding: 16px; margin-bottom: 16px;">';
        html += '<p style="margin: 0; font-weight: 600; color: #92400e;">This person may already be registered in the system!</p>';
        html += '</div>';

        if (faceMatch) {
            html += '<div style="background: #fee2e2; border-left: 4px solid #ef4444; padding: 16px; margin-bottom: 12px; border-radius: 4px;">';
            html += '<h3 style="margin: 0 0 8px 0; color: #991b1b;">Face Match Found</h3>';
            html += `<p style="margin: 4px 0;"><strong>Matched Person ID:</strong> ${faceMatch.matchedEncounterId}</p>`;
            html += `<p style="margin: 4px 0;"><strong>Match Score:</strong> ${faceMatch.matchScore.toFixed(2)} (lower is better)</p>`;
            html += `<p style="margin: 4px 0;"><strong>Match Type:</strong> Face Recognition</p>`;
            html += '</div>';
        }

        if (fingerprintMatches.length > 0) {
            fingerprintMatches.forEach(match => {
                html += '<div style="background: #fee2e2; border-left: 4px solid #ef4444; padding: 16px; margin-bottom: 12px; border-radius: 4px;">';
                html += '<h3 style="margin: 0 0 8px 0; color: #991b1b;">Fingerprint Match Found</h3>';
                html += `<p style="margin: 4px 0;"><strong>Matched Person ID:</strong> ${match.matchedEncounterId}</p>`;
                html += `<p style="margin: 4px 0;"><strong>Match Score:</strong> ${match.matchScore.toFixed(2)}</p>`;
                html += `<p style="margin: 4px 0;"><strong>Fingerprint Position:</strong> ${match.fingerPosition}</p>`;
                html += '</div>';
            });
        }

        html += '<div style="background: #dbeafe; border-left: 4px solid #3b82f6; padding: 12px; border-radius: 4px;">';
        html += '<p style="margin: 0; font-size: 14px;"><strong>Note:</strong> If this is the same person, enrollment will be blocked. If this is an error, please contact the administrator.</p>';
        html += '</div>';

    } else {
        // No matches found
        titleEl.textContent = '✅ No Matching Records Found';
        titleEl.style.color = '#10b981';

        html += '<div style="background: #d1fae5; border: 2px solid #10b981; border-radius: 8px; padding: 16px; text-align: center;">';
        html += '<svg width="64" height="64" viewBox="0 0 24 24" fill="none" stroke="#10b981" stroke-width="2" style="margin: 0 auto 12px; display: block;">';
        html += '<path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"></path>';
        html += '<polyline points="22 4 12 14.01 9 11.01"></polyline>';
        html += '</svg>';
        html += '<p style="margin: 0; font-size: 18px; font-weight: 600; color: #065f46;">No Existing Records Found</p>';
        html += '<p style="margin: 8px 0 0 0; color: #047857;">This person does not have any matching biometric records in the system. You may proceed with enrollment.</p>';
        html += '</div>';
    }

    contentEl.innerHTML = html;
    modalEl.style.display = 'flex';
}

function closeScanResultsModal() {
    const modal = document.getElementById('scanResultsModal');
    if (modal) {
        modal.style.display = 'none';
    }
}

// Call this in the initialization
if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initializeScanForRecordsButton);
} else {
    initializeScanForRecordsButton();
}
