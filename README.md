# Jurassic World - Dinosaur Park Management System

A relational database and web application for managing dinosaur species, enclosures, staff assignments, feeding schedules, veterinary records, breeding lineage, visitor ticket bookings, and security incidents. Built with MySQL 8.0 (`InnoDB`), Node.js, Express, and a plain HTML/CSS/JavaScript frontend.

[!a preview page](docs/preview.png)

## Academic Details

| Field | Details |
| :--- | :--- |
| Student Name | Aryan Pankaj Kumar |
| Roll Number | GF202563869 |
| Program | B.Tech CSE (AI), Semester 3 |
| University | Shoolini University |
| Course | CSU357 - Database Management System |
| Instructor | Mr. Abhidev Sir |
| Project | Project #4 |

## Stack and Prerequisites

- **Database:** MySQL 8.0 (`InnoDB` engine)
- **Runtime:** Node.js and npm
- **Backend packages:** `express`, `mysql2`, `dotenv`
- **Frontend:** Static HTML, CSS, and JavaScript served from [`public/`](public/)

## Database Design

The schema in [`sql/schema.sql`](sql/schema.sql) defines the `jurassic_world_db` database with 12 tables normalized from 1NF through 5NF. Integrity is enforced using `PRIMARY KEY`, `FOREIGN KEY` (`RESTRICT`, `CASCADE`, `SET NULL`), `UNIQUE`, `NOT NULL`, `ENUM`, and `CHECK` constraints.

| # | Table | Purpose |
| :--- | :--- | :--- |
| 1 | `species` | Species catalog, diet type, danger level, era, and average daily food requirement |
| 2 | `enclosures` | Habitat zones, capacity limits, fence voltage, and operational status |
| 3 | `dinosaurs` | Individual dinosaur records linked to `species` and `enclosures` |
| 4 | `staff` | Park personnel roles (`Veterinarian`, `Keeper`, `Security`, `Scientist`, `Guide`, `Manager`) and shifts |
| 5 | `enclosure_staff` | Associative table (`enclosure_id`, `staff_id`) mapping many-to-many staff duties to enclosures |
| 6 | `feeding_schedules` | Scheduled feeding slots per dinosaur and keeper with unique slot constraints |
| 7 | `vet_records` | Veterinary visits, diagnoses, treatments, costs, and follow-up dates |
| 8 | `breeding_records` | Lineage records linking `mother_id`, optional `father_id`, `offspring_id`, and supervisor |
| 9 | `visitors` | Registered park visitors |
| 10 | `attractions` | Tours, shows, rides, and exhibitions with ticket pricing and slot capacities |
| 11 | `ticket_bookings` | Visitor ticket reservations across `Standard`, `VIP`, `Child`, and `Group` tiers |
| 12 | `security_incidents` | Incident logs by enclosure, optional dinosaur, reporter, severity, and resolution time |

### SQL Queries and ACID Transactions

- **[`sql/queries.sql`](sql/queries.sql):** 28 SQL queries covering `WHERE`, `BETWEEN`, `LIKE`, `IS NULL`/`IS NOT NULL`, `DISTINCT`, aggregate functions, `GROUP BY`/`HAVING`, `INNER`/`LEFT OUTER`/`RIGHT OUTER`/self joins, subqueries (`IN`, `NOT EXISTS`, scalar), set operators (`UNION`, `INTERSECT`, `EXCEPT`), `UPDATE`, and `DELETE`.
- **[`sql/transactions.sql`](sql/transactions.sql):** 3 ACID transaction demonstrations covering row-level locking (`SELECT ... FOR UPDATE` with `COMMIT`), multi-statement incident logging with dinosaur quarantine transfer (`COMMIT`), and partial/full undo using `SAVEPOINT`, `ROLLBACK TO SAVEPOINT`, and `ROLLBACK`.

## Repository Structure

```text
jurassic_world_dbms/
├── .env_example            # Template for local MySQL environment variables
├── db.js                   # MySQL connection pool (mysql2/promise)
├── server.js               # Express REST API and static UI server
├── package.json            # Project metadata and dependencies
├── public/
│   ├── index.html          # Browser UI markup
│   ├── style.css           # Stylesheet
│   └── app.js              # Client-side API integration
├── sql/
│   ├── schema.sql          # DDL for all 12 tables and constraints
│   ├── sample_data.sql     # Sample dataset across all 12 tables
│   ├── queries.sql         # 28 SQL queries
│   └── transactions.sql    # 3 ACID transaction scripts
└── docs/
    ├── PROJECT_REPORT.md   # Full project report (ER, keys, 1NF-5NF, relational algebra, SQL, ACID)
    ├── ER_DIAGRAM.svg      # Entity-relationship diagram for all 12 tables
    └── QUERY_OUTPUTS.txt   # Verified MySQL 8.0 outputs for all 28 queries and 3 transactions
```

## Setup and Running

1. Start the MySQL 8.0 service (on Windows, run `net start MySQL80` in an elevated PowerShell prompt or start `MySQL80` from Services).
2. Load the schema and sample data from the project root in PowerShell:
   ```powershell
   mysql -u root -p -e "source sql/schema.sql"
   mysql -u root -p -e "source sql/sample_data.sql"
   ```
3. **Required:** Create your `.env` file from [`.env_example`](.env_example) and set your local MySQL password (`DB_PASSWORD`):
   ```powershell
   Copy-Item .env_example .env
   ```
   Open `.env` and replace `your_mysql_password` with your MySQL `root` password (or leave it empty after `=` if your local MySQL has no password).

4. Install dependencies and start the server:
   ```powershell
   npm install
   npm start
   ```
5. Open `http://localhost:3000` in a browser.

## API Overview

The Express server in [`server.js`](server.js) exposes the following JSON endpoints alongside the web UI:

| Endpoint | Methods | Purpose |
| :--- | :--- | :--- |
| `/api/overview` | `GET` | Park summary counts, revenue total, and enclosure occupancy |
| `/api/species` | `GET` | List species records |
| `/api/dinosaurs` | `GET`, `POST` | Search/filter dinosaurs; insert with enclosure capacity and status checks |
| `/api/dinosaurs/:id` | `PUT`, `DELETE` | Update dinosaur details or remove record |
| `/api/enclosures` | `GET`, `POST` | List enclosures with dinosaur counts; create enclosure |
| `/api/enclosures/:id` | `PUT` | Update enclosure status, fence voltage, or capacity |
| `/api/staff` | `GET`, `POST`, `DELETE` | List, add, or delete staff members |
| `/api/enclosure-staff` | `GET`, `POST`, `DELETE` | Manage many-to-many enclosure staff assignments (`DELETE` uses `/:enclosureId/:staffId`) |
| `/api/feeding` | `GET`, `POST`, `DELETE` | List, add, or delete feeding schedules |
| `/api/vet` | `GET`, `POST` | List or add veterinary records (supports `?followup=pending`) |
| `/api/breeding` | `GET`, `POST` | List or add breeding lineage records |
| `/api/visitors` | `GET`, `POST` | List visitors with booking counts; register new visitor |
| `/api/attractions` | `GET` | List park attractions with linked enclosures |
| `/api/bookings` | `GET`, `POST`, `PUT`, `DELETE` | Transactional booking (`FOR UPDATE` seat check), status update (`/:id`), and deletion of cancelled bookings (`/:id`) |
| `/api/incidents` | `GET`, `POST`, `PUT` | Transactional incident logging with optional enclosure lockdown; status update (`/:id`) |
| `/api/reports/:key` | `GET` | Execute 9 whitelisted read-only SQL reports (`diet-summary`, `crowded-enclosures`, `attraction-revenue`, `empty-enclosures`, `unbooked-visitors`, `above-avg-weight`, `unresolved-incidents`, `never-vetted`, `safe-dinosaurs`) |

## Documentation

- [Project Report](docs/PROJECT_REPORT.md) — Problem statement, ER model, keys, 1NF–5NF normalization, relational algebra, SQL queries, ACID transactions, and architecture notes.
- [ER Diagram](docs/ER_DIAGRAM.svg) — Schema diagram of all 12 tables and relationships.
- [Query Outputs](docs/QUERY_OUTPUTS.txt) — Execution outputs from MySQL 8.0 for all 28 queries and 3 transactions.
