const { spawn } = require('child_process');
const path = require('path');

const port = 9240;
const chrome = spawn('C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe', [
  '--headless=new',
  '--disable-gpu',
  '--no-sandbox',
  '--remote-debugging-port=' + port,
  '--user-data-dir=' + require('os').tmpdir() + '/chrome_v170_' + Date.now(),
  'file:///' + path.resolve('d:/09. Antigravity/31. Stock Seo Trend/STOCK_SEO_TREND_RESEARCH_V1.7.0.html').replace(/\\/g, '/')
]);

async function testV170() {
  let wsUrl = null;
  for (let i = 0; i < 30; i++) {
    await new Promise(r => setTimeout(r, 200));
    try {
      const res = await fetch(`http://127.0.0.1:${port}/json`);
      const [page] = await res.json();
      if (page && page.webSocketDebuggerUrl) {
        wsUrl = page.webSocketDebuggerUrl;
        break;
      }
    } catch (e) {}
  }
  if (!wsUrl) throw new Error('Could not connect to Chrome port ' + port);

  const ws = new WebSocket(wsUrl);
  await new Promise(r => ws.onopen = r);

  let id = 1;
  const send = (method, params = {}) => new Promise(r => {
    const msgId = id++;
    const handler = (e) => {
      const msg = JSON.parse(e.data);
      if (msg.id === msgId) {
        ws.removeEventListener('message', handler);
        r(msg);
      }
    };
    ws.addEventListener('message', handler);
    ws.send(JSON.stringify({ id: msgId, method, params }));
  });

  await send('Runtime.enable');
  await new Promise(r => setTimeout(r, 1200));

  const evalJs = async (expr) => {
    const res = await send('Runtime.evaluate', {
      expression: expr,
      returnByValue: true,
      awaitPromise: true
    });
    if (res.result?.exceptionDetails) {
      throw new Error(res.result.exceptionDetails.text + ': ' + (res.result.exceptionDetails.exception?.description || ''));
    }
    return res.result?.result?.value;
  };

  console.log('--- Testing V1.7.0 Version & Titles ---');
  const versionCheck = await evalJs(`({
    title: document.title,
    h1: document.querySelector('.title h1')?.textContent,
    footer: document.getElementById('footerText')?.textContent
  })`);
  console.log('Version Check:', versionCheck);

  console.log('\n--- Testing V1.7.0 Universal Master Video Footage Prompt ---');
  const videoPromptTest = await evalJs(`(() => {
    const buildPrompt = window.v161BuildIdeaStockPrompt;
    const sample = {
      niche: 'barista preparing specialty artisan coffee',
      description: 'Slow motion pour-over brewing in a modern minimalist cafe',
      intent: 'Coffee shop advertising, hospitality promotion, cafe hero banner'
    };
    const videoPrompt = buildPrompt(sample, 'Video / Stock Footage');
    const photoPrompt = buildPrompt(sample, 'Photo');
    const vectorPrompt = buildPrompt(sample, 'Vector Illustration');
    
    return {
      hasMasterHeader: videoPrompt.includes('UNIVERSAL MASTER PROMPT — PREMIUM COMMERCIAL STOCK FOOTAGE'),
      hasSemanticPreservation: videoPrompt.includes('STRICT SEMANTIC PRESERVATION ENGINE'),
      hasCinematography: videoPrompt.includes('CINEMATOGRAPHY AND CAMERA CONTROL'),
      hasTechnicalSpecs: videoPrompt.includes('TECHNICAL VIDEO SPECIFICATIONS'),
      hasPreserveRule: videoPrompt.includes('PRESERVE THE SOURCE. ENHANCE THE EXECUTION. NEVER CHANGE THE CONCEPT.'),
      videoPromptLength: videoPrompt.length,
      isDistinctFromPhoto: videoPrompt !== photoPrompt,
      isDistinctFromVector: videoPrompt !== vectorPrompt,
      sampleSnippet: videoPrompt.substring(0, 320)
    };
  })()`);
  console.log('Video Prompt Results:', videoPromptTest);

  console.log('\n--- Testing Copy Sanitization for V1.7.0 Video Prompt ---');
  const copySanitization = await evalJs(`(() => {
    const sample = {
      niche: 'sustainable solar panel drone inspection',
      description: 'Aerial tracking of solar farm maintenance in bright sunlight'
    };
    const rawVideoPrompt = window.v161BuildIdeaStockPrompt(sample, 'Video / Stock Footage');
    
    // Simulate copyText
    let copiedOutput = '';
    const origClipboard = navigator.clipboard;
    navigator.clipboard = {
      writeText: async (t) => { copiedOutput = t; }
    };
    window.copyText(rawVideoPrompt);
    
    return {
      rawHasIpSection: rawVideoPrompt.includes('### 11. COMMERCIAL IP AND BRAND SAFETY'),
      copiedHasIpSection: copiedOutput.includes('### 11. COMMERCIAL IP AND BRAND SAFETY'),
      copiedHasExecution: copiedOutput.includes('FINAL EXECUTION DIRECTIVE')
    };
  })()`);
  console.log('Copy Sanitization Results:', copySanitization);

  ws.close();
  chrome.kill('SIGKILL');
}

testV170().catch(err => {
  console.error(err);
  try { chrome.kill('SIGKILL'); } catch(_) {}
});
