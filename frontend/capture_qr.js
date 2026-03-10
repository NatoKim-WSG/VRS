document.addEventListener('DOMContentLoaded', () => {
    const modal = document.getElementById('qrVerifyModal');
    const keyInput = document.getElementById('qrDecryptKey');
    const decryptBtn = document.getElementById('qrDecryptBtn');
    const decryptControls = document.getElementById('qrDecryptControls');
    const verifyHint = document.getElementById('qrVerifyHint');
    const summary = document.getElementById('qrSummary');
    const confirmActions = document.getElementById('qrConfirmActions');
    const confirmBtn = document.getElementById('qrConfirmBtn');
    const rejectBtn = document.getElementById('qrRejectBtn');
    const captureWorkflow = document.getElementById('captureWorkflow');
    const submitBtn = document.getElementById('submitBtn');
    const testQrBtn = document.getElementById('testQrBtn');
    const qrStatus = document.getElementById('qrStatus');

    const query = getQrParams();
    const payload = query.get('payload');
    const iv = query.get('iv');
    const salt = query.get('salt');
    const version = query.get('v');
    const plainData = query.get('data');
    const format = query.get('format');
    const QR_EXPIRY_MS = 5 * 60 * 1000;

    if (hasQrParams(query)) {
        clearQrParams();
    }

    if (!plainData && (!payload || !iv || !salt || !version)) {
        setStatus('Missing QR payload. Please scan a valid registration QR.', 'error');
        return;
    }

    const rejectionKey = buildRejectionKey();
    if (rejectionKey && localStorage.getItem(rejectionKey) === 'rejected') {
        modal.style.display = 'none';
        captureWorkflow.style.display = 'none';
        if (submitBtn) {
            submitBtn.disabled = true;
        }
        if (testQrBtn) {
            testQrBtn.disabled = true;
        }
        setStatus('QR data was rejected. Please rescan a correct QR to continue.', 'warning');
        return;
    }

    modal.style.display = 'flex';

    let decryptedData = null;

    function getExpiryTimestamp(data) {
        if (!data || typeof data !== 'object') {
            return null;
        }
        if (data.expiresAt) {
            const expiresAt = Date.parse(data.expiresAt);
            return Number.isNaN(expiresAt) ? null : expiresAt;
        }
        if (data.generatedAt) {
            const generatedAt = Date.parse(data.generatedAt);
            if (Number.isNaN(generatedAt)) {
                return null;
            }
            return generatedAt + QR_EXPIRY_MS;
        }
        return null;
    }

    function markQrExpired() {
        decryptedData = null;
        window.qrRegistrationData = null;
        window.qrRegistrationConfirmed = false;
        if (summary) {
            summary.innerHTML = '';
            summary.style.display = 'none';
        }
        if (confirmActions) {
            confirmActions.style.display = 'none';
        }
        if (captureWorkflow) {
            captureWorkflow.style.display = 'none';
        }
        if (submitBtn) {
            submitBtn.disabled = true;
        }
        if (testQrBtn) {
            testQrBtn.disabled = true;
        }
        if (decryptControls) {
            decryptControls.style.display = 'none';
        }
        if (verifyHint) {
            verifyHint.textContent = 'QR expired. Please generate a new one.';
        }
        setStatus('QR expired. Please generate a new QR and rescan.', 'error');
    }

    function enforceQrExpiry(data) {
        const expiresAt = getExpiryTimestamp(data);
        if (!expiresAt || Date.now() > expiresAt) {
            markQrExpired();
            return false;
        }
        return true;
    }

    if (plainData) {
        try {
            // Check if this is from QR scan (format=plain) or dev mode skip QR (no format param)
            if (format === 'plain') {
                // QR code: base64-url encoded
                decryptedData = decodePlainQrPayload(plainData);
            } else {
                // Dev mode skip QR: URL-encoded JSON
                decryptedData = JSON.parse(decodeURIComponent(plainData));
            }
            decryptedData = expandQrPayload(decryptedData);
            if (!enforceQrExpiry(decryptedData)) {
                return;
            }
            renderSummary(decryptedData);
            summary.style.display = 'block';
            confirmActions.style.display = 'flex';
            if (decryptControls) {
                decryptControls.style.display = 'none';
            }
            if (verifyHint) {
                verifyHint.textContent = 'Confirm the details before proceeding with capture.';
            }
            setStatus('Review the data below before confirming.', 'info');
        } catch (error) {
            console.error('QR payload decode failed:', error);
            setStatus('Unable to read QR payload. Please rescan.', 'error');
        }
    }

    decryptBtn.addEventListener('click', async () => {
        if (plainData) {
            return;
        }
        const key = (keyInput.value || '').trim();
        if (!key) {
            setStatus('Enter the decryption key to continue.', 'warning');
            return;
        }

        try {
            decryptedData = await decryptQrPayload({ payload, iv, salt }, key);
            decryptedData = expandQrPayload(decryptedData);
            if (!enforceQrExpiry(decryptedData)) {
                return;
            }
            renderSummary(decryptedData);
            summary.style.display = 'block';
            confirmActions.style.display = 'flex';
            setStatus('Review the data below before confirming.', 'info');
        } catch (error) {
            console.error('QR decryption failed:', error);
            setStatus('Unable to decrypt QR payload. Check the key and try again.', 'error');
        }
    });

    confirmBtn.addEventListener('click', () => {
        if (!decryptedData) {
            setStatus('Decrypt the QR data before confirming.', 'warning');
            return;
        }
        window.qrRegistrationData = decryptedData;
        window.qrRegistrationConfirmed = true;
        if (rejectionKey) {
            localStorage.removeItem(rejectionKey);
        }
        modal.style.display = 'none';
        captureWorkflow.style.display = 'block';
        if (submitBtn) {
            submitBtn.disabled = false;
        }
        if (testQrBtn) {
            testQrBtn.disabled = false;
        }
        setStatus('QR data confirmed. Continue with backend profile and biometrics.', 'success');
    });

    rejectBtn.addEventListener('click', () => {
        window.qrRegistrationData = null;
        window.qrRegistrationConfirmed = false;
        if (rejectionKey) {
            localStorage.setItem(rejectionKey, 'rejected');
        }
        modal.style.display = 'none';
        captureWorkflow.style.display = 'none';
        if (submitBtn) {
            submitBtn.disabled = true;
        }
        if (testQrBtn) {
            testQrBtn.disabled = true;
        }
        setStatus('QR data rejected. Please rescan a correct QR.', 'error');
    });

    if (testQrBtn) {
        testQrBtn.addEventListener('click', () => {
            if (!decryptedData) {
                setStatus('Decrypt and confirm the QR data before running a test.', 'warning');
                return;
            }
            if (typeof window.showQrTestSuccess === 'function') {
                window.showQrTestSuccess();
            } else {
                alert('QR test successful. No biometrics were captured.');
            }
        });
    }

    function setStatus(message, type = 'info') {
        if (!qrStatus) {
            return;
        }
        const statusColors = {
            success: '#10b981',
            error: '#ef4444',
            warning: '#f59e0b',
            info: '#3b82f6'
        };

        qrStatus.innerHTML = `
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

    function getQrParams() {
        const hashParams = new URLSearchParams(window.location.hash.replace(/^#/, ''));
        const searchParams = new URLSearchParams(window.location.search);
        if (hasQrParams(hashParams)) {
            return hashParams;
        }
        return searchParams;
    }

    function hasQrParams(params) {
        return ['data', 'payload', 'iv', 'salt', 'v', 'format'].some((key) => params.has(key));
    }

    function clearQrParams() {
        const cleanUrl = `${window.location.origin}${window.location.pathname}`;
        window.history.replaceState({}, document.title, cleanUrl);
    }

    function buildRejectionKey() {
        if (plainData) {
            return `qrReject:plain:${plainData}`;
        }
        if (payload && iv && salt && version) {
            return `qrReject:enc:${payload}:${iv}:${salt}:${version}`;
        }
        return null;
    }

    function renderSummary(data) {
        summary.innerHTML = '';
        const rows = [
            { label: 'Name', value: formatName(data) },
            { label: 'Birthdate', value: formatBirthdate(data) },
            { label: 'Address', value: formatAddress(data) },
            { label: 'Birthplace', value: formatBirthplace(data) },
            { label: 'Contact', value: formatContact(data) },
            { label: 'Citizenship', value: data.citizenship || '-' },
            { label: 'Sex', value: data.sex || '-' },
            { label: 'Civil Status', value: data.civilStatus || '-' }
        ];

        rows.forEach((row) => {
            const item = document.createElement('div');
            item.className = 'qr-summary-item';

            const label = document.createElement('span');
            label.className = 'qr-summary-label';
            label.textContent = row.label;

            const value = document.createElement('span');
            value.className = 'qr-summary-value';
            value.textContent = row.value || '-';

            item.appendChild(label);
            item.appendChild(value);
            summary.appendChild(item);
        });
    }

    function formatName(data) {
        const lastName = data.lastName || '';
        const rest = [data.firstName, data.middleName, data.suffix].filter(Boolean).join(' ');
        if (lastName && rest) {
            return `${lastName}, ${rest}`;
        }
        return lastName || rest || '-';
    }

    function formatBirthdate(data) {
        const month = data.birthMonth || '';
        const day = data.birthDay || '';
        const year = data.birthYear || '';
        if (!month || !day || !year) {
            return '-';
        }
        return `${month}/${day}/${year}`;
    }

    function formatAddress(data) {
        const parts = [data.houseStreet, data.barangay, data.cityMunicipality, data.province, data.region]
            .filter(Boolean);
        return parts.length ? parts.join(', ') : '-';
    }

    function formatBirthplace(data) {
        const parts = [data.birthCityMunicipality, data.birthProvince, data.birthRegion].filter(Boolean);
        return parts.length ? parts.join(', ') : '-';
    }

    function formatContact(data) {
        const parts = [data.contactNo, data.email].filter(Boolean);
        return parts.length ? parts.join(' / ') : '-';
    }
});
