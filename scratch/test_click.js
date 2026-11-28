const { spawn } = require('child_process');
const path = require('path');

const chromePath = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
const htmlFilePath = 'STOCK_SEO_TREND_RESEARCH_V1.7.0.html';
const fullPath = 'file:///' + path.resolve(htmlFilePath).replace(/\\/g, '/');

async function checkClick() {
  const chrome = spawn(chromePath, [
    '--headless=new',
    '--disable-gpu',
    '--no-sandbox',
    '--remote-debugging-port=9295',
    '--user-data-dir=' + require('os').tmpdir() + '/chrome_clk_' + Date.now(),
    fullPath
  ]);

  try {
    let wsUrl = null;
    for (let i = 0; i < 30; i++) {
      await new Promise(r => setTimeout(r, 200));
      try {
        const res = await fetch('http://127.0.0.1:9295/json');
        const list = await res.json();
        if (list && list[0]?.webSocketDebuggerUrl) {
          wsUrl = list[0].webSocketDebuggerUrl;
          break;
        }
      } catch (e) {}
    }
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
      const res = await send('Runtime.evaluate', { expression: expr, returnByValue: true, awaitPromise: true });
      return res.result?.result?.value;
    };

    await evalJs(`new Promise(r => setTimeout(r, 500))`);

    const result = await evalJs(`(() => {
      const ideas = [{ idea: 'Idea 1', title: 'Title 1', keywords: ['a', 'b'] }];
      const html = window.renderIdeasTable(ideas, 65, 55, 'Vector Illustration');
      const div = document.createElement('div');
      div.innerHTML = html;
      document.body.appendChild(div);
      const b = div.querySelector('button');
      return {
        onclick: b.getAttribute('onclick'),
        textContent: b.textContent,
        innerHTML: b.innerHTML
      };
    })()`);

    console.log('Button details:', result);

    ws.close();
    chrome.kill('SIGKILL');
  } catch (e) {
    console.error(e);
  }
}
checkClick();
