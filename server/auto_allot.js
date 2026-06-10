import { query } from './db.js';

const mappings = [
  { teacher: "VijayKumar Ronad", subject: "Kannada" },
  { teacher: "Satya Anusuya", subject: "Kannada" },
  { teacher: "Sharif MF", subject: "Kannada" },
  { teacher: "Raghunandan B", subject: "English" },
  { teacher: "Varsha", subject: "English" },
  { teacher: "Jayashree B", subject: "History" },
  { teacher: "Manjula N", subject: "History" },
  { teacher: "Sheeladevi", subject: "History" },
  { teacher: "Prabhavati B", subject: "History" },
  { teacher: "Ambadas Jadav", subject: "Economics" },
  { teacher: "N R Kulkarni", subject: "Economics" },
  { teacher: "Aanjaneya Kandi", subject: "Economics" },
  { teacher: "Sudha J", subject: "Sociology" },
  { teacher: "Tuljaram G", subject: "Sociology" },
  { teacher: "Suvarna B", subject: "Sociology" },
  { teacher: "Ravindra Sajji", subject: "Political Science" },
  { teacher: "Sharanagowda Patil", subject: "Political Science" },
  { teacher: "Shantamalipatil", subject: "Political Science" },
  { teacher: "Nagaratna Inde", subject: "Political Science" },
  { teacher: "Syed Ekram", subject: "Hindi" },
  { teacher: "Iqbal Ahmed", subject: "Urdu" }
];

const run = async () => {
  try {
    console.log("Starting automatic teacher-subject allotments across all sections...");

    // Fetch all sections
    const sections = await query.all(`
      SELECT s.id, s.name as section_name, c.name as class_name 
      FROM sections s
      JOIN classes c ON s.class_id = c.id
    `);
    console.log(`Found ${sections.length} sections in database.`);

    let allotmentCount = 0;

    for (const map of mappings) {
      // Find teacher id
      const teacherRecord = await query.get('SELECT id FROM teachers WHERE name = ?', [map.teacher]);
      if (!teacherRecord) {
        console.error(`Teacher "${map.teacher}" not found in database.`);
        continue;
      }

      // Find subject id
      const subjectRecord = await query.get('SELECT id FROM subjects WHERE name = ?', [map.subject]);
      if (!subjectRecord) {
        console.error(`Subject "${map.subject}" not found in database.`);
        continue;
      }

      // Link to every section
      for (const sec of sections) {
        try {
          await query.run(`
            INSERT INTO section_teacher_allotment (section_id, teacher_id, subject_id)
            VALUES (?, ?, ?)
          `, [sec.id, teacherRecord.id, subjectRecord.id]);
          allotmentCount++;
        } catch (err) {
          if (!err.message.includes('UNIQUE')) {
            console.error(`Error allotting ${map.teacher} to ${sec.class_name}-${sec.section_name}:`, err.message);
          }
        }
      }
    }

    console.log(`Automatic allotment completed. Created ${allotmentCount} section-teacher mappings.`);
    process.exit(0);
  } catch (err) {
    console.error("Auto allotment execution failed:", err);
    process.exit(1);
  }
};

run();
