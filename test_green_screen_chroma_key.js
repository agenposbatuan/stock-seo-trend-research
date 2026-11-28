const { spawn } = require('child_process');
const path = require('path');

const chromePath = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
const htmlFilePath = 'STOCK_SEO_TREND_RESEARCH_V1.7.0.html';
const fullPath = 'file:///' + path.resolve(htmlFilePath).replace(/\\/g, '/');

async function runTests() {
  console.log('Testing Green Screen & Chroma Key separation on:', fullPath);

  const chrome = spawn(chromePath, [
    '--headless=new',
    '--disable-gpu',
    '--no-sandbox',
    '--remote-debugging-port=9234',
    '--user-data-dir=' + require('os').tmpdir() + '/chrome_gs_ck_' + Date.now(),
    fullPath
  ]);

  try {
    let wsUrl = null;
    for (let i = 0; i < 30; i++) {
      await new Promise(r => setTimeout(r, 200));
      try {
        const res = await fetch('http://127.0.0.1:9234/json');
        const list = await res.json();
        if (list && list[0]?.webSocketDebuggerUrl) {
          wsUrl = list[0].webSocketDebuggerUrl;
          break;
        }
      } catch (e) {}
    }
    if (!wsUrl) throw new Error('Cannot connect to Chrome on port 9234');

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

    // Wait until document ready
    await evalJs(`new Promise(resolve => {
      const start = Date.now();
      const check = () => {
        document.querySelector('.tab[data-view="view-discover"]')?.click();
        if (window.v170PromptBuilder && document.getElementById('discoverAsset') && document.getElementById('discoverTargetFormat')) {
          setTimeout(() => resolve(true), 300);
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
        name: 'Dropdown contains both Green Screen and Chroma Key as independent options',
        fn: `(() => {
          const selAsset = document.getElementById('discoverAsset');
          selAsset.value = 'Motion Graphics / Animation';
          selAsset.dispatchEvent(new Event('change'));
          const fmtEl = document.getElementById('discoverTargetFormat');
          const opts = [...fmtEl.options].map(o => o.value);
          const hasGS = opts.includes('Green Screen');
          const hasCK = opts.includes('Chroma Key');
          const hasOld = opts.includes('Green Screen / Chroma Key');
          const gsIdx = opts.indexOf('Green Screen');
          const ckIdx = opts.indexOf('Chroma Key');
          return { pass: hasGS && hasCK && !hasOld && ckIdx === gsIdx + 1, opts, gsIdx, ckIdx };
        })()`
      },
      {
        name: 'Urutan Dropdown Format Target sesuai spesifikasi',
        fn: `(() => {
          const selAsset = document.getElementById('discoverAsset');
          selAsset.value = 'Motion Graphics / Animation';
          selAsset.dispatchEvent(new Event('change'));
          const opts = [...document.getElementById('discoverTargetFormat').options].map(o => o.value);
          const expected = ['Auto','Semua Format','AI','EPS','Green Screen','Chroma Key','JPEG / JPG','MOV','MP4','PNG','SVG','WEBP'];
          const match = JSON.stringify(opts) === JSON.stringify(expected);
          return { pass: match, opts, expected };
        })()`
      },
      {
        name: 'Green Screen Prompt Generation follows Section 3.A definition strictly',
        fn: `(() => {
          const sel = document.getElementById('discoverTargetFormat');
          sel.value = 'Green Screen';
          sel.dispatchEvent(new Event('change'));
          const p = window.v170PromptBuilder({ idea: 'Business Presenter Character Loop' }, 'Commercial Stock Footage');
          const has00FF00 = p.includes('#00FF00');
          const hasSolidGreen = p.toLowerCase().includes('solid green screen');
          const hasAvoidGreen = p.toLowerCase().includes('avoidance of green') || p.toLowerCase().includes('avoid green');
          const hasSubjectSeparation = p.toLowerCase().includes('subject separation') || p.toLowerCase().includes('subject isolation');
          const hasConventional = p.toLowerCase().includes('conventional') || p.toLowerCase().includes('post-production green screen keying');
          return {
            pass: has00FF00 && hasSolidGreen && hasAvoidGreen && hasSubjectSeparation && hasConventional,
            details: { has00FF00, hasSolidGreen, hasAvoidGreen, hasSubjectSeparation, hasConventional }
          };
        })()`
      },
      {
        name: 'Chroma Key Prompt Generation follows Section 3.B definition strictly',
        fn: `(() => {
          const sel = document.getElementById('discoverTargetFormat');
          sel.value = 'Chroma Key';
          sel.dispatchEvent(new Event('change'));
          const p = window.v170PromptBuilder({ idea: 'Futuristic HUD Interface Element' }, 'Commercial Stock Footage');
          const hasContrastKey = p.toLowerCase().includes('high-contrast key') || p.toLowerCase().includes('contrast against the subject');
          const hasColors = p.includes('Chroma Green') || p.includes('Chroma Blue') || p.includes('Custom');
          const hasSpill = p.toLowerCase().includes('spill') || p.toLowerCase().includes('color contamination');
          const hasCleanEdges = p.toLowerCase().includes('clean edge') || p.toLowerCase().includes('edge quality');
          const hasNoAlphaNote = p.toLowerCase().includes('alpha') && (p.toLowerCase().includes('not') || p.toLowerCase().includes('opaque'));
          return {
            pass: hasContrastKey && hasColors && hasSpill && hasCleanEdges && hasNoAlphaNote,
            details: { hasContrastKey, hasColors, hasSpill, hasCleanEdges, hasNoAlphaNote }
          };
        })()`
      },
      {
        name: 'Prompts for Green Screen and Chroma Key are distinct and not identical',
        fn: `(() => {
          const sel = document.getElementById('discoverTargetFormat');
          sel.value = 'Green Screen';
          sel.dispatchEvent(new Event('change'));
          const pGS = window.v170PromptBuilder({ idea: 'Abstract Liquid Motion Wave' }, 'Motion Graphics / Animation');

          sel.value = 'Chroma Key';
          sel.dispatchEvent(new Event('change'));
          const pCK = window.v170PromptBuilder({ idea: 'Abstract Liquid Motion Wave' }, 'Motion Graphics / Animation');

          const diff = pGS !== pCK;
          return { pass: diff, pGSLen: pGS.length, pCKLen: pCK.length };
        })()`
      },
      {
        name: 'PROFIL ASET dynamically reflects Green Screen and Chroma Key',
        fn: `(() => {
          const sel = document.getElementById('discoverTargetFormat');
          sel.value = 'Green Screen';
          sel.dispatchEvent(new Event('change'));
          window.updateSvgModeHint();
          const hintGS = document.getElementById('svgModeHintText')?.textContent || '';

          sel.value = 'Chroma Key';
          sel.dispatchEvent(new Event('change'));
          window.updateSvgModeHint();
          const hintCK = document.getElementById('svgModeHintText')?.textContent || '';

          const passGS = hintGS.includes('Green Screen');
          const passCK = hintCK.includes('Chroma Key');
          return { pass: passGS && passCK, hintGS, hintCK };
        })()`
      },
      {
        name: 'Backward compatibility: Legacy Green Screen / Chroma Key string maps gracefully',
        fn: `(() => {
          const legacyCanon = window.v170PromptBuilder.resolveFormatTarget('Green Screen / Chroma Key', 'Commercial Stock Footage');
          const pass = legacyCanon.key === 'Green Screen' || legacyCanon.key === 'Chroma Key';
          return { pass, key: legacyCanon.key, displayName: legacyCanon.displayName };
        })()`
      },
      {
        name: 'Kolom Pasar di Penemuan Niche Trending bernilai default Global',
        fn: `(() => {
          const el = document.getElementById('discoverMarket');
          const opts = [...el.options].map(o => o.value);
          const isGlobal = el.value === 'global';
          const hasAllOptions = opts.includes('global') && opts.includes('ID') && opts.includes('US') && opts.includes('EU') && opts.includes('ASIA');
          return { pass: isGlobal && hasAllOptions, value: el.value, options: opts };
        })()`
      }
    ];

    console.log('========================================');
    let allPass = true;
    for (const t of tests) {
      const res = await evalJs(t.fn);
      const mark = res.pass ? '[PASS]' : '[FAIL]';
      if (!res.pass) allPass = false;
      console.log(mark, t.name, res);
    }
    console.log('========================================');
    console.log('All Green Screen & Chroma Key tests passed:', allPass);

    ws.close();
    chrome.kill();
    process.exit(allPass ? 0 : 1);
  } catch (err) {
    console.error('Test error:', err);
    chrome.kill();
    process.exit(1);
  }
}

runTests();
