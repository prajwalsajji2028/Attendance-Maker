import { query } from './db.js';

const teacherSubjectMap = {
  "VijayKumar Ronad": "Kannada",
  "Satya Anusuya": "Kannada",
  "Sharif MF": "Kannada",
  "Raghunandan B": "English",
  "Varsha": "English",
  "Jayashree B": "History",
  "Manjula N": "History",
  "Sheeladevi": "History",
  "Prabhavati B": "History",
  "Ambadas Jadav": "Economics",
  "N R Kulkarni": "Economics",
  "Aanjaneya Kandi": "Economics",
  "Sudha J": "Sociology",
  "Tuljaram G": "Sociology",
  "Suvarna B": "Sociology",
  "Ravindra Sajji": "Political Science",
  "Sharanagowda Patil": "Political Science",
  "Shantamalipatil": "Political Science",
  "Nagaratna Inde": "Political Science",
  "Syed Ekram": "Hindi",
  "Iqbal Ahmed": "Urdu"
};

const runMigration = async () => {
  try {
    console.log("Running migration: Adding subject_id to teachers table...");

    // 1. Check if column exists by querying pragma
    const columns = await query.all("PRAGMA table_info(teachers)");
    const subjectIdExists = columns.some(col => col.name === 'subject_id');

    if (!subjectIdExists) {
      // Add subject_id column
      await query.run("ALTER TABLE teachers ADD COLUMN subject_id INTEGER REFERENCES subjects(id) ON DELETE SET NULL");
      console.log("Added column subject_id to teachers table.");
    } else {
      console.log("subject_id column already exists in teachers table.");
    }

    // 2. Populate subject_id for each teacher
    for (const [teacherName, subjectName] of Object.entries(teacherSubjectMap)) {
      // Find teacher
      const teacher = await query.get("SELECT id FROM teachers WHERE name = ?", [teacherName]);
      if (!teacher) {
        console.error(`Teacher "${teacherName}" not found.`);
        continue;
      }

      // Find subject
      const subject = await query.get("SELECT id FROM subjects WHERE name = ?", [subjectName]);
      if (!subject) {
        console.error(`Subject "${subjectName}" not found.`);
        continue;
      }

      // Update teacher
      await query.run("UPDATE teachers SET subject_id = ? WHERE id = ?", [subject.id, teacher.id]);
      console.log(`Associated ${teacherName} with subject ${subjectName}.`);
    }

    console.log("Migration and seeding completed successfully.");
    process.exit(0);
  } catch (err) {
    console.error("Migration failed:", err);
    process.exit(1);
  }
};

runMigration();
