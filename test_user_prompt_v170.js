const { spawn } = require('child_process');
const path = require('path');

const chromePath = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
const htmlFilePath = 'STOCK_SEO_TREND_RESEARCH_V1.7.0.html';
const fullPath = 'file:///' + path.resolve(htmlFilePath).replace(/\\/g, '/');

async function runPromptTests() {
  console.log('Testing User-Requested Prompt Format on:', fullPath);

  const chrome = spawn(chromePath, [
    '--headless=new',
    '--disable-gpu',
    '--no-sandbox',
    '--remote-debugging-port=9288',
    '--user-data-dir=' + require('os').tmpdir() + '/chrome_prm_' + Date.now(),
    fullPath
  ]);

  try {
    let wsUrl = null;
    for (let i = 0; i < 30; i++) {
      await new Promise(r => setTimeout(r, 200));
      try {
        const res = await fetch('http://127.0.0.1:9288/json');
        const list = await res.json();
        if (list && list[0]?.webSocketDebuggerUrl) {
          wsUrl = list[0].webSocketDebuggerUrl;
          break;
        }
      } catch (e) {}
    }
    if (!wsUrl) throw new Error('Cannot connect to Chrome on port 9288');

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
        if (window.v170PromptBuilder && document.getElementById('seriesTargetFormat')) {
          setTimeout(() => resolve(true), 200);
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
        name: '1. Exact User-Requested Vector Social Media Engagement Icons Set Prompt',
        fn: `(() => {
          const item = {
            idea: 'Vector Social Media Engagement Icons Set',
            description: 'Cohesive collection of social media engagement icons for common digital interaction activities',
            keywords: ['Like', 'Comment', 'Share', 'Save', 'Reaction', 'Reply', 'Repost', 'Follow', 'Notification', 'Direct Message', 'Mention', 'Bookmark']
          };
          const p = window.v170PromptBuilder(item, 'Vector Illustration');
          const hasTitle = p.includes('Create a premium commercial vector icon collection titled "Vector Social Media Engagement Icons Set", designed for professional graphic designers, UI/UX designers, web developers, mobile application interfaces, and digital content creators.');
          const hasSec1 = p.includes('**CORE CONCEPT AND SEMANTIC ACCURACY**');
          const hasSec2 = p.includes('**ICON DESIGN AND VISUAL LANGUAGE**');
          const hasSec3 = p.includes('**COMPOSITION AND GRID ARRANGEMENT**');
          const hasSec4 = p.includes('**COMMERCIAL APPLICATION AND USABILITY**');
          const hasSec5 = p.includes('**TECHNICAL VECTOR REQUIREMENTS**');
          const hasSec6 = p.includes('**FINAL QUALITY STANDARD**');
          const hasGrid = p.includes('Arrange exactly 12 individual icons in a perfectly aligned 4-column by 3-row grid.');
          const hasIcons = p.includes('Like, Comment, Share, Save, Reaction, Reply, Repost, Follow, Notification, Direct Message, Mention, and Bookmark');
          
          return {
            pass: hasTitle && hasSec1 && hasSec2 && hasSec3 && hasSec4 && hasSec5 && hasSec6 && hasGrid && hasIcons,
            details: { hasTitle, hasSec1, hasSec2, hasSec3, hasSec4, hasSec5, hasSec6, hasGrid, hasIcons }
          };
        })()`
      },
      {
        name: '2. Dynamic Prompt Adaptation for Photo (Commercial Stock Photography)',
        fn: `(() => {
          const item = {
            idea: 'Professional Doctor Consulting Senior Patient',
            description: 'Medical consultation in modern healthcare clinic'
          };
          const p = window.v170PromptBuilder(item, 'Photo');
          const hasTitle = p.includes('titled "Professional Doctor Consulting Senior Patient"');
          const hasPhotoLang = p.includes('**PHOTOGRAPHIC DESIGN AND VISUAL LANGUAGE**');
          const hasFraming = p.includes('**COMPOSITION AND FRAMING**');
          const hasTechPhoto = p.includes('**TECHNICAL PHOTOGRAPHIC REQUIREMENTS**');
          return { pass: hasTitle && hasPhotoLang && hasFraming && hasTechPhoto, details: { hasTitle, hasPhotoLang, hasFraming, hasTechPhoto } };
        })()`
      },
      {
        name: '3. Dynamic Prompt Adaptation for Video with Duration (14 Detik)',
        fn: `(() => {
          const item = {
            idea: 'Barista Crafting Artisan Pour-Over Coffee',
            description: 'Close-up slow motion coffee brewing sequence',
            videoDurationChoice: '14 Detik'
          };
          const p = window.v170PromptBuilder(item, 'Video / Stock Footage');
          const hasTitle = p.includes('titled "Barista Crafting Artisan Pour-Over Coffee"');
          const hasMotionLang = p.includes('**MOTION AND CINEMATIC VISUAL LANGUAGE**');
          const hasTechFootage = p.includes('**TECHNICAL FOOTAGE REQUIREMENTS**');
          const hasDuration = p.includes('Target video duration: 14 seconds');
          const hasPacing = p.includes('animation timing and consistent motion pacing');
          return { pass: hasTitle && hasMotionLang && hasTechFootage && hasDuration && hasPacing, details: { hasTitle, hasMotionLang, hasTechFootage, hasDuration, hasPacing } };
        })()`
      },
      {
        name: '4. Green Screen & Chroma Key Technical Requirements Integration',
        fn: `(() => {
          const itemGS = { idea: 'Corporate Business Presenter Loop', targetFormat: 'Green Screen' };
          const pGS = window.v170PromptBuilder(itemGS, 'Video / Stock Footage');
          const hasGS = pGS.includes('#00FF00') && pGS.toLowerCase().includes('solid green screen');

          const itemCK = { idea: 'Corporate Business Presenter Loop', targetFormat: 'Chroma Key' };
          const pCK = window.v170PromptBuilder(itemCK, 'Video / Stock Footage');
          const hasCK = pCK.includes('Chroma Green') && pCK.toLowerCase().includes('high-contrast key');

          return { pass: hasGS && hasCK, hasGS, hasCK };
        })()`
      },
      {
        name: '5. Salin Prompt Clipboard Copy Integrity',
        fn: `(async () => {
          const item = {
            idea: 'Vector Social Media Engagement Icons Set',
            description: 'Cohesive collection of social media engagement icons'
          };
          const rawPrompt = window.v170PromptBuilder(item, 'Vector Illustration');
          let copied = '';
          window.alert = () => {};
          const orig = navigator.clipboard.writeText;
          navigator.clipboard.writeText = async (text) => { copied = text; };
          await window.copyText(rawPrompt);
          navigator.clipboard.writeText = orig;

          const exact = copied === rawPrompt;
          const hasHeader = copied.includes('**CORE CONCEPT AND SEMANTIC ACCURACY**');
          const hasFooter = copied.includes('**FINAL QUALITY STANDARD**');
          return { pass: exact && hasHeader && hasFooter, exact, hasHeader, hasFooter, copiedLen: copied.length };
        })()`
      }
    ];

    console.log('\n========================================');
    console.log('USER-REQUESTED PROMPT FORMAT VERIFICATION');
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
    console.log('All User Prompt Format Tests Passed:', allPass);
    console.log('========================================\n');

    ws.close();
    chrome.kill('SIGKILL');
    process.exit(allPass ? 0 : 1);
  } catch (err) {
    console.error('Fatal error in prompt tests:', err);
    try { chrome.kill('SIGKILL'); } catch (_) {}
    process.exit(1);
  }
}

runPromptTests();
