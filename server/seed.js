import { query, initDb } from './db.js';

const seed = async () => {
  try {
    console.log('Starting database seeding...');
    await initDb();

    // Clear existing data to ensure idempotent seed
    await query.run('DELETE FROM timetable_slots');
    await query.run('DELETE FROM section_teacher_allotment');
    await query.run('DELETE FROM time_slots');
    await query.run('DELETE FROM sections');
    await query.run('DELETE FROM classes');
    await query.run('DELETE FROM subjects');
    await query.run('DELETE FROM teachers');

    // Reset sqlite autoincrement sequences
    await query.run("DELETE FROM sqlite_sequence");

    console.log('Tables cleared.');

    // 1. Insert Teachers
    const teachers = [
      { name: 'Prof. Alan Turing', email: 'turing@college.edu' },
      { name: 'Dr. Grace Hopper', email: 'hopper@college.edu' },
      { name: 'Dr. Ada Lovelace', email: 'ada@college.edu' },
      { name: 'Prof. Richard Feynman', email: 'feynman@college.edu' }
    ];
    for (const t of teachers) {
      await query.run('INSERT INTO teachers (name, email) VALUES (?, ?)', [t.name, t.email]);
    }
    console.log('Seeded Teachers.');

    // 2. Insert Subjects
    const subjects = [
      { name: 'Computer Science', subject_code: 'CS101' },
      { name: 'Mathematics', subject_code: 'MATH101' },
      { name: 'Physics', subject_code: 'PHYS101' },
      { name: 'Chemistry', subject_code: 'CHEM101' }
    ];
    for (const s of subjects) {
      await query.run('INSERT INTO subjects (name, subject_code) VALUES (?, ?)', [s.name, s.subject_code]);
    }
    console.log('Seeded Subjects.');

    // 3. Insert Classes
    const classes = [
      { name: 'Class 11' },
      { name: 'Class 12' }
    ];
    for (const c of classes) {
      await query.run('INSERT INTO classes (name) VALUES (?)', [c.name]);
    }
    console.log('Seeded Classes.');

    // Fetch classes for IDs
    const class11 = await query.get('SELECT id FROM classes WHERE name = ?', ['Class 11']);
    const class12 = await query.get('SELECT id FROM classes WHERE name = ?', ['Class 12']);

    // 4. Insert Sections
    const sections = [
      { class_id: class11.id, name: 'A' },
      { class_id: class11.id, name: 'B' },
      { class_id: class12.id, name: 'A' }
    ];
    for (const sec of sections) {
      await query.run('INSERT INTO sections (class_id, name) VALUES (?, ?)', [sec.class_id, sec.name]);
    }
    console.log('Seeded Sections.');

    // Fetch teachers, subjects, sections
    const tTuring = await query.get('SELECT id FROM teachers WHERE name LIKE ?', ['%Turing%']);
    const tHopper = await query.get('SELECT id FROM teachers WHERE name LIKE ?', ['%Hopper%']);
    const tAda = await query.get('SELECT id FROM teachers WHERE name LIKE ?', ['%Ada%']);
    const tFeynman = await query.get('SELECT id FROM teachers WHERE name LIKE ?', ['%Feynman%']);

    const sCS = await query.get('SELECT id FROM subjects WHERE name = ?', ['Computer Science']);
    const sMath = await query.get('SELECT id FROM subjects WHERE name = ?', ['Mathematics']);
    const sPhys = await query.get('SELECT id FROM subjects WHERE name = ?', ['Physics']);
    const sChem = await query.get('SELECT id FROM subjects WHERE name = ?', ['Chemistry']);

    const sec11A = await query.get('SELECT s.id FROM sections s JOIN classes c ON s.class_id = c.id WHERE c.name = ? AND s.name = ?', ['Class 11', 'A']);
    const sec11B = await query.get('SELECT s.id FROM sections s JOIN classes c ON s.class_id = c.id WHERE c.name = ? AND s.name = ?', ['Class 11', 'B']);
    const sec12A = await query.get('SELECT s.id FROM sections s JOIN classes c ON s.class_id = c.id WHERE c.name = ? AND s.name = ?', ['Class 12', 'A']);

    // 5. Insert Time Slots
    const timeSlots = [
      { start_time: '09:00 AM', end_time: '10:00 AM', is_break: 0 },
      { start_time: '10:00 AM', end_time: '11:00 AM', is_break: 0 },
      { start_time: '11:00 AM', end_time: '12:00 PM', is_break: 1 }, // Lunch break
      { start_time: '12:00 PM', end_time: '01:00 PM', is_break: 0 },
      { start_time: '01:00 PM', end_time: '02:00 PM', is_break: 0 }
    ];
    for (const ts of timeSlots) {
      await query.run('INSERT INTO time_slots (start_time, end_time, is_break) VALUES (?, ?, ?)', [ts.start_time, ts.end_time, ts.is_break]);
    }
    console.log('Seeded Time Slots.');

    // 6. Insert Section Teacher Allotments
    const allotments = [
      // 11-A allotments
      { section_id: sec11A.id, teacher_id: tTuring.id, subject_id: sCS.id },
      { section_id: sec11A.id, teacher_id: tHopper.id, subject_id: sMath.id },
      { section_id: sec11A.id, teacher_id: tFeynman.id, subject_id: sPhys.id },
      // 11-B allotments
      { section_id: sec11B.id, teacher_id: tAda.id, subject_id: sMath.id },
      { section_id: sec11B.id, teacher_id: tFeynman.id, subject_id: sPhys.id },
      // 12-A allotments
      { section_id: sec12A.id, teacher_id: tTuring.id, subject_id: sCS.id },
      { section_id: sec12A.id, teacher_id: tAda.id, subject_id: sMath.id },
      { section_id: sec12A.id, teacher_id: tHopper.id, subject_id: sChem.id }
    ];
    for (const a of allotments) {
      await query.run('INSERT INTO section_teacher_allotment (section_id, teacher_id, subject_id) VALUES (?, ?, ?)', [a.section_id, a.teacher_id, a.subject_id]);
    }
    console.log('Seeded Section Teacher Allotments.');
    console.log('Database seeded successfully!');
    process.exit(0);
  } catch (err) {
    console.error('Seeding error:', err);
    process.exit(1);
  }
};

seed();
