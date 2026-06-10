import { query } from './db.js';

const clearAllotments = async () => {
  try {
    console.log("Resetting allotments and timetables to a clean slate...");
    
    // Clear timetable slots first because of foreign keys
    await query.run('DELETE FROM timetable_slots');
    console.log("Cleared all timetable slot assignments.");

    // Clear allotments
    await query.run('DELETE FROM section_teacher_allotment');
    console.log("Cleared all teacher-subject allotments.");

    console.log("Reset completed successfully.");
    process.exit(0);
  } catch (err) {
    console.error("Failed to reset allotments:", err);
    process.exit(1);
  }
};

clearAllotments();
