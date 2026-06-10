import fs from 'fs';
import readline from 'readline';

async function run() {
  const fileStream = fs.createReadStream('C:\\Users\\Admin\\.gemini\\antigravity-ide\\brain\\113fd8d8-28d8-4f82-965c-85fb88535fd6\\.system_generated\\logs\\transcript.jsonl');
  const rl = readline.createInterface({
    input: fileStream,
    crlfDelay: Infinity
  });

  let lines = [];
  for await (const line of rl) {
    lines.push(line);
  }

  for (let i = 0; i < lines.length; i++) {
    if (lines[i].includes('capture_browser_console_logs') && !lines[i].includes('read_transcript.js')) {
      console.log(`--- MATCH AT LINE ${i} ---`);
      // Print this line and the next line (which usually contains the output)
      try {
        const parsed = JSON.parse(lines[i]);
        console.log("TOOL CALL:");
        console.log(JSON.stringify(parsed, null, 2));
      } catch (e) {
        console.log(lines[i]);
      }
      
      // Look for the next few lines for the response
      for (let j = i + 1; j < Math.min(i + 5, lines.length); j++) {
        if (lines[j].includes('CORTEX_STEP_STATUS_DONE') || lines[j].includes('"output"') || lines[j].includes('console')) {
          console.log(`RESPONSE AT LINE ${j}:`);
          try {
            const parsed = JSON.parse(lines[j]);
            console.log(JSON.stringify(parsed, null, 2));
          } catch (e) {
            console.log(lines[j]);
          }
          break;
        }
      }
    }
  }
}
run();
