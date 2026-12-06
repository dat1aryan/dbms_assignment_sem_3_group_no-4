USE jurassic_world_db;

INSERT INTO species (species_name, diet_type, danger_level, era, avg_daily_food_kg) VALUES
('Tyrannosaurus Rex', 'Carnivore', 'Extreme', 'Late Cretaceous', 120.00),
('Velociraptor', 'Carnivore', 'High', 'Late Cretaceous', 18.00),
('Triceratops', 'Herbivore', 'Medium', 'Late Cretaceous', 95.00),
('Brachiosaurus', 'Herbivore', 'Low', 'Late Jurassic', 280.00),
('Mosasaurus', 'Piscivore', 'Extreme', 'Late Cretaceous', 310.00),
('Stegosaurus', 'Herbivore', 'Medium', 'Late Jurassic', 80.00),
('Gallimimus', 'Omnivore', 'Low', 'Late Cretaceous', 22.00),
('Indominus Rex', 'Carnivore', 'Extreme', 'Hybrid Lab', 165.00);

INSERT INTO enclosures (enclosure_name, habitat_type, zone_code, max_capacity, fence_voltage_kv, status) VALUES
('T-Rex Kingdom', 'Dense Forest', 'Zone A', 4, 15.0, 'Active'),
('Raptor Paddock', 'Tropical Jungle', 'Zone A', 6, 12.5, 'Active'),
('Gyrosphere Valley', 'Open Grassland', 'Zone B', 12, 8.0, 'Active'),
('Jurassic Lagoon', 'Marine Tank', 'Zone C', 2, 18.0, 'Active'),
('Gentle Giants Zone', 'Meadow', 'Zone B', 10, 5.0, 'Active'),
('Indominus Paddock', 'Reinforced Forest', 'Zone D', 1, 25.0, 'Lockdown'),
('Herbivore Ridge', 'Highland Valley', 'Zone C', 10, 7.5, 'Active'),
('Quarantine Bay', 'Controlled Shelter', 'Zone D', 3, 14.0, 'Active');

INSERT INTO dinosaurs (dino_name, species_id, enclosure_id, gender, birth_date, weight_kg, health_status) VALUES
('Rexy', 1, 1, 'Female', '2010-05-14', 8200.00, 'Healthy'),
('Bull', 1, 1, 'Male', '2012-08-20', 7800.00, 'Healthy'),
('Junior', 1, 1, 'Male', '2023-04-12', 2400.00, 'Healthy'),
('Blue', 2, 2, 'Female', '2016-06-03', 185.50, 'Healthy'),
('Delta', 2, 2, 'Female', '2016-06-05', 178.00, 'Injured'),
('Echo', 2, 2, 'Female', '2016-06-06', 172.00, 'Healthy'),
('Beta', 2, 2, 'Female', '2025-02-18', 42.50, 'Healthy'),
('Trixie', 3, 3, 'Female', '2014-03-11', 6100.00, 'Healthy'),
('Spike', 3, 3, 'Male', '2013-09-25', 6500.00, 'Sick'),
('Cera', 3, 5, 'Female', '2024-07-09', 1150.00, 'Healthy'),
('Bella', 4, 3, 'Female', '2009-11-02', 28500.00, 'Healthy'),
('Brachy', 4, 3, 'Male', '2008-04-19', 31000.00, 'Healthy'),
('Littlefoot', 4, 5, 'Male', '2024-01-22', 4200.00, 'Healthy'),
('Mosa', 5, 4, 'Female', '2015-01-30', 14500.00, 'Healthy'),
('Stego', 6, 7, 'Male', '2017-07-14', 3400.00, 'Healthy'),
('Galli', 7, 7, 'Female', '2020-10-08', 440.00, 'Healthy'),
('I-Rex', 8, 6, 'Female', '2021-12-01', 9100.00, 'Quarantine');

INSERT INTO staff (full_name, role, phone, email, hire_date, salary, shift) VALUES
('Dr. Henry Wu', 'Scientist', '9816001001', 'henry.wu@jurassicpark.com', '2015-03-10', 125000.00, 'Morning'),
('Owen Grady', 'Keeper', '9816001002', 'owen.grady@jurassicpark.com', '2016-07-18', 74000.00, 'Morning'),
('Claire Dearing', 'Manager', '9816001003', 'claire.dearing@jurassicpark.com', '2015-01-05', 135000.00, 'Morning'),
('Dr. Zia Rodriguez', 'Veterinarian', '9816001004', 'zia.rodriguez@jurassicpark.com', '2018-09-12', 96000.00, 'Morning'),
('Dr. Gerry Harding', 'Veterinarian', '9816001005', 'gerry.harding@jurassicpark.com', '2017-04-22', 88000.00, 'Evening'),
('Barry Sembene', 'Keeper', '9816001006', 'barry.sembene@jurassicpark.com', '2019-02-14', 62000.00, 'Evening'),
('Vic Hoskins', 'Security', '9816001007', 'vic.hoskins@jurassicpark.com', '2016-11-01', 82000.00, 'Night'),
('Robert Muldoon', 'Security', '9816001008', 'robert.muldoon@jurassicpark.com', '2018-06-19', 71000.00, 'Morning'),
('Lowery Cruthers', 'Security', '9816001009', 'lowery.cruthers@jurassicpark.com', '2021-08-30', 58000.00, 'Evening'),
('Zara Young', 'Guide', '9816001010', 'zara.young@jurassicpark.com', '2022-05-11', 52000.00, 'Morning');

INSERT INTO enclosure_staff (enclosure_id, staff_id, duty_type, assigned_date) VALUES
(1, 2, 'Primary Feeding', '2024-01-15'),
(1, 8, 'Perimeter Patrol', '2024-02-01'),
(2, 2, 'Behavior Training', '2024-01-10'),
(2, 6, 'Evening Care', '2024-03-05'),
(2, 4, 'Weekly Checkup', '2024-04-12'),
(3, 6, 'Forage Monitoring', '2024-01-20'),
(3, 10, 'Safari Tour Guide', '2024-05-01'),
(4, 5, 'Aquatic Health Watch', '2024-02-18'),
(4, 10, 'Lagoon Show Briefings', '2024-05-10'),
(5, 6, 'Herbivore Feeding', '2024-03-22'),
(6, 1, 'Genetic Observation', '2024-06-01'),
(6, 7, 'Night Containment Watch', '2024-06-02'),
(7, 8, 'Fence Inspection', '2024-04-08'),
(8, 4, 'Isolation Medical Watch', '2024-07-15');

INSERT INTO feeding_schedules (dino_id, staff_id, food_item, quantity_kg, feeding_time, schedule_day, last_fed_date) VALUES
(1, 2, 'Goat Carcass', 65.00, '09:00:00', 'Daily', '2026-12-05'),
(2, 2, 'Raw Beef', 60.00, '09:30:00', 'Daily', '2026-12-05'),
(3, 6, 'Raw Beef', 25.00, '16:00:00', 'Daily', '2026-12-05'),
(4, 2, 'Live Pigs', 18.00, '10:00:00', 'Daily', '2026-12-05'),
(5, 2, 'Live Pigs', 16.00, '10:15:00', 'Daily', '2026-12-05'),
(6, 6, 'Raw Poultry', 16.50, '17:00:00', 'Daily', '2026-12-05'),
(8, 6, 'Fern & Cycad Mix', 90.00, '08:00:00', 'Daily', '2026-12-05'),
(9, 6, 'Fern & Cycad Mix', 85.00, '08:30:00', 'Daily', '2026-12-05'),
(11, 6, 'Conifer Leaves', 260.00, '07:30:00', 'Daily', '2026-12-05'),
(12, 6, 'Conifer Leaves', 275.00, '08:00:00', 'Daily', '2026-12-05'),
(14, 2, 'Whole Tuna & Shark', 300.00, '14:00:00', 'Monday', '2026-11-30'),
(15, 6, 'Lowland Shrubs', 78.00, '11:00:00', 'Daily', '2026-12-05'),
(16, 6, 'Plants & Insects', 22.00, '12:00:00', 'Daily', '2026-12-05'),
(17, 2, 'Cattle Sides', 150.00, '19:00:00', 'Wednesday', '2026-12-02');

INSERT INTO vet_records (dino_id, vet_id, visit_date, diagnosis, treatment, medication, treatment_cost, follow_up_date) VALUES
(1, 4, '2026-09-10', 'Minor Jaw Abrasion', 'Antiseptic wash and dental check', 'Cephalexin Gel', 12000.00, NULL),
(2, 5, '2026-10-02', 'Left Claw Infection', 'Wound debridement and bandage', 'Enrofloxacin', 14500.00, NULL),
(4, 4, '2026-10-18', 'Routine Annual Checkup', 'Blood panel and agility check', NULL, 4500.00, NULL),
(5, 4, '2026-11-28', 'Sprained Right Hind Leg', 'Splint support and rest protocol', 'Meloxicam', 9800.00, '2026-12-12'),
(8, 5, '2026-08-14', 'Horn Tip Crack', 'Resin sealing and calcium supplement', 'Calcium Gluconate', 7200.00, NULL),
(9, 4, '2026-11-30', 'Digestive Parasite Infection', 'Fluid therapy and deworming', 'Fenbendazole', 16000.00, '2026-12-10'),
(12, 5, '2026-09-25', 'Mild Joint Stiffness', 'Vitamin D injection and diet boost', 'Chondroitin Mix', 8500.00, NULL),
(14, 5, '2026-10-12', 'Fin Laceration', 'Underwater suture and antibiotic drip', 'Amoxicillin', 24000.00, '2026-12-15'),
(15, 4, '2026-11-05', 'Skin Fungal Patch', 'Topical antifungal spray', 'Ketoconazole', 3500.00, NULL),
(17, 4, '2026-12-01', 'Stress Aggression Monitoring', 'Sedative evaluation and blood test', 'Diazepam', 21000.00, '2026-12-14');

INSERT INTO breeding_records (mother_id, father_id, offspring_id, breeding_date, hatch_date, supervised_by, notes) VALUES
(1, 2, 3, '2023-01-10', '2023-04-12', 1, 'Healthy natural hatching in T-Rex Kingdom'),
(4, NULL, 7, '2024-12-01', '2025-02-18', 1, 'Parthenogenesis birth from Blue'),
(8, 9, 10, '2024-04-15', '2024-07-09', 4, 'Transferred to Gentle Giants Zone after weaning'),
(11, 12, 13, '2023-09-20', '2024-01-22', 4, 'High birth weight calf, strong growth');

INSERT INTO visitors (full_name, email, phone, age, city) VALUES
('Aarav Sharma', 'aarav.sharma@gmail.com', '9816110001', 21, 'Shimla'),
('Priya Verma', 'priya.verma@gmail.com', '9816110002', 24, 'Chandigarh'),
('Rohan Thakur', 'rohan.thakur@gmail.com', '9816110003', 19, 'Solan'),
('Ananya Gupta', 'ananya.gupta@gmail.com', '9816110004', 28, 'Delhi'),
('Kabir Mehta', 'kabir.mehta@gmail.com', '9816110005', 32, 'Mumbai'),
('Sneha Nair', 'sneha.nair@gmail.com', '9816110006', 22, 'Bengaluru'),
('Vikram Patel', 'vikram.patel@gmail.com', '9816110007', 27, 'Delhi'),
('Meera Joshi', 'meera.joshi@gmail.com', '9816110008', 16, 'Shimla'),
('Alex Carter', 'alex.carter@gmail.com', '9816110009', 35, 'Pune'),
('Emma Clarke', 'emma.clarke@gmail.com', '9816110010', 23, 'Chandigarh');

INSERT INTO attractions (attraction_name, enclosure_id, activity_type, ticket_price, min_age, max_slot_capacity, status) VALUES
('T-Rex Kingdom Viewing', 1, 'Show', 1500.00, 8, 60, 'Open'),
('Raptor Training Show', 2, 'Show', 1200.00, 10, 40, 'Open'),
('Gyrosphere Valley Tour', 3, 'Ride', 2000.00, 6, 30, 'Open'),
('Mosasaurus Feeding Show', 4, 'Show', 1800.00, 5, 100, 'Open'),
('Gentle Giants Feed Walk', 5, 'Tour', 800.00, 0, 50, 'Open'),
('Herbivore Ridge Safari', 7, 'Tour', 1100.00, 5, 45, 'Open'),
('Jurassic Innovation Center', NULL, 'Exhibition', 600.00, 0, 120, 'Open'),
('Indominus Observation Deck', 6, 'Exhibition', 2500.00, 14, 20, 'Closed');

INSERT INTO ticket_bookings (visitor_id, attraction_id, visit_date, ticket_type, num_tickets, total_amount, booking_status, booked_at) VALUES
(1, 1, '2026-11-20', 'Standard', 2, 3000.00, 'Completed', '2026-11-15 10:15:00'),
(2, 3, '2026-11-22', 'VIP', 2, 6000.00, 'Completed', '2026-11-16 11:30:00'),
(3, 2, '2026-11-25', 'Standard', 3, 3600.00, 'Completed', '2026-11-18 14:20:00'),
(4, 4, '2026-11-26', 'Group', 4, 6120.00, 'Completed', '2026-11-19 09:45:00'),
(5, 1, '2026-11-28', 'VIP', 2, 4500.00, 'Cancelled', '2026-11-20 16:00:00'),
(6, 5, '2026-11-29', 'Standard', 2, 1600.00, 'Cancelled', '2026-11-21 12:10:00'),
(7, 3, '2026-12-06', 'Standard', 3, 6000.00, 'Confirmed', '2026-12-01 10:05:00'),
(8, 7, '2026-12-06', 'Child', 2, 600.00, 'Confirmed', '2026-12-02 15:40:00'),
(9, 4, '2026-12-07', 'VIP', 2, 5400.00, 'Confirmed', '2026-12-03 11:25:00'),
(1, 6, '2026-12-08', 'Standard', 2, 2200.00, 'Confirmed', '2026-12-04 09:30:00'),
(2, 2, '2026-12-08', 'VIP', 2, 3600.00, 'Confirmed', '2026-12-04 13:15:00'),
(4, 1, '2026-12-09', 'Group', 4, 5100.00, 'Confirmed', '2026-12-05 10:50:00'),
(5, 3, '2026-12-10', 'Standard', 2, 4000.00, 'Confirmed', '2026-12-05 14:10:00'),
(6, 7, '2026-12-10', 'Standard', 3, 1800.00, 'Confirmed', '2026-12-05 16:45:00'),
(3, 4, '2026-12-11', 'Standard', 2, 3600.00, 'Cancelled', '2026-12-06 08:30:00');

INSERT INTO security_incidents (enclosure_id, dino_id, reported_by, incident_type, severity, incident_time, status, description, resolved_at) VALUES
(1, 1, 8, 'Fence Breach', 'High', '2026-10-05 21:15:00', 'Resolved', 'Rexy damaged east perimeter cable during feeding', '2026-10-05 22:40:00'),
(2, 5, 2, 'Aggressive Behavior', 'Medium', '2026-11-12 11:20:00', 'Resolved', 'Delta snapped at gate latch during training drill', '2026-11-12 12:10:00'),
(3, 9, 6, 'Medical Emergency', 'Medium', '2026-11-30 09:05:00', 'Contained', 'Spike collapsed near watering hole due to infection', NULL),
(4, 14, 5, 'Aggressive Behavior', 'High', '2026-10-12 14:30:00', 'Resolved', 'Mosa struck underwater viewing glass', '2026-10-12 16:00:00'),
(6, 17, 7, 'Escape', 'Critical', '2026-11-29 23:45:00', 'Contained', 'I-Rex climbed north thermal wall before sedation', NULL),
(6, NULL, 9, 'Power Outage', 'Critical', '2026-12-01 02:10:00', 'Resolved', 'Backup generator tripped in Sector D relay', '2026-12-01 03:05:00'),
(2, 4, 8, 'Fence Breach', 'High', '2026-12-05 18:20:00', 'Open', 'Sensor alert on west raptor paddock gate', NULL),
(1, 2, 7, 'Aggressive Behavior', 'Low', '2026-12-04 16:00:00', 'Resolved', 'Bull charged feeding crane during evening drop', '2026-12-04 16:35:00');
