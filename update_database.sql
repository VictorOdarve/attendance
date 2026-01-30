-- Run this SQL in phpMyAdmin to add 'late' status to existing database
USE attendance_system;

ALTER TABLE attendance MODIFY COLUMN status ENUM('present', 'absent', 'late') NOT NULL;