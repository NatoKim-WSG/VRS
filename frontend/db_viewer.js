// Database Viewer JavaScript
const API_URL = 'db_api.php';

let currentTable = '';
let currentPage = 1;
let currentSearch = '';
let tableColumns = [];
let currentRecordId = null;

// Load table data
async function loadTableData() {
    const tableSelect = document.getElementById('tableSelect');
    currentTable = tableSelect.value;

    if (!currentTable) {
        showEmptyState('No Table Selected', 'Select a table from the dropdown above to view records');
        return;
    }

    showLoading();

    try {
        const searchTerm = document.getElementById('searchInput').value;
        let url = `${API_URL}?action=${searchTerm ? 'search' : 'list'}&table=${currentTable}&page=${currentPage}&limit=50&_t=${Date.now()}`;

        if (searchTerm) {
            url += `&term=${encodeURIComponent(searchTerm)}`;
        }

        const response = await fetch(url, {
            headers: {
                'Cache-Control': 'no-cache, no-store, must-revalidate',
                'Pragma': 'no-cache',
                'Expires': '0'
            }
        });
        const result = await response.json();

        if (result.success) {
            await loadTableColumns();
            displayTable(result.data);
            updatePagination(result);
        } else {
            showError(result.error);
        }
    } catch (error) {
        showError('Failed to load data: ' + error.message);
    }
}

// Load table columns metadata
async function loadTableColumns() {
    try {
        const response = await fetch(`${API_URL}?action=columns&table=${currentTable}`);
        const result = await response.json();

        if (result.success) {
            tableColumns = result.columns;
        }
    } catch (error) {
        console.error('Failed to load columns:', error);
    }
}

// Display table with data
function displayTable(data) {
    const container = document.getElementById('tableContainer');

    if (!data || data.length === 0) {
        showEmptyState('No Records Found', 'This table is empty or no records match your search');
        return;
    }

    // Get all column names
    const columns = Object.keys(data[0]);

    let html = '<table>';

    // Table header
    html += '<thead><tr>';
    columns.forEach(col => {
        html += `<th>${col}</th>`;
    });
    html += '<th>Actions</th>';
    html += '</tr></thead>';

    // Table body
    html += '<tbody>';
    data.forEach(row => {
        html += '<tr>';
        columns.forEach(col => {
            let value = row[col];

            // Truncate long values
            if (value && typeof value === 'string' && value.length > 50) {
                value = value.substring(0, 50) + '...';
            }

            // Handle null values
            if (value === null) {
                value = '<span style="color: #94a3b8; font-style: italic;">NULL</span>';
            }

            html += `<td>${value}</td>`;
        });

        // Get primary key value (assume first column or 'id')
        const pkValue = row[columns[0]] || row.id || row.voter_id || row.encounterid;
        const encounterId = row.encounter_id || row.encounterid || '';

        html += `<td class="actions">
            <button class="btn btn-primary btn-small" onclick="viewRecord('${pkValue}')">View</button>
            <button class="btn btn-danger btn-small" onclick="confirmDelete('${pkValue}', '${encounterId}')">Delete</button>
        </td>`;
        html += '</tr>';
    });
    html += '</tbody></table>';

    container.innerHTML = html;
}

// Show loading state
function showLoading() {
    const container = document.getElementById('tableContainer');
    container.innerHTML = `
        <div class="loading">
            <div class="spinner"></div>
            <p>Loading data...</p>
        </div>
    `;
}

// Show empty state
function showEmptyState(title, message) {
    const container = document.getElementById('tableContainer');
    container.innerHTML = `
        <div class="empty-state">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <path d="M3 3h18v18H3V3z M3 9h18 M9 21V9"/>
            </svg>
            <h3>${title}</h3>
            <p>${message}</p>
        </div>
    `;
    document.getElementById('paginationContainer').style.display = 'none';
}

// Show error
function showError(message) {
    const container = document.getElementById('tableContainer');
    container.innerHTML = `
        <div class="empty-state">
            <svg viewBox="0 0 24 24" fill="none" stroke="#ef4444" stroke-width="2">
                <circle cx="12" cy="12" r="10"></circle>
                <line x1="15" y1="9" x2="9" y2="15"></line>
                <line x1="9" y1="9" x2="15" y2="15"></line>
            </svg>
            <h3 style="color: #ef4444;">Error</h3>
            <p>${message}</p>
        </div>
    `;
    document.getElementById('paginationContainer').style.display = 'none';
}

// Update pagination controls
function updatePagination(result) {
    const container = document.getElementById('paginationContainer');
    const info = document.getElementById('paginationInfo');
    const prevBtn = document.getElementById('prevBtn');
    const nextBtn = document.getElementById('nextBtn');

    if (result.total > 0) {
        container.style.display = 'flex';
        const start = ((result.page - 1) * 50) + 1;
        const end = Math.min(result.page * 50, result.total);
        info.textContent = `Showing ${start}-${end} of ${result.total} records`;

        prevBtn.disabled = result.page <= 1;
        nextBtn.disabled = result.page >= result.totalPages;
    } else {
        container.style.display = 'none';
    }
}

// Change page
function changePage(delta) {
    currentPage += delta;
    loadTableData();
}

// Handle search with debounce
let searchTimeout;
function handleSearch() {
    clearTimeout(searchTimeout);
    searchTimeout = setTimeout(() => {
        currentPage = 1;
        loadTableData();
    }, 500);
}

// View record
async function viewRecord(id) {
    try {
        const response = await fetch(`${API_URL}?action=get&table=${currentTable}&id=${id}`);
        const result = await response.json();

        if (result.success) {
            currentRecordId = id;
            showRecordModal(result.data, 'view');
        } else {
            alert('Failed to load record: ' + result.error);
        }
    } catch (error) {
        alert('Error loading record: ' + error.message);
    }
}

// Show add modal
function showAddModal() {
    if (!currentTable) {
        alert('Please select a table first');
        return;
    }

    // Create empty record based on table columns
    const emptyRecord = {};
    tableColumns.forEach(col => {
        if (col.column_default === null || !col.column_default.includes('nextval')) {
            emptyRecord[col.column_name] = '';
        }
    });

    currentRecordId = null;
    showRecordModal(emptyRecord, 'add');
}

// Show record modal (view/edit/add)
function showRecordModal(record, mode = 'view') {
    const modal = document.getElementById('recordModal');
    const modalTitle = document.getElementById('modalTitle');
    const modalBody = document.getElementById('modalBody');
    const saveBtn = document.getElementById('saveBtn');

    if (mode === 'add') {
        modalTitle.textContent = 'Add New Record';
        saveBtn.textContent = 'Add Record';
    } else {
        modalTitle.textContent = 'View/Edit Record';
        saveBtn.textContent = 'Save Changes';
    }

    let html = '';
    for (const [key, value] of Object.entries(record)) {
        // Check if this is a primary key or auto-increment field
        const isAutoField = tableColumns.some(col =>
            col.column_name === key &&
            col.column_default &&
            col.column_default.includes('nextval')
        );

        // Skip auto-increment fields in add mode
        if (mode === 'add' && isAutoField) {
            continue;
        }

        const displayValue = value === null ? '' : value;
        const isReadOnly = (mode !== 'add' && isAutoField) ? 'readonly' : '';

        html += `
            <div class="form-group">
                <label>${key}</label>
                <input type="text"
                       id="field_${key}"
                       value="${displayValue}"
                       ${isReadOnly}
                       data-field="${key}">
            </div>
        `;
    }

    modalBody.innerHTML = html;
    modal.classList.add('show');
}

// Close modal
function closeModal() {
    const modal = document.getElementById('recordModal');
    modal.classList.remove('show');
    currentRecordId = null;
}

// Save record (update or insert)
async function saveRecord() {
    const modalBody = document.getElementById('modalBody');
    const inputs = modalBody.querySelectorAll('input');

    const data = {};
    inputs.forEach(input => {
        const field = input.dataset.field;
        const value = input.value;
        data[field] = value === '' ? null : value;
    });

    try {
        let url, method;

        if (currentRecordId) {
            // Update existing record
            url = `${API_URL}?action=update&table=${currentTable}`;
            // Get the primary key field name (assume first field or 'id')
            const firstField = Object.keys(data)[0];
            data.id = currentRecordId;
        } else {
            // Insert new record
            url = `${API_URL}?action=insert&table=${currentTable}`;
        }

        const response = await fetch(url, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify(data)
        });

        const result = await response.json();

        if (result.success) {
            alert(result.message);
            closeModal();
            loadTableData();
        } else {
            alert('Failed to save record: ' + result.error);
        }
    } catch (error) {
        alert('Error saving record: ' + error.message);
    }
}

// Confirm delete
function confirmDelete(id, encounterId) {
    if (confirm('🗑️ Delete this record from the ENTIRE system?\n\nThis will delete from:\n✓ ABIS Matcher Engine\n✓ Database (all related records)\n✓ Biometrics templates\n✓ Voter records\n✓ Encounter records\n\n⚠️ This action CANNOT be undone!')) {
        // Delete from entire system (ABIS + Database)
        deleteRecord(id);
    }
}

// Delete via ABIS API
async function deleteViaABIS(encounterId) {
    try {
        showLoading();

        const response = await fetch('/api/processRequest', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({
                tid: 'Delete_' + Date.now(),
                encounter_id: encounterId,
                response: true,
                request_type: 'Delete'
            })
        });

        const result = await response.json();

        if (result.response?.deleted === true || result.error === null) {
            alert('Record deleted successfully from ABIS system');
            loadTableData();
        } else {
            alert('Failed to delete from ABIS: ' + (result.error || result.message || 'Unknown error'));
        }
    } catch (error) {
        alert('Error deleting from ABIS: ' + error.message);
    } finally {
        hideLoading();
    }
}

// Delete record from entire system
async function deleteRecord(id) {
    try {
        showLoading();

        const response = await fetch(`${API_URL}?action=delete&table=${currentTable}&_t=${Date.now()}`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Cache-Control': 'no-cache'
            },
            body: JSON.stringify({ id: id })
        });

        const result = await response.json();

        if (result.success) {
            let message = `✓ RECORD DELETED FROM ENTIRE SYSTEM\n\n`;
            message += `📊 Database: ${result.details?.database || 'Deleted'}\n`;
            message += `🔍 ABIS Matcher: ${result.details?.abis_service || (result.abis_deleted ? 'Deleted' : 'Not found')}\n`;
            message += `\n📦 Total records removed: ${result.deleted_count}`;

            if (result.abis_error && !result.abis_deleted) {
                message += `\n\n⚠️ ABIS Note: ${result.abis_error}`;
                message += `\n(Database records were still deleted successfully)`;
            }

            alert(message);

            // Force reload with cache-busting
            currentPage = 1;
            await loadTableData();
        } else {
            alert('❌ Failed to delete record:\n\n' + result.error);
            loadTableData();
        }
    } catch (error) {
        alert('❌ Error deleting record:\n\n' + error.message);
        loadTableData();
    }
}

function hideLoading() {
    const container = document.getElementById('tableContainer');
    // Just reload the table
}

// Show delete test modal
function showDeleteTestModal() {
    const modal = document.getElementById('deleteTestModal');
    const resultDiv = document.getElementById('deleteTestResult');
    const input = document.getElementById('deleteEncounterId');

    // Clear previous values
    input.value = '';
    resultDiv.style.display = 'none';
    resultDiv.innerHTML = '';

    modal.classList.add('show');
}

// Close delete test modal
function closeDeleteTestModal() {
    const modal = document.getElementById('deleteTestModal');
    modal.classList.remove('show');
}

// Execute delete test
async function executeDeleteTest() {
    const encounterId = document.getElementById('deleteEncounterId').value;
    const resultDiv = document.getElementById('deleteTestResult');

    if (!encounterId) {
        alert('Please enter an Encounter ID');
        return;
    }

    try {
        resultDiv.style.display = 'block';
        resultDiv.style.background = '#f8fafc';
        resultDiv.style.color = '#475569';
        resultDiv.style.border = '2px solid #cbd5e1';
        resultDiv.innerHTML = '<strong>Sending request...</strong>';

        const payload = {
            tid: 'Delete_' + Date.now(),
            encounter_id: encounterId,
            response: true,
            request_type: 'Delete'
        };

        console.log('Sending ABIS delete request:', payload);

        const response = await fetch('/api/processRequest', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify(payload)
        });

        const result = await response.json();
        console.log('ABIS delete response:', result);

        if (result.response?.deleted === true || result.error === null) {
            resultDiv.style.background = '#d1fae5';
            resultDiv.style.color = '#065f46';
            resultDiv.style.border = '2px solid #10b981';
            resultDiv.innerHTML = `
                <strong>✓ Success!</strong>
                <p style="margin: 10px 0 0 0;">Record deleted successfully from ABIS system</p>
                <pre style="background: rgba(0,0,0,0.05); padding: 10px; border-radius: 4px; overflow-x: auto; margin-top: 10px; font-size: 12px;">${JSON.stringify(result, null, 2)}</pre>
            `;

            // Refresh table if it's loaded
            if (currentTable) {
                setTimeout(() => loadTableData(), 1000);
            }
        } else {
            resultDiv.style.background = '#fee2e2';
            resultDiv.style.color = '#991b1b';
            resultDiv.style.border = '2px solid #ef4444';
            resultDiv.innerHTML = `
                <strong>✗ Failed</strong>
                <p style="margin: 10px 0 0 0;">${result.error || result.message || 'Unknown error'}</p>
                <pre style="background: rgba(0,0,0,0.05); padding: 10px; border-radius: 4px; overflow-x: auto; margin-top: 10px; font-size: 12px;">${JSON.stringify(result, null, 2)}</pre>
            `;
        }
    } catch (error) {
        resultDiv.style.background = '#fee2e2';
        resultDiv.style.color = '#991b1b';
        resultDiv.style.border = '2px solid #ef4444';
        resultDiv.innerHTML = `
            <strong>✗ Error</strong>
            <p style="margin: 10px 0 0 0;">${error.message}</p>
        `;
    }
}

// Check ABIS Status
async function checkABISStatus() {
    const statusBar = document.getElementById('abisStatusBar');
    const statusIndicator = document.getElementById('statusIndicator');
    const statusDetails = document.getElementById('statusDetails');

    // Show loading
    statusBar.style.display = 'block';
    statusBar.style.background = '#f1f5f9';
    statusIndicator.innerHTML = '⏳ Checking ABIS status...';
    statusIndicator.style.color = '#64748b';
    statusDetails.innerHTML = '';

    try {
        const response = await fetch(`${API_URL}?action=check_abis_status`);
        const result = await response.json();

        console.log('ABIS Status:', result);

        if (result.success) {
            if (result.abis_status === 'UP') {
                // System is UP
                statusBar.style.background = '#dcfce7';
                statusIndicator.innerHTML = '✅ ABIS Status: UP';
                statusIndicator.style.color = '#166534';
                statusDetails.innerHTML = `
                    HTTP ${result.http_code} ·
                    Response Time: ${result.response_time_ms}ms ·
                    ${result.url} ·
                    <span style="color: #16a34a; font-weight: 600;">Delete operations ENABLED</span>
                `;
            } else {
                // System is DOWN
                statusBar.style.background = '#fee2e2';
                statusIndicator.innerHTML = '❌ ABIS Status: DOWN';
                statusIndicator.style.color = '#991b1b';
                statusDetails.innerHTML = `
                    HTTP ${result.http_code} ·
                    ${result.url} ·
                    <span style="color: #dc2626; font-weight: 600;">Delete operations DISABLED</span>
                    ${result.error ? ` · Error: ${result.error}` : ''}
                `;
            }
        } else {
            throw new Error('Status check failed');
        }
    } catch (error) {
        statusBar.style.background = '#fef3c7';
        statusIndicator.innerHTML = '⚠️ ABIS Status: UNKNOWN';
        statusIndicator.style.color = '#92400e';
        statusDetails.innerHTML = `
            Failed to check status: ${error.message} ·
            <span style="color: #d97706; font-weight: 600;">Delete operations DISABLED for safety</span>
        `;
    }
}

// Modified execute delete test with status check
async function executeDeleteTest() {
    const encounterId = document.getElementById('deleteEncounterId').value;
    const resultDiv = document.getElementById('deleteTestResult');

    if (!encounterId) {
        alert('Please enter an Encounter ID');
        return;
    }

    try {
        resultDiv.style.display = 'block';
        resultDiv.style.background = '#f8fafc';
        resultDiv.style.color = '#475569';
        resultDiv.style.border = '2px solid #cbd5e1';
        resultDiv.innerHTML = '<strong>Step 1: Checking ABIS status...</strong>';

        // First check ABIS status
        const statusResponse = await fetch(`${API_URL}?action=check_abis_status`);
        const statusResult = await statusResponse.json();

        if (!statusResult.success || statusResult.abis_status !== 'UP') {
            resultDiv.style.background = '#fee2e2';
            resultDiv.style.color = '#991b1b';
            resultDiv.style.border = '2px solid #ef4444';
            resultDiv.innerHTML = `
                <strong>✗ Cannot Delete - ABIS System is DOWN</strong>
                <p style="margin: 10px 0 0 0;">HTTP Status: ${statusResult.http_code || 'N/A'}</p>
                <p style="margin: 5px 0 0 0;"><strong>Reason:</strong> For data integrity, deletions are only allowed when ABIS is running. This ensures proper cascade deletion of biometric data.</p>
                <p style="margin: 10px 0 0 0;"><strong>Action Required:</strong> Please restart the ABIS Docker containers and try again.</p>
            `;
            return;
        }

        resultDiv.innerHTML = `
            <strong>✅ Step 1: ABIS Status OK (HTTP ${statusResult.http_code})</strong><br>
            <strong>Step 2: Sending delete request...</strong>
        `;

        const payload = {
            tid: 'Delete_' + Date.now(),
            encounter_id: encounterId,
            response: true,
            request_type: 'Delete'
        };

        console.log('Sending ABIS delete request:', payload);

        const response = await fetch('http://103.38.173.74:8080/T5CloudService/1.0/processRequest', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify(payload)
        });

        const result = await response.json();
        console.log('ABIS delete response:', result);

        if (response.ok && result) {
            resultDiv.style.background = '#dcfce7';
            resultDiv.style.color = '#166534';
            resultDiv.style.border = '2px solid #22c55e';
            resultDiv.innerHTML = `
                <strong>✅ Success - Delete request completed</strong>
                <p style="margin: 10px 0 0 0;">Encounter ID: ${encounterId}</p>
                <p style="margin: 5px 0 0 0;">Transaction ID: ${result.tid || 'N/A'}</p>
                <pre style="background: rgba(0,0,0,0.05); padding: 10px; border-radius: 4px; overflow-x: auto; margin-top: 10px; font-size: 12px;">${JSON.stringify(result, null, 2)}</pre>
            `;

            // Reload table data after successful delete
            setTimeout(() => {
                loadTableData();
            }, 1000);
        } else {
            throw new Error(result.message || 'Delete request failed');
        }
    } catch (error) {
        resultDiv.style.background = '#fee2e2';
        resultDiv.style.color = '#991b1b';
        resultDiv.style.border = '2px solid #ef4444';
        resultDiv.innerHTML = `
            <strong>✗ Error</strong>
            <p style="margin: 10px 0 0 0;">${error.message}</p>
        `;
    }
}

// Close window
window.addEventListener('beforeunload', function() {
    // Cleanup if needed
});
