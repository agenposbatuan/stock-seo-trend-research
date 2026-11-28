const fs = require('fs');

const html = fs.readFileSync('STOCK_SEO_TREND_RESEARCH_V1.7.0.html', 'utf8');

// Check that cleanAndParseGeminiJson exists
if (!html.includes('cleanAndParseGeminiJson')) {
  console.error('FAIL: cleanAndParseGeminiJson not found');
  process.exit(1);
}

// Check that maxOutputTokens: 8192 exists
if (!html.includes('maxOutputTokens:8192')) {
  console.error('FAIL: maxOutputTokens:8192 not found');
  process.exit(1);
}

// Check that repairTruncatedJson exists
if (!html.includes('repairTruncatedJson')) {
  console.error('FAIL: repairTruncatedJson not found');
  process.exit(1);
}

// Check that filter thought parts exists
if (!html.includes('filter(p=>!p.thought)')) {
  console.error('FAIL: filter thought parts not found');
  process.exit(1);
}

console.log('SUCCESS: All Gemini JSON reliability improvements verified in STOCK_SEO_TREND_RESEARCH_V1.7.0.html');
