USE jurassic_world_db;

SELECT dino_id, dino_name, gender, weight_kg, health_status
FROM dinosaurs
ORDER BY dino_id;

SELECT species_id, species_name, avg_daily_food_kg, ROUND(avg_daily_food_kg * 30, 2) AS monthly_food_kg
FROM species
ORDER BY monthly_food_kg DESC;

SELECT enclosure_id, enclosure_name, zone_code, fence_voltage_kv, status
FROM enclosures
WHERE status = 'Active' AND (zone_code = 'Zone A' OR zone_code = 'Zone B') AND fence_voltage_kv >= 10;

SELECT DISTINCT city
FROM visitors
ORDER BY city ASC;

SELECT staff_id, full_name, role, salary
FROM staff
WHERE salary BETWEEN 55000 AND 90000
ORDER BY salary DESC;

SELECT dino_id, dino_name, health_status
FROM dinosaurs
WHERE dino_name LIKE 'B%' OR dino_name LIKE '%y'
ORDER BY dino_name;

SELECT s.incident_id, e.enclosure_name, s.incident_type, s.severity, s.status, s.incident_time
FROM security_incidents s
INNER JOIN enclosures e ON s.enclosure_id = e.enclosure_id
WHERE s.resolved_at IS NULL
ORDER BY s.incident_time;

SELECT v.record_id, d.dino_name, v.visit_date, v.diagnosis, v.follow_up_date
FROM vet_records v
INNER JOIN dinosaurs d ON v.dino_id = d.dino_id
WHERE v.follow_up_date IS NOT NULL
ORDER BY v.follow_up_date ASC;

SELECT COUNT(*) AS total_dinosaurs, SUM(weight_kg) AS total_weight_kg, ROUND(AVG(weight_kg), 2) AS avg_weight_kg, MIN(weight_kg) AS min_weight_kg, MAX(weight_kg) AS max_weight_kg
FROM dinosaurs;

SELECT COUNT(*) AS active_bookings, SUM(num_tickets) AS total_tickets_sold, SUM(total_amount) AS total_revenue
FROM ticket_bookings
WHERE booking_status <> 'Cancelled';

SELECT s.diet_type, COUNT(d.dino_id) AS dinosaur_count, ROUND(AVG(d.weight_kg), 2) AS avg_weight_kg
FROM species s
INNER JOIN dinosaurs d ON s.species_id = d.species_id
GROUP BY s.diet_type
ORDER BY dinosaur_count DESC;

SELECT e.enclosure_id, e.enclosure_name, e.max_capacity, COUNT(d.dino_id) AS current_dinosaurs
FROM enclosures e
INNER JOIN dinosaurs d ON e.enclosure_id = d.enclosure_id
GROUP BY e.enclosure_id, e.enclosure_name, e.max_capacity
HAVING COUNT(d.dino_id) > 2
ORDER BY current_dinosaurs DESC;

SELECT a.attraction_id, a.attraction_name, SUM(tb.num_tickets) AS tickets_sold, SUM(tb.total_amount) AS revenue
FROM attractions a
INNER JOIN ticket_bookings tb ON a.attraction_id = tb.attraction_id
WHERE tb.booking_status <> 'Cancelled'
GROUP BY a.attraction_id, a.attraction_name
HAVING SUM(tb.total_amount) > 5000
ORDER BY revenue DESC;

SELECT d.dino_name, s.species_name, s.danger_level, e.enclosure_name, e.zone_code
FROM dinosaurs d
INNER JOIN species s ON d.species_id = s.species_id
INNER JOIN enclosures e ON d.enclosure_id = e.enclosure_id
ORDER BY d.dino_id;

SELECT d.dino_name, e.enclosure_name, fs.food_item, fs.quantity_kg, fs.feeding_time, fs.schedule_day, st.full_name AS keeper_name
FROM feeding_schedules fs
INNER JOIN dinosaurs d ON fs.dino_id = d.dino_id
INNER JOIN enclosures e ON d.enclosure_id = e.enclosure_id
INNER JOIN staff st ON fs.staff_id = st.staff_id
ORDER BY fs.feeding_time, d.dino_name;

SELECT e.enclosure_id, e.enclosure_name, e.zone_code, COUNT(d.dino_id) AS dinosaur_count
FROM enclosures e
LEFT OUTER JOIN dinosaurs d ON e.enclosure_id = d.enclosure_id
GROUP BY e.enclosure_id, e.enclosure_name, e.zone_code
ORDER BY dinosaur_count ASC, e.enclosure_id;

SELECT v.visitor_id, v.full_name, v.email, v.city
FROM visitors v
LEFT OUTER JOIN ticket_bookings tb ON v.visitor_id = tb.visitor_id
WHERE tb.booking_id IS NULL;

SELECT st.staff_id, st.full_name, st.role, e.enclosure_name, es.duty_type
FROM enclosure_staff es
INNER JOIN enclosures e ON es.enclosure_id = e.enclosure_id
RIGHT OUTER JOIN staff st ON es.staff_id = st.staff_id
ORDER BY st.staff_id, e.enclosure_name;

SELECT o.dino_name AS offspring_name, sp.species_name, m.dino_name AS mother_name, COALESCE(f.dino_name, 'Lab Cloned') AS father_name, br.hatch_date, st.full_name AS supervised_by
FROM breeding_records br
INNER JOIN dinosaurs o ON br.offspring_id = o.dino_id
INNER JOIN species sp ON o.species_id = sp.species_id
INNER JOIN dinosaurs m ON br.mother_id = m.dino_id
LEFT OUTER JOIN dinosaurs f ON br.father_id = f.dino_id
INNER JOIN staff st ON br.supervised_by = st.staff_id
ORDER BY br.hatch_date;

SELECT vr.record_id, d.dino_name, sp.species_name, st.full_name AS vet_name, vr.visit_date, vr.diagnosis, vr.medication, vr.treatment_cost
FROM vet_records vr
INNER JOIN dinosaurs d ON vr.dino_id = d.dino_id
INNER JOIN species sp ON d.species_id = sp.species_id
INNER JOIN staff st ON vr.vet_id = st.staff_id
ORDER BY vr.visit_date DESC;

SELECT dino_id, dino_name, weight_kg
FROM dinosaurs
WHERE weight_kg > (SELECT AVG(weight_kg) FROM dinosaurs)
ORDER BY weight_kg DESC;

SELECT staff_id, full_name, role
FROM staff
WHERE staff_id IN (SELECT reported_by FROM security_incidents WHERE severity IN ('High', 'Critical'))
ORDER BY staff_id;

SELECT d.dino_id, d.dino_name, d.health_status
FROM dinosaurs d
WHERE d.health_status = 'Healthy'
AND NOT EXISTS (SELECT 1 FROM vet_records vr WHERE vr.dino_id = d.dino_id)
ORDER BY d.dino_id;

SELECT st.staff_id, st.full_name
FROM staff st
INNER JOIN feeding_schedules fs ON st.staff_id = fs.staff_id
UNION
SELECT st.staff_id, st.full_name
FROM staff st
INNER JOIN vet_records vr ON st.staff_id = vr.vet_id
ORDER BY staff_id;

SELECT dino_id
FROM dinosaurs
EXCEPT
SELECT dino_id
FROM security_incidents
WHERE dino_id IS NOT NULL
ORDER BY dino_id;

SELECT enclosure_id
FROM attractions
WHERE enclosure_id IS NOT NULL
INTERSECT
SELECT enclosure_id
FROM security_incidents
ORDER BY enclosure_id;

UPDATE dinosaurs
SET health_status = 'Healthy', weight_kg = 180.00
WHERE dino_name = 'Delta';

DELETE FROM ticket_bookings
WHERE booking_status = 'Cancelled' AND booked_at < '2026-12-01 00:00:00';
