/**
 * Bulk Student Import Script
 * ============================================================
 * HOW TO USE:
 * 1. Fill in `students_template.csv` with your class list.
 *    Supported header formats (case-insensitive):
 *      - name / NAME
 *      - roll_no / ROLL NO / roll no
 *      - prn / PRN NO. / prn no
 * 2. Place all student photos in: face_recognition/images/
 *    (Photo filename must match student name, e.g. "john doe.jpg")
 * 3. Run from the `backend/` directory:
 *       node bulk_import.js
 *    Or with a custom CSV:
 *       node bulk_import.js path/to/students.csv
 * ============================================================
 */

const fs = require('fs');
const path = require('path');
const db = require('./database');

const CSV_FILE = process.argv[2] || path.join(__dirname, 'students_template.csv');

if (!fs.existsSync(CSV_FILE)) {
    console.error(`❌ CSV file not found: ${CSV_FILE}`);
    process.exit(1);
}

const csvContent = fs.readFileSync(CSV_FILE, 'utf-8');
const lines = csvContent.trim().split('\n').filter(l => l.trim() !== '');

// Parse headers flexibly
const rawHeader = lines[0].split(',').map(h => h.trim().toLowerCase());

function findCol(headers, ...aliases) {
    for (const alias of aliases) {
        const idx = headers.findIndex(h => h.includes(alias));
        if (idx !== -1) return idx;
    }
    return -1;
}

const nameIdx = findCol(rawHeader, 'name');
const rollIdx = findCol(rawHeader, 'roll no', 'roll_no', 'rollno');
const prnIdx  = findCol(rawHeader, 'prn');

if (nameIdx === -1 || rollIdx === -1 || prnIdx === -1) {
    console.error('❌ Could not find required columns. CSV must contain: NAME, ROLL NO, PRN');
    console.error('   Found headers:', rawHeader.join(', '));
    process.exit(1);
}

const students = lines.slice(1).map(line => {
    const cols = line.split(',').map(c => c.trim());
    const name = cols[nameIdx];
    const roll_no = cols[rollIdx];
    const prn = cols[prnIdx];
    if (!name || !roll_no || !prn) return null;
    return {
        name: name.toLowerCase(),      // store as lowercase for face matching
        roll_no: roll_no,
        prn: prn
    };
}).filter(Boolean);

console.log(`\n📋 Found ${students.length} students in CSV. Starting import...\n`);

let imported = 0, skipped = 0, errors = 0, processed = 0;

students.forEach(student => {
    const query = `INSERT OR IGNORE INTO students (prn, roll_no, name) VALUES (?, ?, ?)`;
    db.run(query, [student.prn, student.roll_no, student.name], function(err) {
        if (err) {
            console.error(`  ❌ ERROR  | ${student.name} | ${err.message}`);
            errors++;
        } else if (this.changes === 0) {
            console.log(`  ⚠️  SKIP   | ${student.name} (PRN ${student.prn} already in DB)`);
            skipped++;
        } else {
            console.log(`  ✅ ADDED  | ${student.name} | Roll: ${student.roll_no} | PRN: ${student.prn}`);
            imported++;
        }

        processed++;
        if (processed === students.length) {
            console.log(`\n============================================================`);
            console.log(`✅ Imported : ${imported}`);
            console.log(`⚠️  Skipped  : ${skipped} (already in DB)`);
            console.log(`❌ Errors   : ${errors}`);
            console.log(`============================================================`);
            console.log(`\n🎉 Done! Remember to restart the Python Flask server:`);
            console.log(`   cd face_recognition && python3 api.py\n`);
            process.exit(0);
        }
    });
});
