document.addEventListener('DOMContentLoaded', () => {
    const form = document.getElementById('registrationForm');
    const consent = document.getElementById('consent');
    const qrModal = document.getElementById('qrModal');
    const generateQrBtn = document.getElementById('generateQrBtn');
    const closeQrBtn = document.getElementById('closeQrBtn');
    const skipQrDevBtn = document.getElementById('skipQrDevBtn');
    const qrOutput = document.getElementById('qrOutput');
    const qrCodeBox = document.getElementById('qrCode');
    const testQrBtn = document.getElementById('testQrBtn');
    const downloadQrBtn = document.getElementById('downloadQrBtn');

    const QR_EXPIRY_MS = 5 * 60 * 1000;

    if (!form) {
        return;
    }

    let pendingPayload = null;

    form.addEventListener('submit', async (event) => {
        event.preventDefault();
        if (!form.reportValidity()) {
            return;
        }
        if (consent && !consent.checked) {
            showError('Please confirm the consent checkbox before generating the QR.');
            return;
        }

        pendingPayload = collectRegistrationPayload(form);
        pendingPayload.consent = true;
        const now = Date.now();
        pendingPayload.generatedAt = new Date(now).toISOString();
        pendingPayload.expiresAt = new Date(now + QR_EXPIRY_MS).toISOString();

        openQrModal();
        await generateQrFromPending(false);
    });

    generateQrBtn.addEventListener('click', async () => {
        await generateQrFromPending(false);
    });

    closeQrBtn.addEventListener('click', closeQrModal);

    // Dev Mode: Skip QR scanning and go directly to capture page
    if (skipQrDevBtn) {
        skipQrDevBtn.addEventListener('click', () => {
            if (!pendingPayload) {
                showError('Please submit the form first before skipping QR.');
                return;
            }

            // Navigate to capture.html with plain data (no encryption for dev mode)
            const plainData = JSON.stringify(pendingPayload);
            const encodedData = encodeURIComponent(plainData);
            window.location.href = `capture.html#data=${encodedData}`;
        });
    }

    if (testQrBtn) {
        testQrBtn.addEventListener('click', async () => {
            pendingPayload = buildSampleQrPayload();
            pendingPayload.consent = true;
            const now = Date.now();
            pendingPayload.generatedAt = new Date(now).toISOString();
            pendingPayload.expiresAt = new Date(now + QR_EXPIRY_MS).toISOString();
            openQrModal();
            await generateQrFromPending(true);
        });
    }

    if (downloadQrBtn) {
        downloadQrBtn.addEventListener('click', async () => {
            const dataUrl = await getQrPngDataUrl();
            if (!dataUrl) {
                showError('Generate the QR before downloading.');
                return;
            }
            const filename = buildQrFilename();
            const link = document.createElement('a');
            link.href = dataUrl;
            link.download = filename;
            document.body.appendChild(link);
            link.click();
            link.remove();
        });
    }

    function openQrModal() {
        if (!qrModal) {
            return;
        }
        qrOutput.style.display = 'none';
        qrCodeBox.innerHTML = '';
        setDownloadEnabled(false);
        qrModal.style.display = 'flex';
    }

    function closeQrModal() {
        if (!qrModal) {
            return;
        }
        qrModal.style.display = 'none';
    }

    function renderQrCode(text) {
        qrCodeBox.innerHTML = '';
        new QRCode(qrCodeBox, {
            text,
            width: 620,
            height: 620,
            colorDark: '#111827',
            colorLight: '#ffffff',
            correctLevel: QRCode.CorrectLevel.L
        });
        qrCodeBox.removeAttribute('title');
        setDownloadEnabled(true);
    }

    async function generateQrFromPending(isTest) {
        if (!pendingPayload) {
            showError('Please submit the form first to generate the QR.');
            return;
        }

        try {
            const compactPayload = compactQrPayload(pendingPayload);
            const qrPayload = await buildCompactDevicePayload(compactPayload);
            renderQrCode(qrPayload);
            qrOutput.style.display = 'block';
            if (isTest) {
                qrOutput.scrollIntoView({ behavior: 'smooth', block: 'end' });
            }
        } catch (error) {
            console.error('QR generation failed:', error);
            setDownloadEnabled(false);
            showError('Unable to generate the QR payload.');
        }
    }

    function setDownloadEnabled(enabled) {
        if (!downloadQrBtn) {
            return;
        }
        downloadQrBtn.disabled = !enabled;
        if (enabled) {
            downloadQrBtn.removeAttribute('disabled');
            downloadQrBtn.setAttribute('aria-disabled', 'false');
        } else {
            downloadQrBtn.setAttribute('disabled', 'disabled');
            downloadQrBtn.setAttribute('aria-disabled', 'true');
        }
    }

    function hasQrRender() {
        return Boolean(
            qrCodeBox.querySelector('canvas') ||
            qrCodeBox.querySelector('img') ||
            qrCodeBox.querySelector('svg')
        );
    }

    async function getQrPngDataUrl() {
        const canvas = qrCodeBox.querySelector('canvas');
        if (canvas && typeof canvas.toDataURL === 'function') {
            return canvas.toDataURL('image/png');
        }
        const image = qrCodeBox.querySelector('img');
        if (image && image.src && image.src.startsWith('data:image')) {
            return image.src;
        }
        const svg = qrCodeBox.querySelector('svg');
        if (svg) {
            return svgToPngDataUrl(svg);
        }
        return null;
    }

    function buildQrFilename() {
        const stamp = new Date().toISOString().replace(/[:T]/g, '-').split('.')[0];
        return `registration-qr-${stamp}.png`;
    }

    function svgToPngDataUrl(svg) {
        return new Promise((resolve) => {
            const serializer = new XMLSerializer();
            const svgMarkup = serializer.serializeToString(svg);
            const svgBlob = new Blob([svgMarkup], { type: 'image/svg+xml;charset=utf-8' });
            const url = URL.createObjectURL(svgBlob);
            const img = new Image();
            img.onload = () => {
                const width = svg.viewBox?.baseVal?.width || svg.clientWidth || 620;
                const height = svg.viewBox?.baseVal?.height || svg.clientHeight || 620;
                const canvas = document.createElement('canvas');
                canvas.width = width;
                canvas.height = height;
                const ctx = canvas.getContext('2d');
                if (ctx) {
                    ctx.fillStyle = '#ffffff';
                    ctx.fillRect(0, 0, width, height);
                    ctx.drawImage(img, 0, 0, width, height);
                    resolve(canvas.toDataURL('image/png'));
                } else {
                    resolve(null);
                }
                URL.revokeObjectURL(url);
            };
            img.onerror = () => {
                URL.revokeObjectURL(url);
                resolve(null);
            };
            img.src = url;
        });
    }

    if (downloadQrBtn) {
        const observer = new MutationObserver(() => {
            setDownloadEnabled(hasQrRender());
        });
        observer.observe(qrCodeBox, { childList: true, subtree: true });
    }
});

function collectRegistrationPayload(form) {
    const data = {};
    const formData = new FormData(form);

    formData.forEach((value, key) => {
        data[key] = value;
    });

    const checkboxFields = ['indigenousPeople', 'illiterate', 'seniorCitizen', 'pwd'];
    checkboxFields.forEach((key) => {
        const field = form.elements[key];
        data[key] = field ? field.checked : false;
    });

    return data;
}

function buildSampleQrPayload() {
    const randomNum = Math.floor(Math.random() * 1000);
    return {
        lastName: `TestLast${randomNum}`,
        firstName: `TestFirst${randomNum}`,
        middleName: 'TestMiddle',
        suffix: '',
        region: 'Region IV-A',
        province: 'Laguna',
        cityMunicipality: 'Calamba',
        barangay: 'Barangay 1',
        houseStreet: '123 Test Street',
        birthYear: String(1985 + (randomNum % 20)),
        birthMonth: '05',
        birthDay: '14',
        birthRegion: 'Region IV-A',
        birthProvince: 'Laguna',
        birthCityMunicipality: 'Calamba',
        residenceYearsCity: '5',
        residenceMonthsCity: '6',
        residenceYearsPH: '20',
        occupation: 'IT Professional',
        civilStatus: 'Single',
        fatherName: 'Test Father',
        motherMaidenName: 'Test Mother',
        contactNo: '09171234567',
        email: `test${randomNum}@example.com`,
        citizenship: 'byBirth',
        sex: randomNum % 2 === 0 ? 'Male' : 'Female',
        indigenousPeople: false,
        illiterate: false,
        seniorCitizen: false,
        pwd: false
    };
}
