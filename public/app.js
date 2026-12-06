const state = {
    species: [],
    enclosures: [],
    dinosaurs: [],
    staff: [],
    visitors: [],
    attractions: []
};

const statusMsg = document.getElementById('status-msg');

function showMessage(text, isError = false) {
    statusMsg.textContent = text;
    statusMsg.className = isError ? 'status-banner error' : 'status-banner';
    statusMsg.hidden = false;
}

async function apiRequest(url, options = {}) {
    const res = await fetch(url, {
        headers: { 'Content-Type': 'application/json' },
        ...options
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
        throw new Error(data.error || 'Request failed');
    }
    return data;
}

function makeCell(text) {
    const td = document.createElement('td');
    td.textContent = text === null || text === undefined || text === '' ? '-' : String(text);
    return td;
}

function makeBadgeCell(text, dangerOpen = false) {
    const td = document.createElement('td');
    const span = document.createElement('span');
    span.textContent = text;
    span.className = 'badge';
    if (['Sick', 'Injured', 'Maintenance', 'Medium', 'Contained', 'Cancelled'].includes(text)) {
        span.classList.add('warn');
    } else if (['Quarantine', 'Lockdown', 'High', 'Critical', 'Closed'].includes(text) || (dangerOpen && text === 'Open')) {
        span.classList.add('danger');
    }
    td.appendChild(span);
    return td;
}

function makeButton(label, className, attrs = {}) {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.textContent = label;
    btn.className = className;
    for (const [k, v] of Object.entries(attrs)) {
        btn.setAttribute(k, String(v));
    }
    return btn;
}

function populateSelect(selectId, items, valueKey, labelFn, emptyLabel) {
    const select = document.getElementById(selectId);
    if (!select) return;
    const prev = select.value;
    select.innerHTML = '';
    if (emptyLabel !== undefined) {
        const opt = document.createElement('option');
        opt.value = '';
        opt.textContent = emptyLabel;
        select.appendChild(opt);
    }
    for (const item of items) {
        const opt = document.createElement('option');
        opt.value = item[valueKey];
        opt.textContent = labelFn(item);
        select.appendChild(opt);
    }
    if (prev) {
        select.value = prev;
    }
}

function switchTab(tabName) {
    document.querySelectorAll('.tab-btn').forEach((btn) => {
        btn.classList.toggle('active', btn.dataset.tab === tabName);
    });
    document.querySelectorAll('.tab-panel').forEach((panel) => {
        panel.hidden = panel.id !== `tab-${tabName}`;
    });
}

async function loadOverview() {
    const data = await apiRequest('/api/overview');
    const s = data.summary;
    document.getElementById('stat-dinosaurs').textContent = s.dinosaurs;
    document.getElementById('stat-species').textContent = s.species;
    document.getElementById('stat-enclosures').textContent = s.enclosures;
    document.getElementById('stat-staff').textContent = s.staff;
    document.getElementById('stat-visitors').textContent = s.visitors;
    document.getElementById('stat-incidents').textContent = s.open_incidents;
    document.getElementById('stat-revenue').textContent = s.total_revenue.toFixed(2);

    const tbody = document.getElementById('overview-enclosure-body');
    tbody.innerHTML = '';
    for (const row of data.occupancy) {
        const tr = document.createElement('tr');
        tr.appendChild(makeCell(row.enclosure_id));
        tr.appendChild(makeCell(row.enclosure_name));
        tr.appendChild(makeCell(row.habitat_type));
        tr.appendChild(makeCell(row.zone_code));
        tr.appendChild(makeCell(`${row.current_count} / ${row.max_capacity}`));
        tr.appendChild(makeCell(row.fence_voltage_kv));
        tr.appendChild(makeBadgeCell(row.status));
        tbody.appendChild(tr);
    }
}

async function loadReferenceLists() {
    const [species, enclosures, dinosaurs, staff, visitors, attractions] = await Promise.all([
        apiRequest('/api/species'),
        apiRequest('/api/enclosures'),
        apiRequest('/api/dinosaurs'),
        apiRequest('/api/staff'),
        apiRequest('/api/visitors'),
        apiRequest('/api/attractions')
    ]);

    state.species = species;
    state.enclosures = enclosures;
    state.dinosaurs = dinosaurs;
    state.staff = staff;
    state.visitors = visitors;
    state.attractions = attractions;

    populateSelect('dino-species', species, 'species_id', (s) => `${s.species_name} (${s.diet_type})`);
    populateSelect('dino-enclosure', enclosures, 'enclosure_id', (e) => `${e.enclosure_name} (${e.dino_count}/${e.max_capacity})`);
    populateSelect('filter-dino-enclosure', enclosures, 'enclosure_id', (e) => e.enclosure_name, 'All Enclosures');
    populateSelect('assign-enclosure', enclosures, 'enclosure_id', (e) => e.enclosure_name);
    populateSelect('assign-staff', staff, 'staff_id', (st) => `${st.full_name} (${st.role})`);
    populateSelect('feed-dino', dinosaurs, 'dino_id', (d) => `${d.dino_name} (${d.species_name})`);
    populateSelect('feed-staff', staff, 'staff_id', (st) => `${st.full_name} (${st.role})`);
    populateSelect('vet-dino', dinosaurs, 'dino_id', (d) => `${d.dino_name} (${d.species_name})`);
    const vets = staff.filter((st) => st.role === 'Veterinarian');
    populateSelect('vet-staff', vets.length ? vets : staff, 'staff_id', (st) => st.full_name);

    const females = dinosaurs.filter((d) => d.gender === 'Female');
    const males = dinosaurs.filter((d) => d.gender === 'Male');
    populateSelect('breed-mother', females, 'dino_id', (d) => `${d.dino_name} (${d.species_name})`);
    populateSelect('breed-father', males, 'dino_id', (d) => `${d.dino_name} (${d.species_name})`, 'None (Lab Cloned)');
    populateSelect('breed-offspring', dinosaurs, 'dino_id', (d) => `${d.dino_name} (${d.species_name})`);
    populateSelect('breed-supervisor', staff, 'staff_id', (st) => `${st.full_name} (${st.role})`);

    populateSelect('book-visitor', visitors, 'visitor_id', (v) => `${v.full_name} (${v.city})`);
    populateSelect('book-attraction', attractions, 'attraction_id', (a) => `${a.attraction_name} - INR ${a.ticket_price} (${a.status})`);
    populateSelect('inc-enclosure', enclosures, 'enclosure_id', (e) => e.enclosure_name);
    populateSelect('inc-dino', dinosaurs, 'dino_id', (d) => d.dino_name, 'None (Facility / General)');
    populateSelect('inc-staff', staff, 'staff_id', (st) => `${st.full_name} (${st.role})`);
    updateBookingPreview();
}

async function loadDinosaurs() {
    const params = new URLSearchParams();
    const search = document.getElementById('filter-dino-search').value.trim();
    const enc = document.getElementById('filter-dino-enclosure').value;
    const health = document.getElementById('filter-dino-health').value;
    const diet = document.getElementById('filter-dino-diet').value;
    if (search) params.set('search', search);
    if (enc) params.set('enclosure_id', enc);
    if (health) params.set('health_status', health);
    if (diet) params.set('diet_type', diet);

    const query = params.toString();
    const rows = await apiRequest(`/api/dinosaurs${query ? '?' + query : ''}`);
    const tbody = document.getElementById('dino-table-body');
    tbody.innerHTML = '';

    for (const d of rows) {
        const tr = document.createElement('tr');
        tr.appendChild(makeCell(d.dino_id));
        tr.appendChild(makeCell(d.dino_name));
        tr.appendChild(makeCell(d.species_name));
        tr.appendChild(makeCell(d.diet_type));
        tr.appendChild(makeCell(d.enclosure_name));
        tr.appendChild(makeCell(d.gender));
        tr.appendChild(makeCell(d.birth_date));
        tr.appendChild(makeCell(d.weight_kg));
        tr.appendChild(makeBadgeCell(d.health_status));

        const tdAct = document.createElement('td');
        tdAct.className = 'action-cell';
        tdAct.appendChild(makeButton('Edit', 'btn-secondary btn-sm', { 'data-action': 'edit-dino', 'data-id': d.dino_id }));
        tdAct.appendChild(makeButton('Delete', 'btn-danger btn-sm', { 'data-action': 'delete-dino', 'data-id': d.dino_id }));
        tr.appendChild(tdAct);
        tbody.appendChild(tr);
    }
}

function resetDinoForm() {
    document.getElementById('dino-form').reset();
    document.getElementById('dino-id').value = '';
    document.getElementById('dino-form-heading').textContent = 'Add New Dinosaur';
    document.getElementById('dino-submit-btn').textContent = 'Add Dinosaur';
    document.getElementById('dino-species').disabled = false;
    document.getElementById('dino-gender').disabled = false;
    document.getElementById('dino-birth').disabled = false;
    document.getElementById('dino-cancel-btn').hidden = true;
}

async function loadEnclosuresAndStaff() {
    const [enclosures, staff, assignments] = await Promise.all([
        apiRequest('/api/enclosures'),
        apiRequest('/api/staff'),
        apiRequest('/api/enclosure-staff')
    ]);

    const encBody = document.getElementById('enclosure-table-body');
    encBody.innerHTML = '';
    for (const e of enclosures) {
        const tr = document.createElement('tr');
        tr.appendChild(makeCell(e.enclosure_id));
        tr.appendChild(makeCell(e.enclosure_name));
        tr.appendChild(makeCell(e.habitat_type));
        tr.appendChild(makeCell(e.zone_code));
        tr.appendChild(makeCell(`${e.dino_count} / ${e.max_capacity}`));
        tr.appendChild(makeCell(e.fence_voltage_kv));
        tr.appendChild(makeBadgeCell(e.status));

        const tdStatus = document.createElement('td');
        tdStatus.className = 'action-cell';
        ['Active', 'Maintenance', 'Lockdown'].forEach((st) => {
            if (st !== e.status) {
                tdStatus.appendChild(makeButton(st, 'btn-secondary btn-sm', {
                    'data-action': 'enc-status',
                    'data-id': e.enclosure_id,
                    'data-status': st
                }));
            }
        });
        tr.appendChild(tdStatus);
        encBody.appendChild(tr);
    }

    const staffBody = document.getElementById('staff-table-body');
    staffBody.innerHTML = '';
    for (const s of staff) {
        const tr = document.createElement('tr');
        tr.appendChild(makeCell(s.staff_id));
        tr.appendChild(makeCell(s.full_name));
        tr.appendChild(makeCell(s.role));
        tr.appendChild(makeCell(s.phone));
        tr.appendChild(makeCell(s.email));
        tr.appendChild(makeCell(s.hire_date));
        tr.appendChild(makeCell(s.salary));
        tr.appendChild(makeCell(s.shift));
        const tdAct = document.createElement('td');
        tdAct.appendChild(makeButton('Delete', 'btn-danger btn-sm', { 'data-action': 'delete-staff', 'data-id': s.staff_id }));
        tr.appendChild(tdAct);
        staffBody.appendChild(tr);
    }

    const assignBody = document.getElementById('assignment-table-body');
    assignBody.innerHTML = '';
    for (const a of assignments) {
        const tr = document.createElement('tr');
        tr.appendChild(makeCell(a.enclosure_name));
        tr.appendChild(makeCell(a.full_name));
        tr.appendChild(makeCell(a.role));
        tr.appendChild(makeCell(a.duty_type));
        tr.appendChild(makeCell(a.assigned_date));
        const tdAct = document.createElement('td');
        tdAct.appendChild(makeButton('Remove', 'btn-danger btn-sm', {
            'data-action': 'remove-assign',
            'data-enc': a.enclosure_id,
            'data-staff': a.staff_id
        }));
        tr.appendChild(tdAct);
        assignBody.appendChild(tr);
    }
}

async function loadFeedingAndVet(pendingOnly = false) {
    const [feeding, vet] = await Promise.all([
        apiRequest('/api/feeding'),
        apiRequest(`/api/vet${pendingOnly ? '?followup=pending' : ''}`)
    ]);

    const feedBody = document.getElementById('feeding-table-body');
    feedBody.innerHTML = '';
    for (const f of feeding) {
        const tr = document.createElement('tr');
        tr.appendChild(makeCell(f.feeding_id));
        tr.appendChild(makeCell(f.dino_name));
        tr.appendChild(makeCell(f.enclosure_name));
        tr.appendChild(makeCell(f.food_item));
        tr.appendChild(makeCell(f.quantity_kg));
        tr.appendChild(makeCell(f.feeding_time));
        tr.appendChild(makeCell(f.schedule_day));
        tr.appendChild(makeCell(f.keeper_name));
        tr.appendChild(makeCell(f.last_fed_date));
        const tdAct = document.createElement('td');
        tdAct.appendChild(makeButton('Delete', 'btn-danger btn-sm', { 'data-action': 'delete-feeding', 'data-id': f.feeding_id }));
        tr.appendChild(tdAct);
        feedBody.appendChild(tr);
    }

    const vetBody = document.getElementById('vet-table-body');
    vetBody.innerHTML = '';
    for (const v of vet) {
        const tr = document.createElement('tr');
        tr.appendChild(makeCell(v.record_id));
        tr.appendChild(makeCell(v.dino_name));
        tr.appendChild(makeCell(v.species_name));
        tr.appendChild(makeCell(v.vet_name));
        tr.appendChild(makeCell(v.visit_date));
        tr.appendChild(makeCell(v.diagnosis));
        tr.appendChild(makeCell(v.treatment));
        tr.appendChild(makeCell(v.medication));
        tr.appendChild(makeCell(v.treatment_cost));
        tr.appendChild(makeCell(v.follow_up_date));
        vetBody.appendChild(tr);
    }
}

async function loadBreeding() {
    const rows = await apiRequest('/api/breeding');
    const tbody = document.getElementById('breeding-table-body');
    tbody.innerHTML = '';
    for (const b of rows) {
        const tr = document.createElement('tr');
        tr.appendChild(makeCell(b.breeding_id));
        tr.appendChild(makeCell(b.offspring_name));
        tr.appendChild(makeCell(b.species_name));
        tr.appendChild(makeCell(b.mother_name));
        tr.appendChild(makeCell(b.father_name));
        tr.appendChild(makeCell(b.breeding_date));
        tr.appendChild(makeCell(b.hatch_date));
        tr.appendChild(makeCell(b.supervisor_name));
        tr.appendChild(makeCell(b.notes));
        tbody.appendChild(tr);
    }
}

function updateBookingPreview() {
    const attrId = Number(document.getElementById('book-attraction').value);
    const type = document.getElementById('book-type').value;
    const qty = Number(document.getElementById('book-qty').value) || 0;
    const attr = state.attractions.find((a) => a.attraction_id === attrId);
    const multipliers = { Standard: 1.0, VIP: 1.5, Child: 0.5, Group: 0.85 };
    const preview = document.getElementById('book-preview');
    if (attr && multipliers[type] && qty > 0) {
        preview.value = (Number(attr.ticket_price) * multipliers[type] * qty).toFixed(2);
    } else {
        preview.value = '0.00';
    }
}

async function loadVisitorsAndBookings() {
    const status = document.getElementById('filter-booking-status').value;
    const [visitors, attractions, bookings] = await Promise.all([
        apiRequest('/api/visitors'),
        apiRequest('/api/attractions'),
        apiRequest(`/api/bookings${status ? '?status=' + encodeURIComponent(status) : ''}`)
    ]);

    const visBody = document.getElementById('visitor-table-body');
    visBody.innerHTML = '';
    for (const v of visitors) {
        const tr = document.createElement('tr');
        tr.appendChild(makeCell(v.visitor_id));
        tr.appendChild(makeCell(v.full_name));
        tr.appendChild(makeCell(v.email));
        tr.appendChild(makeCell(v.phone));
        tr.appendChild(makeCell(v.age));
        tr.appendChild(makeCell(v.city));
        tr.appendChild(makeCell(v.booking_count));
        visBody.appendChild(tr);
    }

    const attrBody = document.getElementById('attraction-table-body');
    attrBody.innerHTML = '';
    for (const a of attractions) {
        const tr = document.createElement('tr');
        tr.appendChild(makeCell(a.attraction_id));
        tr.appendChild(makeCell(a.attraction_name));
        tr.appendChild(makeCell(a.enclosure_name || 'Park Center'));
        tr.appendChild(makeCell(a.activity_type));
        tr.appendChild(makeCell(a.ticket_price));
        tr.appendChild(makeCell(a.min_age));
        tr.appendChild(makeCell(a.max_slot_capacity));
        tr.appendChild(makeBadgeCell(a.status));
        attrBody.appendChild(tr);
    }

    const bookBody = document.getElementById('booking-table-body');
    bookBody.innerHTML = '';
    for (const b of bookings) {
        const tr = document.createElement('tr');
        tr.appendChild(makeCell(b.booking_id));
        tr.appendChild(makeCell(b.visitor_name));
        tr.appendChild(makeCell(b.attraction_name));
        tr.appendChild(makeCell(b.visit_date));
        tr.appendChild(makeCell(b.ticket_type));
        tr.appendChild(makeCell(b.num_tickets));
        tr.appendChild(makeCell(b.total_amount));
        tr.appendChild(makeBadgeCell(b.booking_status));
        const tdAct = document.createElement('td');
        tdAct.className = 'action-cell';
        if (b.booking_status === 'Confirmed') {
            tdAct.appendChild(makeButton('Complete', 'btn-secondary btn-sm', { 'data-action': 'book-status', 'data-id': b.booking_id, 'data-status': 'Completed' }));
            tdAct.appendChild(makeButton('Cancel', 'btn-secondary btn-sm', { 'data-action': 'book-status', 'data-id': b.booking_id, 'data-status': 'Cancelled' }));
        } else if (b.booking_status === 'Cancelled') {
            tdAct.appendChild(makeButton('Delete', 'btn-danger btn-sm', { 'data-action': 'delete-booking', 'data-id': b.booking_id }));
        }
        tr.appendChild(tdAct);
        bookBody.appendChild(tr);
    }
}

async function loadIncidents() {
    const params = new URLSearchParams();
    const status = document.getElementById('filter-inc-status').value;
    const severity = document.getElementById('filter-inc-sev').value;
    if (status) params.set('status', status);
    if (severity) params.set('severity', severity);
    const qs = params.toString();
    const rows = await apiRequest(`/api/incidents${qs ? '?' + qs : ''}`);

    const tbody = document.getElementById('incident-table-body');
    tbody.innerHTML = '';
    for (const i of rows) {
        const tr = document.createElement('tr');
        tr.appendChild(makeCell(i.incident_id));
        tr.appendChild(makeCell(i.enclosure_name));
        tr.appendChild(makeCell(i.dino_name || 'N/A'));
        tr.appendChild(makeCell(i.incident_type));
        tr.appendChild(makeBadgeCell(i.severity));
        tr.appendChild(makeCell(i.incident_time));
        tr.appendChild(makeCell(i.reporter_name));
        tr.appendChild(makeBadgeCell(i.status, true));
        tr.appendChild(makeCell(i.resolved_at));
        tr.appendChild(makeCell(i.description));
        const tdAct = document.createElement('td');
        tdAct.className = 'action-cell';
        if (i.status === 'Open') {
            tdAct.appendChild(makeButton('Contain', 'btn-secondary btn-sm', { 'data-action': 'inc-status', 'data-id': i.incident_id, 'data-status': 'Contained' }));
        }
        if (i.status !== 'Resolved') {
            tdAct.appendChild(makeButton('Resolve', 'btn-sm', { 'data-action': 'inc-status', 'data-id': i.incident_id, 'data-status': 'Resolved' }));
        }
        tr.appendChild(tdAct);
        tbody.appendChild(tr);
    }
}

async function loadReport(key) {
    const data = await apiRequest(`/api/reports/${encodeURIComponent(key)}`);
    document.getElementById('report-title').textContent = data.title;
    document.getElementById('report-sql').textContent = data.sql;
    const thead = document.getElementById('report-head');
    const tbody = document.getElementById('report-body');
    thead.innerHTML = '';
    tbody.innerHTML = '';

    if (data.rows.length === 0) {
        const tr = document.createElement('tr');
        tr.appendChild(makeCell('No matching rows returned.'));
        tbody.appendChild(tr);
        return;
    }

    const columns = Object.keys(data.rows[0]);
    const headRow = document.createElement('tr');
    for (const col of columns) {
        const th = document.createElement('th');
        th.textContent = col;
        headRow.appendChild(th);
    }
    thead.appendChild(headRow);

    for (const row of data.rows) {
        const tr = document.createElement('tr');
        for (const col of columns) {
            tr.appendChild(makeCell(row[col]));
        }
        tbody.appendChild(tr);
    }
}

async function refreshAll() {
    await loadReferenceLists();
    await Promise.all([
        loadOverview(),
        loadDinosaurs(),
        loadEnclosuresAndStaff(),
        loadFeedingAndVet(false),
        loadBreeding(),
        loadVisitorsAndBookings(),
        loadIncidents()
    ]);
}

document.querySelectorAll('.tab-btn').forEach((btn) => {
    btn.addEventListener('click', () => switchTab(btn.dataset.tab));
});

document.getElementById('dino-filter-form').addEventListener('submit', (e) => {
    e.preventDefault();
    loadDinosaurs().catch((err) => showMessage(err.message, true));
});

document.getElementById('dino-filter-reset').addEventListener('click', () => {
    document.getElementById('dino-filter-form').reset();
    loadDinosaurs().catch((err) => showMessage(err.message, true));
});

document.getElementById('dino-cancel-btn').addEventListener('click', resetDinoForm);

document.getElementById('dino-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const id = document.getElementById('dino-id').value;
    try {
        if (id) {
            await apiRequest(`/api/dinosaurs/${id}`, {
                method: 'PUT',
                body: JSON.stringify({
                    dino_name: document.getElementById('dino-name').value,
                    enclosure_id: document.getElementById('dino-enclosure').value,
                    weight_kg: document.getElementById('dino-weight').value,
                    health_status: document.getElementById('dino-health').value
                })
            });
            showMessage('Dinosaur record updated.');
        } else {
            await apiRequest('/api/dinosaurs', {
                method: 'POST',
                body: JSON.stringify({
                    dino_name: document.getElementById('dino-name').value,
                    species_id: document.getElementById('dino-species').value,
                    enclosure_id: document.getElementById('dino-enclosure').value,
                    gender: document.getElementById('dino-gender').value,
                    birth_date: document.getElementById('dino-birth').value,
                    weight_kg: document.getElementById('dino-weight').value,
                    health_status: document.getElementById('dino-health').value
                })
            });
            showMessage('New dinosaur added.');
        }
        resetDinoForm();
        await refreshAll();
    } catch (err) {
        showMessage(err.message, true);
    }
});

document.getElementById('dino-table-body').addEventListener('click', async (e) => {
    const btn = e.target.closest('button');
    if (!btn) return;
    const id = Number(btn.dataset.id);
    if (btn.dataset.action === 'edit-dino') {
        const dino = state.dinosaurs.find((d) => d.dino_id === id);
        if (!dino) return;
        document.getElementById('dino-id').value = dino.dino_id;
        document.getElementById('dino-name').value = dino.dino_name;
        document.getElementById('dino-species').value = dino.species_id;
        document.getElementById('dino-enclosure').value = dino.enclosure_id;
        document.getElementById('dino-gender').value = dino.gender;
        document.getElementById('dino-birth').value = dino.birth_date;
        document.getElementById('dino-weight').value = dino.weight_kg;
        document.getElementById('dino-health').value = dino.health_status;
        document.getElementById('dino-species').disabled = true;
        document.getElementById('dino-gender').disabled = true;
        document.getElementById('dino-birth').disabled = true;
        document.getElementById('dino-form-heading').textContent = `Edit Dinosaur #${dino.dino_id} (${dino.dino_name})`;
        document.getElementById('dino-submit-btn').textContent = 'Save Changes';
        document.getElementById('dino-cancel-btn').hidden = false;
        document.getElementById('dino-name').focus();
    } else if (btn.dataset.action === 'delete-dino') {
        try {
            await apiRequest(`/api/dinosaurs/${id}`, { method: 'DELETE' });
            if (Number(document.getElementById('dino-id').value) === id) {
                resetDinoForm();
            }
            showMessage('Dinosaur deleted.');
            await refreshAll();
        } catch (err) {
            showMessage(err.message, true);
        }
    }
});

document.getElementById('enclosure-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const form = e.target;
    try {
        await apiRequest('/api/enclosures', {
            method: 'POST',
            body: JSON.stringify(Object.fromEntries(new FormData(form)))
        });
        form.reset();
        showMessage('Enclosure added.');
        await refreshAll();
    } catch (err) {
        showMessage(err.message, true);
    }
});

document.getElementById('enclosure-table-body').addEventListener('click', async (e) => {
    const btn = e.target.closest('button');
    if (!btn || btn.dataset.action !== 'enc-status') return;
    try {
        await apiRequest(`/api/enclosures/${btn.dataset.id}`, {
            method: 'PUT',
            body: JSON.stringify({ status: btn.dataset.status })
        });
        showMessage(`Enclosure status updated to ${btn.dataset.status}.`);
        await refreshAll();
    } catch (err) {
        showMessage(err.message, true);
    }
});

document.getElementById('staff-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const form = e.target;
    try {
        await apiRequest('/api/staff', {
            method: 'POST',
            body: JSON.stringify(Object.fromEntries(new FormData(form)))
        });
        form.reset();
        showMessage('Staff member added.');
        await refreshAll();
    } catch (err) {
        showMessage(err.message, true);
    }
});

document.getElementById('staff-table-body').addEventListener('click', async (e) => {
    const btn = e.target.closest('button');
    if (!btn || btn.dataset.action !== 'delete-staff') return;
    try {
        await apiRequest(`/api/staff/${btn.dataset.id}`, { method: 'DELETE' });
        showMessage('Staff member deleted.');
        await refreshAll();
    } catch (err) {
        showMessage(err.message, true);
    }
});

document.getElementById('assignment-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const form = e.target;
    try {
        await apiRequest('/api/enclosure-staff', {
            method: 'POST',
            body: JSON.stringify(Object.fromEntries(new FormData(form)))
        });
        form.reset();
        showMessage('Staff assigned to enclosure.');
        await refreshAll();
    } catch (err) {
        showMessage(err.message, true);
    }
});

document.getElementById('assignment-table-body').addEventListener('click', async (e) => {
    const btn = e.target.closest('button');
    if (!btn || btn.dataset.action !== 'remove-assign') return;
    try {
        await apiRequest(`/api/enclosure-staff/${btn.dataset.enc}/${btn.dataset.staff}`, { method: 'DELETE' });
        showMessage('Assignment removed.');
        await refreshAll();
    } catch (err) {
        showMessage(err.message, true);
    }
});

document.getElementById('feeding-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const form = e.target;
    try {
        await apiRequest('/api/feeding', {
            method: 'POST',
            body: JSON.stringify(Object.fromEntries(new FormData(form)))
        });
        form.reset();
        showMessage('Feeding schedule added.');
        await loadFeedingAndVet(false);
    } catch (err) {
        showMessage(err.message, true);
    }
});

document.getElementById('feeding-table-body').addEventListener('click', async (e) => {
    const btn = e.target.closest('button');
    if (!btn || btn.dataset.action !== 'delete-feeding') return;
    try {
        await apiRequest(`/api/feeding/${btn.dataset.id}`, { method: 'DELETE' });
        showMessage('Feeding schedule deleted.');
        await loadFeedingAndVet(false);
    } catch (err) {
        showMessage(err.message, true);
    }
});

document.getElementById('vet-all-btn').addEventListener('click', () => {
    loadFeedingAndVet(false).catch((err) => showMessage(err.message, true));
});

document.getElementById('vet-pending-btn').addEventListener('click', () => {
    loadFeedingAndVet(true).catch((err) => showMessage(err.message, true));
});

document.getElementById('vet-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const form = e.target;
    try {
        await apiRequest('/api/vet', {
            method: 'POST',
            body: JSON.stringify(Object.fromEntries(new FormData(form)))
        });
        form.reset();
        showMessage('Veterinary record added.');
        await loadFeedingAndVet(false);
    } catch (err) {
        showMessage(err.message, true);
    }
});

document.getElementById('breeding-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const form = e.target;
    try {
        await apiRequest('/api/breeding', {
            method: 'POST',
            body: JSON.stringify(Object.fromEntries(new FormData(form)))
        });
        form.reset();
        showMessage('Breeding record added.');
        await loadBreeding();
    } catch (err) {
        showMessage(err.message, true);
    }
});

document.getElementById('visitor-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const form = e.target;
    try {
        await apiRequest('/api/visitors', {
            method: 'POST',
            body: JSON.stringify(Object.fromEntries(new FormData(form)))
        });
        form.reset();
        showMessage('Visitor registered.');
        await refreshAll();
    } catch (err) {
        showMessage(err.message, true);
    }
});

document.getElementById('booking-filter-form').addEventListener('submit', (e) => {
    e.preventDefault();
    loadVisitorsAndBookings().catch((err) => showMessage(err.message, true));
});

['book-attraction', 'book-type', 'book-qty'].forEach((id) => {
    document.getElementById(id).addEventListener('change', updateBookingPreview);
    document.getElementById(id).addEventListener('input', updateBookingPreview);
});

document.getElementById('booking-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const form = e.target;
    try {
        const result = await apiRequest('/api/bookings', {
            method: 'POST',
            body: JSON.stringify(Object.fromEntries(new FormData(form)))
        });
        form.reset();
        updateBookingPreview();
        showMessage(`Booking #${result.booking_id} committed for INR ${result.total_amount}.`);
        await refreshAll();
    } catch (err) {
        showMessage(err.message, true);
    }
});

document.getElementById('booking-table-body').addEventListener('click', async (e) => {
    const btn = e.target.closest('button');
    if (!btn) return;
    try {
        if (btn.dataset.action === 'book-status') {
            await apiRequest(`/api/bookings/${btn.dataset.id}`, {
                method: 'PUT',
                body: JSON.stringify({ booking_status: btn.dataset.status })
            });
            showMessage(`Booking marked ${btn.dataset.status}.`);
        } else if (btn.dataset.action === 'delete-booking') {
            await apiRequest(`/api/bookings/${btn.dataset.id}`, { method: 'DELETE' });
            showMessage('Cancelled booking deleted.');
        }
        await refreshAll();
    } catch (err) {
        showMessage(err.message, true);
    }
});

document.getElementById('incident-filter-form').addEventListener('submit', (e) => {
    e.preventDefault();
    loadIncidents().catch((err) => showMessage(err.message, true));
});

document.getElementById('incident-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const form = e.target;
    const payload = Object.fromEntries(new FormData(form));
    payload.lockdown = document.getElementById('inc-lockdown').checked;
    try {
        const result = await apiRequest('/api/incidents', {
            method: 'POST',
            body: JSON.stringify(payload)
        });
        form.reset();
        showMessage(result.message);
        await refreshAll();
    } catch (err) {
        showMessage(err.message, true);
    }
});

document.getElementById('incident-table-body').addEventListener('click', async (e) => {
    const btn = e.target.closest('button');
    if (!btn || btn.dataset.action !== 'inc-status') return;
    try {
        await apiRequest(`/api/incidents/${btn.dataset.id}`, {
            method: 'PUT',
            body: JSON.stringify({ status: btn.dataset.status })
        });
        showMessage(`Incident marked ${btn.dataset.status}.`);
        await refreshAll();
    } catch (err) {
        showMessage(err.message, true);
    }
});

document.getElementById('report-buttons').addEventListener('click', (e) => {
    const btn = e.target.closest('button[data-report]');
    if (!btn) return;
    loadReport(btn.dataset.report).catch((err) => showMessage(err.message, true));
});

refreshAll().catch((err) => showMessage(`Startup error: ${err.message}`, true));
