# Student Attendance System

## Setup Instructions

### 1. Database Setup
1. Start XAMPP (Apache + MySQL)
2. Open phpMyAdmin (http://localhost/phpmyadmin)
3. Import the `database.sql` file to create the database and tables

### 2. Backend Setup
- PHP files are ready in the root directory
- Make sure XAMPP is running
- API endpoint: http://localhost/samok/api.php

### 3. Frontend Setup
```bash
npm install
npm start
```

## Features
- Add new students
- Mark attendance (Present/Absent)
- View attendance records
- Update attendance status
- Delete attendance records

## API Functions
1. **createStudent()** - Add new student
2. **createAttendance()** - Mark attendance
3. **getStudents()** - Fetch all students
4. **getAttendance()** - Fetch attendance records

## Usage
1. Add students using the form
2. Select date and mark attendance
3. View and manage records in the attendance table