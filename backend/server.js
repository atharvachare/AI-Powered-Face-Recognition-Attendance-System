const express = require('express');
const cors = require('cors');
const db = require('./database');

const app = express();
const PORT = process.env.PORT || 3000;

app.use(cors());
app.use(express.json());

// API: Get attendance by date
app.get('/get-attendance', (req, res) => {
    const { date } = req.query;

    if (!date) {
        return res.status(400).json({ error: 'Date parameter is required (YYYY-MM-DD)' });
    }

    const query = `SELECT * FROM attendance WHERE date = ? ORDER BY CAST(roll_no AS INTEGER) ASC`;
    db.all(query, [date], (err, rows) => {
        if (err) {
            console.error('Error querying database:', err.message);
            return res.status(500).json({ error: 'Internal Server Error' });
        }
        res.json({ attendance: rows });
    });
});

// API: Register a new student
app.post('/add-student', (req, res) => {
    const { prn, roll_no, name } = req.body;

    if (!prn || !roll_no || !name) {
        return res.status(400).json({ error: 'Missing required fields' });
    }

    const query = `INSERT INTO students (prn, roll_no, name) VALUES (?, ?, ?)`;
    db.run(query, [prn, roll_no, name], function(err) {
        if (err) {
            if (err.code === 'SQLITE_CONSTRAINT') {
                return res.status(409).json({ error: 'Student with this PRN already exists' });
            }
            console.error("Error inserting student:", err.message);
            return res.status(500).json({ error: 'Internal Server Error' });
        }
        res.status(201).json({ message: 'Student registered successfully', id: this.lastID });
    });
});

// API: Get all students
app.get('/get-students', (req, res) => {
    const query = `SELECT * FROM students ORDER BY CAST(roll_no AS INTEGER) ASC`;
    db.all(query, [], (err, rows) => {
        if (err) {
            console.error('Error querying students:', err.message);
            return res.status(500).json({ error: 'Internal Server Error' });
        }
        res.json({ students: rows });
    });
});

// API: Mark attendance from Face Recognition module
app.post('/mark-attendance', (req, res) => {
    const { prn, roll_no, student_name, date, time, status } = req.body;

    if (!prn || !roll_no || !student_name || !date || !time || !status) {
        return res.status(400).json({ error: 'Missing required fields' });
    }

    const query = `INSERT INTO attendance (prn, roll_no, student_name, date, time, status) VALUES (?, ?, ?, ?, ?, ?)`;
    db.run(query, [prn, roll_no, student_name, date, time, status], function(err) {
        if (err) {
            // Check if constraint violated (e.g. duplicate for the day)
            if (err.code === 'SQLITE_CONSTRAINT') {
                return res.status(409).json({ error: 'Attendance already marked for this student today' });
            }
            console.error("Error inserting record:", err.message);
            return res.status(500).json({ error: 'Internal Server Error' });
        }
        res.status(201).json({ message: 'Attendance marked successfully', id: this.lastID });
    });
});

// Start the server
app.listen(PORT, () => {
    console.log(`Backend API running on http://localhost:${PORT}`);
});
