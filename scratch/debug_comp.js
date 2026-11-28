const fs = require('fs');
const html = fs.readFileSync('STOCK_SEO_TREND_RESEARCH_V1.7.0.html', 'utf8');

const lines = html.split('\n');
const start = lines.findIndex(l => l.includes('function buildDynamicV170Prompt'));
console.log('buildDynamicV170Prompt found at line:', start + 1);
lines.slice(start, start + 180).forEach((l, i) => {
  if (l.includes('compHeader =')) console.log(l);
});
