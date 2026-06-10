import { query } from './db.js';

const configure = async () => {
  try {
    console.log("Configuring classes and sections...");

    // 1. Configure Class 11
    let class11 = await query.get('SELECT id FROM classes WHERE name = ?', ['Class 11']);
    if (!class11) {
      const insert = await query.run('INSERT INTO classes (name) VALUES (?)', ['Class 11']);
      class11 = { id: insert.id };
      console.log("Created Class 11.");
    } else {
      console.log("Class 11 already exists.");
    }

    const sections11 = ['A', 'B', 'C', 'D', 'E', 'F'];
    for (const sec of sections11) {
      try {
        await query.run('INSERT INTO sections (class_id, name) VALUES (?, ?)', [class11.id, sec]);
        console.log(`Added Class 11 - Section ${sec}`);
      } catch (err) {
        if (err.message.includes('UNIQUE')) {
          console.log(`Class 11 - Section ${sec} already exists.`);
        } else {
          console.error(`Error adding Class 11 - Section ${sec}:`, err.message);
        }
      }
    }

    // 2. Configure Class 12
    let class12 = await query.get('SELECT id FROM classes WHERE name = ?', ['Class 12']);
    if (!class12) {
      const insert = await query.run('INSERT INTO classes (name) VALUES (?)', ['Class 12']);
      class12 = { id: insert.id };
      console.log("Created Class 12.");
    } else {
      console.log("Class 12 already exists.");
    }

    const sections12 = ['A', 'B', 'C'];
    for (const sec of sections12) {
      try {
        await query.run('INSERT INTO sections (class_id, name) VALUES (?, ?)', [class12.id, sec]);
        console.log(`Added Class 12 - Section ${sec}`);
      } catch (err) {
        if (err.message.includes('UNIQUE')) {
          console.log(`Class 12 - Section ${sec} already exists.`);
        } else {
          console.error(`Error adding Class 12 - Section ${sec}:`, err.message);
        }
      }
    }

    console.log("Configuration completed successfully.");
    process.exit(0);
  } catch (err) {
    console.error("Configuration failed:", err);
    process.exit(1);
  }
};

configure();
