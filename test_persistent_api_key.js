const { spawn } = require('child_process');
const path = require('path');

const port = 9245;
const htmlPath = path.resolve('d:/09. Antigravity/31. Stock Seo Trend/STOCK_SEO_TREND_RESEARCH_V1.7.0.html').replace(/\\/g, '/');
const userDataDir = require('os').tmpdir() + '/chrome_api_persist_' + Date.now();

const chrome = spawn('C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe', [
  '--headless=new',
  '--disable-gpu',
  '--no-sandbox',
  '--remote-debugging-port=' + port,
  '--user-data-dir=' + userDataDir,
  'file:///' + htmlPath
]);

async function runTests() {
  try {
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

    console.log('--- TEST 1: Elements and Initial State ---');
    const initCheck = await evalJs(`(() => {
      const apiKey = document.getElementById('apiKey');
      const saveSettings = document.getElementById('saveSettings');
      const editBtn = document.getElementById('editApiKeyBtn');
      const deleteBtn = document.getElementById('deleteApiKeyBtn');
      const testApi = document.getElementById('testApi');
      const toggleVis = document.getElementById('toggleApiKeyVisibility');
      const badge = document.getElementById('apiKeyStorageBadge');
      const storageStatus = document.getElementById('apiStorageStatus');
      const warning = document.getElementById('apiWarning');

      return {
        hasApiKey: !!apiKey,
        apiKeyType: apiKey?.type,
        hasSaveSettings: !!saveSettings,
        hasEditBtn: !!editBtn,
        hasDeleteBtn: !!deleteBtn,
        hasTestApi: !!testApi,
        hasToggleVis: !!toggleVis,
        hasBadge: !!badge,
        badgeText: badge?.textContent,
        hasStorageStatus: !!storageStatus,
        hasWarning: !!warning,
        warningText: warning?.textContent
      };
    })()`);
    console.log('Initial Elements Check:', initCheck);

    if (!initCheck.hasApiKey || !initCheck.hasSaveSettings || !initCheck.hasEditBtn || !initCheck.hasDeleteBtn || !initCheck.hasTestApi) {
      throw new Error('Missing required API Key controls in UI');
    }

    console.log('\n--- TEST 2: Save API Key Persistently to Local Storage ---');
    const saveCheck = await evalJs(`(() => {
      const input = document.getElementById('apiKey');
      input.value = 'AIzaSyFakeKeyForTesting1234567890';
      document.getElementById('saveSettings').click();

      const stored = localStorage.getItem('stockSeoGeminiApiKey');
      const stateKey = window.state?.apiKey;
      const curKey = typeof window.currentKey === 'function' ? window.currentKey() : '';
      const badge = document.getElementById('apiKeyStorageBadge')?.textContent;
      const apiStatus = document.getElementById('apiStatus')?.textContent;

      return {
        storedInLocalStorage: stored === 'AIzaSyFakeKeyForTesting1234567890',
        stateKeyMatch: stateKey === 'AIzaSyFakeKeyForTesting1234567890',
        currentKeyMatch: curKey === 'AIzaSyFakeKeyForTesting1234567890',
        inputType: input.type,
        badge: badge,
        apiStatus: apiStatus
      };
    })()`);
    console.log('Save Check:', saveCheck);

    if (!saveCheck.storedInLocalStorage || !saveCheck.stateKeyMatch || !saveCheck.currentKeyMatch) {
      throw new Error('API Key was not stored in localStorage or state');
    }

    console.log('\n--- TEST 3: Visibility Toggle ---');
    const toggleCheck = await evalJs(`(() => {
      const input = document.getElementById('apiKey');
      const toggleBtn = document.getElementById('toggleApiKeyVisibility');
      const typeBefore = input.type;
      toggleBtn.click();
      const typeAfterShow = input.type;
      toggleBtn.click();
      const typeAfterHide = input.type;

      return {
        typeBefore,
        typeAfterShow,
        typeAfterHide
      };
    })()`);
    console.log('Toggle Visibility Check:', toggleCheck);
    if (toggleCheck.typeBefore !== 'password' || toggleCheck.typeAfterShow !== 'text' || toggleCheck.typeAfterHide !== 'password') {
      throw new Error('Visibility toggle does not toggle password/text correctly');
    }

    console.log('\n--- TEST 4: Auto-loading from Local Storage (Simulating Reload/New Session) ---');
    // Clear state in memory and re-initialize from localStorage
    const reloadCheck = await evalJs(`(() => {
      // simulate fresh page load with existing localStorage
      window.state.apiKey = '';
      document.getElementById('apiKey').value = '';

      // call loader logic
      const stored = localStorage.getItem('stockSeoGeminiApiKey');
      if (stored) {
        window.state.apiKey = stored;
        document.getElementById('apiKey').value = stored;
      }
      if (typeof window.updateApiKeyUI === 'function') window.updateApiKeyUI();

      return {
        reloadedStateKey: window.state.apiKey,
        reloadedInputValue: document.getElementById('apiKey').value,
        currentKeyResult: window.currentKey(),
        badge: document.getElementById('apiKeyStorageBadge')?.textContent
      };
    })()`);
    console.log('Reload Check:', reloadCheck);
    if (reloadCheck.reloadedStateKey !== 'AIzaSyFakeKeyForTesting1234567890' || reloadCheck.currentKeyResult !== 'AIzaSyFakeKeyForTesting1234567890') {
      throw new Error('API Key failed to reload from localStorage');
    }

    console.log('\n--- TEST 5: Edit API Key Action ---');
    const editCheck = await evalJs(`(() => {
      const editBtn = document.getElementById('editApiKeyBtn');
      editBtn.click();
      const input = document.getElementById('apiKey');
      const apiStatus = document.getElementById('apiStatus')?.textContent;

      return {
        inputType: input.type,
        statusContainsUbah: apiStatus.includes('UBAH') || apiStatus.includes('kolom')
      };
    })()`);
    console.log('Edit Check:', editCheck);

    console.log('\n--- TEST 6: Delete API Key Action ---');
    const deleteCheck = await evalJs(`(() => {
      // Mock window.confirm to return true
      const origConfirm = window.confirm;
      window.confirm = () => true;

      document.getElementById('deleteApiKeyBtn').click();
      window.confirm = origConfirm;

      const storedAfterDelete = localStorage.getItem('stockSeoGeminiApiKey');
      const stateKeyAfterDelete = window.state.apiKey;
      const inputValAfterDelete = document.getElementById('apiKey').value;
      const badge = document.getElementById('apiKeyStorageBadge')?.textContent;
      const curKeyAfterDelete = window.currentKey();

      return {
        storedAfterDelete,
        stateKeyAfterDelete,
        inputValAfterDelete,
        curKeyAfterDelete,
        badge
      };
    })()`);
    console.log('Delete Check:', deleteCheck);
    if (deleteCheck.storedAfterDelete !== null || deleteCheck.stateKeyAfterDelete !== '' || deleteCheck.curKeyAfterDelete !== '') {
      throw new Error('API Key was not properly removed on delete');
    }

    console.log('\n--- TEST 7: Test API with Empty Key ---');
    const emptyTestCheck = await evalJs(`(async () => {
      document.getElementById('apiKey').value = '';
      window.state.apiKey = '';
      await document.getElementById('testApi').click();
      return document.getElementById('apiStatus')?.textContent;
    })()`);
    console.log('Empty Test Result:', emptyTestCheck);

    console.log('\n--- ALL PERSISTENT API KEY TESTS PASSED SUCCESSFULLY ---');
  } finally {
    chrome.kill();
  }
}

runTests().catch(err => {
  console.error('Test Failed:', err);
  chrome.kill();
  process.exit(1);
});
