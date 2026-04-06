const sqlite3 = require('sqlite3').verbose();
const path = require('path');

const dbPath = path.resolve(__dirname, 'attendance.db');
const db = new sqlite3.Database(dbPath);

const baseStudents = [
    { name: "elon musk", prn: "2023000001", roll_no: "201" },
    { name: "atharva achare", prn: "2023000002", roll_no: "202" },
    { name: "kunal jaggi", prn: "2023000003", roll_no: "203" },
    { name: "atharva pathak", prn: "2023000004", roll_no: "204" },
    { name: "chaitanya bhat", prn: "2023000005", roll_no: "205" },
    { name: "prachiti mishri", prn: "2023000006", roll_no: "206" },
    { name: "sakshi naik", prn: "2023000007", roll_no: "207" },
    { name: "sanika jagtap", prn: "2023000008", roll_no: "208" }
];

db.serialize(() => {
    // Ensure table exists
    db.run(`CREATE TABLE IF NOT EXISTS students (
        prn TEXT PRIMARY KEY,
        roll_no TEXT NOT NULL,
        name TEXT NOT NULL
    )`);

    const stmt = db.prepare("INSERT OR IGNORE INTO students (prn, roll_no, name) VALUES (?, ?, ?)");
    baseStudents.forEach(s => {
        stmt.run(s.prn, s.roll_no, s.name);
    });
    stmt.finalize();
    console.log("Seeded database with initial students.");
});

db.close();
