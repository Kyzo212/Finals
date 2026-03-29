-- ============================================================
--  Student Council Officer Management System (SCOMS)
--  Database: scoms_db
-- ============================================================

CREATE DATABASE IF NOT EXISTS scoms_db CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE scoms_db;

-- -------------------------------------------------------
-- Table: organizations
-- -------------------------------------------------------
CREATE TABLE IF NOT EXISTS organizations (
  org_id      INT AUTO_INCREMENT PRIMARY KEY,
  org_name    VARCHAR(150) NOT NULL,
  org_acronym VARCHAR(30),
  org_type    ENUM('Academic','Non-Academic','Civic','Religious') DEFAULT 'Academic',
  status      ENUM('Active','Inactive') DEFAULT 'Active',
  created_at  TIMESTAMP DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB;

-- -------------------------------------------------------
-- Table: academic_years
-- -------------------------------------------------------
CREATE TABLE IF NOT EXISTS academic_years (
  ay_id       INT AUTO_INCREMENT PRIMARY KEY,
  ay_label    VARCHAR(30) NOT NULL,
  semester    ENUM('1st','2nd','Summer') NOT NULL,
  is_current  TINYINT(1) DEFAULT 0,
  start_date  DATE,
  end_date    DATE
) ENGINE=InnoDB;

-- -------------------------------------------------------
-- Table: officers
-- -------------------------------------------------------
CREATE TABLE IF NOT EXISTS officers (
  officer_id     INT AUTO_INCREMENT PRIMARY KEY,
  org_id         INT NOT NULL,
  ay_id          INT NOT NULL,
  full_name      VARCHAR(150) NOT NULL,
  student_id     VARCHAR(30)  NOT NULL,
  position       VARCHAR(100) NOT NULL,
  course         VARCHAR(100),
  year_level     TINYINT,
  contact_email  VARCHAR(150),
  contact_number VARCHAR(20),
  status         ENUM('Active','Resigned','Removed','Completed') DEFAULT 'Active',
  remarks        TEXT,
  created_at     TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (org_id) REFERENCES organizations(org_id) ON DELETE CASCADE,
  FOREIGN KEY (ay_id)  REFERENCES academic_years(ay_id)  ON DELETE CASCADE
) ENGINE=InnoDB;

-- -------------------------------------------------------
-- Table: activities
-- -------------------------------------------------------
CREATE TABLE IF NOT EXISTS activities (
  activity_id    INT AUTO_INCREMENT PRIMARY KEY,
  org_id         INT NOT NULL,
  ay_id          INT NOT NULL,
  activity_title VARCHAR(200) NOT NULL,
  description    TEXT,
  activity_date  DATE NOT NULL,
  venue          VARCHAR(200),
  activity_type  ENUM('Academic','Cultural','Sports','Community Service','Others') DEFAULT 'Others',
  status         ENUM('Planned','Ongoing','Completed','Cancelled') DEFAULT 'Planned',
  created_at     TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (org_id) REFERENCES organizations(org_id) ON DELETE CASCADE,
  FOREIGN KEY (ay_id)  REFERENCES academic_years(ay_id)  ON DELETE CASCADE
) ENGINE=InnoDB;

-- -------------------------------------------------------
-- Table: budget_requests
-- -------------------------------------------------------
CREATE TABLE IF NOT EXISTS budget_requests (
  budget_id        INT AUTO_INCREMENT PRIMARY KEY,
  activity_id      INT NOT NULL,
  requested_by     INT NOT NULL,
  amount_requested DECIMAL(10,2) NOT NULL,
  amount_approved  DECIMAL(10,2) DEFAULT 0.00,
  purpose          TEXT,
  status           ENUM('Pending','Approved','Rejected','Partially Approved') DEFAULT 'Pending',
  reviewed_by      VARCHAR(100),
  reviewed_at      TIMESTAMP NULL,
  remarks          TEXT,
  submitted_at     TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (activity_id)  REFERENCES activities(activity_id) ON DELETE CASCADE,
  FOREIGN KEY (requested_by) REFERENCES officers(officer_id)    ON DELETE CASCADE
) ENGINE=InnoDB;

-- -------------------------------------------------------
-- Table: accountability_logs
-- -------------------------------------------------------
CREATE TABLE IF NOT EXISTS accountability_logs (
  log_id      INT AUTO_INCREMENT PRIMARY KEY,
  officer_id  INT NOT NULL,
  log_type    ENUM('Commendation','Warning','Suspension','Note') DEFAULT 'Note',
  description TEXT NOT NULL,
  logged_by   VARCHAR(100),
  logged_at   TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (officer_id) REFERENCES officers(officer_id) ON DELETE CASCADE
) ENGINE=InnoDB;

-- -------------------------------------------------------
-- Table: users
-- -------------------------------------------------------
CREATE TABLE IF NOT EXISTS users (
  user_id    INT AUTO_INCREMENT PRIMARY KEY,
  username   VARCHAR(80)  NOT NULL UNIQUE,
  password   VARCHAR(255) NOT NULL,
  full_name  VARCHAR(150) NOT NULL,
  role       ENUM('Admin','Staff') DEFAULT 'Staff',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB;

-- -------------------------------------------------------
-- Seed Data
-- -------------------------------------------------------

-- Default admin: username=admin | password=admin123
INSERT INTO users (username, password, full_name, role) VALUES
('admin', '$2a$10$9VxsWINBejVs.QGdwdFxmOk6WX91sU8YIcVkfSdkgwCdhUjVDrhma', 'System Administrator', 'Admin');

-- Academic Years
INSERT INTO academic_years (ay_label, semester, is_current, start_date, end_date) VALUES
('2024-2025', '2nd', 0, '2025-01-06', '2025-05-31'),
('2025-2026', '1st', 1, '2025-08-11', '2025-12-20'),
('2025-2026', '2nd', 0, '2026-01-05', '2026-05-30');

-- Organizations
INSERT INTO organizations (org_name, org_acronym, org_type, status) VALUES
('Supreme Student Government',        'SSG',   'Non-Academic', 'Active'),
('Junior Philippine Computer Society','JPCS',  'Academic',     'Active'),
('Computer Students Association',     'CSA',   'Academic',     'Active'),
('Campus Ministry Organization',      'CMO',   'Religious',    'Active');

-- Officers (AY 2025-2026 1st Sem, org 1 = SSG)
INSERT INTO officers (org_id, ay_id, full_name, student_id, position, course, year_level, contact_email, status) VALUES
(1, 2, 'Maria Santos',    '2023-00001', 'President',         'BSCS', 3, 'maria.santos@university.edu',    'Active'),
(1, 2, 'Juan dela Cruz',  '2023-00002', 'Vice President',    'BSIT', 3, 'juan.delacruz@university.edu',   'Active'),
(1, 2, 'Ana Reyes',       '2023-00003', 'Secretary',         'BSCS', 2, 'ana.reyes@university.edu',       'Active'),
(1, 2, 'Carlos Mendoza',  '2023-00004', 'Treasurer',         'BSIT', 2, 'carlos.mendoza@university.edu',  'Active'),
(2, 2, 'Sofia Lim',       '2023-00005', 'President',         'BSCS', 4, 'sofia.lim@university.edu',       'Active'),
(2, 2, 'Miguel Torres',   '2023-00006', 'Vice President',    'BSCS', 3, 'miguel.torres@university.edu',   'Active');

-- Activities
INSERT INTO activities (org_id, ay_id, activity_title, description, activity_date, venue, activity_type, status) VALUES
(1, 2, 'Freshmen Orientation',       'Welcome event for incoming students', '2025-08-15', 'University Gymnasium',    'Academic',          'Completed'),
(1, 2, 'Campus Clean-up Drive',      'Monthly environmental activity',      '2025-09-20', 'University Campus',       'Community Service', 'Completed'),
(2, 2, 'Coding Bootcamp 2025',       'Hands-on programming workshop',       '2025-10-10', 'Computer Laboratory 1',   'Academic',          'Completed'),
(1, 2, 'Foundation Week Celebration','Annual founding anniversary',         '2025-11-05', 'University Grounds',      'Cultural',          'Planned');

-- Budget Requests
INSERT INTO budget_requests (activity_id, requested_by, amount_requested, amount_approved, purpose, status, reviewed_by, reviewed_at) VALUES
(1, 1, 15000.00, 12000.00, 'Venue decoration, snacks, and materials', 'Approved',          'Admin', '2025-08-10 09:00:00'),
(2, 2,  5000.00,  5000.00, 'Cleaning supplies and equipment',         'Approved',          'Admin', '2025-09-15 10:00:00'),
(3, 5,  8000.00,  6000.00, 'Workshop materials and refreshments',     'Partially Approved','Admin', '2025-10-05 11:00:00'),
(4, 1, 25000.00,     0.00, 'Events, performers, and decorations',     'Pending',           NULL,    NULL);

-- Accountability Logs
INSERT INTO accountability_logs (officer_id, log_type, description, logged_by) VALUES
(1, 'Commendation', 'Outstanding leadership during Freshmen Orientation event.',              'Admin'),
(4, 'Note',         'Submitted financial report late for Campus Clean-up Drive.',             'Admin'),
(2, 'Commendation', 'Excellent coordination with external volunteers for clean-up activity.', 'Admin');
