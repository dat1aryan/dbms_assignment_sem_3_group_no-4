const express = require('express');
const path = require('path');
const pool = require('./db');

const app = express();
const PORT = Number(process.env.PORT) || 3000;

app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

function sendDbError(res, err) {
    if (err && err.errno === 1062) {
        return res.status(409).json({ error: 'Duplicate value violates a UNIQUE constraint.' });
    }
    if (err && err.errno === 1451) {
        return res.status(409).json({ error: 'Cannot delete or update because related records exist in another table.' });
    }
    if (err && err.errno === 1452) {
        return res.status(400).json({ error: 'Invalid foreign key reference.' });
    }
    if (err && err.errno === 3819) {
        return res.status(400).json({ error: 'Value violates a CHECK constraint.' });
    }
    console.error(err);
    return res.status(500).json({ error: 'Database operation failed.' });
}

const REPORT_QUERIES = {
    'diet-summary': {
        title: 'Dinosaurs and Average Weight by Diet Type',
        sql: `SELECT s.diet_type, COUNT(d.dino_id) AS dinosaur_count, ROUND(AVG(d.weight_kg), 2) AS avg_weight_kg
FROM species s
INNER JOIN dinosaurs d ON s.species_id = d.species_id
GROUP BY s.diet_type
ORDER BY dinosaur_count DESC`
    },
    'crowded-enclosures': {
        title: 'Enclosures Housing More Than 2 Dinosaurs',
        sql: `SELECT e.enclosure_id, e.enclosure_name, e.max_capacity, COUNT(d.dino_id) AS current_dinosaurs
FROM enclosures e
INNER JOIN dinosaurs d ON e.enclosure_id = d.enclosure_id
GROUP BY e.enclosure_id, e.enclosure_name, e.max_capacity
HAVING COUNT(d.dino_id) > 2
ORDER BY current_dinosaurs DESC`
    },
    'attraction-revenue': {
        title: 'Attractions with Active Revenue Above 5000',
        sql: `SELECT a.attraction_id, a.attraction_name, SUM(tb.num_tickets) AS tickets_sold, SUM(tb.total_amount) AS revenue
FROM attractions a
INNER JOIN ticket_bookings tb ON a.attraction_id = tb.attraction_id
WHERE tb.booking_status <> 'Cancelled'
GROUP BY a.attraction_id, a.attraction_name
HAVING SUM(tb.total_amount) > 5000
ORDER BY revenue DESC`
    },
    'empty-enclosures': {
        title: 'Enclosure Occupancy Including Empty Enclosures (LEFT JOIN)',
        sql: `SELECT e.enclosure_id, e.enclosure_name, e.zone_code, e.status, COUNT(d.dino_id) AS dinosaur_count
FROM enclosures e
LEFT OUTER JOIN dinosaurs d ON e.enclosure_id = d.enclosure_id
GROUP BY e.enclosure_id, e.enclosure_name, e.zone_code, e.status
ORDER BY dinosaur_count ASC, e.enclosure_id`
    },
    'unbooked-visitors': {
        title: 'Registered Visitors Without Ticket Bookings',
        sql: `SELECT v.visitor_id, v.full_name, v.email, v.city
FROM visitors v
LEFT OUTER JOIN ticket_bookings tb ON v.visitor_id = tb.visitor_id
WHERE tb.booking_id IS NULL`
    },
    'above-avg-weight': {
        title: 'Dinosaurs Heavier Than Park Average (Subquery)',
        sql: `SELECT dino_id, dino_name, weight_kg, health_status
FROM dinosaurs
WHERE weight_kg > (SELECT AVG(weight_kg) FROM dinosaurs)
ORDER BY weight_kg DESC`
    },
    'unresolved-incidents': {
        title: 'Unresolved Security Incidents',
        sql: `SELECT s.incident_id, e.enclosure_name, s.incident_type, s.severity, s.status, s.incident_time
FROM security_incidents s
INNER JOIN enclosures e ON s.enclosure_id = e.enclosure_id
WHERE s.resolved_at IS NULL
ORDER BY s.incident_time`
    },
    'never-vetted': {
        title: 'Healthy Dinosaurs Never Visited by a Vet (NOT EXISTS)',
        sql: `SELECT d.dino_id, d.dino_name, d.health_status
FROM dinosaurs d
WHERE d.health_status = 'Healthy'
AND NOT EXISTS (SELECT 1 FROM vet_records vr WHERE vr.dino_id = d.dino_id)
ORDER BY d.dino_id`
    },
    'safe-dinosaurs': {
        title: 'Dinosaurs With Zero Security Incidents (EXCEPT)',
        sql: `SELECT dino_id, dino_name
FROM dinosaurs
WHERE dino_id IN (
    SELECT dino_id FROM dinosaurs
    EXCEPT
    SELECT dino_id FROM security_incidents WHERE dino_id IS NOT NULL
)
ORDER BY dino_id`
    }
};

app.get('/api/overview', async (req, res) => {
    try {
        const [[dinoRow]] = await pool.query('SELECT COUNT(*) AS count FROM dinosaurs');
        const [[speciesRow]] = await pool.query('SELECT COUNT(*) AS count FROM species');
        const [[encRow]] = await pool.query('SELECT COUNT(*) AS count FROM enclosures');
        const [[staffRow]] = await pool.query('SELECT COUNT(*) AS count FROM staff');
        const [[visRow]] = await pool.query('SELECT COUNT(*) AS count FROM visitors');
        const [[incRow]] = await pool.query("SELECT COUNT(*) AS count FROM security_incidents WHERE status <> 'Resolved'");
        const [[revRow]] = await pool.query("SELECT COALESCE(SUM(total_amount), 0) AS revenue FROM ticket_bookings WHERE booking_status <> 'Cancelled'");
        const [occupancy] = await pool.query(
            `SELECT e.enclosure_id, e.enclosure_name, e.habitat_type, e.zone_code, e.max_capacity, e.fence_voltage_kv, e.status, COUNT(d.dino_id) AS current_count
             FROM enclosures e
             LEFT OUTER JOIN dinosaurs d ON e.enclosure_id = d.enclosure_id
             GROUP BY e.enclosure_id, e.enclosure_name, e.habitat_type, e.zone_code, e.max_capacity, e.fence_voltage_kv, e.status
             ORDER BY e.enclosure_id`
        );

        res.json({
            summary: {
                dinosaurs: dinoRow.count,
                species: speciesRow.count,
                enclosures: encRow.count,
                staff: staffRow.count,
                visitors: visRow.count,
                open_incidents: incRow.count,
                total_revenue: Number(revRow.revenue)
            },
            occupancy
        });
    } catch (err) {
        sendDbError(res, err);
    }
});

app.get('/api/species', async (req, res) => {
    try {
        const [rows] = await pool.query('SELECT * FROM species ORDER BY species_id');
        res.json(rows);
    } catch (err) {
        sendDbError(res, err);
    }
});

app.get('/api/dinosaurs', async (req, res) => {
    try {
        const { search, enclosure_id, health_status, diet_type } = req.query;
        const conditions = [];
        const params = [];

        if (search) {
            conditions.push('(d.dino_name LIKE ? OR s.species_name LIKE ?)');
            params.push(`%${search}%`, `%${search}%`);
        }
        if (enclosure_id) {
            conditions.push('d.enclosure_id = ?');
            params.push(Number(enclosure_id));
        }
        if (health_status) {
            conditions.push('d.health_status = ?');
            params.push(health_status);
        }
        if (diet_type) {
            conditions.push('s.diet_type = ?');
            params.push(diet_type);
        }

        const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';
        const [rows] = await pool.query(
            `SELECT d.*, s.species_name, s.diet_type, s.danger_level, e.enclosure_name, e.zone_code
             FROM dinosaurs d
             INNER JOIN species s ON d.species_id = s.species_id
             INNER JOIN enclosures e ON d.enclosure_id = e.enclosure_id
             ${whereClause}
             ORDER BY d.dino_id`,
            params
        );
        res.json(rows);
    } catch (err) {
        sendDbError(res, err);
    }
});

app.post('/api/dinosaurs', async (req, res) => {
    try {
        const { dino_name, species_id, enclosure_id, gender, birth_date, weight_kg, health_status } = req.body;
        if (!dino_name || !species_id || !enclosure_id || !gender || !birth_date || !weight_kg) {
            return res.status(400).json({ error: 'All dinosaur fields are required.' });
        }

        const [[enc]] = await pool.query(
            `SELECT e.enclosure_id, e.max_capacity, e.status, COUNT(d.dino_id) AS current_count
             FROM enclosures e
             LEFT OUTER JOIN dinosaurs d ON e.enclosure_id = d.enclosure_id
             WHERE e.enclosure_id = ?
             GROUP BY e.enclosure_id, e.max_capacity, e.status`,
            [Number(enclosure_id)]
        );
        if (!enc) {
            return res.status(400).json({ error: 'Selected enclosure does not exist.' });
        }
        if (enc.status === 'Maintenance') {
            return res.status(400).json({ error: 'Cannot place dinosaur in an enclosure under Maintenance.' });
        }
        if (enc.current_count >= enc.max_capacity) {
            return res.status(400).json({ error: 'Selected enclosure is already at full capacity.' });
        }

        const [result] = await pool.query(
            'INSERT INTO dinosaurs (dino_name, species_id, enclosure_id, gender, birth_date, weight_kg, health_status) VALUES (?, ?, ?, ?, ?, ?, ?)',
            [dino_name.trim(), Number(species_id), Number(enclosure_id), gender, birth_date, Number(weight_kg), health_status || 'Healthy']
        );
        res.status(201).json({ dino_id: result.insertId, message: 'Dinosaur added.' });
    } catch (err) {
        sendDbError(res, err);
    }
});

app.put('/api/dinosaurs/:id', async (req, res) => {
    try {
        const dinoId = Number(req.params.id);
        const { dino_name, enclosure_id, weight_kg, health_status } = req.body;
        const [[existing]] = await pool.query('SELECT * FROM dinosaurs WHERE dino_id = ?', [dinoId]);
        if (!existing) {
            return res.status(404).json({ error: 'Dinosaur not found.' });
        }

        const targetEnclosure = Number(enclosure_id);
        if (targetEnclosure !== existing.enclosure_id) {
            const [[enc]] = await pool.query(
                `SELECT e.max_capacity, e.status, COUNT(d.dino_id) AS current_count
                 FROM enclosures e
                 LEFT OUTER JOIN dinosaurs d ON e.enclosure_id = d.enclosure_id
                 WHERE e.enclosure_id = ?
                 GROUP BY e.enclosure_id, e.max_capacity, e.status`,
                [targetEnclosure]
            );
            if (!enc) {
                return res.status(400).json({ error: 'Target enclosure not found.' });
            }
            if (enc.status === 'Maintenance') {
                return res.status(400).json({ error: 'Target enclosure is under Maintenance.' });
            }
            if (enc.current_count >= enc.max_capacity) {
                return res.status(400).json({ error: 'Target enclosure is at full capacity.' });
            }
        }

        await pool.query(
            'UPDATE dinosaurs SET dino_name = ?, enclosure_id = ?, weight_kg = ?, health_status = ? WHERE dino_id = ?',
            [dino_name.trim(), targetEnclosure, Number(weight_kg), health_status, dinoId]
        );
        res.json({ message: 'Dinosaur updated.' });
    } catch (err) {
        sendDbError(res, err);
    }
});

app.delete('/api/dinosaurs/:id', async (req, res) => {
    try {
        const [result] = await pool.query('DELETE FROM dinosaurs WHERE dino_id = ?', [Number(req.params.id)]);
        if (result.affectedRows === 0) {
            return res.status(404).json({ error: 'Dinosaur not found.' });
        }
        res.json({ message: 'Dinosaur deleted.' });
    } catch (err) {
        sendDbError(res, err);
    }
});

app.get('/api/enclosures', async (req, res) => {
    try {
        const [rows] = await pool.query(
            `SELECT e.*, COUNT(d.dino_id) AS dino_count
             FROM enclosures e
             LEFT OUTER JOIN dinosaurs d ON e.enclosure_id = d.enclosure_id
             GROUP BY e.enclosure_id, e.enclosure_name, e.habitat_type, e.zone_code, e.max_capacity, e.fence_voltage_kv, e.status
             ORDER BY e.enclosure_id`
        );
        res.json(rows);
    } catch (err) {
        sendDbError(res, err);
    }
});

app.post('/api/enclosures', async (req, res) => {
    try {
        const { enclosure_name, habitat_type, zone_code, max_capacity, fence_voltage_kv, status } = req.body;
        const [result] = await pool.query(
            'INSERT INTO enclosures (enclosure_name, habitat_type, zone_code, max_capacity, fence_voltage_kv, status) VALUES (?, ?, ?, ?, ?, ?)',
            [enclosure_name.trim(), habitat_type.trim(), zone_code.trim(), Number(max_capacity), Number(fence_voltage_kv), status || 'Active']
        );
        res.status(201).json({ enclosure_id: result.insertId, message: 'Enclosure added.' });
    } catch (err) {
        sendDbError(res, err);
    }
});

app.put('/api/enclosures/:id', async (req, res) => {
    try {
        const encId = Number(req.params.id);
        const { status, fence_voltage_kv, max_capacity } = req.body;
        const [result] = await pool.query(
            'UPDATE enclosures SET status = COALESCE(?, status), fence_voltage_kv = COALESCE(?, fence_voltage_kv), max_capacity = COALESCE(?, max_capacity) WHERE enclosure_id = ?',
            [status || null, fence_voltage_kv !== undefined ? Number(fence_voltage_kv) : null, max_capacity !== undefined ? Number(max_capacity) : null, encId]
        );
        if (result.affectedRows === 0) {
            return res.status(404).json({ error: 'Enclosure not found.' });
        }
        res.json({ message: 'Enclosure updated.' });
    } catch (err) {
        sendDbError(res, err);
    }
});

app.get('/api/staff', async (req, res) => {
    try {
        const [rows] = await pool.query('SELECT * FROM staff ORDER BY staff_id');
        res.json(rows);
    } catch (err) {
        sendDbError(res, err);
    }
});

app.post('/api/staff', async (req, res) => {
    try {
        const { full_name, role, phone, email, hire_date, salary, shift } = req.body;
        const [result] = await pool.query(
            'INSERT INTO staff (full_name, role, phone, email, hire_date, salary, shift) VALUES (?, ?, ?, ?, ?, ?, ?)',
            [full_name.trim(), role, phone.trim(), email.trim(), hire_date, Number(salary), shift]
        );
        res.status(201).json({ staff_id: result.insertId, message: 'Staff member added.' });
    } catch (err) {
        sendDbError(res, err);
    }
});

app.delete('/api/staff/:id', async (req, res) => {
    try {
        const [result] = await pool.query('DELETE FROM staff WHERE staff_id = ?', [Number(req.params.id)]);
        if (result.affectedRows === 0) {
            return res.status(404).json({ error: 'Staff member not found.' });
        }
        res.json({ message: 'Staff member deleted.' });
    } catch (err) {
        sendDbError(res, err);
    }
});

app.get('/api/enclosure-staff', async (req, res) => {
    try {
        const [rows] = await pool.query(
            `SELECT es.enclosure_id, e.enclosure_name, es.staff_id, st.full_name, st.role, es.duty_type, es.assigned_date
             FROM enclosure_staff es
             INNER JOIN enclosures e ON es.enclosure_id = e.enclosure_id
             INNER JOIN staff st ON es.staff_id = st.staff_id
             ORDER BY es.enclosure_id, es.staff_id`
        );
        res.json(rows);
    } catch (err) {
        sendDbError(res, err);
    }
});

app.post('/api/enclosure-staff', async (req, res) => {
    try {
        const { enclosure_id, staff_id, duty_type, assigned_date } = req.body;
        await pool.query(
            'INSERT INTO enclosure_staff (enclosure_id, staff_id, duty_type, assigned_date) VALUES (?, ?, ?, ?)',
            [Number(enclosure_id), Number(staff_id), duty_type.trim(), assigned_date]
        );
        res.status(201).json({ message: 'Staff assigned to enclosure.' });
    } catch (err) {
        sendDbError(res, err);
    }
});

app.delete('/api/enclosure-staff/:enclosureId/:staffId', async (req, res) => {
    try {
        const [result] = await pool.query(
            'DELETE FROM enclosure_staff WHERE enclosure_id = ? AND staff_id = ?',
            [Number(req.params.enclosureId), Number(req.params.staffId)]
        );
        if (result.affectedRows === 0) {
            return res.status(404).json({ error: 'Assignment not found.' });
        }
        res.json({ message: 'Assignment removed.' });
    } catch (err) {
        sendDbError(res, err);
    }
});

app.get('/api/feeding', async (req, res) => {
    try {
        const [rows] = await pool.query(
            `SELECT fs.*, d.dino_name, e.enclosure_name, st.full_name AS keeper_name
             FROM feeding_schedules fs
             INNER JOIN dinosaurs d ON fs.dino_id = d.dino_id
             INNER JOIN enclosures e ON d.enclosure_id = e.enclosure_id
             INNER JOIN staff st ON fs.staff_id = st.staff_id
             ORDER BY fs.feeding_time, d.dino_name`
        );
        res.json(rows);
    } catch (err) {
        sendDbError(res, err);
    }
});

app.post('/api/feeding', async (req, res) => {
    try {
        const { dino_id, staff_id, food_item, quantity_kg, feeding_time, schedule_day, last_fed_date } = req.body;
        const [result] = await pool.query(
            'INSERT INTO feeding_schedules (dino_id, staff_id, food_item, quantity_kg, feeding_time, schedule_day, last_fed_date) VALUES (?, ?, ?, ?, ?, ?, ?)',
            [Number(dino_id), Number(staff_id), food_item.trim(), Number(quantity_kg), feeding_time, schedule_day || 'Daily', last_fed_date || null]
        );
        res.status(201).json({ feeding_id: result.insertId, message: 'Feeding schedule added.' });
    } catch (err) {
        sendDbError(res, err);
    }
});

app.delete('/api/feeding/:id', async (req, res) => {
    try {
        const [result] = await pool.query('DELETE FROM feeding_schedules WHERE feeding_id = ?', [Number(req.params.id)]);
        if (result.affectedRows === 0) {
            return res.status(404).json({ error: 'Feeding schedule not found.' });
        }
        res.json({ message: 'Feeding schedule deleted.' });
    } catch (err) {
        sendDbError(res, err);
    }
});

app.get('/api/vet', async (req, res) => {
    try {
        const filterSql = req.query.followup === 'pending' ? 'WHERE vr.follow_up_date IS NOT NULL' : '';
        const [rows] = await pool.query(
            `SELECT vr.*, d.dino_name, s.species_name, st.full_name AS vet_name
             FROM vet_records vr
             INNER JOIN dinosaurs d ON vr.dino_id = d.dino_id
             INNER JOIN species s ON d.species_id = s.species_id
             INNER JOIN staff st ON vr.vet_id = st.staff_id
             ${filterSql}
             ORDER BY vr.visit_date DESC, vr.record_id DESC`
        );
        res.json(rows);
    } catch (err) {
        sendDbError(res, err);
    }
});

app.post('/api/vet', async (req, res) => {
    try {
        const { dino_id, vet_id, visit_date, diagnosis, treatment, medication, treatment_cost, follow_up_date } = req.body;
        const [result] = await pool.query(
            'INSERT INTO vet_records (dino_id, vet_id, visit_date, diagnosis, treatment, medication, treatment_cost, follow_up_date) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
            [Number(dino_id), Number(vet_id), visit_date, diagnosis.trim(), treatment.trim(), medication ? medication.trim() : null, Number(treatment_cost) || 0, follow_up_date || null]
        );
        res.status(201).json({ record_id: result.insertId, message: 'Veterinary record added.' });
    } catch (err) {
        sendDbError(res, err);
    }
});

app.get('/api/breeding', async (req, res) => {
    try {
        const [rows] = await pool.query(
            `SELECT br.breeding_id, br.breeding_date, br.hatch_date, br.notes,
                    o.dino_id AS offspring_id, o.dino_name AS offspring_name,
                    sp.species_name,
                    m.dino_name AS mother_name,
                    COALESCE(f.dino_name, 'Lab Cloned') AS father_name,
                    st.full_name AS supervisor_name
             FROM breeding_records br
             INNER JOIN dinosaurs o ON br.offspring_id = o.dino_id
             INNER JOIN species sp ON o.species_id = sp.species_id
             INNER JOIN dinosaurs m ON br.mother_id = m.dino_id
             LEFT OUTER JOIN dinosaurs f ON br.father_id = f.dino_id
             INNER JOIN staff st ON br.supervised_by = st.staff_id
             ORDER BY br.hatch_date DESC`
        );
        res.json(rows);
    } catch (err) {
        sendDbError(res, err);
    }
});

app.post('/api/breeding', async (req, res) => {
    try {
        const { mother_id, father_id, offspring_id, breeding_date, hatch_date, supervised_by, notes } = req.body;
        const [result] = await pool.query(
            'INSERT INTO breeding_records (mother_id, father_id, offspring_id, breeding_date, hatch_date, supervised_by, notes) VALUES (?, ?, ?, ?, ?, ?, ?)',
            [Number(mother_id), father_id ? Number(father_id) : null, Number(offspring_id), breeding_date, hatch_date, Number(supervised_by), notes ? notes.trim() : null]
        );
        res.status(201).json({ breeding_id: result.insertId, message: 'Breeding record added.' });
    } catch (err) {
        sendDbError(res, err);
    }
});

app.get('/api/visitors', async (req, res) => {
    try {
        const [rows] = await pool.query(
            `SELECT v.*, COUNT(tb.booking_id) AS booking_count
             FROM visitors v
             LEFT OUTER JOIN ticket_bookings tb ON v.visitor_id = tb.visitor_id
             GROUP BY v.visitor_id, v.full_name, v.email, v.phone, v.age, v.city
             ORDER BY v.visitor_id`
        );
        res.json(rows);
    } catch (err) {
        sendDbError(res, err);
    }
});

app.post('/api/visitors', async (req, res) => {
    try {
        const { full_name, email, phone, age, city } = req.body;
        const [result] = await pool.query(
            'INSERT INTO visitors (full_name, email, phone, age, city) VALUES (?, ?, ?, ?, ?)',
            [full_name.trim(), email.trim(), phone.trim(), Number(age), city.trim()]
        );
        res.status(201).json({ visitor_id: result.insertId, message: 'Visitor registered.' });
    } catch (err) {
        sendDbError(res, err);
    }
});

app.get('/api/attractions', async (req, res) => {
    try {
        const [rows] = await pool.query(
            `SELECT a.*, e.enclosure_name
             FROM attractions a
             LEFT OUTER JOIN enclosures e ON a.enclosure_id = e.enclosure_id
             ORDER BY a.attraction_id`
        );
        res.json(rows);
    } catch (err) {
        sendDbError(res, err);
    }
});

app.get('/api/bookings', async (req, res) => {
    try {
        const { status } = req.query;
        const params = [];
        let whereSql = '';
        if (status) {
            whereSql = 'WHERE tb.booking_status = ?';
            params.push(status);
        }
        const [rows] = await pool.query(
            `SELECT tb.*, v.full_name AS visitor_name, a.attraction_name
             FROM ticket_bookings tb
             INNER JOIN visitors v ON tb.visitor_id = v.visitor_id
             INNER JOIN attractions a ON tb.attraction_id = a.attraction_id
             ${whereSql}
             ORDER BY tb.booking_id DESC`,
            params
        );
        res.json(rows);
    } catch (err) {
        sendDbError(res, err);
    }
});

app.post('/api/bookings', async (req, res) => {
    const conn = await pool.getConnection();
    try {
        const { visitor_id, attraction_id, visit_date, ticket_type, num_tickets } = req.body;
        const qty = Number(num_tickets);
        const type = ticket_type || 'Standard';
        const multipliers = { Standard: 1.0, VIP: 1.5, Child: 0.5, Group: 0.85 };
        if (!multipliers[type] || !qty || qty <= 0 || !visit_date) {
            return res.status(400).json({ error: 'Valid visitor, attraction, date, ticket type, and ticket count are required.' });
        }

        await conn.beginTransaction();

        const [[attraction]] = await conn.query(
            'SELECT attraction_id, ticket_price, max_slot_capacity, status FROM attractions WHERE attraction_id = ? FOR UPDATE',
            [Number(attraction_id)]
        );
        if (!attraction) {
            await conn.rollback();
            return res.status(404).json({ error: 'Attraction not found.' });
        }
        if (attraction.status !== 'Open') {
            await conn.rollback();
            return res.status(400).json({ error: 'Selected attraction is currently Closed.' });
        }

        const [[booked]] = await conn.query(
            "SELECT COALESCE(SUM(num_tickets), 0) AS used_seats FROM ticket_bookings WHERE attraction_id = ? AND visit_date = ? AND booking_status <> 'Cancelled'",
            [Number(attraction_id), visit_date]
        );
        if (Number(booked.used_seats) + qty > attraction.max_slot_capacity) {
            await conn.rollback();
            return res.status(400).json({ error: 'Not enough seats remaining for this date.' });
        }

        const totalAmount = Number((Number(attraction.ticket_price) * multipliers[type] * qty).toFixed(2));
        const [result] = await conn.query(
            'INSERT INTO ticket_bookings (visitor_id, attraction_id, visit_date, ticket_type, num_tickets, total_amount) VALUES (?, ?, ?, ?, ?, ?)',
            [Number(visitor_id), Number(attraction_id), visit_date, type, qty, totalAmount]
        );

        await conn.commit();
        res.status(201).json({ booking_id: result.insertId, total_amount: totalAmount, message: 'Ticket booking committed.' });
    } catch (err) {
        await conn.rollback();
        sendDbError(res, err);
    } finally {
        conn.release();
    }
});

app.put('/api/bookings/:id', async (req, res) => {
    try {
        const { booking_status } = req.body;
        if (!['Confirmed', 'Cancelled', 'Completed'].includes(booking_status)) {
            return res.status(400).json({ error: 'Invalid booking status.' });
        }
        const [result] = await pool.query(
            'UPDATE ticket_bookings SET booking_status = ? WHERE booking_id = ?',
            [booking_status, Number(req.params.id)]
        );
        if (result.affectedRows === 0) {
            return res.status(404).json({ error: 'Booking not found.' });
        }
        res.json({ message: 'Booking status updated.' });
    } catch (err) {
        sendDbError(res, err);
    }
});

app.delete('/api/bookings/:id', async (req, res) => {
    try {
        const bookingId = Number(req.params.id);
        const [[booking]] = await pool.query('SELECT booking_status FROM ticket_bookings WHERE booking_id = ?', [bookingId]);
        if (!booking) {
            return res.status(404).json({ error: 'Booking not found.' });
        }
        if (booking.booking_status !== 'Cancelled') {
            return res.status(400).json({ error: 'Cancel the booking before deleting it.' });
        }
        await pool.query('DELETE FROM ticket_bookings WHERE booking_id = ?', [bookingId]);
        res.json({ message: 'Cancelled booking deleted.' });
    } catch (err) {
        sendDbError(res, err);
    }
});

app.get('/api/incidents', async (req, res) => {
    try {
        const { status, severity } = req.query;
        const conditions = [];
        const params = [];
        if (status) {
            conditions.push('si.status = ?');
            params.push(status);
        }
        if (severity) {
            conditions.push('si.severity = ?');
            params.push(severity);
        }
        const whereSql = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';
        const [rows] = await pool.query(
            `SELECT si.*, e.enclosure_name, d.dino_name, st.full_name AS reporter_name
             FROM security_incidents si
             INNER JOIN enclosures e ON si.enclosure_id = e.enclosure_id
             LEFT OUTER JOIN dinosaurs d ON si.dino_id = d.dino_id
             INNER JOIN staff st ON si.reported_by = st.staff_id
             ${whereSql}
             ORDER BY si.incident_time DESC, si.incident_id DESC`,
            params
        );
        res.json(rows);
    } catch (err) {
        sendDbError(res, err);
    }
});

app.post('/api/incidents', async (req, res) => {
    const conn = await pool.getConnection();
    try {
        const { enclosure_id, dino_id, reported_by, incident_type, severity, incident_time, description, lockdown } = req.body;
        await conn.beginTransaction();

        const [result] = await conn.query(
            'INSERT INTO security_incidents (enclosure_id, dino_id, reported_by, incident_type, severity, incident_time, description) VALUES (?, ?, ?, ?, ?, ?, ?)',
            [Number(enclosure_id), dino_id ? Number(dino_id) : null, Number(reported_by), incident_type, severity, incident_time.replace('T', ' '), description.trim()]
        );

        if (lockdown === true) {
            await conn.query("UPDATE enclosures SET status = 'Lockdown' WHERE enclosure_id = ?", [Number(enclosure_id)]);
        }

        await conn.commit();
        res.status(201).json({ incident_id: result.insertId, message: lockdown ? 'Incident logged and enclosure locked down.' : 'Incident logged.' });
    } catch (err) {
        await conn.rollback();
        sendDbError(res, err);
    } finally {
        conn.release();
    }
});

app.put('/api/incidents/:id', async (req, res) => {
    try {
        const { status } = req.body;
        if (!['Open', 'Contained', 'Resolved'].includes(status)) {
            return res.status(400).json({ error: 'Invalid incident status.' });
        }
        const sql = status === 'Resolved'
            ? "UPDATE security_incidents SET status = 'Resolved', resolved_at = NOW() WHERE incident_id = ?"
            : 'UPDATE security_incidents SET status = ?, resolved_at = NULL WHERE incident_id = ?';
        const params = status === 'Resolved' ? [Number(req.params.id)] : [status, Number(req.params.id)];
        const [result] = await pool.query(sql, params);
        if (result.affectedRows === 0) {
            return res.status(404).json({ error: 'Incident not found.' });
        }
        res.json({ message: 'Incident status updated.' });
    } catch (err) {
        sendDbError(res, err);
    }
});

app.get('/api/reports/:key', async (req, res) => {
    try {
        const report = REPORT_QUERIES[req.params.key];
        if (!report) {
            return res.status(404).json({ error: 'Unknown report key.' });
        }
        const [rows] = await pool.query(report.sql);
        res.json({ title: report.title, sql: report.sql, rows });
    } catch (err) {
        sendDbError(res, err);
    }
});

if (require.main === module) {
    app.listen(PORT, () => {
        console.log(`Jurassic World DBMS server running at http://localhost:${PORT}`);
    });
}

module.exports = app;
