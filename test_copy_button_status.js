const { spawn } = require('child_process');
const path = require('path');

const chromePath = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
const htmlFilePath = 'STOCK_SEO_TREND_RESEARCH_V1.7.0.html';
const fullPath = 'file:///' + path.resolve(htmlFilePath).replace(/\\/g, '/');

async function runCopyStatusTests() {
  console.log('Testing Copy Prompt Status Indicator on:', fullPath);

  const chrome = spawn(chromePath, [
    '--headless=new',
    '--disable-gpu',
    '--no-sandbox',
    '--remote-debugging-port=9299',
    '--user-data-dir=' + require('os').tmpdir() + '/chrome_btn_' + Date.now(),
    fullPath
  ]);

  try {
    let wsUrl = null;
    for (let i = 0; i < 30; i++) {
      await new Promise(r => setTimeout(r, 200));
      try {
        const res = await fetch('http://127.0.0.1:9299/json');
        const list = await res.json();
        if (list && list[0]?.webSocketDebuggerUrl) {
          wsUrl = list[0].webSocketDebuggerUrl;
          break;
        }
      } catch (e) {}
    }
    if (!wsUrl) throw new Error('Cannot connect to Chrome on port 9299');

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
        if (window.v170PromptBuilder && typeof window.copyText === 'function') {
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
        name: '1. Initial State: Tombol Salin Prompt memuat ikon salin + SALIN PROMPT',
        fn: `(() => {
          // Render ideas table in DOM
          const sampleIdeas = [
            { keyword: 'Social Media Icons', idea: 'Vector Social Media Engagement Icons Set', description: 'Engagement icons for apps' }
          ];
          const html = window.renderIdeasTable(sampleIdeas, 80, 50, 'Vector Illustration');
          const div = document.createElement('div');
          div.id = 'testContainer';
          div.innerHTML = html;
          document.body.appendChild(div);

          // Find the copy prompt button
          const btn = [...div.querySelectorAll('button')].find(b => b.textContent.includes('SALIN PROMPT') || b.textContent.includes('Salin Prompt'));
          const pass = Boolean(btn && btn.textContent.includes('SALIN PROMPT') && btn.textContent.includes('📋'));
          return { pass, text: btn?.textContent, hasIcon: btn?.textContent.includes('📋') };
        })()`
      },
      {
        name: '2. Success Feedback: Berhasil disalin menampilkan ✓ BERHASIL DISALIN',
        fn: `(async () => {
          const btn = [...document.querySelectorAll('#testContainer button')].find(b => b.textContent.includes('SALIN PROMPT'));
          if (!btn) return { pass: false, error: 'Button not found' };

          // Mock navigator.clipboard.writeText to succeed
          let copiedText = '';
          navigator.clipboard.writeText = async (t) => { copiedText = t; };

          // Click button
          btn.click();
          await new Promise(r => setTimeout(r, 80));

          const textDuring = btn.textContent.trim();
          const hasCheck = textDuring.includes('✓') && textDuring.includes('BERHASIL DISALIN');
          const hasClass = btn.classList.contains('v170CopySuccess');

          return { pass: hasCheck && hasClass, textDuring, hasCheck, hasClass, copiedTextLen: copiedText.length };
        })()`
      },
      {
        name: '3. Revert State: Tombol kembali ke status awal setelah timeout beberapa detik',
        fn: `(async () => {
          const btn = [...document.querySelectorAll('#testContainer button')].find(b => b.classList.contains('v170CopySuccess') || b.textContent.includes('BERHASIL DISALIN'));
          if (!btn) return { pass: false, error: 'Button not in success state' };

          // Wait for revert timeout (2.5s + 200ms)
          await new Promise(r => setTimeout(r, 2700));

          const textAfter = btn.textContent.trim();
          const isReverted = textAfter.includes('📋') && textAfter.includes('SALIN PROMPT');
          const classRemoved = !btn.classList.contains('v170CopySuccess');

          return { pass: isReverted && classRemoved, textAfter, isReverted, classRemoved };
        })()`
      },
      {
        name: '4. Failure Feedback: Jika proses penyalinan gagal, tampilkan indikator kegagalan dan JANGAN ubah menjadi berhasil',
        fn: `(async () => {
          const btn = [...document.querySelectorAll('#testContainer button')].find(b => b.textContent.includes('SALIN PROMPT'));
          if (!btn) return { pass: false, error: 'Button not found' };

          // Mock navigator.clipboard.writeText to throw failure
          navigator.clipboard.writeText = async () => { throw new Error('Permission denied'); };

          // Click button
          btn.click();
          await new Promise(r => setTimeout(r, 80));

          const textDuring = btn.textContent.trim();
          const hasWarning = textDuring.includes('⚠️') && textDuring.includes('GAGAL MENYALIN');
          const noSuccess = !textDuring.includes('BERHASIL DISALIN');
          const hasFailClass = btn.classList.contains('v170CopyFail');

          // Wait for revert
          await new Promise(r => setTimeout(r, 2700));
          const textAfter = btn.textContent.trim();
          const isReverted = textAfter.includes('SALIN PROMPT');

          return { pass: hasWarning && noSuccess && hasFailClass && isReverted, textDuring, hasWarning, noSuccess, hasFailClass, isReverted };
        })()`
      },
      {
        name: '5. Konten prompt yang disalin tetap utuh tanpa perubahan',
        fn: `(async () => {
          const btn = [...document.querySelectorAll('#testContainer button')].find(b => b.textContent.includes('SALIN PROMPT'));
          let copied = '';
          navigator.clipboard.writeText = async (t) => { copied = t; };

          btn.click();
          await new Promise(r => setTimeout(r, 80));

          const hasHeader = copied.includes('**CORE CONCEPT AND SEMANTIC ACCURACY**');
          const hasFooter = copied.includes('**FINAL QUALITY STANDARD**');
          const hasGrid = copied.includes('4-column by 3-row grid');

          return { pass: hasHeader && hasFooter && hasGrid, hasHeader, hasFooter, hasGrid, len: copied.length };
        })()`
      }
    ];

    console.log('\n========================================');
    console.log('COPY PROMPT BUTTON STATUS INDICATOR TESTS');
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
    console.log('All Copy Prompt Status Tests Passed:', allPass);
    console.log('========================================\n');

    ws.close();
    chrome.kill('SIGKILL');
    process.exit(allPass ? 0 : 1);
  } catch (err) {
    console.error('Fatal error in copy status tests:', err);
    try { chrome.kill('SIGKILL'); } catch (_) {}
    process.exit(1);
  }
}

runCopyStatusTests();
