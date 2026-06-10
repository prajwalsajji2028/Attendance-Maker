import { query } from './db.js';

const subjects = [
  { name: "Kannada", code: "KAN101" },
  { name: "English", code: "ENG101" },
  { name: "History", code: "HIS101" },
  { name: "Economics", code: "ECO101" },
  { name: "Sociology", code: "SOC101" },
  { name: "Political Science", code: "POL101" },
  { name: "Hindi", code: "HIN101" },
  { name: "Urdu", code: "URD101" }
];

const run = async () => {
  try {
    for (const sub of subjects) {
      try {
        await query.run('INSERT INTO subjects (name, subject_code) VALUES (?, ?)', [sub.name, sub.code]);
        console.log(`Added: ${sub.name} (${sub.code})`);
      } catch (err) {
        if (err.message.includes('UNIQUE')) {
          console.log(`Already exists: ${sub.name} (${sub.code})`);
        } else {
          console.error(`Error adding ${sub.name}:`, err.message);
        }
      }
    }
    console.log("Subject insertion completed.");
    process.exit(0);
  } catch (err) {
    console.error(err);
    process.exit(1);
  }
};

run();
