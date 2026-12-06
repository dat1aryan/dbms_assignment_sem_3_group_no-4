# Jurassic World – Dinosaur Park Management System

**Course:** Database Management System (`CSU357`)  
**Program:** B.Tech CSE (AI) – Semester 3  
**University:** Shoolini University  
**Project Number:** 4
**Student Name:** Aryan Pankaj Kumar
**Roll Number:** GF202563869 
**Course Instructor:** Mr. Abhidev Sir

---

## 1. Project Description, Objectives & DBMS Architecture

### 1.1 Problem Statement
Operating a dinosaur theme park requires coordinating species biology, high-security enclosures, daily feeding schedules, veterinary treatments, breeding lineage, park staff duties, visitor ticketing for attractions, and emergency security incidents. Managing these operations using spreadsheets or flat files introduces severe data redundancy, update anomalies, and poor data integrity.

This project implements a normalized relational database (`jurassic_world_db`) in **MySQL 8.0** along with a clean **Node.js + Express** web application to manage complete park operations safely.

### 1.2 Objectives
1. Design a conceptual **Entity–Relationship (ER)** model covering all operational requirements of Project #4.
2. Convert the ER model into a normalized relational schema verified from **1NF up to 5NF (Join Dependency)**.
3. Enforce entity integrity, referential integrity, and domain constraints using `PRIMARY KEY`, `FOREIGN KEY`, `UNIQUE`, `NOT NULL`, `ENUM`, and `CHECK` constraints.
4. Populate realistic sample data and execute **28 SQL queries** spanning `SELECT`, `WHERE`, `DISTINCT`, `ORDER BY`, `LIKE`, `BETWEEN`, `IS NULL`, aggregates, `GROUP BY`/`HAVING`, `INNER`/`LEFT`/`RIGHT`/`SELF` joins, subqueries, set operators (`UNION`, `INTERSECT`, `EXCEPT`), `UPDATE`, and `DELETE`.
5. Demonstrate **ACID transactions** (`START TRANSACTION`, `COMMIT`, `SAVEPOINT`, `ROLLBACK`, `SELECT ... FOR UPDATE`).
6. Connect a simple, functional web UI to the live MySQL database for CRUD operations, search/filtering, and report generation.

### 1.3 Three-Schema Architecture & Database Users (CSU357 Unit 1)
- **External Level (View Level):** Role-focused web tabs in the UI (`Dinosaurs`, `Feeding & Vet`, `Visitors & Bookings`, `Incidents`, `SQL Reports`) showing relevant subsets of data without exposing raw storage internals.
- **Conceptual Level (Logical Level):** The 12 normalized tables, attributes, keys, and integrity rules defined in `sql/schema.sql`.
- **Internal Level (Physical Level):** MySQL `InnoDB` engine storage, B-tree primary/foreign key indexes, and redo/undo transaction logs on disk.
- **Database Users:**
  - *Database Administrator (DBA):* Manages schema creation, user privileges, backups, and recovery.
  - *Application Developers:* Built the Express API (`server.js`) using parameterized SQL queries.
  - *End Users (Park Staff):* Keepers, Veterinarians, Security Officers, and Ticket Desk staff interacting through the browser interface.

---

## 2. Entity–Relationship (ER) Model

### 2.1 Identified Entities & Attributes
1. **`species`** (`species_id`, `species_name`, `diet_type`, `danger_level`, `era`, `avg_daily_food_kg`)
2. **`enclosures`** (`enclosure_id`, `enclosure_name`, `habitat_type`, `zone_code`, `max_capacity`, `fence_voltage_kv`, `status`)
3. **`dinosaurs`** (`dino_id`, `dino_name`, `species_id`, `enclosure_id`, `gender`, `birth_date`, `weight_kg`, `health_status`)
4. **`staff`** (`staff_id`, `full_name`, `role`, `phone`, `email`, `hire_date`, `salary`, `shift`)
5. **`enclosure_staff`** (`enclosure_id`, `staff_id`, `duty_type`, `assigned_date`) — associative entity
6. **`feeding_schedules`** (`feeding_id`, `dino_id`, `staff_id`, `food_item`, `quantity_kg`, `feeding_time`, `schedule_day`, `last_fed_date`)
7. **`vet_records`** (`record_id`, `dino_id`, `vet_id`, `visit_date`, `diagnosis`, `treatment`, `medication`, `treatment_cost`, `follow_up_date`)
8. **`breeding_records`** (`breeding_id`, `mother_id`, `father_id`, `offspring_id`, `breeding_date`, `hatch_date`, `supervised_by`, `notes`)
9. **`visitors`** (`visitor_id`, `full_name`, `email`, `phone`, `age`, `city`)
10. **`attractions`** (`attraction_id`, `attraction_name`, `enclosure_id`, `activity_type`, `ticket_price`, `min_age`, `max_slot_capacity`, `status`)
11. **`ticket_bookings`** (`booking_id`, `visitor_id`, `attraction_id`, `visit_date`, `ticket_type`, `num_tickets`, `total_amount`, `booking_status`, `booked_at`)
12. **`security_incidents`** (`incident_id`, `enclosure_id`, `dino_id`, `reported_by`, `incident_type`, `severity`, `incident_time`, `status`, `description`, `resolved_at`)

### 2.2 Keys Used in the Design (CSU357 Unit 2)
| Key Type | Definition | Examples in Our Schema |
| :--- | :--- | :--- |
| **Super Key** | Any attribute set that uniquely identifies a row | `{staff_id}`, `{staff_id, full_name}`, `{email}` in `staff` |
| **Candidate Key** | Minimal super key with no redundant attributes | `{staff_id}`, `{phone}`, `{email}` in `staff`; `{species_id}`, `{species_name}` in `species` |
| **Primary Key (PK)** | Chosen candidate key identifying each tuple | `dino_id`, `species_id`, `enclosure_id`, `staff_id`, `visitor_id` |
| **Alternate Key** | Candidate keys not selected as PK | `species.species_name`, `enclosures.enclosure_name`, `staff.email`, `staff.phone`, `visitors.email` |
| **Composite Primary Key** | Primary key made of two or more columns | `PRIMARY KEY (enclosure_id, staff_id)` in `enclosure_staff` |
| **Foreign Key (FK)** | Attribute referencing a PK in another/same table | `dinosaurs.species_id -> species.species_id`, `breeding_records.mother_id -> dinosaurs.dino_id` |

### 2.3 Mapping Cardinalities
- **One-to-Many (1:N):**
  - `species` (1) → `dinosaurs` (N)
  - `enclosures` (1) → `dinosaurs` (N)
  - `dinosaurs` (1) → `feeding_schedules` (N), `vet_records` (N), `security_incidents` (0..N)
  - `staff` (1) → `feeding_schedules` (N), `vet_records` (N), `breeding_records` (N), `security_incidents` (N)
  - `enclosures` (1) → `attractions` (0..N), `security_incidents` (N)
- **Many-to-Many (M:N):**
  - `enclosures` ↔ `staff` resolved via bridge table `enclosure_staff` (`PRIMARY KEY (enclosure_id, staff_id)`).
  - `visitors` ↔ `attractions` resolved via bridge table `ticket_bookings` (`booking_id` PK + `visitor_id` FK + `attraction_id` FK).
- **One-to-One (1:1):**
  - `dinosaurs` ↔ `breeding_records` via `offspring_id INT NOT NULL UNIQUE`: each dinosaur has at most one birth/breeding record as offspring.
- **Recursive (Self-Referencing) Relationship:**
  - `breeding_records.mother_id` and `breeding_records.father_id` both reference `dinosaurs.dino_id`, modeling parent-offspring lineage within the same entity set (`father_id` is nullable for lab-cloned/parthenogenesis births).

### 2.4 ER Diagram
A standalone diagram is provided at [`docs/ER_DIAGRAM.svg`](ER_DIAGRAM.svg). The relational structure is shown below:

```mermaid
erDiagram
    species ||--o{ dinosaurs : classifies
    enclosures ||--o{ dinosaurs : houses
    enclosures ||--o{ enclosure_staff : assigns
    staff ||--o{ enclosure_staff : works_at
    dinosaurs ||--o{ feeding_schedules : receives
    staff ||--o{ feeding_schedules : feeds
    dinosaurs ||--o{ vet_records : undergoes
    staff ||--o{ vet_records : treats
    dinosaurs ||--o| breeding_records : born_from
    staff ||--o{ breeding_records : supervises
    enclosures ||--o{ attractions : hosts
    visitors ||--o{ ticket_bookings : books
    attractions ||--o{ ticket_bookings : booked_for
    enclosures ||--o{ security_incidents : occurs_in
    dinosaurs ||--o{ security_incidents : involved_in
    staff ||--o{ security_incidents : reports
```

### 2.5 Generating the Official MySQL Workbench EER Diagram
To generate the `.mwb` diagram directly in **MySQL Workbench** from `sql/schema.sql`:
1. Start the local `MySQL80` service and run `sql/schema.sql` in MySQL Workbench so `jurassic_world_db` exists.
2. Open **Database → Reverse Engineer...** (`Ctrl + R`) and connect to `localhost:3306`.
3. Select the schema **`jurassic_world_db`** and continue through object retrieval.
4. Ensure **"Place imported objects on a diagram"** is checked and click **Execute**.
5. Arrange the 12 table boxes cleanly and export via **File → Export → Export as PNG/PDF** (and save the `.mwb` model file).

---

## 3. Relational Schema & Table Justification

### 3.1 Relational Schema Notation
- `species(<u>species_id</u>, species_name, diet_type, danger_level, era, avg_daily_food_kg)`
- `enclosures(<u>enclosure_id</u>, enclosure_name, habitat_type, zone_code, max_capacity, fence_voltage_kv, status)`
- `dinosaurs(<u>dino_id</u>, dino_name, *species_id*, *enclosure_id*, gender, birth_date, weight_kg, health_status)`
- `staff(<u>staff_id</u>, full_name, role, phone, email, hire_date, salary, shift)`
- `enclosure_staff(<u>*enclosure_id*</u>, <u>*staff_id*</u>, duty_type, assigned_date)`
- `feeding_schedules(<u>feeding_id</u>, *dino_id*, *staff_id*, food_item, quantity_kg, feeding_time, schedule_day, last_fed_date)`
- `vet_records(<u>record_id</u>, *dino_id*, *vet_id*, visit_date, diagnosis, treatment, medication, treatment_cost, follow_up_date)`
- `breeding_records(<u>breeding_id</u>, *mother_id*, *father_id*, *offspring_id*, breeding_date, hatch_date, *supervised_by*, notes)`
- `visitors(<u>visitor_id</u>, full_name, email, phone, age, city)`
- `attractions(<u>attraction_id</u>, attraction_name, *enclosure_id*, activity_type, ticket_price, min_age, max_slot_capacity, status)`
- `ticket_bookings(<u>booking_id</u>, *visitor_id*, *attraction_id*, visit_date, ticket_type, num_tickets, total_amount, booking_status, booked_at)`
- `security_incidents(<u>incident_id</u>, *enclosure_id*, *dino_id*, *reported_by*, incident_type, severity, incident_time, status, description, resolved_at)`

### 3.2 Why 12 Tables? (Table Justification)
The project guidelines suggest *8–10 tables* and state that every table must have a clear purpose. We designed **12 tables** because normalizing all 9 bullet requirements from Project #4 without mixing unrelated concepts or violating 3NF/4NF/5NF requires separating:
1. **`species`** from **`dinosaurs`**: prevents repeating diet type, danger level, era, and daily food norm for every individual dinosaur of the same species.
2. **`enclosures`** from **`dinosaurs`**: tracks habitat type, zone, capacity, fence voltage, and lockdown status independently (including empty enclosures like `Quarantine Bay`).
3. **`staff`** and **`enclosure_staff`**: one staff member can cover multiple enclosures and one enclosure has multiple staff (`M:N`).
4. **`feeding_schedules`**: separates recurring meal plans from individual dinosaur profiles (`1:N` allows multiple daily slots per dinosaur).
5. **`vet_records`**: tracks historical medical visits, medications, costs, and follow-up dates (`1:N` per dinosaur).
6. **`breeding_records`**: models mother/father/offspring lineage (`1:1` on `offspring_id`, recursive self-joins on `dinosaurs`).
7. **`visitors`**, **`attractions`**, and **`ticket_bookings`**: separates visitor profiles and attraction catalogs from booking transactions (`M:N`).
8. **`security_incidents`**: tracks emergencies, severities, and resolution timestamps, including facility-level outages where `dino_id` is `NULL`.

---

## 4. Database Normalization (UNF → 1NF → 2NF → 3NF → BCNF → 4NF → 5NF)

### 4.1 Unnormalized Form (UNF) & Data Anomalies
Suppose the park started with a single unnormalized table:

`Park_Log(dino_id, dino_name, species_name, diet_type, danger_level, enclosure_name, habitat_type, keeper_names, food_items, vet_visit_dates)`

Problems in this single table:
- **Repeating groups:** `keeper_names`, `food_items`, and `vet_visit_dates` hold comma-separated lists (violates 1NF).
- **Insertion Anomaly:** Cannot add a new `species` (e.g., *Ankylosaurus*) or a newly built empty `enclosure` (`Quarantine Bay`) until at least one dinosaur is placed there.
- **Update Anomaly:** Changing `Tyrannosaurus Rex` `danger_level` or `avg_daily_food_kg` requires updating every T-Rex row; missing one row creates inconsistent data.
- **Deletion Anomaly:** Deleting the only `Mosasaurus` (`Mosa`) permanently erases all information about `Mosasaurus` species and `Jurassic Lagoon` enclosure.

### 4.2 First Normal Form (1NF)
- **Rule:** Every attribute must hold atomic (indivisible) values, with no repeating groups, and every relation must have a primary key.
- **Applied:** Multi-valued attributes (multiple keepers per enclosure, multiple feeding slots per dinosaur, multiple vet visits, multiple bookings per visitor) are moved into dedicated tables where every cell stores a single atomic value.

### 4.3 Second Normal Form (2NF)
- **Rule:** Must be in 1NF and have **no partial dependencies** (every non-prime attribute must depend on the **whole** candidate key, not part of a composite key).
- **Example (Staff & Enclosures):** If we kept `staff_name` and `enclosure_name` inside `enclosure_staff(enclosure_id, staff_id, enclosure_name, staff_name, duty_type, assigned_date)`:
  - `enclosure_id -> enclosure_name` (partial dependency on `enclosure_id` alone)
  - `staff_id -> staff_name` (partial dependency on `staff_id` alone)
  - Only `duty_type` and `assigned_date` depend on the full composite key `{enclosure_id, staff_id}`.
- **Applied:** `enclosure_name` lives in `enclosures`, `full_name` lives in `staff`, and `enclosure_staff` holds only `(enclosure_id, staff_id, duty_type, assigned_date)`. All other tables have single-column surrogate PKs, so partial dependencies cannot exist.

### 4.4 Third Normal Form (3NF) & Functional Dependencies (FDs)
- **Rule:** Must be in 2NF and have **no transitive dependencies** (`Key -> A -> B` where `A` is non-prime and `B` is non-prime).
- **Example 1 (`dinosaurs` vs `species`):**
  - If `species_name`, `diet_type`, `danger_level`, and `era` were stored inside `dinosaurs`:
    `dino_id -> species_name -> {diet_type, danger_level, era}`.
  - Splitting into `species` and `dinosaurs` removes this transitive dependency.
- **Example 2 (`ticket_bookings` vs `visitors` and `attractions`):**
  - Storing `visitor_name, visitor_city` or `attraction_name` inside `ticket_bookings` creates `booking_id -> visitor_id -> {full_name, city}`. Moving visitor details to `visitors` and attraction details to `attractions` eliminates it.
- **Summary of Functional Dependencies across our 12 tables:**
  - `species`: `species_id -> {species_name, diet_type, danger_level, era, avg_daily_food_kg}`, `species_name -> species_id`
  - `enclosures`: `enclosure_id -> {enclosure_name, habitat_type, zone_code, max_capacity, fence_voltage_kv, status}`, `enclosure_name -> enclosure_id`
  - `dinosaurs`: `dino_id -> {dino_name, species_id, enclosure_id, gender, birth_date, weight_kg, health_status}`
  - `staff`: `staff_id -> {full_name, role, phone, email, hire_date, salary, shift}`, `phone -> staff_id`, `email -> staff_id`
  - `enclosure_staff`: `{enclosure_id, staff_id} -> {duty_type, assigned_date}`
  - `feeding_schedules`: `feeding_id -> {dino_id, staff_id, food_item, quantity_kg, feeding_time, schedule_day, last_fed_date}`, `{dino_id, feeding_time, schedule_day} -> feeding_id`
  - `vet_records`: `record_id -> {dino_id, vet_id, visit_date, diagnosis, treatment, medication, treatment_cost, follow_up_date}`
  - `breeding_records`: `breeding_id -> {mother_id, father_id, offspring_id, breeding_date, hatch_date, supervised_by, notes}`, `offspring_id -> breeding_id`
  - `visitors`: `visitor_id -> {full_name, email, phone, age, city}`, `email -> visitor_id`
  - `attractions`: `attraction_id -> {attraction_name, enclosure_id, activity_type, ticket_price, min_age, max_slot_capacity, status}`, `attraction_name -> attraction_id`
  - `ticket_bookings`: `booking_id -> {visitor_id, attraction_id, visit_date, ticket_type, num_tickets, total_amount, booking_status, booked_at}`
  - `security_incidents`: `incident_id -> {enclosure_id, dino_id, reported_by, incident_type, severity, incident_time, status, description, resolved_at}`

> **Design Note on `ticket_bookings.total_amount` & `security_incidents.enclosure_id`:**
> - `total_amount` is stored as a **historical price snapshot** at booking time: if `attractions.ticket_price` rises next month, past invoices must not retroactively change.
> - `security_incidents.enclosure_id` records **where the incident happened** (for example, an escaped dinosaur spotted in another enclosure or a `Power Outage` with `dino_id IS NULL`), so it is independent of `dinosaurs.enclosure_id`.

### 4.5 Boyce–Codd Normal Form (BCNF), Lossless Join & Dependency Preservation
- **BCNF Rule:** For every non-trivial functional dependency $X \rightarrow Y$, $X$ must be a superkey.
- In all 12 tables, every determinant on the left-hand side of every FD (`species_id`, `species_name`, `enclosure_id`, `enclosure_name`, `staff_id`, `phone`, `email`, `{enclosure_id, staff_id}`, `{dino_id, feeding_time, schedule_day}`, `offspring_id`, `visitor_id`, `attraction_id`, `attraction_name`, etc.) is a **candidate key** (superkey). Therefore, all 12 tables are in **BCNF**.
- **Lossless Join Decomposition:** Every decomposition shares a key of one of the resulting tables (e.g., `dinosaurs ⋈ species` joins on `species_id`, which is a key of `species`). Hence `R1 ∩ R2 -> R1` or `R2` always holds, guaranteeing zero spurious tuples on natural joins.
- **Dependency Preservation:** Every FD listed above belongs entirely to a single table, so every FD can be enforced without cross-table joins.

### 4.6 Fourth Normal Form (4NF) – Multi-Valued Dependencies (MVDs)
- **Rule:** A BCNF table is in 4NF if for every non-trivial Multi-Valued Dependency $X \twoheadrightarrow Y$, $X$ is a superkey.
- **Jurassic World Example:** If a single table `Staff_Capabilities(staff_id, enclosure_id, certification)` stored both the enclosures a staff member covers and their independent safety certifications, then `staff_id ->> enclosure_id` and `staff_id ->> certification` would produce Cartesian-product rows (2 enclosures × 3 certifications = 6 rows).
- **Verification:** In our schema, `enclosure_staff` only links `(enclosure_id, staff_id)` with attributes dependent on that pair (`duty_type`, `assigned_date`). None of our 12 tables store two or more independent multi-valued facts under the same key, so all 12 tables satisfy **4NF**.

### 4.7 Fifth Normal Form (5NF / PJNF) – Join Dependencies (JDs)
- **Rule:** A 4NF relation $R$ is in 5NF (Project-Join Normal Form) if every non-trivial Join Dependency $*(R_1, R_2, \dots, R_n)$ on $R$ is implied by the candidate keys of $R$.
- **Jurassic World Example:** Suppose `Keeper_Species_Food(staff_id, species_id, food_item)` existed with the constraint: if keeper $S$ feeds species $P$, keeper $S$ handles food $F$, and species $P$ eats food $F$, then $(S, P, F)$ must exist. That table would have an all-key composite PK `(staff_id, species_id, food_item)` and a non-trivial ternary Join Dependency `*( (staff_id, species_id), (staff_id, food_item), (species_id, food_item) )` — meaning it would violate 5NF and must be split into 3 binary tables unless the ternary combination is genuinely independent.
- **Verification across our 12 tables:** By Date–Fagin's theorem, any relation in BCNF whose keys are **single-attribute keys** or **binary composite keys** (at most two attributes) cannot have a non-trivial Join Dependency. Eleven of our tables have single-attribute primary keys, and `enclosure_staff` has a binary composite key `{enclosure_id, staff_id}` with dependent attributes `(duty_type, assigned_date)`. Thus all 12 tables are trivially in **5NF**.

---

## 5. Sample Relational Algebra Expressions (CSU357 Unit 3)

1. **Active Zone A enclosures with fence voltage $\ge 10$ kV (Q3):**
   $$\sigma_{\text{status}='Active' \land (\text{zone\_code}='Zone\ A' \lor \text{zone\_code}='Zone\ B') \land \text{fence\_voltage\_kv} \ge 10}(\text{enclosures})$$
2. **Dinosaur names with species name and enclosure name (Q14):**
   $$\pi_{\text{dino\_name, species\_name, danger\_level, enclosure\_name, zone\_code}}(\text{dinosaurs} \bowtie \text{species} \bowtie \text{enclosures})$$
3. **Visitors who have never booked a ticket (Q17):**
   $$\pi_{\text{visitor\_id, full\_name, email, city}}(\text{visitors}) - \pi_{\text{visitor\_id, full\_name, email, city}}(\text{visitors} \bowtie \text{ticket\_bookings})$$
4. **Staff involved in either feeding OR veterinary care (Q24):**
   $$\pi_{\text{staff\_id, full\_name}}(\text{staff} \bowtie_{\text{staff\_id}=\text{staff\_id}} \text{feeding\_schedules}) \cup \pi_{\text{staff\_id, full\_name}}(\text{staff} \bowtie_{\text{staff\_id}=\text{vet\_id}} \text{vet\_records})$$
5. **Dinosaurs never involved in any security incident (Q25):**
   $$\pi_{\text{dino\_id}}(\text{dinosaurs}) - \pi_{\text{dino\_id}}(\sigma_{\text{dino\_id IS NOT NULL}}(\text{security\_incidents}))$$
6. **Enclosures having both an attraction and a security incident (Q26):**
   $$\pi_{\text{enclosure\_id}}(\sigma_{\text{enclosure\_id IS NOT NULL}}(\text{attractions})) \cap \pi_{\text{enclosure\_id}}(\text{security\_incidents})$$

---

## 6. Integrity Constraints & `ON DELETE` Design

- **Domain & Check Constraints:**
  - Positive weights, capacities, salaries, food quantities, and ticket counts (`> 0`).
  - Non-negative voltages, minimum ages, treatment costs, and booking amounts (`>= 0`).
  - Date ordering checks: `follow_up_date >= visit_date`, `hatch_date >= breeding_date`, `resolved_at >= incident_time`.
  - Self-breeding prevention in `breeding_records`: `mother_id <> offspring_id` and `father_id <> mother_id AND father_id <> offspring_id`.
- **Referential Integrity Actions (`ON DELETE`):**
  - `ON DELETE RESTRICT`: Protects historical and safety-critical parent rows (`species`, `enclosures` with dinosaurs, `dinosaurs` with `vet_records` or `breeding_records`, `visitors` with `ticket_bookings`, `attractions` with `ticket_bookings`, `staff` with feeding/vet/incident records). Note: In MySQL 8.0, foreign keys referenced inside `CHECK` constraints (`breeding_records.mother_id`, `father_id`, `offspring_id`) must use `RESTRICT` (MySQL Error `3823` forbids `SET NULL` or `CASCADE` on columns used in a `CHECK`).
  - `ON DELETE CASCADE`: Automatically removes dependent junction/schedule rows (`enclosure_staff` when a staff member or enclosure is removed; `feeding_schedules` when a dinosaur is removed).
  - `ON DELETE SET NULL`: Keeps `attractions` or `security_incidents` intact (setting `enclosure_id` or `dino_id` to `NULL`) if the linked optional reference is deleted.

---

## 7. SQL Queries and Verified MySQL 8.0.46 Outputs

*(All 28 queries below are stored in `sql/queries.sql` and were executed directly against MySQL 8.0.46. Note: MySQL 8.0.31+ natively supports `INTERSECT` and `EXCEPT`; on older MySQL 8.0.x versions, `IN` and `NOT IN` achieve the same result.)*

### Q1: Basic `SELECT` — List all dinosaurs
```sql
SELECT dino_id, dino_name, gender, weight_kg, health_status
FROM dinosaurs
ORDER BY dino_id;
```
```text
+---------+------------+--------+-----------+---------------+
| dino_id | dino_name  | gender | weight_kg | health_status |
+---------+------------+--------+-----------+---------------+
|       1 | Rexy       | Female |   8200.00 | Healthy       |
|       2 | Bull       | Male   |   7800.00 | Healthy       |
|       3 | Junior     | Male   |   2400.00 | Healthy       |
|       4 | Blue       | Female |    185.50 | Healthy       |
|       5 | Delta      | Female |    178.00 | Injured       |
|       6 | Echo       | Female |    172.00 | Healthy       |
|       7 | Beta       | Female |     42.50 | Healthy       |
|       8 | Trixie     | Female |   6100.00 | Healthy       |
|       9 | Spike      | Male   |   6500.00 | Sick          |
|      10 | Cera       | Female |   1150.00 | Healthy       |
|      11 | Bella      | Female |  28500.00 | Healthy       |
|      12 | Brachy     | Male   |  31000.00 | Healthy       |
|      13 | Littlefoot | Male   |   4200.00 | Healthy       |
|      14 | Mosa       | Female |  14500.00 | Healthy       |
|      15 | Stego      | Male   |   3400.00 | Healthy       |
|      16 | Galli      | Female |    440.00 | Healthy       |
|      17 | I-Rex      | Female |   9100.00 | Quarantine    |
+---------+------------+--------+-----------+---------------+
```

### Q2: Calculated Column & `ORDER BY` — Monthly food estimate per species
```sql
SELECT species_id, species_name, avg_daily_food_kg, ROUND(avg_daily_food_kg * 30, 2) AS monthly_food_kg
FROM species
ORDER BY monthly_food_kg DESC;
```
```text
+------------+-------------------+-------------------+-----------------+
| species_id | species_name      | avg_daily_food_kg | monthly_food_kg |
+------------+-------------------+-------------------+-----------------+
|          5 | Mosasaurus        |            310.00 |         9300.00 |
|          4 | Brachiosaurus     |            280.00 |         8400.00 |
|          8 | Indominus Rex     |            165.00 |         4950.00 |
|          1 | Tyrannosaurus Rex |            120.00 |         3600.00 |
|          3 | Triceratops       |             95.00 |         2850.00 |
|          6 | Stegosaurus       |             80.00 |         2400.00 |
|          7 | Gallimimus        |             22.00 |          660.00 |
|          2 | Velociraptor      |             18.00 |          540.00 |
+------------+-------------------+-------------------+-----------------+
```

### Q3: `WHERE` with `AND`/`OR` — Active Zone A or Zone B enclosures with ≥ 10 kV
```sql
SELECT enclosure_id, enclosure_name, zone_code, fence_voltage_kv, status
FROM enclosures
WHERE status = 'Active' AND (zone_code = 'Zone A' OR zone_code = 'Zone B') AND fence_voltage_kv >= 10;
```
```text
+--------------+----------------+-----------+------------------+--------+
| enclosure_id | enclosure_name | zone_code | fence_voltage_kv | status |
+--------------+----------------+-----------+------------------+--------+
|            1 | T-Rex Kingdom  | Zone A    |             15.0 | Active |
|            2 | Raptor Paddock | Zone A    |             12.5 | Active |
+--------------+----------------+-----------+------------------+--------+
```

### Q4: `DISTINCT` — Unique visitor cities
```sql
SELECT DISTINCT city
FROM visitors
ORDER BY city ASC;
```
```text
+------------+
| city       |
+------------+
| Bengaluru  |
| Chandigarh |
| Delhi      |
| Mumbai     |
| Pune       |
| Shimla     |
| Solan      |
+------------+
```

### Q5: `BETWEEN` & `ORDER BY` — Staff earning between 55,000 and 90,000
```sql
SELECT staff_id, full_name, role, salary
FROM staff
WHERE salary BETWEEN 55000 AND 90000
ORDER BY salary DESC;
```
```text
+----------+-------------------+--------------+----------+
| staff_id | full_name         | role         | salary   |
+----------+-------------------+--------------+----------+
|        5 | Dr. Gerry Harding | Veterinarian | 88000.00 |
|        7 | Vic Hoskins       | Security     | 82000.00 |
|        2 | Owen Grady        | Keeper       | 74000.00 |
|        8 | Robert Muldoon    | Security     | 71000.00 |
|        6 | Barry Sembene     | Keeper       | 62000.00 |
|        9 | Lowery Cruthers   | Security     | 58000.00 |
+----------+-------------------+--------------+----------+
```

### Q6: `LIKE` — Dinosaurs starting with `B` or ending with `y`
```sql
SELECT dino_id, dino_name, health_status
FROM dinosaurs
WHERE dino_name LIKE 'B%' OR dino_name LIKE '%y'
ORDER BY dino_name;
```
```text
+---------+-----------+---------------+
| dino_id | dino_name | health_status |
+---------+-----------+---------------+
|      11 | Bella     | Healthy       |
|       7 | Beta      | Healthy       |
|       4 | Blue      | Healthy       |
|      12 | Brachy    | Healthy       |
|       2 | Bull      | Healthy       |
|       1 | Rexy      | Healthy       |
+---------+-----------+---------------+
```

### Q7: `IS NULL` — Unresolved security incidents
```sql
SELECT s.incident_id, e.enclosure_name, s.incident_type, s.severity, s.status, s.incident_time
FROM security_incidents s
INNER JOIN enclosures e ON s.enclosure_id = e.enclosure_id
WHERE s.resolved_at IS NULL
ORDER BY s.incident_time;
```
```text
+-------------+-------------------+-------------------+----------+-----------+---------------------+
| incident_id | enclosure_name    | incident_type     | severity | status    | incident_time       |
+-------------+-------------------+-------------------+----------+-----------+---------------------+
|           5 | Indominus Paddock | Escape            | Critical | Contained | 2026-11-29 23:45:00 |
|           3 | Gyrosphere Valley | Medical Emergency | Medium   | Contained | 2026-11-30 09:05:00 |
|           7 | Raptor Paddock    | Fence Breach      | High     | Open      | 2026-12-05 18:20:00 |
+-------------+-------------------+-------------------+----------+-----------+---------------------+
```

### Q8: `IS NOT NULL` — Vet records with scheduled follow-up dates
```sql
SELECT v.record_id, d.dino_name, v.visit_date, v.diagnosis, v.follow_up_date
FROM vet_records v
INNER JOIN dinosaurs d ON v.dino_id = d.dino_id
WHERE v.follow_up_date IS NOT NULL
ORDER BY v.follow_up_date ASC;
```
```text
+-----------+-----------+------------+------------------------------+----------------+
| record_id | dino_name | visit_date | diagnosis                    | follow_up_date |
+-----------+-----------+------------+------------------------------+----------------+
|         6 | Spike     | 2026-11-30 | Digestive Parasite Infection | 2026-12-10     |
|         4 | Delta     | 2026-11-28 | Sprained Right Hind Leg      | 2026-12-12     |
|        10 | I-Rex     | 2026-12-01 | Stress Aggression Monitoring | 2026-12-14     |
|         8 | Mosa      | 2026-10-12 | Fin Laceration               | 2026-12-15     |
+-----------+-----------+------------+------------------------------+----------------+
```

### Q9: Aggregate Summary (`COUNT`, `SUM`, `AVG`, `MIN`, `MAX`)
```sql
SELECT COUNT(*) AS total_dinosaurs, SUM(weight_kg) AS total_weight_kg, ROUND(AVG(weight_kg), 2) AS avg_weight_kg, MIN(weight_kg) AS min_weight_kg, MAX(weight_kg) AS max_weight_kg
FROM dinosaurs;
```
```text
+-----------------+-----------------+---------------+---------------+---------------+
| total_dinosaurs | total_weight_kg | avg_weight_kg | min_weight_kg | max_weight_kg |
+-----------------+-----------------+---------------+---------------+---------------+
|              17 |       123868.00 |       7286.35 |         42.50 |      31000.00 |
+-----------------+-----------------+---------------+---------------+---------------+
```

### Q10: Aggregate with `WHERE` — Active bookings & revenue
```sql
SELECT COUNT(*) AS active_bookings, SUM(num_tickets) AS total_tickets_sold, SUM(total_amount) AS total_revenue
FROM ticket_bookings
WHERE booking_status <> 'Cancelled';
```
```text
+-----------------+--------------------+---------------+
| active_bookings | total_tickets_sold | total_revenue |
+-----------------+--------------------+---------------+
|              12 |                 31 |      47420.00 |
+-----------------+--------------------+---------------+
```

### Q11: `GROUP BY` — Dinosaur count & average weight per diet type
```sql
SELECT s.diet_type, COUNT(d.dino_id) AS dinosaur_count, ROUND(AVG(d.weight_kg), 2) AS avg_weight_kg
FROM species s
INNER JOIN dinosaurs d ON s.species_id = d.species_id
GROUP BY s.diet_type
ORDER BY dinosaur_count DESC;
```
```text
+-----------+----------------+---------------+
| diet_type | dinosaur_count | avg_weight_kg |
+-----------+----------------+---------------+
| Carnivore |              8 |       3509.75 |
| Herbivore |              7 |      11550.00 |
| Piscivore |              1 |      14500.00 |
| Omnivore  |              1 |        440.00 |
+-----------+----------------+---------------+
```

### Q12: `GROUP BY` & `HAVING` — Enclosures housing more than 2 dinosaurs
```sql
SELECT e.enclosure_id, e.enclosure_name, e.max_capacity, COUNT(d.dino_id) AS current_dinosaurs
FROM enclosures e
INNER JOIN dinosaurs d ON e.enclosure_id = d.enclosure_id
GROUP BY e.enclosure_id, e.enclosure_name, e.max_capacity
HAVING COUNT(d.dino_id) > 2
ORDER BY current_dinosaurs DESC;
```
```text
+--------------+-------------------+--------------+-------------------+
| enclosure_id | enclosure_name    | max_capacity | current_dinosaurs |
+--------------+-------------------+--------------+-------------------+
|            2 | Raptor Paddock    |            6 |                 4 |
|            3 | Gyrosphere Valley |           12 |                 4 |
|            1 | T-Rex Kingdom     |            4 |                 3 |
+--------------+-------------------+--------------+-------------------+
```

### Q13: `GROUP BY` & `HAVING` — Attractions with active revenue > 5,000
```sql
SELECT a.attraction_id, a.attraction_name, SUM(tb.num_tickets) AS tickets_sold, SUM(tb.total_amount) AS revenue
FROM attractions a
INNER JOIN ticket_bookings tb ON a.attraction_id = tb.attraction_id
WHERE tb.booking_status <> 'Cancelled'
GROUP BY a.attraction_id, a.attraction_name
HAVING SUM(tb.total_amount) > 5000
ORDER BY revenue DESC;
```
```text
+---------------+-------------------------+--------------+----------+
| attraction_id | attraction_name         | tickets_sold | revenue  |
+---------------+-------------------------+--------------+----------+
|             3 | Gyrosphere Valley Tour  |            7 | 16000.00 |
|             4 | Mosasaurus Feeding Show |            6 | 11520.00 |
|             1 | T-Rex Kingdom Viewing   |            6 |  8100.00 |
|             2 | Raptor Training Show    |            5 |  7200.00 |
+---------------+-------------------------+--------------+----------+
```

### Q14: `INNER JOIN` (3 tables) — Dinosaurs with species and enclosure details
```sql
SELECT d.dino_name, s.species_name, s.danger_level, e.enclosure_name, e.zone_code
FROM dinosaurs d
INNER JOIN species s ON d.species_id = s.species_id
INNER JOIN enclosures e ON d.enclosure_id = e.enclosure_id
ORDER BY d.dino_id;
```
```text
+------------+-------------------+--------------+--------------------+-----------+
| dino_name  | species_name      | danger_level | enclosure_name     | zone_code |
+------------+-------------------+--------------+--------------------+-----------+
| Rexy       | Tyrannosaurus Rex | Extreme      | T-Rex Kingdom      | Zone A    |
| Bull       | Tyrannosaurus Rex | Extreme      | T-Rex Kingdom      | Zone A    |
| Junior     | Tyrannosaurus Rex | Extreme      | T-Rex Kingdom      | Zone A    |
| Blue       | Velociraptor      | High         | Raptor Paddock     | Zone A    |
| Delta      | Velociraptor      | High         | Raptor Paddock     | Zone A    |
| Echo       | Velociraptor      | High         | Raptor Paddock     | Zone A    |
| Beta       | Velociraptor      | High         | Raptor Paddock     | Zone A    |
| Trixie     | Triceratops       | Medium       | Gyrosphere Valley  | Zone B    |
| Spike      | Triceratops       | Medium       | Gyrosphere Valley  | Zone B    |
| Cera       | Triceratops       | Medium       | Gentle Giants Zone | Zone B    |
| Bella      | Brachiosaurus     | Low          | Gyrosphere Valley  | Zone B    |
| Brachy     | Brachiosaurus     | Low          | Gyrosphere Valley  | Zone B    |
| Littlefoot | Brachiosaurus     | Low          | Gentle Giants Zone | Zone B    |
| Mosa       | Mosasaurus        | Extreme      | Jurassic Lagoon    | Zone C    |
| Stego      | Stegosaurus       | Medium       | Herbivore Ridge    | Zone C    |
| Galli      | Gallimimus        | Low          | Herbivore Ridge    | Zone C    |
| I-Rex      | Indominus Rex     | Extreme      | Indominus Paddock  | Zone D    |
+------------+-------------------+--------------+--------------------+-----------+
```

### Q15: `INNER JOIN` (4 tables) — Feeding schedules with keeper names
```sql
SELECT d.dino_name, e.enclosure_name, fs.food_item, fs.quantity_kg, fs.feeding_time, fs.schedule_day, st.full_name AS keeper_name
FROM feeding_schedules fs
INNER JOIN dinosaurs d ON fs.dino_id = d.dino_id
INNER JOIN enclosures e ON d.enclosure_id = e.enclosure_id
INNER JOIN staff st ON fs.staff_id = st.staff_id
ORDER BY fs.feeding_time, d.dino_name;
```
```text
+-----------+-------------------+--------------------+-------------+--------------+--------------+---------------+
| dino_name | enclosure_name    | food_item          | quantity_kg | feeding_time | schedule_day | keeper_name   |
+-----------+-------------------+--------------------+-------------+--------------+--------------+---------------+
| Bella     | Gyrosphere Valley | Conifer Leaves     |      260.00 | 07:30:00     | Daily        | Barry Sembene |
| Brachy    | Gyrosphere Valley | Conifer Leaves     |      275.00 | 08:00:00     | Daily        | Barry Sembene |
| Trixie    | Gyrosphere Valley | Fern & Cycad Mix   |       90.00 | 08:00:00     | Daily        | Barry Sembene |
| Spike     | Gyrosphere Valley | Fern & Cycad Mix   |       85.00 | 08:30:00     | Daily        | Barry Sembene |
| Rexy      | T-Rex Kingdom     | Goat Carcass       |       65.00 | 09:00:00     | Daily        | Owen Grady    |
| Bull      | T-Rex Kingdom     | Raw Beef           |       60.00 | 09:30:00     | Daily        | Owen Grady    |
| Blue      | Raptor Paddock    | Live Pigs          |       18.00 | 10:00:00     | Daily        | Owen Grady    |
| Delta     | Raptor Paddock    | Live Pigs          |       16.00 | 10:15:00     | Daily        | Owen Grady    |
| Stego     | Herbivore Ridge   | Lowland Shrubs     |       78.00 | 11:00:00     | Daily        | Barry Sembene |
| Galli     | Herbivore Ridge   | Plants & Insects   |       22.00 | 12:00:00     | Daily        | Barry Sembene |
| Mosa      | Jurassic Lagoon   | Whole Tuna & Shark |      300.00 | 14:00:00     | Monday       | Owen Grady    |
| Junior    | T-Rex Kingdom     | Raw Beef           |       25.00 | 16:00:00     | Daily        | Barry Sembene |
| Echo      | Raptor Paddock    | Raw Poultry        |       16.50 | 17:00:00     | Daily        | Barry Sembene |
| I-Rex     | Indominus Paddock | Cattle Sides       |      150.00 | 19:00:00     | Wednesday    | Owen Grady    |
+-----------+-------------------+--------------------+-------------+--------------+--------------+---------------+
```

### Q16: `LEFT OUTER JOIN` — All enclosures including empty ones
```sql
SELECT e.enclosure_id, e.enclosure_name, e.zone_code, COUNT(d.dino_id) AS dinosaur_count
FROM enclosures e
LEFT OUTER JOIN dinosaurs d ON e.enclosure_id = d.enclosure_id
GROUP BY e.enclosure_id, e.enclosure_name, e.zone_code
ORDER BY dinosaur_count ASC, e.enclosure_id;
```
```text
+--------------+--------------------+-----------+----------------+
| enclosure_id | enclosure_name     | zone_code | dinosaur_count |
+--------------+--------------------+-----------+----------------+
|            8 | Quarantine Bay     | Zone D    |              0 |
|            4 | Jurassic Lagoon    | Zone C    |              1 |
|            6 | Indominus Paddock  | Zone D    |              1 |
|            5 | Gentle Giants Zone | Zone B    |              2 |
|            7 | Herbivore Ridge    | Zone C    |              2 |
|            1 | T-Rex Kingdom      | Zone A    |              3 |
|            2 | Raptor Paddock     | Zone A    |              4 |
|            3 | Gyrosphere Valley  | Zone B    |              4 |
+--------------+--------------------+-----------+----------------+
```

### Q17: `LEFT OUTER JOIN` (`IS NULL`) — Visitors with zero bookings
```sql
SELECT v.visitor_id, v.full_name, v.email, v.city
FROM visitors v
LEFT OUTER JOIN ticket_bookings tb ON v.visitor_id = tb.visitor_id
WHERE tb.booking_id IS NULL;
```
```text
+------------+-------------+-----------------------+------------+
| visitor_id | full_name   | email                 | city       |
+------------+-------------+-----------------------+------------+
|         10 | Emma Clarke | emma.clarke@gmail.com | Chandigarh |
+------------+-------------+-----------------------+------------+
```

### Q18: `RIGHT OUTER JOIN` — All staff members including unassigned staff
```sql
SELECT st.staff_id, st.full_name, st.role, e.enclosure_name, es.duty_type
FROM enclosure_staff es
INNER JOIN enclosures e ON es.enclosure_id = e.enclosure_id
RIGHT OUTER JOIN staff st ON es.staff_id = st.staff_id
ORDER BY st.staff_id, e.enclosure_name;
```
```text
+----------+-------------------+--------------+--------------------+-------------------------+
| staff_id | full_name         | role         | enclosure_name     | duty_type               |
+----------+-------------------+--------------+--------------------+-------------------------+
|        1 | Dr. Henry Wu      | Scientist    | Indominus Paddock  | Genetic Observation     |
|        2 | Owen Grady        | Keeper       | Raptor Paddock     | Behavior Training       |
|        2 | Owen Grady        | Keeper       | T-Rex Kingdom      | Primary Feeding         |
|        3 | Claire Dearing    | Manager      | NULL               | NULL                    |
|        4 | Dr. Zia Rodriguez | Veterinarian | Quarantine Bay     | Isolation Medical Watch |
|        4 | Dr. Zia Rodriguez | Veterinarian | Raptor Paddock     | Weekly Checkup          |
|        5 | Dr. Gerry Harding | Veterinarian | Jurassic Lagoon    | Aquatic Health Watch    |
|        6 | Barry Sembene     | Keeper       | Gentle Giants Zone | Herbivore Feeding       |
|        6 | Barry Sembene     | Keeper       | Gyrosphere Valley  | Forage Monitoring       |
|        6 | Barry Sembene     | Keeper       | Raptor Paddock     | Evening Care            |
|        7 | Vic Hoskins       | Security     | Indominus Paddock  | Night Containment Watch |
|        8 | Robert Muldoon    | Security     | Herbivore Ridge    | Fence Inspection        |
|        8 | Robert Muldoon    | Security     | T-Rex Kingdom      | Perimeter Patrol        |
|        9 | Lowery Cruthers   | Security     | NULL               | NULL                    |
|       10 | Zara Young        | Guide        | Gyrosphere Valley  | Safari Tour Guide       |
|       10 | Zara Young        | Guide        | Jurassic Lagoon    | Lagoon Show Briefings   |
+----------+-------------------+--------------+--------------------+-------------------------+
```

### Q19: `SELF JOIN` — Breeding lineage (offspring, mother, father, supervisor)
```sql
SELECT o.dino_name AS offspring_name, sp.species_name, m.dino_name AS mother_name, COALESCE(f.dino_name, 'Lab Cloned') AS father_name, br.hatch_date, st.full_name AS supervised_by
FROM breeding_records br
INNER JOIN dinosaurs o ON br.offspring_id = o.dino_id
INNER JOIN species sp ON o.species_id = sp.species_id
INNER JOIN dinosaurs m ON br.mother_id = m.dino_id
LEFT OUTER JOIN dinosaurs f ON br.father_id = f.dino_id
INNER JOIN staff st ON br.supervised_by = st.staff_id
ORDER BY br.hatch_date;
```
```text
+----------------+-------------------+-------------+-------------+------------+-------------------+
| offspring_name | species_name      | mother_name | father_name | hatch_date | supervised_by     |
+----------------+-------------------+-------------+-------------+------------+-------------------+
| Junior         | Tyrannosaurus Rex | Rexy        | Bull        | 2023-04-12 | Dr. Henry Wu      |
| Littlefoot     | Brachiosaurus     | Bella       | Brachy      | 2024-01-22 | Dr. Zia Rodriguez |
| Cera           | Triceratops       | Trixie      | Spike       | 2024-07-09 | Dr. Zia Rodriguez |
| Beta           | Velociraptor      | Blue        | Lab Cloned  | 2025-02-18 | Dr. Henry Wu      |
+----------------+-------------------+-------------+-------------+------------+-------------------+
```

### Q20: Multi-table `JOIN` (4 tables) — Full veterinary treatment log
```sql
SELECT vr.record_id, d.dino_name, sp.species_name, st.full_name AS vet_name, vr.visit_date, vr.diagnosis, vr.medication, vr.treatment_cost
FROM vet_records vr
INNER JOIN dinosaurs d ON vr.dino_id = d.dino_id
INNER JOIN species sp ON d.species_id = sp.species_id
INNER JOIN staff st ON vr.vet_id = st.staff_id
ORDER BY vr.visit_date DESC;
```
```text
+-----------+-----------+-------------------+-------------------+------------+------------------------------+-------------------+----------------+
| record_id | dino_name | species_name      | vet_name          | visit_date | diagnosis                    | medication        | treatment_cost |
+-----------+-----------+-------------------+-------------------+------------+------------------------------+-------------------+----------------+
|        10 | I-Rex     | Indominus Rex     | Dr. Zia Rodriguez | 2026-12-01 | Stress Aggression Monitoring | Diazepam          |       21000.00 |
|         6 | Spike     | Triceratops       | Dr. Zia Rodriguez | 2026-11-30 | Digestive Parasite Infection | Fenbendazole      |       16000.00 |
|         4 | Delta     | Velociraptor      | Dr. Zia Rodriguez | 2026-11-28 | Sprained Right Hind Leg      | Meloxicam         |        9800.00 |
|         9 | Stego     | Stegosaurus       | Dr. Zia Rodriguez | 2026-11-05 | Skin Fungal Patch            | Ketoconazole      |        3500.00 |
|         3 | Blue      | Velociraptor      | Dr. Zia Rodriguez | 2026-10-18 | Routine Annual Checkup       | NULL              |        4500.00 |
|         8 | Mosa      | Mosasaurus        | Dr. Gerry Harding | 2026-10-12 | Fin Laceration               | Amoxicillin       |       24000.00 |
|         2 | Bull      | Tyrannosaurus Rex | Dr. Gerry Harding | 2026-10-02 | Left Claw Infection          | Enrofloxacin      |       14500.00 |
|         7 | Brachy    | Brachiosaurus     | Dr. Gerry Harding | 2026-09-25 | Mild Joint Stiffness         | Chondroitin Mix   |        8500.00 |
|         1 | Rexy      | Tyrannosaurus Rex | Dr. Zia Rodriguez | 2026-09-10 | Minor Jaw Abrasion           | Cephalexin Gel    |       12000.00 |
|         5 | Trixie    | Triceratops       | Dr. Gerry Harding | 2026-08-14 | Horn Tip Crack               | Calcium Gluconate |        7200.00 |
+-----------+-----------+-------------------+-------------------+------------+------------------------------+-------------------+----------------+
```

### Q21: Scalar Subquery (`AVG`) — Dinosaurs heavier than park average
```sql
SELECT dino_id, dino_name, weight_kg
FROM dinosaurs
WHERE weight_kg > (SELECT AVG(weight_kg) FROM dinosaurs)
ORDER BY weight_kg DESC;
```
```text
+---------+-----------+-----------+
| dino_id | dino_name | weight_kg |
+---------+-----------+-----------+
|      12 | Brachy    |  31000.00 |
|      11 | Bella     |  28500.00 |
|      14 | Mosa      |  14500.00 |
|      17 | I-Rex     |   9100.00 |
|       1 | Rexy      |   8200.00 |
|       2 | Bull      |   7800.00 |
+---------+-----------+-----------+
```

### Q22: `IN` Subquery — Staff who reported High or Critical incidents
```sql
SELECT staff_id, full_name, role
FROM staff
WHERE staff_id IN (SELECT reported_by FROM security_incidents WHERE severity IN ('High', 'Critical'))
ORDER BY staff_id;
```
```text
+----------+-------------------+--------------+
| staff_id | full_name         | role         |
+----------+-------------------+--------------+
|        5 | Dr. Gerry Harding | Veterinarian |
|        7 | Vic Hoskins       | Security     |
|        8 | Robert Muldoon    | Security     |
|        9 | Lowery Cruthers   | Security     |
+----------+-------------------+--------------+
```

### Q23: Correlated Subquery (`NOT EXISTS`) — Healthy dinosaurs never vetted
```sql
SELECT d.dino_id, d.dino_name, d.health_status
FROM dinosaurs d
WHERE d.health_status = 'Healthy'
AND NOT EXISTS (SELECT 1 FROM vet_records vr WHERE vr.dino_id = d.dino_id)
ORDER BY d.dino_id;
```
```text
+---------+------------+---------------+
| dino_id | dino_name  | health_status |
+---------+------------+---------------+
|       3 | Junior     | Healthy       |
|       6 | Echo       | Healthy       |
|       7 | Beta       | Healthy       |
|      10 | Cera       | Healthy       |
|      11 | Bella      | Healthy       |
|      13 | Littlefoot | Healthy       |
|      16 | Galli      | Healthy       |
+---------+------------+---------------+
```

### Q24: Set Operator `UNION` — Staff involved in feeding or vet care
```sql
SELECT st.staff_id, st.full_name
FROM staff st
INNER JOIN feeding_schedules fs ON st.staff_id = fs.staff_id
UNION
SELECT st.staff_id, st.full_name
FROM staff st
INNER JOIN vet_records vr ON st.staff_id = vr.vet_id
ORDER BY staff_id;
```
```text
+----------+-------------------+
| staff_id | full_name         |
+----------+-------------------+
|        2 | Owen Grady        |
|        4 | Dr. Zia Rodriguez |
|        5 | Dr. Gerry Harding |
|        6 | Barry Sembene     |
+----------+-------------------+
```

### Q25: Set Operator `EXCEPT` — Dinosaurs never involved in security incidents
```sql
SELECT dino_id
FROM dinosaurs
EXCEPT
SELECT dino_id
FROM security_incidents
WHERE dino_id IS NOT NULL
ORDER BY dino_id;
```
```text
+---------+
| dino_id |
+---------+
|       3 |
|       6 |
|       7 |
|       8 |
|      10 |
|      11 |
|      12 |
|      13 |
|      15 |
|      16 |
+---------+
```

### Q26: Set Operator `INTERSECT` — Enclosures with both attractions and incidents
```sql
SELECT enclosure_id
FROM attractions
WHERE enclosure_id IS NOT NULL
INTERSECT
SELECT enclosure_id
FROM security_incidents
ORDER BY enclosure_id;
```
```text
+--------------+
| enclosure_id |
+--------------+
|            1 |
|            2 |
|            3 |
|            4 |
|            6 |
+--------------+
```

### Q27: `UPDATE` — Mark `Delta` as `Healthy` with updated weight
```sql
UPDATE dinosaurs
SET health_status = 'Healthy', weight_kg = 180.00
WHERE dino_name = 'Delta';
```
```text
+--------------+
| rows_updated |
+--------------+
|            1 |
+--------------+
+---------+-----------+-----------+---------------+
| dino_id | dino_name | weight_kg | health_status |
+---------+-----------+-----------+---------------+
|       5 | Delta     |    180.00 | Healthy       |
+---------+-----------+-----------+---------------+
```

### Q28: `DELETE` — Remove cancelled bookings created before `2026-12-01`
```sql
DELETE FROM ticket_bookings
WHERE booking_status = 'Cancelled' AND booked_at < '2026-12-01 00:00:00';
```
```text
+--------------+
| rows_deleted |
+--------------+
|            2 |
+--------------+
+------------+------------+---------------+----------------+---------------------+
| booking_id | visitor_id | attraction_id | booking_status | booked_at           |
+------------+------------+---------------+----------------+---------------------+
|         15 |          3 |             4 | Cancelled      | 2026-12-06 08:30:00 |
+------------+------------+---------------+----------------+---------------------+
```

---

## 8. Transactions, ACID Properties & Concurrency Control (CSU357 Unit 5)

### 8.1 Transaction States
```mermaid
stateDiagram-v2
    [*] --> Active : START TRANSACTION
    Active --> Partially_Committed : Final Statement Executed
    Partially_Committed --> Committed : COMMIT (Changes Persisted)
    Active --> Failed : Error / Constraint Violation
    Partially_Committed --> Failed : System or Integrity Failure
    Failed --> Aborted : ROLLBACK (Changes Undone)
    Committed --> [*]
    Aborted --> [*]
```

### 8.2 ACID Properties Mapped to Jurassic World Operations
1. **Atomicity (All-or-Nothing):** When transferring `Spike` to `Quarantine Bay`, both logging the `Medical Emergency` incident AND updating `dinosaurs.enclosure_id` and `health_status` succeed together or fail together; a crash midway never leaves `Spike` moved without an incident log.
2. **Consistency:** Before and after every transaction, all `PRIMARY KEY`, `FOREIGN KEY`, `CHECK`, and slot capacity rules hold. In `POST /api/bookings`, closed attractions or over-capacity dates trigger `ROLLBACK` before any row is committed.
3. **Isolation:** Using `SELECT ... FOR UPDATE` inside `POST /api/bookings` places an **InnoDB row-level exclusive lock** on the attraction row so two concurrent visitors cannot double-book the last seat simultaneously (preventing dirty/lost updates).
4. **Durability:** Once `COMMIT` returns, InnoDB flushes transaction records to the **redo log** (log-based recovery), ensuring committed bookings or quarantine transfers survive even a sudden power failure.

### 8.3 Verified Transactions (`sql/transactions.sql`)
1. **Committed Ticket Booking (`FOR UPDATE` + `INSERT` + `COMMIT`):**
```text
+---------------+-----------------------+--------------+-------------------+--------+
| attraction_id | attraction_name       | ticket_price | max_slot_capacity | status |
+---------------+-----------------------+--------------+-------------------+--------+
|             1 | T-Rex Kingdom Viewing |      1500.00 |                60 | Open   |
+---------------+-----------------------+--------------+-------------------+--------+
+------------+-------------+-----------------------+------------+-------------+--------------+----------------+
| booking_id | full_name   | attraction_name       | visit_date | num_tickets | total_amount | booking_status |
+------------+-------------+-----------------------+------------+-------------+--------------+----------------+
|         16 | Emma Clarke | T-Rex Kingdom Viewing | 2026-12-12 |           2 |      3000.00 | Confirmed      |
+------------+-------------+-----------------------+------------+-------------+--------------+----------------+
```

2. **Committed Emergency Quarantine Transfer (`INSERT` incident + `UPDATE` dinosaur + `COMMIT`):**
```text
+---------+-----------+----------------+---------------+
| dino_id | dino_name | enclosure_name | health_status |
+---------+-----------+----------------+---------------+
|       9 | Spike     | Quarantine Bay | Quarantine    |
+---------+-----------+----------------+---------------+
```

3. **Savepoint & Rollback Verification (`INSERT` + `SAVEPOINT` + `UPDATE` + `ROLLBACK TO SAVEPOINT` + `ROLLBACK`):**
```text
+--------------+----------------+--------+
| enclosure_id | enclosure_name | status |
+--------------+----------------+--------+
|            2 | Raptor Paddock | Active |
+--------------+----------------+--------+
+----------------------+
| rolled_back_vet_rows |
+----------------------+
|                    0 |
+----------------------+
```

---

## 9. Web Application Architecture & API Routes

The application uses **Node.js + Express + `mysql2/promise`** (`db.js`, `server.js`) and vanilla **HTML/CSS/JS** (`public/`). All SQL statements use parameterized `?` placeholders to prevent SQL injection.

| Route | Method | Database Action |
| :--- | :--- | :--- |
| `/api/overview` | `GET` | Summary counts + enclosure occupancy (`LEFT JOIN` + `GROUP BY`) |
| `/api/species` | `GET` | List species |
| `/api/dinosaurs` | `GET` / `POST` | Search/filter dinosaurs (`LIKE`) / capacity-checked `INSERT` |
| `/api/dinosaurs/:id` | `PUT` / `DELETE` | Update dinosaur / FK-safe `DELETE` |
| `/api/enclosures` | `GET` / `POST` | List enclosures with counts / `INSERT` enclosure |
| `/api/enclosures/:id` | `PUT` | Update status (`Active`, `Maintenance`, `Lockdown`) |
| `/api/staff` | `GET` / `POST` / `DELETE` | Staff CRUD |
| `/api/enclosure-staff` | `GET` / `POST` / `DELETE` | Manage M:N `enclosure_staff` composite-key assignments |
| `/api/feeding` | `GET` / `POST` / `DELETE` | Feeding schedule CRUD |
| `/api/vet` | `GET` / `POST` | Vet logs + pending follow-up (`IS NOT NULL`) filter |
| `/api/breeding` | `GET` / `POST` | Breeding records with self-joins (`mother`, `father`, `offspring`) |
| `/api/visitors`, `/api/attractions` | `GET` / `POST` | Visitor registration & attraction listing |
| `/api/bookings` | `GET` / `POST` / `PUT` / `DELETE` | **Transactional** booking (`FOR UPDATE` + capacity check + rollback) |
| `/api/incidents` | `GET` / `POST` / `PUT` | **Transactional** incident + optional enclosure lockdown |
| `/api/reports/:key` | `GET` | Runs 9 whitelisted read-only SQL reports |

---

## 10. Setup & Execution Steps

1. Start the `MySQL80` Windows service (`net start MySQL80` in an elevated terminal, or via **Services**).
2. Load the schema and sample data from the project folder in PowerShell:
   ```powershell
   mysql -u root -p -e "source sql/schema.sql"
   mysql -u root -p -e "source sql/sample_data.sql"
   ```
3. Install dependencies and start the server:
   ```powershell
   npm install
   npm start
   ```
4. Open `http://localhost:3000` in your browser.
