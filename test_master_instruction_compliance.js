const { spawn } = require('child_process');
const path = require('path');

const chromePath = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
const htmlFilePath = 'STOCK_SEO_TREND_RESEARCH_V1.7.0.html';
const fullPath = 'file:///' + path.resolve(htmlFilePath).replace(/\\/g, '/');

async function runMasterInstructionTests() {
  console.log('Testing MASTER INSTRUCTION Dynamic Stock Prompt Generator on:', fullPath);

  const chrome = spawn(chromePath, [
    '--headless=new',
    '--disable-gpu',
    '--no-sandbox',
    '--remote-debugging-port=9292',
    '--user-data-dir=' + require('os').tmpdir() + '/chrome_mst_' + Date.now(),
    fullPath
  ]);

  try {
    let wsUrl = null;
    for (let i = 0; i < 30; i++) {
      await new Promise(r => setTimeout(r, 200));
      try {
        const res = await fetch('http://127.0.0.1:9292/json');
        const list = await res.json();
        if (list && list[0]?.webSocketDebuggerUrl) {
          wsUrl = list[0].webSocketDebuggerUrl;
          break;
        }
      } catch (e) {}
    }
    if (!wsUrl) throw new Error('Cannot connect to Chrome on port 9292');

    const ws = new WebSocket(wsUrl);
    await new Promise(r => ws.onopen = r);

    let id = 1;
    const callbacks = new Map();
    ws.onmessage = (event) => {
      const msg = JSON.parse(event.data);
      if (msg.id && callbacks.has(msg.id)) {
        callbacks.get(msg.id)(msg);
        callbacks.delete(msg.id);
      }
    };

    const send = (method, params = {}) => new Promise(r => {
      const msgId = id++;
      callbacks.set(msgId, r);
      ws.send(JSON.stringify({ id: msgId, method, params }));
    });

    await send('Runtime.enable');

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

    await evalJs(`new Promise(resolve => {
      const start = Date.now();
      const check = () => {
        if (typeof window.v170PromptBuilder === 'function' && document.getElementById('seriesTargetFormat')) {
          setTimeout(() => resolve(true), 250);
        } else if (Date.now() - start > 15000) {
          resolve(false);
        } else {
          setTimeout(check, 100);
        }
      };
      check();
    })`);

    const tests = [
      {
        name: '1. Semantic Domain Adaptation (Healthcare vs Finance vs Tech)',
        fn: `(() => {
          const itemHealth = { idea: 'Pediatric Doctor Checking Child Patient', description: 'Pediatrician examining a young patient in friendly clinic', keywords: ['doctor', 'pediatrician', 'child', 'clinic', 'stethoscope'] };
          const pHealth = window.v170PromptBuilder(itemHealth, 'Photo');
          const isHealth = pHealth.includes('healthcare provider portals') || pHealth.includes('telemedicine');

          const itemFin = { idea: 'Fintech Mobile Payment Transaction', description: 'Cryptocurrency and contactless NFC card payment at modern checkout counter', keywords: ['fintech', 'nfc', 'payment', 'mobile', 'pos'] };
          const pFin = window.v170PromptBuilder(itemFin, 'Vector Illustration');
          const isFin = pFin.includes('fintech mobile applications') || pFin.includes('investment banking');

          const itemTech = { idea: 'Cloud Server Cybersecurity Infrastructure', description: 'Cyber defense network shield safeguarding datacenter cloud architecture', keywords: ['cybersecurity', 'cloud', 'server', 'network', 'firewall'] };
          const pTech = window.v170PromptBuilder(itemTech, 'Vector Illustration');
          const isTech = pTech.includes('SaaS landing pages') || pTech.includes('cybersecurity platforms');

          return { pass: isHealth && isFin && isTech, isHealth, isFin, isTech };
        })()`
      },
      {
        name: '2. Asset Category Adaptation (Infographic vs Pattern vs 3D vs Isolated)',
        fn: `(() => {
          const itemInfo = { idea: 'Executive Revenue Analytics Infographic Dashboard', targetFormat: 'SVG' };
          const pInfo = window.v170PromptBuilder(itemInfo, 'Infographic / UI Elements');
          const hasInfoLang = pInfo.includes('**INFOGRAPHIC DESIGN AND INFORMATION ARCHITECTURE**');
          const hasInfoComp = pInfo.includes('**COMPOSITION AND MODULAR DASHBOARD HIERARCHY**');

          const itemPat = { idea: 'Tropical Palm Leaves Seamless Pattern', targetFormat: 'EPS' };
          const pPat = window.v170PromptBuilder(itemPat, 'Pattern / Background');
          const hasPatLang = pPat.includes('**PATTERN DESIGN AND SURFACE AESTHETIC**');
          const hasPatComp = pPat.includes('**COMPOSITION AND SEAMLESS TILE CONTINUITY**');

          const item3D = { idea: 'Cryptocurrency Gold Bitcoin 3D Coin Render', targetFormat: 'PNG' };
          const p3D = window.v170PromptBuilder(item3D, '3D Render / Isolated 3D');
          const has3DLang = p3D.includes('**3D VOLUMETRIC DESIGN AND MATERIAL LANGUAGE**');
          const has3DComp = p3D.includes('**COMPOSITION, PERSPECTIVE, AND 3D SPATIAL STAGING**');

          const itemIso = { idea: 'Artisan Espresso Coffee Cup Isolated', targetFormat: 'PNG' };
          const pIso = window.v170PromptBuilder(itemIso, 'Sticker / Clipart');
          const hasIsoLang = pIso.includes('**ISOLATED ASSET DESIGN AND SILHOUETTE LANGUAGE**');
          const hasIsoComp = pIso.includes('**COMPOSITION AND ISOLATED FRAMING**');

          return {
            pass: hasInfoLang && hasInfoComp && hasPatLang && hasPatComp && has3DLang && has3DComp && hasIsoLang && hasIsoComp,
            details: { hasInfoLang, hasPatLang, has3DLang, hasIsoLang }
          };
        })()`
      },
      {
        name: '3. Technical Production Matching (SVG vs EPS vs MOV vs MP4 with duration)',
        fn: `(() => {
          const itemSVG = { idea: 'Clean Minimalist Web Icons', targetFormat: 'SVG' };
          const pSVG = window.v170PromptBuilder(itemSVG, 'Icon / Icon Set');
          const hasSVG = pSVG.includes('Scalable Vector Graphics (SVG)') && pSVG.includes('viewBox');

          const itemEPS = { idea: 'Clean Minimalist Web Icons', targetFormat: 'EPS' };
          const pEPS = window.v170PromptBuilder(itemEPS, 'Icon / Icon Set');
          const hasEPS = pEPS.includes('EPS-10') && pEPS.includes('CMYK/RGB');

          const itemVid = { idea: 'Drone Aerial Sunrise Over Mountain Valley', targetFormat: 'MP4', videoDurationChoice: '12 Detik' };
          const pVid = window.v170PromptBuilder(itemVid, 'Video / Stock Footage');
          const hasDuration = pVid.includes('Target video duration: 12 seconds');
          const hasFootageReq = pVid.includes('**TECHNICAL FOOTAGE REQUIREMENTS**');

          return { pass: hasSVG && hasEPS && hasDuration && hasFootageReq, hasSVG, hasEPS, hasDuration, hasFootageReq };
        })()`
      },
      {
        name: '4. Non-Generic Prompts Distinction (Different concepts have completely distinct text)',
        fn: `(() => {
          const pA = window.v170PromptBuilder({ idea: 'Organic Farm Harvest Basket', description: 'Fresh vegetables in rustic basket' }, 'Photo');
          const pB = window.v170PromptBuilder({ idea: 'Autonomous Robot Assembly Line', description: 'Industrial robotic arms welding electric vehicle in smart factory' }, 'Video / Stock Footage');
          
          const areDistinct = pA !== pB && !pA.includes('welding electric vehicle') && !pB.includes('rustic basket');
          const diffHeaders = pA.includes('**PHOTOGRAPHIC DESIGN AND VISUAL LANGUAGE**') && pB.includes('**MOTION AND CINEMATIC VISUAL LANGUAGE**');
          return { pass: areDistinct && diffHeaders, areDistinct, diffHeaders };
        })()`
      }
    ];

    console.log('\n========================================');
    console.log('MASTER INSTRUCTION COMPLIANCE VERIFICATION');
    console.log('========================================');

    let allPass = true;
    for (const t of tests) {
      try {
        const res = await evalJs(t.fn);
        if (res && res.pass) {
          console.log(`[PASS] ${t.name}`);
        } else {
          allPass = false;
          console.log(`[FAIL] ${t.name} ->`, JSON.stringify(res));
        }
      } catch (err) {
        allPass = false;
        console.log(`[ERROR] ${t.name} ->`, err.message);
      }
    }

    console.log('========================================');
    console.log('All Master Instruction Tests Passed:', allPass);
    console.log('========================================\n');

    ws.close();
    chrome.kill('SIGKILL');
    process.exit(allPass ? 0 : 1);
  } catch (err) {
    console.error('Fatal error in Master Instruction tests:', err);
    try { chrome.kill('SIGKILL'); } catch (_) {}
    process.exit(1);
  }
}

runMasterInstructionTests();
