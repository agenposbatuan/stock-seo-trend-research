// Test parsing and repairing truncated JSON
function cleanAndParseJson(rawText) {
  if (!rawText || typeof rawText !== 'string') return null;
  let text = rawText.trim();
  
  // 1. Remove markdown code fences if present (e.g. ```json ... ``` or ``` ... ```)
  text = text.replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/i, '').trim();
  
  // Also handle case where text has pre-fence or post-fence text
  const fenceMatch = text.match(/```(?:json)?\s*([\s\S]*?)\s*```/i);
  if (fenceMatch && fenceMatch[1]) {
    try {
      return JSON.parse(fenceMatch[1].trim());
    } catch (_) {}
  }

  // 2. Try direct JSON.parse
  try {
    return JSON.parse(text);
  } catch (err) {
    // Continue to repair
  }

  // 3. Extract substring between first '{' and last '}'
  const firstBrace = text.indexOf('{');
  const lastBrace = text.lastIndexOf('}');
  if (firstBrace !== -1 && lastBrace !== -1 && lastBrace > firstBrace) {
    const candidate = text.substring(firstBrace, lastBrace + 1);
    try {
      return JSON.parse(candidate);
    } catch (_) {}
  }

  // 4. Try repairing truncated JSON (e.g. MAX_TOKENS cut-off)
  const repaired = tryRepairTruncatedJson(text);
  if (repaired) return repaired;

  return null;
}

function tryRepairTruncatedJson(raw) {
  let text = raw.trim();
  const firstBrace = text.indexOf('{');
  if (firstBrace === -1) return null;
  text = text.substring(firstBrace);

  // If text is cut off inside a string literal, we need to close the string first.
  // Count unescaped double quotes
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

  // If we ended while inside a string, close the string
  let work = text;
  if (inString) {
    work += '"';
  }

  // Remove any trailing commas or dangling colons/keys at the end
  work = work.replace(/,\s*$/, '');
  work = work.replace(/:\s*$/, ': null');
  work = work.replace(/,\s*("[^"]*")?\s*$/, '');

  // Now close all unclosed brackets/braces in reverse order
  while (stack.length > 0) {
    const open = stack.pop();
    if (open === '{') {
      // Remove trailing comma before closing brace
      work = work.replace(/,\s*$/, '');
      work += '}';
    } else if (open === '[') {
      work = work.replace(/,\s*$/, '');
      work += ']';
    }
    try {
      return JSON.parse(work);
    } catch (_) {
      // Keep trying
    }
  }

  // Fallback: look for completed idea objects in "ideas": [ ... ]
  try {
    const ideasMatch = text.match(/"ideas"\s*:\s*\[([\s\S]*)/);
    if (ideasMatch) {
      const ideasContent = ideasMatch[1];
      // Find all complete objects inside ideasContent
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
              const objStr = ideasContent.substring(startIdx, j + 1);
              try {
                ideaObjects.push(JSON.parse(objStr));
              } catch (_) {}
              startIdx = -1;
            }
          }
        }
      }
      if (ideaObjects.length > 0) {
        // Extract summary if possible
        const sumMatch = text.match(/"summary"\s*:\s*"([^"\\]*(?:\\.[^"\\]*)*)"/);
        return {
          summary: sumMatch ? sumMatch[1] : 'Stock series ideas',
          ideas: ideaObjects
        };
      }
    }
  } catch (_) {}

  return null;
}

// Test with simulated truncated Gemini JSON
const testTruncated = `{"summary": "Analisis komprehensif peluang pasar stok global untuk vektor ilustrasi", "ideas": [{"keyword": "AI Brain Neural Network", "title": "AI Brain Neural Network Vector", "keywords": ["ai", "brain"], "prompt": "Vector of brain"}, {"keyword": "Robotic Hand`, 

parsed = tryRepairTruncatedJson(testTruncated);
console.log('Repaired result:', parsed ? 'SUCCESS' : 'FAILED');
if (parsed) {
  console.log('Summary:', parsed.summary);
  console.log('Ideas count:', parsed.ideas ? parsed.ideas.length : 0);
  console.log('First idea:', parsed.ideas?.[0]?.keyword);
}
