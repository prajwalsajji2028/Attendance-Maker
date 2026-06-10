import { query } from './db.js';

async function run() {
  try {
    const teachers = [12, 16, 18, 23, 24, 5]; // teacher IDs for Class 12 Section C allotments
    for (const tid of teachers) {
      const teacher = await query.get("SELECT name FROM teachers WHERE id = ?", [tid]);
      if (!teacher) continue;
      const scheduled = await query.all(`
        SELECT ts.*, tsl.start_time, tsl.end_time, sec.name as section_name, c.name as class_name
        FROM timetable_slots ts
        JOIN time_slots tsl ON ts.time_slot_id = tsl.id
        JOIN sections sec ON ts.section_id = sec.id
        JOIN classes c ON sec.class_id = c.id
        WHERE ts.teacher_id = ?
      `, [tid]);
      console.log(`\nTeacher: ${teacher.name} (id=${tid})`);
      console.log(`Scheduled in ${scheduled.length} slot(s):`);
      for (const s of scheduled) {
        console.log(`  - ${s.day_of_week} at ${s.start_time}-${s.end_time} (slot ${s.time_slot_id}) in ${s.class_name}-${s.section_name}`);
      }
    }
  } catch (err) {
    console.error(err);
  }
}
run();
