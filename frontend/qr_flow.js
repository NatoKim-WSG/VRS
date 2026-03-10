const QR_CRYPTO_CONFIG = {
    iterations: 150000,
    ivLength: 12,
    saltLength: 16
};

const QR_FIELD_MAP = {
    lastName: 'ln',
    firstName: 'fn',
    middleName: 'mn',
    suffix: 'su',
    region: 'rg',
    province: 'pv',
    cityMunicipality: 'cm',
    barangay: 'bg',
    houseStreet: 'hs',
    birthYear: 'by',
    birthMonth: 'bm',
    birthDay: 'bd',
    birthRegion: 'br',
    birthProvince: 'bp',
    birthCityMunicipality: 'bc',
    residenceYearsCity: 'ryc',
    residenceMonthsCity: 'rmc',
    residenceYearsPH: 'ryp',
    occupation: 'oc',
    civilStatus: 'cs',
    fatherName: 'fa',
    motherMaidenName: 'mm',
    contactNo: 'cn',
    email: 'em',
    citizenship: 'ct',
    sex: 'sx',
    indigenousPeople: 'ip',
    illiterate: 'il',
    seniorCitizen: 'sc',
    pwd: 'pw',
    consent: 'co',
    generatedAt: 'ga',
    expiresAt: 'ea'
};

const QR_FIELD_REVERSE = Object.entries(QR_FIELD_MAP).reduce((acc, [key, shortKey]) => {
    acc[shortKey] = key;
    return acc;
}, {});

// Replace with the public key that matches the device private key.
const DEVICE_PUBLIC_KEY_PEM = `-----BEGIN PUBLIC KEY-----
MIIBIjANBgkqhkiG9w0BAQEFAAOCAQ8AMIIBCgKCAQEAwjMxbJYsXgDLJ1V/fWgb
hWeHVHpXiIUGKbgqig3SG07HR/VrXKzy/fgMyOyBuymNl32GCT1/Hy2PvRY2lz6q
XdTvAdDF5sQ4mqPFnqfgp/C+n+kGsTcs9IXeszN/DiYuVVB8VwOOH0dxRtX1nJFe
egRc5b6MGUWSdonuvwFqKsIEgydFKvHNMGWtXwslUpTpa24gQQmBJudVaLLux2Yd
ytqRx12HC4dRT6eQwX31zXOGfMLkHmwULtftHt9GnwVARy3E0vcyMcHtXL8vrZAq
aXFKVoOHdA7ql+YtSNTrtH6GY9aJ/VCokGwax1mzsU90iUImYwzf8O2sf1M4wTxH
FQIDAQAB
-----END PUBLIC KEY-----`;

let cachedDevicePublicKey = null;

function base64UrlEncode(buffer) {
    const bytes = new Uint8Array(buffer);
    let binary = '';
    bytes.forEach((byte) => {
        binary += String.fromCharCode(byte);
    });
    return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/g, '');
}

function base64UrlDecode(value) {
    const padded = value.replace(/-/g, '+').replace(/_/g, '/');
    const padLength = (4 - (padded.length % 4)) % 4;
    const base64 = padded + '='.repeat(padLength);
    const binary = atob(base64);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i += 1) {
        bytes[i] = binary.charCodeAt(i);
    }
    return bytes.buffer;
}

function base64DecodeToArrayBuffer(base64) {
    const binary = atob(base64);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i += 1) {
        bytes[i] = binary.charCodeAt(i);
    }
    return bytes.buffer;
}

function pemToArrayBuffer(pem) {
    const cleaned = pem
        .replace('-----BEGIN PUBLIC KEY-----', '')
        .replace('-----END PUBLIC KEY-----', '')
        .replace(/\s+/g, '');
    return base64DecodeToArrayBuffer(cleaned);
}

function encodePlainQrPayload(payload) {
    const encoder = new TextEncoder();
    return base64UrlEncode(encoder.encode(JSON.stringify(payload)));
}

function decodePlainQrPayload(encoded) {
    const decoder = new TextDecoder();
    const bytes = new Uint8Array(base64UrlDecode(encoded));
    return JSON.parse(decoder.decode(bytes));
}

function compactQrPayload(payload) {
    if (!payload || typeof payload !== 'object') {
        return payload;
    }
    const compact = {};
    Object.entries(payload).forEach(([key, value]) => {
        if (value === undefined || value === null) {
            return;
        }
        if (typeof value === 'string' && value.trim() === '') {
            return;
        }
        if (typeof value === 'boolean' && value === false) {
            return;
        }
        const shortKey = QR_FIELD_MAP[key] || key;
        compact[shortKey] = value;
    });
    return compact;
}

function expandQrPayload(payload) {
    if (!payload || typeof payload !== 'object') {
        return payload;
    }
    const expanded = {};
    Object.entries(payload).forEach(([key, value]) => {
        const fullKey = QR_FIELD_REVERSE[key] || key;
        expanded[fullKey] = value;
    });
    return expanded;
}

async function deriveQrKey(passphrase, salt) {
    const encoder = new TextEncoder();
    const keyMaterial = await crypto.subtle.importKey(
        'raw',
        encoder.encode(passphrase),
        'PBKDF2',
        false,
        ['deriveKey']
    );

    return crypto.subtle.deriveKey(
        {
            name: 'PBKDF2',
            salt,
            iterations: QR_CRYPTO_CONFIG.iterations,
            hash: 'SHA-256'
        },
        keyMaterial,
        { name: 'AES-GCM', length: 256 },
        false,
        ['encrypt', 'decrypt']
    );
}

async function encryptQrPayload(payload, passphrase) {
    const encoder = new TextEncoder();
    const iv = crypto.getRandomValues(new Uint8Array(QR_CRYPTO_CONFIG.ivLength));
    const salt = crypto.getRandomValues(new Uint8Array(QR_CRYPTO_CONFIG.saltLength));
    const key = await deriveQrKey(passphrase, salt);
    const encodedPayload = encoder.encode(JSON.stringify(payload));

    const ciphertext = await crypto.subtle.encrypt(
        { name: 'AES-GCM', iv },
        key,
        encodedPayload
    );

    return {
        v: 1,
        payload: base64UrlEncode(ciphertext),
        iv: base64UrlEncode(iv),
        salt: base64UrlEncode(salt)
    };
}

async function importDevicePublicKey() {
    if (cachedDevicePublicKey) {
        return cachedDevicePublicKey;
    }
    const keyData = pemToArrayBuffer(DEVICE_PUBLIC_KEY_PEM);
    cachedDevicePublicKey = await crypto.subtle.importKey(
        'spki',
        keyData,
        { name: 'RSA-OAEP', hash: 'SHA-256' },
        false,
        ['encrypt']
    );
    return cachedDevicePublicKey;
}

async function buildCompactDevicePayload(payload) {
    const encoder = new TextEncoder();
    const iv = crypto.getRandomValues(new Uint8Array(QR_CRYPTO_CONFIG.ivLength));
    const publicKey = await importDevicePublicKey();
    const aesKey = await crypto.subtle.generateKey(
        { name: 'AES-GCM', length: 256 },
        true,
        ['encrypt', 'decrypt']
    );
    const rawKey = await crypto.subtle.exportKey('raw', aesKey);
    const encryptedKey = await crypto.subtle.encrypt(
        { name: 'RSA-OAEP' },
        publicKey,
        rawKey
    );
    const ciphertext = await crypto.subtle.encrypt(
        { name: 'AES-GCM', iv },
        aesKey,
        encoder.encode(JSON.stringify(payload))
    );
    const packed = {
        v: 1,
        ek: base64UrlEncode(encryptedKey),
        iv: base64UrlEncode(iv),
        ct: base64UrlEncode(ciphertext)
    };
    const packedBytes = encoder.encode(JSON.stringify(packed));
    return `T5QR1.${base64UrlEncode(packedBytes)}`;
}

async function decryptQrPayload(encrypted, passphrase) {
    const decoder = new TextDecoder();
    const iv = new Uint8Array(base64UrlDecode(encrypted.iv));
    const salt = new Uint8Array(base64UrlDecode(encrypted.salt));
    const payloadBuffer = base64UrlDecode(encrypted.payload);
    const key = await deriveQrKey(passphrase, salt);

    const plaintext = await crypto.subtle.decrypt(
        { name: 'AES-GCM', iv },
        key,
        payloadBuffer
    );

    return JSON.parse(decoder.decode(plaintext));
}

function buildCaptureUrl(encrypted) {
    const url = new URL('capture.html', window.location.origin);
    const params = new URLSearchParams();
    params.set('v', encrypted.v);
    params.set('payload', encrypted.payload);
    params.set('iv', encrypted.iv);
    params.set('salt', encrypted.salt);
    url.hash = params.toString();
    return url.toString();
}

function buildCaptureUrlFromPayload(payload) {
    const url = new URL('capture.html', window.location.origin);
    const params = new URLSearchParams();
    params.set('format', 'plain');
    params.set('data', encodePlainQrPayload(payload));
    url.hash = params.toString();
    return url.toString();
}
