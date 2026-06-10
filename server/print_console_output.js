import fs from 'fs';

const content = fs.readFileSync('C:\\Users\\Admin\\.gemini\\antigravity-ide\\brain\\113fd8d8-28d8-4f82-965c-85fb88535fd6\\.system_generated\\logs\\transcript.jsonl', 'utf8');
const lines = content.split('\n');
for (const line of lines) {
  if (!line.trim()) continue;
  try {
    const obj = JSON.parse(line);
    // Let's print any object that contains step_index 127, or check its tool_calls / outputs
    if (obj.content && obj.content.includes('Step 127')) {
      console.log('--- FOUND STEP 127 ---');
      console.log(obj.content);
    }
  } catch (e) {
    // Ignore invalid JSON lines
  }
}
