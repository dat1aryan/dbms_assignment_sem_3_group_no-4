DROP DATABASE IF EXISTS jurassic_world_db;
CREATE DATABASE jurassic_world_db;
USE jurassic_world_db;

CREATE TABLE species (
    species_id INT AUTO_INCREMENT PRIMARY KEY,
    species_name VARCHAR(80) NOT NULL UNIQUE,
    diet_type ENUM('Carnivore', 'Herbivore', 'Omnivore', 'Piscivore') NOT NULL,
    danger_level ENUM('Low', 'Medium', 'High', 'Extreme') NOT NULL,
    era VARCHAR(50) NOT NULL,
    avg_daily_food_kg DECIMAL(6,2) NOT NULL CHECK (avg_daily_food_kg > 0)
) ENGINE=InnoDB;

CREATE TABLE enclosures (
    enclosure_id INT AUTO_INCREMENT PRIMARY KEY,
    enclosure_name VARCHAR(80) NOT NULL UNIQUE,
    habitat_type VARCHAR(50) NOT NULL,
    zone_code VARCHAR(20) NOT NULL,
    max_capacity INT NOT NULL CHECK (max_capacity > 0),
    fence_voltage_kv DECIMAL(4,1) NOT NULL DEFAULT 10.0 CHECK (fence_voltage_kv >= 0),
    status ENUM('Active', 'Maintenance', 'Lockdown') NOT NULL DEFAULT 'Active'
) ENGINE=InnoDB;

CREATE TABLE dinosaurs (
    dino_id INT AUTO_INCREMENT PRIMARY KEY,
    dino_name VARCHAR(60) NOT NULL,
    species_id INT NOT NULL,
    enclosure_id INT NOT NULL,
    gender ENUM('Male', 'Female') NOT NULL,
    birth_date DATE NOT NULL,
    weight_kg DECIMAL(8,2) NOT NULL CHECK (weight_kg > 0),
    health_status ENUM('Healthy', 'Sick', 'Injured', 'Quarantine') NOT NULL DEFAULT 'Healthy',
    CONSTRAINT fk_dino_species FOREIGN KEY (species_id) REFERENCES species(species_id) ON DELETE RESTRICT,
    CONSTRAINT fk_dino_enclosure FOREIGN KEY (enclosure_id) REFERENCES enclosures(enclosure_id) ON DELETE RESTRICT
) ENGINE=InnoDB;

CREATE TABLE staff (
    staff_id INT AUTO_INCREMENT PRIMARY KEY,
    full_name VARCHAR(80) NOT NULL,
    role ENUM('Veterinarian', 'Keeper', 'Security', 'Scientist', 'Guide', 'Manager') NOT NULL,
    phone VARCHAR(20) NOT NULL UNIQUE,
    email VARCHAR(100) NOT NULL UNIQUE,
    hire_date DATE NOT NULL,
    salary DECIMAL(10,2) NOT NULL CHECK (salary > 0),
    shift ENUM('Morning', 'Evening', 'Night') NOT NULL
) ENGINE=InnoDB;

CREATE TABLE enclosure_staff (
    enclosure_id INT NOT NULL,
    staff_id INT NOT NULL,
    duty_type VARCHAR(60) NOT NULL,
    assigned_date DATE NOT NULL,
    PRIMARY KEY (enclosure_id, staff_id),
    CONSTRAINT fk_es_enclosure FOREIGN KEY (enclosure_id) REFERENCES enclosures(enclosure_id) ON DELETE CASCADE,
    CONSTRAINT fk_es_staff FOREIGN KEY (staff_id) REFERENCES staff(staff_id) ON DELETE CASCADE
) ENGINE=InnoDB;

CREATE TABLE feeding_schedules (
    feeding_id INT AUTO_INCREMENT PRIMARY KEY,
    dino_id INT NOT NULL,
    staff_id INT NOT NULL,
    food_item VARCHAR(80) NOT NULL,
    quantity_kg DECIMAL(6,2) NOT NULL CHECK (quantity_kg > 0),
    feeding_time TIME NOT NULL,
    schedule_day ENUM('Daily', 'Monday', 'Wednesday', 'Friday', 'Weekend') NOT NULL DEFAULT 'Daily',
    last_fed_date DATE NULL,
    UNIQUE KEY uq_feeding_slot (dino_id, feeding_time, schedule_day),
    CONSTRAINT fk_feed_dino FOREIGN KEY (dino_id) REFERENCES dinosaurs(dino_id) ON DELETE CASCADE,
    CONSTRAINT fk_feed_staff FOREIGN KEY (staff_id) REFERENCES staff(staff_id) ON DELETE RESTRICT
) ENGINE=InnoDB;

CREATE TABLE vet_records (
    record_id INT AUTO_INCREMENT PRIMARY KEY,
    dino_id INT NOT NULL,
    vet_id INT NOT NULL,
    visit_date DATE NOT NULL,
    diagnosis VARCHAR(150) NOT NULL,
    treatment VARCHAR(200) NOT NULL,
    medication VARCHAR(120) NULL,
    treatment_cost DECIMAL(9,2) NOT NULL DEFAULT 0.00 CHECK (treatment_cost >= 0),
    follow_up_date DATE NULL,
    CHECK (follow_up_date IS NULL OR follow_up_date >= visit_date),
    CONSTRAINT fk_vet_dino FOREIGN KEY (dino_id) REFERENCES dinosaurs(dino_id) ON DELETE RESTRICT,
    CONSTRAINT fk_vet_staff FOREIGN KEY (vet_id) REFERENCES staff(staff_id) ON DELETE RESTRICT
) ENGINE=InnoDB;

CREATE TABLE breeding_records (
    breeding_id INT AUTO_INCREMENT PRIMARY KEY,
    mother_id INT NOT NULL,
    father_id INT NULL,
    offspring_id INT NOT NULL UNIQUE,
    breeding_date DATE NOT NULL,
    hatch_date DATE NOT NULL,
    supervised_by INT NOT NULL,
    notes VARCHAR(200) NULL,
    CHECK (hatch_date >= breeding_date),
    CHECK (mother_id <> offspring_id),
    CHECK (father_id IS NULL OR (father_id <> mother_id AND father_id <> offspring_id)),
    CONSTRAINT fk_breed_mother FOREIGN KEY (mother_id) REFERENCES dinosaurs(dino_id) ON DELETE RESTRICT,
    CONSTRAINT fk_breed_father FOREIGN KEY (father_id) REFERENCES dinosaurs(dino_id) ON DELETE RESTRICT,
    CONSTRAINT fk_breed_offspring FOREIGN KEY (offspring_id) REFERENCES dinosaurs(dino_id) ON DELETE RESTRICT,
    CONSTRAINT fk_breed_staff FOREIGN KEY (supervised_by) REFERENCES staff(staff_id) ON DELETE RESTRICT
) ENGINE=InnoDB;

CREATE TABLE visitors (
    visitor_id INT AUTO_INCREMENT PRIMARY KEY,
    full_name VARCHAR(80) NOT NULL,
    email VARCHAR(100) NOT NULL UNIQUE,
    phone VARCHAR(20) NOT NULL,
    age INT NOT NULL CHECK (age > 0 AND age <= 120),
    city VARCHAR(60) NOT NULL
) ENGINE=InnoDB;

CREATE TABLE attractions (
    attraction_id INT AUTO_INCREMENT PRIMARY KEY,
    attraction_name VARCHAR(90) NOT NULL UNIQUE,
    enclosure_id INT NULL,
    activity_type ENUM('Tour', 'Show', 'Ride', 'Exhibition') NOT NULL,
    ticket_price DECIMAL(8,2) NOT NULL CHECK (ticket_price >= 0),
    min_age INT NOT NULL DEFAULT 0 CHECK (min_age >= 0),
    max_slot_capacity INT NOT NULL CHECK (max_slot_capacity > 0),
    status ENUM('Open', 'Closed') NOT NULL DEFAULT 'Open',
    CONSTRAINT fk_attr_enclosure FOREIGN KEY (enclosure_id) REFERENCES enclosures(enclosure_id) ON DELETE SET NULL
) ENGINE=InnoDB;

CREATE TABLE ticket_bookings (
    booking_id INT AUTO_INCREMENT PRIMARY KEY,
    visitor_id INT NOT NULL,
    attraction_id INT NOT NULL,
    visit_date DATE NOT NULL,
    ticket_type ENUM('Standard', 'VIP', 'Child', 'Group') NOT NULL DEFAULT 'Standard',
    num_tickets INT NOT NULL CHECK (num_tickets > 0),
    total_amount DECIMAL(10,2) NOT NULL CHECK (total_amount >= 0),
    booking_status ENUM('Confirmed', 'Cancelled', 'Completed') NOT NULL DEFAULT 'Confirmed',
    booked_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_book_visitor FOREIGN KEY (visitor_id) REFERENCES visitors(visitor_id) ON DELETE RESTRICT,
    CONSTRAINT fk_book_attraction FOREIGN KEY (attraction_id) REFERENCES attractions(attraction_id) ON DELETE RESTRICT
) ENGINE=InnoDB;

CREATE TABLE security_incidents (
    incident_id INT AUTO_INCREMENT PRIMARY KEY,
    enclosure_id INT NOT NULL,
    dino_id INT NULL,
    reported_by INT NOT NULL,
    incident_type ENUM('Escape', 'Fence Breach', 'Aggressive Behavior', 'Medical Emergency', 'Power Outage') NOT NULL,
    severity ENUM('Low', 'Medium', 'High', 'Critical') NOT NULL,
    incident_time DATETIME NOT NULL,
    status ENUM('Open', 'Contained', 'Resolved') NOT NULL DEFAULT 'Open',
    description VARCHAR(250) NOT NULL,
    resolved_at DATETIME NULL,
    CHECK (resolved_at IS NULL OR resolved_at >= incident_time),
    CONSTRAINT fk_inc_enclosure FOREIGN KEY (enclosure_id) REFERENCES enclosures(enclosure_id) ON DELETE RESTRICT,
    CONSTRAINT fk_inc_dino FOREIGN KEY (dino_id) REFERENCES dinosaurs(dino_id) ON DELETE SET NULL,
    CONSTRAINT fk_inc_staff FOREIGN KEY (reported_by) REFERENCES staff(staff_id) ON DELETE RESTRICT
) ENGINE=InnoDB;
