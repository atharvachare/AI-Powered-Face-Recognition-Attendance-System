const sqlite3 = require('sqlite3').verbose();
const path = require('path');

// Create or open the database file
const dbPath = path.resolve(__dirname, 'attendance.db');
const db = new sqlite3.Database(dbPath, (err) => {
    if (err) {
        console.error('Error opening database', err.message);
    } else {
        console.log('Connected to the SQLite database.');
        // Create the students table to store metadata
        db.run(`CREATE TABLE IF NOT EXISTS students (
            prn TEXT PRIMARY KEY,
            roll_no TEXT NOT NULL,
            name TEXT NOT NULL
        )`, (err) => {
            if (err) {
                console.error("Error creating students table", err.message);
            }
        });

        // Create the generic attendance table
        db.run(`CREATE TABLE IF NOT EXISTS attendance (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            prn TEXT NOT NULL,
            roll_no TEXT NOT NULL,
            student_name TEXT NOT NULL,
            date TEXT NOT NULL,
            time TEXT NOT NULL,
            status TEXT NOT NULL,
            UNIQUE(prn, date) -- Ensure no duplicate entries for same student on same day
        )`, (err) => {
            if (err) {
                console.error("Error creating attendance table", err.message);
            }
        });
    }
});

module.exports = db;
