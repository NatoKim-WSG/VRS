const LOCATION_DATA_PATH = 'data/Comelec_Selection.csv';
let locationHierarchy = {};
let provinceLookup = new Map();
let allRegions = [];
let allProvinces = [];
let allCities = [];

const errorModal = document.getElementById('errorModal');
const successModal = document.getElementById('successModal');

document.addEventListener('DOMContentLoaded', () => {
    initializeFormHandlers();
    loadLocationData();
});

function initializeFormHandlers() {
    document.querySelectorAll('input[name="civilStatus"]').forEach((radio) => {
        radio.addEventListener('change', (e) => {
            const spouseNameGroup = document.getElementById('spouseNameGroup');
            if (!spouseNameGroup) {
                return;
            }
            spouseNameGroup.style.display = e.target.value === 'Married' ? 'block' : 'none';
        });
    });
}

function showError(message) {
    const errorMessage = document.getElementById('errorMessage');
    if (!errorMessage || !errorModal) {
        alert(message);
        return;
    }
    errorMessage.textContent = message;
    errorModal.style.display = 'flex';
}

function closeModal() {
    if (successModal) {
        successModal.style.display = 'none';
    }
    if (errorModal) {
        errorModal.style.display = 'none';
    }
}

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

    lines.shift();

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

    function updateProvinceOptions(clearCity) {
        if (!provinceInput) {
            return;
        }
        const selectedRegion = getSelectedRegion();
        const provinces = selectedRegion ? getRegionProvinces(selectedRegion) : allProvinces;
        updateDatalistOptions(datalists.province, provinces);
        if (clearCity && cityInput) {
            cityInput.value = '';
        }
        updateCityOptions(false);
    }

    function updateCityOptions(clearCity) {
        if (!cityInput) {
            return;
        }
        const selectedRegion = getSelectedRegion();
        const selectedProvince = matchFromList(provinceInput?.value, allProvinces);
        const cities = getCityOptions(selectedRegion, selectedProvince);
        updateDatalistOptions(datalists.city, cities);
        if (clearCity) {
            cityInput.value = '';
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

// Fill Test Data Function - For quick testing without typing
function fillTestData() {
    const randomNum = Math.floor(Math.random() * 1000);

    document.getElementById('lastName').value = 'TestLast' + randomNum;
    document.getElementById('firstName').value = 'TestFirst' + randomNum;
    document.getElementById('middleName').value = 'TestMiddle';
    document.getElementById('suffix').value = '';

    document.getElementById('region').value = 'Region IV-A';
    document.getElementById('province').value = 'Laguna';
    document.getElementById('cityMunicipality').value = 'Calamba';
    document.getElementById('barangay').value = 'Barangay 1';
    document.getElementById('houseStreet').value = '123 Test Street';

    const birthYear = 1980 + Math.floor(Math.random() * 25);
    const birthMonth = 1 + Math.floor(Math.random() * 12);
    const birthDay = 1 + Math.floor(Math.random() * 28);

    document.getElementById('birthYear').value = birthYear;
    document.getElementById('birthMonth').value = String(birthMonth).padStart(2, '0');
    document.getElementById('birthDay').value = String(birthDay).padStart(2, '0');

    document.getElementById('birthRegion').value = 'Region IV-A';
    document.getElementById('birthProvince').value = 'Laguna';
    document.getElementById('birthCityMunicipality').value = 'Calamba';

    document.getElementById('residenceYearsCity').value = '5';
    document.getElementById('residenceMonthsCity').value = '6';
    document.getElementById('residenceYearsPH').value = '20';

    document.getElementById('occupation').value = 'IT Professional';

    document.querySelector('input[name="civilStatus"][value="Single"]').checked = true;
    const spouseNameGroup = document.getElementById('spouseNameGroup');
    if (spouseNameGroup) {
        spouseNameGroup.style.display = 'none';
    }

    document.getElementById('fatherName').value = 'Test Father';
    document.getElementById('motherMaidenName').value = 'Test Mother';

    document.getElementById('contactNo').value = '09171234567';
    document.getElementById('email').value = 'test' + randomNum + '@example.com';

    document.querySelector('input[name="citizenship"][value="byBirth"]').checked = true;

    const sex = Math.random() > 0.5 ? 'Male' : 'Female';
    document.querySelector(`input[name="sex"][value="${sex}"]`).checked = true;

    alert('Test data filled. Generate the QR to continue.');
}

// Database Viewer Function
function openDatabaseViewer() {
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
