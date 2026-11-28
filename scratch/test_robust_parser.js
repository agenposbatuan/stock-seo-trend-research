function cleanAndParseGeminiJson(rawText) {
  if (!rawText || typeof rawText !== 'string') return null;
  let text = rawText.trim();

  // 1. Check for markdown code fences
  const fenceMatch = text.match(/```(?:json)?\s*([\s\S]*?)\s*```/i);
  if (fenceMatch && fenceMatch[1]) {
    try {
      return JSON.parse(fenceMatch[1].trim());
    } catch (_) {
      text = fenceMatch[1].trim();
    }
  } else {
    text = text.replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/i, '').trim();
  }

  // 2. Try direct JSON.parse
  try {
    return JSON.parse(text);
  } catch (_) {}

  // 3. Extract substring between first '{' and last '}'
  const firstBrace = text.indexOf('{');
  const lastBrace = text.lastIndexOf('}');
  if (firstBrace !== -1 && lastBrace !== -1 && lastBrace > firstBrace) {
    const candidate = text.substring(firstBrace, lastBrace + 1);
    try {
      return JSON.parse(candidate);
    } catch (_) {}

    // Try removing trailing commas: ,} or ,]
    const noTrailingCommas = candidate.replace(/,\s*([}\]])/g, '$1');
    try {
      return JSON.parse(noTrailingCommas);
    } catch (_) {}
  }

  // 4. Try repairing truncated JSON (e.g. cutoff due to MAX_TOKENS)
  try {
    const repaired = repairTruncatedJson(text);
    if (repaired) return repaired;
  } catch (_) {}

  return null;
}

function repairTruncatedJson(raw) {
  let text = raw.trim();
  const firstBrace = text.indexOf('{');
  if (firstBrace === -1) return null;
  text = text.substring(firstBrace);

  let inString = false;
  let escaped = false;
  let stack = [];

  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (escaped) {
      escaped = false;
      continue;
    }
    if (ch === '\\') {
      escaped = true;
      continue;
    }
    if (ch === '"') {
      inString = !inString;
      continue;
    }
    if (!inString) {
      if (ch === '{' || ch === '[') {
        stack.push(ch);
      } else if (ch === '}' || ch === ']') {
        const top = stack[stack.length - 1];
        if ((ch === '}' && top === '{') || (ch === ']' && top === '[')) {
          stack.pop();
        }
      }
    }
  }

  let work = text;
  if (inString) {
    work += '"';
  }

  // Remove trailing commas or partial keys
  work = work.replace(/,\s*$/, '');
  work = work.replace(/:\s*$/, ': null');
  work = work.replace(/,\s*"[^"]*"\s*:\s*$/, '');
  work = work.replace(/,\s*"[^"]*"\s*$/, '');

  // Close brackets
  const tempStack = [...stack];
  while (tempStack.length > 0) {
    const open = tempStack.pop();
    work = work.replace(/,\s*$/, '');
    if (open === '{') work += '}';
    else if (open === '[') work += ']';
  }

  work = work.replace(/,\s*([}\]])/g, '$1');

  try {
    const res = JSON.parse(work);
    if (res && (res.ideas || res.summary || res.title)) return res;
  } catch (_) {}

  // Fallback: extract all complete idea objects inside "ideas": [ ... ]
  try {
    const ideasMatch = text.match(/"ideas"\s*:\s*\[([\s\S]*)/);
    if (ideasMatch) {
      const ideasContent = ideasMatch[1];
      const ideaObjects = [];
      let depth = 0;
      let startIdx = -1;
      let sInStr = false;
      let sEsc = false;
      for (let j = 0; j < ideasContent.length; j++) {
        const c = ideasContent[j];
        if (sEsc) { sEsc = false; continue; }
        if (c === '\\') { sEsc = true; continue; }
        if (c === '"') { sInStr = !sInStr; continue; }
        if (!sInStr) {
          if (c === '{') {
            if (depth === 0) startIdx = j;
            depth++;
          } else if (c === '}') {
            depth--;
            if (depth === 0 && startIdx !== -1) {
              const objStr = ideasContent.substring(startIdx, j + 1).replace(/,\s*([}\]])/g, '$1');
              try {
                ideaObjects.push(JSON.parse(objStr));
              } catch (_) {}
              startIdx = -1;
            }
          }
        }
      }
      if (ideaObjects.length > 0) {
        const sumMatch = text.match(/"summary"\s*:\s*"([^"\\]*(?:\\.[^"\\]*)*)"/);
        return {
          summary: sumMatch ? sumMatch[1] : 'Stock series ideas (auto-recovered)',
          ideas: ideaObjects
        };
      }
    }
  } catch (_) {}

  return null;
}

// Test cases
console.log('Test 1 - Direct JSON:', cleanAndParseGeminiJson('{"summary":"ok","ideas":[]}') ? 'PASS' : 'FAIL');
console.log('Test 2 - Markdown fence:', cleanAndParseGeminiJson('```json\n{"summary":"ok","ideas":[]}\n```') ? 'PASS' : 'FAIL');
console.log('Test 3 - Text before fence:', cleanAndParseGeminiJson('Here is your json:\n```json\n{"summary":"ok","ideas":[]}\n```') ? 'PASS' : 'FAIL');
console.log('Test 4 - Trailing comma:', cleanAndParseGeminiJson('{"summary":"ok","ideas":[{"a":1,},],}') ? 'PASS' : 'FAIL');
console.log('Test 5 - Truncated JSON:', cleanAndParseGeminiJson('{"summary":"Analisis AI","ideas":[{"keyword":"AI 1","title":"Title 1"},{"keyword":"AI 2","title":') ? 'PASS' : 'FAIL');
