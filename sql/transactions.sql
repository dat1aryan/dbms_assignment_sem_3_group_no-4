USE jurassic_world_db;

START TRANSACTION;

SELECT attraction_id, attraction_name, ticket_price, max_slot_capacity, status
FROM attractions
WHERE attraction_id = 1
FOR UPDATE;

INSERT INTO ticket_bookings (visitor_id, attraction_id, visit_date, ticket_type, num_tickets, total_amount, booking_status, booked_at)
VALUES (10, 1, '2026-12-12', 'Standard', 2, 3000.00, 'Confirmed', '2026-12-06 16:00:00');

COMMIT;

SELECT tb.booking_id, v.full_name, a.attraction_name, tb.visit_date, tb.num_tickets, tb.total_amount, tb.booking_status
FROM ticket_bookings tb
INNER JOIN visitors v ON tb.visitor_id = v.visitor_id
INNER JOIN attractions a ON tb.attraction_id = a.attraction_id
WHERE tb.visitor_id = 10;

START TRANSACTION;

INSERT INTO security_incidents (enclosure_id, dino_id, reported_by, incident_type, severity, incident_time, status, description, resolved_at)
VALUES (3, 9, 4, 'Medical Emergency', 'High', '2026-12-06 16:15:00', 'Contained', 'Transferring Spike to Quarantine Bay for close observation', NULL);

UPDATE dinosaurs
SET enclosure_id = 8, health_status = 'Quarantine'
WHERE dino_id = 9;

COMMIT;

SELECT d.dino_id, d.dino_name, e.enclosure_name, d.health_status
FROM dinosaurs d
INNER JOIN enclosures e ON d.enclosure_id = e.enclosure_id
WHERE d.dino_id = 9;

START TRANSACTION;

INSERT INTO vet_records (dino_id, vet_id, visit_date, diagnosis, treatment, medication, treatment_cost, follow_up_date)
VALUES (4, 4, '2026-12-06', 'Routine Claw Check', 'Preventive filing', NULL, 2500.00, NULL);

SAVEPOINT after_checkup;

UPDATE enclosures
SET status = 'Maintenance'
WHERE enclosure_id = 2;

ROLLBACK TO SAVEPOINT after_checkup;

ROLLBACK;

SELECT enclosure_id, enclosure_name, status
FROM enclosures
WHERE enclosure_id = 2;

SELECT COUNT(*) AS rolled_back_vet_rows
FROM vet_records
WHERE dino_id = 4 AND visit_date = '2026-12-06';
