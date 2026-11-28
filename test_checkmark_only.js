const { spawn } = require('child_process');
const path = require('path');

const chromePath = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
const htmlFilePath = 'STOCK_SEO_TREND_RESEARCH_V1.7.0.html';
const fullPath = 'file:///' + path.resolve(htmlFilePath).replace(/\\/g, '/');

async function runCheckmarkTests() {
  console.log('Testing Checkmark-Only Permanent Status Indicator on:', fullPath);

  const chrome = spawn(chromePath, [
    '--headless=new',
    '--disable-gpu',
    '--no-sandbox',
    '--remote-debugging-port=9294',
    '--user-data-dir=' + require('os').tmpdir() + '/chrome_chk_' + Date.now(),
    fullPath
  ]);

  try {
    let wsUrl = null;
    for (let i = 0; i < 30; i++) {
      await new Promise(r => setTimeout(r, 200));
      try {
        const res = await fetch('http://127.0.0.1:9294/json');
        const list = await res.json();
        if (list && list[0]?.webSocketDebuggerUrl) {
          wsUrl = list[0].webSocketDebuggerUrl;
          break;
        }
      } catch (e) {}
    }
    if (!wsUrl) throw new Error('Cannot connect to Chrome on port 9294');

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
        if (typeof window.v170PromptBuilder === 'function' && document.getElementById('seriesBtn')) {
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
        name: '1. Initial State contains copy icon and SALIN PROMPT',
        fn: `(() => {
          // Render ideas table
          const ideas = [{ idea: 'Idea 1', title: 'Title 1', keywords: ['a', 'b'] }, { idea: 'Idea 2', title: 'Title 2', keywords: ['c', 'd'] }];
          const html = window.renderIdeasTable(ideas, 65, 55, 'Vector Illustration');
          const div = document.createElement('div');
          div.id = 'test-table-container';
          div.innerHTML = html;
          document.body.appendChild(div);
          if (typeof window.decorateCopyPromptButtons === 'function') window.decorateCopyPromptButtons(div);

          const btns = div.querySelectorAll('button');
          const promptBtns = [...btns].filter(b => b.textContent.includes('PROMPT'));
          const b1 = promptBtns[0];
          const hasCopyIcon = b1.innerHTML.includes('📋');
          const hasNoCheck = !b1.innerHTML.includes('✓');
          const hasNoExtraText = !b1.textContent.includes('BERHASIL');

          return { pass: hasCopyIcon && hasNoCheck && hasNoExtraText, hasCopyIcon, hasNoCheck, hasNoExtraText };
        })()`
      },
      {
        name: '2. After copy: checkmark icon ✓ replaces copy icon without extra text & persists permanently',
        fn: `(async () => {
          const div = document.getElementById('test-table-container');
          const promptBtns = [...div.querySelectorAll('button')].filter(b => b.textContent.includes('PROMPT'));
          const b1 = promptBtns[0];
          const b2 = promptBtns[1];

          // Mock clipboard in headless environment
          navigator.clipboard.writeText = async () => true;

          // Click button 1
          b1.click();
          await new Promise(r => setTimeout(r, 100));

          const b1HasCheck = b1.innerHTML.includes('✓');
          const b1NoCopy = !b1.innerHTML.includes('📋');
          const b1NoBerhasil = !b1.textContent.includes('BERHASIL');
          const b1IsCopied = b1.dataset.v170Copied === '1' || b1.classList.contains('v170CopiedBtn');

          // Check that button 2 is independent and untouched
          const b2HasCopy = b2.innerHTML.includes('📋');
          const b2NoCheck = !b2.innerHTML.includes('✓');

          // Wait 3.5 seconds to verify permanence (no auto-revert)
          await new Promise(r => setTimeout(r, 3500));

          const b1StillHasCheck = b1.innerHTML.includes('✓');
          const b1StillNoCopy = !b1.innerHTML.includes('📋');

          return {
            pass: b1HasCheck && b1NoCopy && b1NoBerhasil && b1IsCopied && b2HasCopy && b2NoCheck && b1StillHasCheck && b1StillNoCopy,
            details: { b1HasCheck, b1NoBerhasil, b1IsCopied, b2HasCopy, b1StillHasCheck }
          };
        })()`
      }
    ];

    console.log('\n========================================');
    console.log('CHECKMARK-ONLY STATUS INDICATOR VERIFICATION');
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
    console.log('All Checkmark Tests Passed:', allPass);
    console.log('========================================\n');

    ws.close();
    chrome.kill('SIGKILL');
    process.exit(allPass ? 0 : 1);
  } catch (err) {
    console.error('Fatal error in Checkmark tests:', err);
    try { chrome.kill('SIGKILL'); } catch (_) {}
    process.exit(1);
  }
}

runCheckmarkTests();
