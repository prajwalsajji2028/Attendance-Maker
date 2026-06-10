import express from 'express';
import cors from 'cors';
import { query, initDb } from './db.js';
import XLSX from 'xlsx';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = process.env.PORT || 5000;

app.use(cors());
app.use(express.json());

// Initialize database schema
initDb().catch((err) => {
  console.error('Failed to initialize database schema:', err);
});

// ==========================================
// 1. TEACHERS ENDPOINTS
// ==========================================
app.get('/api/teachers', async (req, res) => {
  try {
    const rows = await query.all(`
      SELECT t.*, sub.name as subject_name, sub.subject_code 
      FROM teachers t
      LEFT JOIN subjects sub ON t.subject_id = sub.id
      ORDER BY t.name ASC
    `);
    res.json(rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/teachers', async (req, res) => {
  const { name, email, subject_id } = req.body;
  if (!name || !email) {
    return res.status(400).json({ error: 'Name and email are required.' });
  }
  try {
    const subIdVal = subject_id ? parseInt(subject_id, 10) : null;
    const result = await query.run(
      'INSERT INTO teachers (name, email, subject_id) VALUES (?, ?, ?)',
      [name, email, subIdVal]
    );
    // Fetch inserted record with joined subject
    const newTeacher = await query.get(`
      SELECT t.*, sub.name as subject_name, sub.subject_code 
      FROM teachers t
      LEFT JOIN subjects sub ON t.subject_id = sub.id
      WHERE t.id = ?
    `, [result.id]);
    res.status(201).json(newTeacher);
  } catch (err) {
    if (err.message.includes('UNIQUE')) {
      return res.status(400).json({ error: 'A teacher with this email already exists.' });
    }
    res.status(500).json({ error: err.message });
  }
});

app.delete('/api/teachers/:id', async (req, res) => {
  try {
    await query.run('DELETE FROM teachers WHERE id = ?', [req.params.id]);
    res.json({ message: 'Teacher deleted successfully.' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ==========================================
// 2. SUBJECTS ENDPOINTS
// ==========================================
app.get('/api/subjects', async (req, res) => {
  try {
    const rows = await query.all('SELECT * FROM subjects ORDER BY name ASC');
    res.json(rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/subjects', async (req, res) => {
  const { name, subject_code } = req.body;
  if (!name || !subject_code) {
    return res.status(400).json({ error: 'Name and subject code are required.' });
  }
  try {
    const result = await query.run('INSERT INTO subjects (name, subject_code) VALUES (?, ?)', [name, subject_code]);
    res.status(201).json({ id: result.id, name, subject_code });
  } catch (err) {
    if (err.message.includes('UNIQUE')) {
      return res.status(400).json({ error: 'A subject with this code already exists.' });
    }
    res.status(500).json({ error: err.message });
  }
});

app.delete('/api/subjects/:id', async (req, res) => {
  try {
    await query.run('DELETE FROM subjects WHERE id = ?', [req.params.id]);
    res.json({ message: 'Subject deleted successfully.' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ==========================================
// 3. CLASSES & SECTIONS ENDPOINTS
// ==========================================
app.get('/api/classes', async (req, res) => {
  try {
    const classes = await query.all('SELECT * FROM classes ORDER BY name ASC');
    const sections = await query.all(`
      SELECT s.*, c.name as class_name 
      FROM sections s 
      JOIN classes c ON s.class_id = c.id
      ORDER BY c.name ASC, s.name ASC
    `);

    // Group sections inside class objects
    const result = classes.map(c => ({
      ...c,
      sections: sections.filter(sec => sec.class_id === c.id)
    }));

    res.json(result);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/classes', async (req, res) => {
  const { className, sections } = req.body; // sections is an array of strings e.g. ["A", "B"]
  if (!className) {
    return res.status(400).json({ error: 'Class name is required.' });
  }

  try {
    let classRecord = await query.get('SELECT * FROM classes WHERE name = ?', [className]);
    if (!classRecord) {
      const insertClass = await query.run('INSERT INTO classes (name) VALUES (?)', [className]);
      classRecord = { id: insertClass.id, name: className };
    }

    if (sections && Array.isArray(sections)) {
      for (const sectionName of sections) {
        const cleanName = sectionName.trim().toUpperCase();
        if (!cleanName) continue;
        try {
          await query.run('INSERT INTO sections (class_id, name) VALUES (?, ?)', [classRecord.id, cleanName]);
        } catch (err) {
          // Ignore unique constraint violations for sections that already exist, throw other errors
          if (!err.message.includes('UNIQUE')) {
            throw err;
          }
        }
      }
    }

    // Fetch newly created class state
    const createdSections = await query.all('SELECT * FROM sections WHERE class_id = ?', [classRecord.id]);
    res.status(201).json({
      ...classRecord,
      sections: createdSections
    });
  } catch (err) {
    if (err.message && err.message.includes('UNIQUE')) {
      return res.status(400).json({ error: 'Class name already exists.' });
    }
    res.status(500).json({ error: err.message || 'Internal server error.' });
  }
});

app.delete('/api/classes/:id', async (req, res) => {
  try {
    await query.run('DELETE FROM classes WHERE id = ?', [req.params.id]);
    res.json({ message: 'Class and associated sections deleted successfully.' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.delete('/api/sections/:id', async (req, res) => {
  try {
    await query.run('DELETE FROM sections WHERE id = ?', [req.params.id]);
    res.json({ message: 'Section deleted successfully.' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ==========================================
// 4. TIME SLOTS ENDPOINTS
// ==========================================
// Helper to parse AM/PM time to minutes since midnight for chronological sorting
const timeToMinutes = (timeStr) => {
  const match = timeStr.match(/^(\d{1,2}):(\d{2})\s*(AM|PM)$/i);
  if (!match) return 0;
  let hours = parseInt(match[1], 10);
  const minutes = parseInt(match[2], 10);
  const ampm = match[3].toUpperCase();
  if (ampm === 'PM' && hours !== 12) {
    hours += 12;
  } else if (ampm === 'AM' && hours === 12) {
    hours = 0;
  }
  return hours * 60 + minutes;
};

app.get('/api/time-slots', async (req, res) => {
  try {
    const rows = await query.all('SELECT * FROM time_slots');
    rows.sort((a, b) => timeToMinutes(a.start_time) - timeToMinutes(b.start_time));
    res.json(rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/time-slots', async (req, res) => {
  const { start_time, end_time, is_break } = req.body;
  if (!start_time || !end_time) {
    return res.status(400).json({ error: 'Start time and end time are required.' });
  }
  try {
    const breakVal = is_break ? 1 : 0;
    const result = await query.run(
      'INSERT INTO time_slots (start_time, end_time, is_break) VALUES (?, ?, ?)',
      [start_time, end_time, breakVal]
    );
    res.status(201).json({ id: result.id, start_time, end_time, is_break: breakVal });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.delete('/api/time-slots/:id', async (req, res) => {
  try {
    await query.run('DELETE FROM time_slots WHERE id = ?', [req.params.id]);
    res.json({ message: 'Time slot deleted successfully.' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ==========================================
// 5. SECTION TEACHER ALLOTMENTS ENDPOINTS
// ==========================================
app.get('/api/allotments', async (req, res) => {
  try {
    const rows = await query.all(`
      SELECT sta.*, 
             t.name as teacher_name, t.email as teacher_email,
             sub.name as subject_name, sub.subject_code,
             sec.name as section_name, c.name as class_name
      FROM section_teacher_allotment sta
      JOIN teachers t ON sta.teacher_id = t.id
      JOIN subjects sub ON sta.subject_id = sub.id
      JOIN sections sec ON sta.section_id = sec.id
      JOIN classes c ON sec.class_id = c.id
      ORDER BY c.name ASC, sec.name ASC, t.name ASC
    `);
    res.json(rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.get('/api/allotments/section/:sectionId', async (req, res) => {
  try {
    const rows = await query.all(`
      SELECT sta.*, 
             t.name as teacher_name, t.email as teacher_email,
             sub.name as subject_name, sub.subject_code
      FROM section_teacher_allotment sta
      JOIN teachers t ON sta.teacher_id = t.id
      JOIN subjects sub ON sta.subject_id = sub.id
      WHERE sta.section_id = ?
      ORDER BY t.name ASC
    `, [req.params.sectionId]);
    res.json(rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.get('/api/allotments/teacher/:teacherId', async (req, res) => {
  try {
    const allotments = await query.all(`
      SELECT sta.*, 
             t.name as teacher_name, t.email as teacher_email,
             sub.name as subject_name, sub.subject_code,
             sec.name as section_name, c.name as class_name
      FROM section_teacher_allotment sta
      JOIN teachers t ON sta.teacher_id = t.id
      JOIN subjects sub ON sta.subject_id = sub.id
      JOIN sections sec ON sta.section_id = sec.id
      JOIN classes c ON sec.class_id = c.id
      WHERE sta.teacher_id = ?
      ORDER BY c.name ASC, sec.name ASC
    `, [req.params.teacherId]);

    // Fetch all timetable slots scheduled for this teacher
    const scheduledSlots = await query.all(`
      SELECT ts.section_id, ts.day_of_week, tsl.start_time, tsl.end_time
      FROM timetable_slots ts
      JOIN time_slots tsl ON ts.time_slot_id = tsl.id
      WHERE ts.teacher_id = ?
    `, [req.params.teacherId]);

    // Map scheduled slots to their respective allotments by section_id
    const result = allotments.map(allot => ({
      ...allot,
      scheduled_slots: scheduledSlots.filter(slot => slot.section_id === allot.section_id)
    }));

    res.json(result);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/allotments', async (req, res) => {
  const { section_id, teacher_id, subject_id } = req.body;
  if (!section_id || !teacher_id || !subject_id) {
    return res.status(400).json({ error: 'Section, Teacher, and Subject are all required.' });
  }
  try {
    const result = await query.run(
      'INSERT INTO section_teacher_allotment (section_id, teacher_id, subject_id) VALUES (?, ?, ?)',
      [section_id, teacher_id, subject_id]
    );
    // Fetch detailed inserted record
    const detail = await query.get(`
      SELECT sta.*, 
             t.name as teacher_name, t.email as teacher_email,
             sub.name as subject_name, sub.subject_code
      FROM section_teacher_allotment sta
      JOIN teachers t ON sta.teacher_id = t.id
      JOIN subjects sub ON sta.subject_id = sub.id
      WHERE sta.id = ?
    `, [result.id]);
    res.status(201).json(detail);
  } catch (err) {
    if (err.message.includes('UNIQUE')) {
      return res.status(400).json({ error: 'This teacher-subject allotment already exists for this section.' });
    }
    res.status(500).json({ error: err.message });
  }
});

app.delete('/api/allotments/:id', async (req, res) => {
  try {
    await query.run('DELETE FROM section_teacher_allotment WHERE id = ?', [req.params.id]);
    res.json({ message: 'Allotment deleted successfully.' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ==========================================
// 6. TIMETABLE SLOTS ENDPOINTS & VALIDATIONS
// ==========================================

// Export all classes and sections to Excel
app.get('/api/timetable/export/Chronos_Timetable.xlsx', async (req, res) => {
  try {
    // 1. Fetch all classes and sections
    const classes = await query.all('SELECT * FROM classes ORDER BY name ASC');
    const sections = await query.all(`
      SELECT s.*, c.name as class_name 
      FROM sections s 
      JOIN classes c ON s.class_id = c.id
      ORDER BY c.name ASC, s.name ASC
    `);

    // 2. Fetch all time slots sorted chronologically
    const timeSlots = await query.all('SELECT * FROM time_slots');
    timeSlots.sort((a, b) => timeToMinutes(a.start_time) - timeToMinutes(b.start_time));

    // 3. Fetch all timetable slots with joined details
    const timetableSlots = await query.all(`
      SELECT ts.*, 
             c.name as class_name,
             sec.name as section_name,
             t.name as teacher_name, 
             sub.name as subject_name, sub.subject_code
      FROM timetable_slots ts
      JOIN sections sec ON ts.section_id = sec.id
      JOIN classes c ON sec.class_id = c.id
      JOIN teachers t ON ts.teacher_id = t.id
      JOIN subjects sub ON ts.subject_id = sub.id
    `);

    const wb = XLSX.utils.book_new();
    const DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
    const headers = ['Time Slot', ...DAYS];

    // Build the master "All Timetables" sheet
    const masterRows = [];
    masterRows.push(['CHRONOS COLLEGE TIMETABLE - ALL CLASSES']);
    masterRows.push([]);

    for (const sec of sections) {
      masterRows.push([`${sec.class_name} - Section ${sec.name}`]);
      masterRows.push(headers);

      for (const slot of timeSlots) {
        const row = [`${slot.start_time} - ${slot.end_time}`];
        if (slot.is_break === 1) {
          for (let i = 0; i < DAYS.length; i++) {
            row.push('LUNCH BREAK');
          }
        } else {
          for (const day of DAYS) {
            const tSlot = timetableSlots.find(
              ts => ts.section_id === sec.id &&
                    ts.day_of_week.toLowerCase() === day.toLowerCase() &&
                    ts.time_slot_id === slot.id
            );
            if (tSlot) {
              row.push(`${tSlot.subject_code}\n${tSlot.teacher_name}`);
            } else {
              row.push('');
            }
          }
        }
        masterRows.push(row);
      }
      // Spacing rows between sections
      masterRows.push([]);
      masterRows.push([]);
    }

    const wsMaster = XLSX.utils.aoa_to_sheet(masterRows);
    XLSX.utils.book_append_sheet(wb, wsMaster, 'All Timetables');

    // Build individual sheets for each section
    for (const sec of sections) {
      const secRows = [];
      secRows.push([`Timetable for ${sec.class_name} - Section ${sec.name}`]);
      secRows.push([]);
      secRows.push(headers);

      for (const slot of timeSlots) {
        const row = [`${slot.start_time} - ${slot.end_time}`];
        if (slot.is_break === 1) {
          for (let i = 0; i < DAYS.length; i++) {
            row.push('LUNCH BREAK');
          }
        } else {
          for (const day of DAYS) {
            const tSlot = timetableSlots.find(
              ts => ts.section_id === sec.id &&
                    ts.day_of_week.toLowerCase() === day.toLowerCase() &&
                    ts.time_slot_id === slot.id
            );
            if (tSlot) {
              row.push(`${tSlot.subject_name} (${tSlot.subject_code})\n${tSlot.teacher_name}`);
            } else {
              row.push('');
            }
          }
        }
        secRows.push(row);
      }

      const wsSec = XLSX.utils.aoa_to_sheet(secRows);
      
      // Clean sheet name: max 31 chars, no invalid chars like: \ / ? * [ ]
      let sheetName = `${sec.class_name} - ${sec.name}`.replace(/[\/\\\?\*\[\]]/g, '').substring(0, 31);
      // Ensure name uniqueness in workbook just in case
      let finalName = sheetName;
      let count = 1;
      while (wb.SheetNames.includes(finalName)) {
        const suffix = ` (${count})`;
        finalName = sheetName.substring(0, 31 - suffix.length) + suffix;
        count++;
      }
      
      XLSX.utils.book_append_sheet(wb, wsSec, finalName);
    }

    // Write binary buffer and send
    const buf = XLSX.write(wb, { type: 'buffer', bookType: 'xlsx' });

    // Save directly to project root workspace as a guaranteed fallback
    try {
      const projectRoot = path.resolve(__dirname, '..');
      const outputPath = path.join(projectRoot, 'Chronos_Timetable.xlsx');
      fs.writeFileSync(outputPath, buf);
      console.log(`Excel sheet saved to workspace: ${outputPath}`);
    } catch (writeErr) {
      console.error('Failed to save Excel sheet locally to project root:', writeErr.message);
    }

    res.setHeader('Content-Disposition', 'attachment; filename="Chronos_Timetable.xlsx"');
    res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
    res.send(buf);

  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Fetch all scheduled timetable slots
app.get('/api/timetable-all', async (req, res) => {
  try {
    const rows = await query.all(`
      SELECT ts.*, 
             c.name as class_name,
             sec.name as section_name,
             t.name as teacher_name, 
             sub.name as subject_name, sub.subject_code
      FROM timetable_slots ts
      JOIN sections sec ON ts.section_id = sec.id
      JOIN classes c ON sec.class_id = c.id
      JOIN teachers t ON ts.teacher_id = t.id
      JOIN subjects sub ON ts.subject_id = sub.id
    `);
    res.json(rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Fetch complete timetable for a section
app.get('/api/timetable/:sectionId', async (req, res) => {
  try {
    const rows = await query.all(`
      SELECT ts.*, 
             t.name as teacher_name, 
             sub.name as subject_name, sub.subject_code
      FROM timetable_slots ts
      JOIN teachers t ON ts.teacher_id = t.id
      JOIN subjects sub ON ts.subject_id = sub.id
      WHERE ts.section_id = ?
    `, [req.params.sectionId]);
    res.json(rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Assign (Drag & Drop endpoint with validations)
app.post('/api/timetable/assign', async (req, res) => {
  const { day_of_week, time_slot_id, section_id, teacher_id, subject_id, overwrite } = req.body;

  if (!day_of_week || !time_slot_id || !section_id || !teacher_id || !subject_id) {
    return res.status(400).json({ error: 'Missing parameters: day_of_week, time_slot_id, section_id, teacher_id, and subject_id are required.' });
  }

  try {
    // 1. Check if the slot is a break slot (Double guard)
    const slot = await query.get('SELECT * FROM time_slots WHERE id = ?', [time_slot_id]);
    if (!slot) {
      return res.status(404).json({ error: 'Time slot not found.' });
    }
    if (slot.is_break === 1) {
      return res.status(400).json({ error: 'Cannot assign subjects during a Lunch Break / Rest Period.' });
    }

    // 2. RULE A: Teacher Double-Booking Check
    // Check if teacher is teaching in another class/section on the same day and time slot
    const conflictTeacher = await query.get(`
      SELECT t.name as teacher_name, c.name as class_name, s.name as section_name
      FROM timetable_slots ts
      JOIN teachers t ON ts.teacher_id = t.id
      JOIN sections s ON ts.section_id = s.id
      JOIN classes c ON s.class_id = c.id
      WHERE ts.teacher_id = ?
        AND ts.day_of_week = ?
        AND ts.time_slot_id = ?
        AND ts.section_id != ?
    `, [teacher_id, day_of_week, time_slot_id, section_id]);

    if (conflictTeacher) {
      return res.status(400).json({
        error: `Scheduling Conflict! ${conflictTeacher.teacher_name} is already teaching ${conflictTeacher.class_name}-${conflictTeacher.section_name} during this period.`
      });
    }

    // 2.5. Subject Weekly Limit Check (Max 5 slots per week per subject per section)
    const subjectCount = await query.get(`
      SELECT COUNT(*) as count FROM timetable_slots
      WHERE section_id = ? AND subject_id = ?
    `, [section_id, subject_id]);

    // Check if cell is occupied by a DIFFERENT subject. 
    // If it's the same subject, count stays the same on overwrite.
    const existingOccupant = await query.get(`
      SELECT subject_id FROM timetable_slots
      WHERE section_id = ? AND day_of_week = ? AND time_slot_id = ?
    `, [section_id, day_of_week, time_slot_id]);

    const isSameSubjectOverwrite = existingOccupant && existingOccupant.subject_id === subject_id;
    const finalCount = isSameSubjectOverwrite ? subjectCount.count : (subjectCount.count + 1);

    if (finalCount > 5) {
      const subject = await query.get('SELECT name FROM subjects WHERE id = ?', [subject_id]);
      return res.status(400).json({
        error: `Weekly Limit Reached! "${subject ? subject.name : 'Subject'}" cannot be scheduled more than 5 times per week in this section.`
      });
    }

    // 3. RULE B: Overwrite Prevention
    // Check if the cell is already occupied in the same section, day, and time slot
    const existingSlot = await query.get(`
      SELECT ts.*, t.name as teacher_name, sub.name as subject_name
      FROM timetable_slots ts
      JOIN teachers t ON ts.teacher_id = t.id
      JOIN subjects sub ON ts.subject_id = sub.id
      WHERE ts.section_id = ?
        AND ts.day_of_week = ?
        AND ts.time_slot_id = ?
    `, [section_id, day_of_week, time_slot_id]);

    if (existingSlot) {
      if (overwrite === true) {
        // Clear the existing slot
        await query.run('DELETE FROM timetable_slots WHERE id = ?', [existingSlot.id]);
      } else {
        // Prompt for overwrite confirmation
        return res.status(200).json({
          conflict: true,
          message: `This slot is already assigned. Do you want to replace "${existingSlot.subject_name}" taught by ${existingSlot.teacher_name}?`
        });
      }
    }

    // 4. Save assignment
    await query.run(`
      INSERT INTO timetable_slots (day_of_week, time_slot_id, section_id, teacher_id, subject_id)
      VALUES (?, ?, ?, ?, ?)
    `, [day_of_week, time_slot_id, section_id, teacher_id, subject_id]);

    // Fetch the saved slot details for frontend state update
    const saved = await query.get(`
      SELECT ts.*, t.name as teacher_name, sub.name as subject_name, sub.subject_code
      FROM timetable_slots ts
      JOIN teachers t ON ts.teacher_id = t.id
      JOIN subjects sub ON ts.subject_id = sub.id
      WHERE ts.section_id = ? AND ts.day_of_week = ? AND ts.time_slot_id = ?
    `, [section_id, day_of_week, time_slot_id]);

    res.status(200).json({ success: true, slot: saved });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Clear a specific cell
app.post('/api/timetable/clear', async (req, res) => {
  const { day_of_week, time_slot_id, section_id } = req.body;
  if (!day_of_week || !time_slot_id || !section_id) {
    return res.status(400).json({ error: 'Missing parameters.' });
  }
  try {
    await query.run(`
      DELETE FROM timetable_slots
      WHERE day_of_week = ? AND time_slot_id = ? AND section_id = ?
    `, [day_of_week, time_slot_id, section_id]);
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Clear entire grid for a section
app.post('/api/timetable/clear-section', async (req, res) => {
  const { section_id } = req.body;
  if (!section_id) {
    return res.status(400).json({ error: 'Section ID is required.' });
  }
  try {
    await query.run('DELETE FROM timetable_slots WHERE section_id = ?', [section_id]);
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});



// Fetch complete timetable for a specific teacher
app.get('/api/timetable/teacher/:teacherId', async (req, res) => {
  try {
    const rows = await query.all(`
      SELECT ts.*, 
             c.name as class_name,
             sec.name as section_name,
             sub.name as subject_name, sub.subject_code
      FROM timetable_slots ts
      JOIN sections sec ON ts.section_id = sec.id
      JOIN classes c ON sec.class_id = c.id
      JOIN subjects sub ON ts.subject_id = sub.id
      WHERE ts.teacher_id = ?
    `, [req.params.teacherId]);
    res.json(rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});


app.listen(PORT, () => {
  console.log(`Backend server running on port ${PORT}`);
});
