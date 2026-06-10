import { query } from './db.js';

const teachers = [
  "VijayKumar Ronad",
  "Satya Anusuya",
  "Sharif MF",
  "Raghunandan B",
  "Varsha",
  "Jayashree B",
  "Manjula N",
  "Sheeladevi",
  "Prabhavati B",
  "Ambadas Jadav",
  "N R Kulkarni",
  "Aanjaneya Kandi",
  "Sudha J",
  "Tuljaram G",
  "Suvarna B",
  "Ravindra Sajji",
  "Sharanagowda Patil",
  "Shantamalipatil",
  "Nagaratna Inde",
  "Syed Ekram",
  "Iqbal Ahmed"
];

const run = async () => {
  try {
    for (const name of teachers) {
      // Normalize email prefix from name
      const email = name.toLowerCase()
        .replace(/[^a-z0-9 ]/g, '') // remove special chars
        .trim()
        .replace(/\s+/g, '.') + '@college.edu';
      
      try {
        await query.run('INSERT INTO teachers (name, email) VALUES (?, ?)', [name, email]);
        console.log(`Added: ${name} (${email})`);
      } catch (err) {
        if (err.message.includes('UNIQUE')) {
          console.log(`Already exists: ${name} (${email})`);
        } else {
          console.error(`Error adding ${name}:`, err.message);
        }
      }
    }
    console.log("Teacher insertion completed.");
    process.exit(0);
  } catch (err) {
    console.error(err);
    process.exit(1);
  }
};

run();
