USE attendance_system;
ALTER TABLE attendance MODIFY COLUMN status ENUM('present', 'absent', 'late') NOT NULL;