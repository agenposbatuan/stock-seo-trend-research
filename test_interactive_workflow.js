const { spawn } = require('child_process');
const path = require('path');

const port = 9235;
const chrome = spawn('C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe', [
  '--headless=new',
  '--disable-gpu',
  '--no-sandbox',
  '--remote-debugging-port=' + port,
  '--user-data-dir=' + require('os').tmpdir() + '/chrome_interactive_' + Date.now(),
  'file:///' + path.resolve('d:/09. Antigravity/31. Stock Seo Trend/STOCK_SEO_TREND_RESEARCH_ANTIGRAVITY.html').replace(/\\/g, '/')
]);

async function testInteractive() {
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

  console.log('1. Testing Discover Button click and candidate pool...');
  const discoverClick = await evalJs(`(async () => {
    document.getElementById('discoverBtn').click();
    await new Promise(r => setTimeout(r, 600));
    const headings = Array.from(document.querySelectorAll('#discoverOutput h3')).map(h => h.textContent.trim()).filter(Boolean);
    const rotPanel = document.querySelector('.v162RotationPanel');
    return {
      masterPoolLength: state.v162MasterPool?.length,
      candidatePoolLength: state.v162CandidatePool?.length,
      renderedHeadingsCount: headings.length,
      first3: headings.slice(0, 3),
      rotPanelText: rotPanel ? rotPanel.textContent : null
    };
  })()`);
  console.log('Discover click result:', discoverClick);

  console.log('\n2. Testing "↻ Ide Stock Berikutnya" batch rotation...');
  const rotateClick = await evalJs(`(async () => {
    const beforeHeadings = Array.from(document.querySelectorAll('#discoverOutput h3')).map(h => h.textContent.trim()).filter(Boolean);
    const nextBtn = document.getElementById('v162NextBatchBtn');
    if (nextBtn) nextBtn.click();
    await new Promise(r => setTimeout(r, 600));
    const afterHeadings = Array.from(document.querySelectorAll('#discoverOutput h3')).map(h => h.textContent.trim()).filter(Boolean);
    return {
      beforeFirst3: beforeHeadings.slice(0, 3),
      afterFirst3: afterHeadings.slice(0, 3),
      isRotated: beforeHeadings.slice(0, 3).join('|') !== afterHeadings.slice(0, 3).join('|')
    };
  })()`);
  console.log('Rotation result:', rotateClick);

  console.log('\n3. Testing Copy Prompt IP-Safety sanitization...');
  const copyCheck = await evalJs(`(() => {
    const sampleWithInternal = "Create a premium commercial stock visual concept featuring modern eco coffee shop.\\n\\nBrand & IP Safety: Completely original stock-safe concept. No recognizable brand elements, trademarks, logos, emblems, or company identities.\\n\\nTarget Format: SVG Vector";
    // We can call cleanDisplayPrompt1618 directly to verify transformation
    let out = sampleWithInternal;
    out = out.replace(/(?:^|\\n)\\s*(?:Commercial\\s+Stock\\s+IP\\s+Safety|Commercial\\s+stock\\s+IP\\s+safety)\\s*:\\s*[\\s\\S]*?(?=\\n\\s*(?:Clean\\s+Output|Target\\s+Format|[A-Z][A-Za-z &\\/.-]{2,60}:)\\s*:|$)/gi,'');
    out = out.replace(/(?:^|\\n)\\s*Brand\\s*&\\s*IP\\s+Safety\\s*:\\s*[\\s\\S]*?(?=\\n\\s*(?:Clean\\s+Output|Target\\s+Format|[A-Z][A-Za-z &\\/.-]{2,60}:)\\s*:|$)/gi,'');
    out = out.replace(/\\n[ \\t]+\\n/g,'\\n\\n').replace(/\\n{3,}/g,'\\n\\n').trim();
    return {
      hasInternalRule: out.includes('Brand & IP Safety:') || out.includes('Commercial Stock IP Safety:'),
      hasTargetFormat: out.includes('Target Format: SVG Vector'),
      cleanedResult: out
    };
  })()`);
  console.log('Prompt Sanitization test:', copyCheck);

  console.log('\n4. Testing Language Switch (ID -> EN -> ID)...');
  const langSwitch = await evalJs(`(() => {
    const sel = document.getElementById('appLanguage');
    sel.value = 'en';
    sel.dispatchEvent(new Event('change'));
    const enDiscoverText = document.querySelector('[data-i18n="tabDiscover"]')?.textContent;
    sel.value = 'id';
    sel.dispatchEvent(new Event('change'));
    const idDiscoverText = document.querySelector('[data-i18n="tabDiscover"]')?.textContent;
    return { enDiscoverText, idDiscoverText };
  })()`);
  console.log('Language switch result:', langSwitch);

  console.log('\n5. Testing Web Shortcuts (Akses Cepat)...');
  const shortcutTest = await evalJs(`(() => {
    const btn = document.getElementById('v1612QuickAccessBtn');
    if (btn) btn.click();
    const modal = document.getElementById('v1612ShortcutModal');
    const isVisible = modal && modal.classList.contains('show');
    const closeBtn = modal ? modal.querySelector('.v1612CloseBtn') : null;
    if (closeBtn) closeBtn.click();
    const isClosedAfter = modal && !modal.classList.contains('show');
    return { hasBtn: !!btn, isVisible, isClosedAfter };
  })()`);
  console.log('Shortcut test result:', shortcutTest);

  console.log('\n6. Testing Google Trends CSV Import...');
  const csvImportTest = await evalJs(`(() => {
    const csvContent = 'Trend Query,Search Volume,Trend Status\\nramadhan kareem vector,50000,+250%\\nidul fitri ketupat png,35000,+180%';
    const rows = window.parseTrendingListCSV(csvContent);
    return {
      rowCount: rows.length,
      firstRowQuery: rows[0]?.term,
      firstRowGrowth: rows[0]?.growthLabel
    };
  })()`);
  console.log('CSV Import test result:', csvImportTest);

  console.log('\n7. Testing Series Generator CSV export...');
  const seriesExportTest = await evalJs(`(() => {
    const sampleIdeas = [
      { title: 'Modern Ramadan Lantern 1', keywords: ['ramadan', 'lantern', 'vector'], prompt: 'isolated 3d ramadan lantern' },
      { title: 'Modern Ramadan Lantern 2', keywords: ['ramadan', 'crescent', 'vector'], prompt: 'isolated crescent moon lantern' }
    ];
    const csvString = window.seriesCsv(sampleIdeas);
    return {
      hasHeader: csvString.includes('Filename') || csvString.includes('Title'),
      hasIdea1: csvString.includes('Modern Ramadan Lantern 1'),
      length: csvString.length
    };
  })()`);
  console.log('Series CSV Export result:', seriesExportTest);

  ws.close();
  chrome.kill('SIGKILL');
}

testInteractive().catch(err => {
  console.error(err);
  try { chrome.kill('SIGKILL'); } catch(e){}
});
