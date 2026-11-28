const fs = require('fs');
const html = fs.readFileSync('STOCK_SEO_TREND_RESEARCH_V1.7.0.html', 'utf8');

console.log('Total length of HTML:', html.length);

// Let's inspect line 337 in detail
const lines = html.split('\n');
console.log('Line 337:');
console.log(lines[336]);
