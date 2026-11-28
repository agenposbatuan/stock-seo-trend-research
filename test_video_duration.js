const { spawn } = require('child_process');
const path = require('path');

const chromePath = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
const htmlFilePath = 'STOCK_SEO_TREND_RESEARCH_V1.7.0.html';
const fullPath = 'file:///' + path.resolve(htmlFilePath).replace(/\\/g, '/');

async function runDurationTests() {
  console.log('Testing AI-Dynamic Video Duration Selector on:', fullPath);

  const chrome = spawn(chromePath, [
    '--headless=new',
    '--disable-gpu',
    '--no-sandbox',
    '--remote-debugging-port=9266',
    '--user-data-dir=' + require('os').tmpdir() + '/chrome_dur_' + Date.now(),
    fullPath
  ]);

  try {
    let wsUrl = null;
    for (let i = 0; i < 30; i++) {
      await new Promise(r => setTimeout(r, 200));
      try {
        const res = await fetch('http://127.0.0.1:9266/json');
        const list = await res.json();
        if (list && list[0]?.webSocketDebuggerUrl) {
          wsUrl = list[0].webSocketDebuggerUrl;
          break;
        }
      } catch (e) {}
    }
    if (!wsUrl) throw new Error('Cannot connect to Chrome on port 9266');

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
        document.querySelector('.tab[data-view="view-series"]')?.click();
        if (window.v170PromptBuilder && document.getElementById('seriesTargetFormat') && document.getElementById('seriesVideoDuration') && document.querySelector('#view-series .filterGrid')) {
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
        id: 0,
        name: 'Urutan field pada GENERATOR SERI STOCK: Tema -> Jenis Aset -> Subjenis -> Target Format -> Durasi Video -> Target Pasar -> Jumlah Ide',
        fn: `(() => {
          const grid = document.querySelector('#view-series .filterGrid');
          const children = [...grid.children];
          const hasTopic = children[0]?.querySelector('#seriesTopic');
          const hasAsset = children[1]?.querySelector('#seriesAssetType');
          const hasSubtype = children[2]?.querySelector('#seriesSubtype');
          const hasFormat = children[3]?.querySelector('#seriesTargetFormat');
          const hasDuration = children[4]?.querySelector('#seriesVideoDuration');
          const hasMarket = children[5]?.querySelector('#seriesMarket');
          const hasCount = children[6]?.querySelector('#seriesCount');
          return {
            pass: Boolean(hasTopic && hasAsset && hasSubtype && hasFormat && hasDuration && hasMarket && hasCount),
            order: children.map(c => c.querySelector('input,select')?.id)
          };
        })()`
      },
      {
        id: 1,
        name: '1. MOV: field durasi tampil',
        fn: `(() => {
          const selAsset = document.getElementById('seriesAssetType');
          const selFmt = document.getElementById('seriesTargetFormat');
          selAsset.value = 'Photo';
          selFmt.value = 'MOV';
          window.updateSeriesVideoDurationVisibility();
          const wrap = document.getElementById('seriesVideoDurationWrap');
          return { pass: wrap.style.display !== 'none', display: wrap.style.display };
        })()`
      },
      {
        id: 2,
        name: '2. MP4: field durasi tampil',
        fn: `(() => {
          const selAsset = document.getElementById('seriesAssetType');
          const selFmt = document.getElementById('seriesTargetFormat');
          selAsset.value = 'Vector Illustration';
          selFmt.value = 'MP4';
          window.updateSeriesVideoDurationVisibility();
          const wrap = document.getElementById('seriesVideoDurationWrap');
          return { pass: wrap.style.display !== 'none', display: wrap.style.display };
        })()`
      },
      {
        id: 3,
        name: '3. Green Screen / Chroma Key video: field tampil',
        fn: `(() => {
          const selAsset = document.getElementById('seriesAssetType');
          const selFmt = document.getElementById('seriesTargetFormat');
          selAsset.value = 'Video / Stock Footage';
          selFmt.value = 'Green Screen';
          window.updateSeriesVideoDurationVisibility();
          const wrapGS = document.getElementById('seriesVideoDurationWrap').style.display !== 'none';
          
          selFmt.value = 'Chroma Key';
          window.updateSeriesVideoDurationVisibility();
          const wrapCK = document.getElementById('seriesVideoDurationWrap').style.display !== 'none';

          return { pass: wrapGS && wrapCK, wrapGS, wrapCK };
        })()`
      },
      {
        id: 4,
        name: '4. Green Screen / Chroma Key image: field tersembunyi',
        fn: `(() => {
          const selAsset = document.getElementById('seriesAssetType');
          const selFmt = document.getElementById('seriesTargetFormat');
          selAsset.value = 'Photo';
          selFmt.value = 'Green Screen';
          window.updateSeriesVideoDurationVisibility();
          const wrapGS = document.getElementById('seriesVideoDurationWrap').style.display === 'none';
          
          selFmt.value = 'Chroma Key';
          window.updateSeriesVideoDurationVisibility();
          const wrapCK = document.getElementById('seriesVideoDurationWrap').style.display === 'none';

          return { pass: wrapGS && wrapCK, wrapGS, wrapCK };
        })()`
      },
      {
        id: 5,
        name: '5. JPEG / JPG: field tersembunyi',
        fn: `(() => {
          const selAsset = document.getElementById('seriesAssetType');
          const selFmt = document.getElementById('seriesTargetFormat');
          selAsset.value = 'Video / Stock Footage';
          selFmt.value = 'JPEG / JPG';
          window.updateSeriesVideoDurationVisibility();
          const wrap = document.getElementById('seriesVideoDurationWrap');
          return { pass: wrap.style.display === 'none', display: wrap.style.display };
        })()`
      },
      {
        id: 6,
        name: '6. PNG Transparan: field tersembunyi',
        fn: `(() => {
          const selAsset = document.getElementById('seriesAssetType');
          const selFmt = document.getElementById('seriesTargetFormat');
          selAsset.value = 'Video / Stock Footage';
          const opt = [...selFmt.options].find(o => o.value.includes('PNG'));
          if (opt) selFmt.value = opt.value; else selFmt.value = 'PNG';
          window.updateSeriesVideoDurationVisibility();
          const wrap = document.getElementById('seriesVideoDurationWrap');
          return { pass: wrap.style.display === 'none', display: wrap.style.display };
        })()`
      },
      {
        id: 7,
        name: '7. SVG: field tersembunyi',
        fn: `(() => {
          const selAsset = document.getElementById('seriesAssetType');
          const selFmt = document.getElementById('seriesTargetFormat');
          selAsset.value = 'Video / Stock Footage';
          selFmt.value = 'SVG';
          window.updateSeriesVideoDurationVisibility();
          const wrap = document.getElementById('seriesVideoDurationWrap');
          return { pass: wrap.style.display === 'none', display: wrap.style.display };
        })()`
      },
      {
        id: 8,
        name: '8. EPS: field tersembunyi',
        fn: `(() => {
          const selAsset = document.getElementById('seriesAssetType');
          const selFmt = document.getElementById('seriesTargetFormat');
          selAsset.value = 'Video / Stock Footage';
          selFmt.value = 'EPS';
          window.updateSeriesVideoDurationVisibility();
          const wrap = document.getElementById('seriesVideoDurationWrap');
          return { pass: wrap.style.display === 'none', display: wrap.style.display };
        })()`
      },
      {
        id: 9,
        name: '9. WEBP: field tersembunyi',
        fn: `(() => {
          const selAsset = document.getElementById('seriesAssetType');
          const selFmt = document.getElementById('seriesTargetFormat');
          selAsset.value = 'Video / Stock Footage';
          selFmt.value = 'WEBP';
          window.updateSeriesVideoDurationVisibility();
          const wrap = document.getElementById('seriesVideoDurationWrap');
          return { pass: wrap.style.display === 'none', display: wrap.style.display };
        })()`
      },
      {
        id: 10,
        name: '10. Otomatis: visibilitas mengikuti deteksi jenis output (video -> tampil, non-video -> tersembunyi)',
        fn: `(() => {
          const selAsset = document.getElementById('seriesAssetType');
          const selFmt = document.getElementById('seriesTargetFormat');
          selFmt.value = 'Auto';
          
          selAsset.value = 'Motion Graphics / Animation';
          window.updateSeriesVideoDurationVisibility();
          const showVideo = document.getElementById('seriesVideoDurationWrap').style.display !== 'none';
          
          selAsset.value = 'Vector Illustration';
          window.updateSeriesVideoDurationVisibility();
          const hideVector = document.getElementById('seriesVideoDurationWrap').style.display === 'none';

          selAsset.value = 'Photo';
          window.updateSeriesVideoDurationVisibility();
          const hidePhoto = document.getElementById('seriesVideoDurationWrap').style.display === 'none';

          return { pass: showVideo && hideVector && hidePhoto, showVideo, hideVector, hidePhoto };
        })()`
      },
      {
        id: 11,
        name: '11. Semua Format: visibilitas mengikuti output yang sedang diproses',
        fn: `(() => {
          const selAsset = document.getElementById('seriesAssetType');
          const selFmt = document.getElementById('seriesTargetFormat');
          selFmt.value = 'Semua Format';
          
          selAsset.value = 'Video / Stock Footage';
          window.updateSeriesVideoDurationVisibility();
          const showVideo = document.getElementById('seriesVideoDurationWrap').style.display !== 'none';
          
          selAsset.value = 'Vector Illustration';
          window.updateSeriesVideoDurationVisibility();
          const hideVector = document.getElementById('seriesVideoDurationWrap').style.display === 'none';

          return { pass: showVideo && hideVector, showVideo, hideVector };
        })()`
      },
      {
        id: 12,
        name: '12. AI: visibilitas mengikuti jenis output aktual',
        fn: `(() => {
          const selAsset = document.getElementById('seriesAssetType');
          const selFmt = document.getElementById('seriesTargetFormat');
          selFmt.value = 'AI';
          
          selAsset.value = 'Video / Stock Footage';
          window.updateSeriesVideoDurationVisibility();
          const showVideo = document.getElementById('seriesVideoDurationWrap').style.display !== 'none';
          
          selAsset.value = 'Photo';
          window.updateSeriesVideoDurationVisibility();
          const hidePhoto = document.getElementById('seriesVideoDurationWrap').style.display === 'none';

          return { pass: showVideo && hidePhoto, showVideo, hidePhoto };
        })()`
      },
      {
        id: 13,
        name: '13. Mode Otomatis: AI menentukan durasi antara 10–15 detik secara dinamis',
        fn: `(() => {
          const iconItem = { idea: 'Simple Icon Click Animation', description: 'Minimal button tap checkmark' };
          const droneItem = { idea: 'Cinematic Drone Landscape Aerial', description: 'Complex 3D fluid simulation over mountains' };
          const motionItem = { idea: 'Kinetic Typography Infographic Chart', description: 'Data visualization motion graphics' };
          
          const dur1 = window.resolveVideoDuration(iconItem, 'Otomatis (AI)', 'Motion Graphics / Animation', 'Animated Icon', 'MP4');
          const dur2 = window.resolveVideoDuration(droneItem, 'Otomatis (AI)', 'Video / Stock Footage', 'Aerial Drone', 'MP4');
          const dur3 = window.resolveVideoDuration(motionItem, 'Otomatis (AI)', 'Motion Graphics / Animation', 'Animated Infographic', 'MP4');

          const allInRange = [dur1, dur2, dur3].every(d => d >= 10 && d <= 15);
          const hasVariation = (dur1 !== dur2) || (dur2 !== dur3);

          return { pass: allInRange && hasVariation, dur1, dur2, dur3, allInRange, hasVariation };
        })()`
      },
      {
        id: 14,
        name: '14. Mode Manual: durasi sesuai pilihan pengguna (10, 11, 12, 13, 14, 15)',
        fn: `(() => {
          const item = { idea: 'Sample Video Action' };
          const choices = ['10 Detik', '11 Detik', '12 Detik', '13 Detik', '14 Detik', '15 Detik'];
          const results = choices.map(c => window.resolveVideoDuration(item, c, 'Video / Stock Footage', 'Auto', 'MP4'));
          const expected = [10, 11, 12, 13, 14, 15];
          const match = JSON.stringify(results) === JSON.stringify(expected);
          return { pass: match, results, expected };
        })()`
      },
      {
        id: 15,
        name: '15. Final prompt video memuat durasi yang benar, timeline, motion pacing, dan seamless loop',
        fn: `(() => {
          const item = {
            niche: 'Smartphone App Shopping Cart Animation',
            idea: 'Adding Items to Cart Loop',
            description: 'Smooth UI motion animation for e-commerce mobile app',
            videoDurationChoice: '12 Detik'
          };
          const prompt = window.v170PromptBuilder(item, 'Motion Graphics / Animation');
          const hasDuration = prompt.includes('Target video duration: 12 seconds');
          const hasTiming = prompt.includes('animation timing') || prompt.includes('consistent motion pacing');
          const hasTimeline = prompt.includes('timeline') || prompt.includes('animation phases');
          const hasLoop = prompt.includes('seamless loop');
          const hasTargetFormat = prompt.includes('(12-second duration)');
          
          return {
            pass: hasDuration && hasTiming && hasTimeline && hasLoop && hasTargetFormat,
            details: { hasDuration, hasTiming, hasTimeline, hasLoop, hasTargetFormat }
          };
        })()`
      },
      {
        id: 16,
        name: '16. Final prompt non-video tidak memuat instruksi durasi video',
        fn: `(() => {
          const item = {
            niche: 'Doctor Consultation with Patient',
            idea: 'Clinical Healthcare Interaction',
            description: 'Professional commercial lifestyle photograph'
          };
          const photoPrompt = window.v170PromptBuilder(item, 'Photo');
          const vectorPrompt = window.v170PromptBuilder(item, 'Vector Illustration');
          
          const photoNoDur = !photoPrompt.toLowerCase().includes('target video duration') && !photoPrompt.includes('-second duration');
          const vectorNoDur = !vectorPrompt.toLowerCase().includes('target video duration') && !vectorPrompt.includes('-second duration');

          return { pass: photoNoDur && vectorNoDur, photoNoDur, vectorNoDur };
        })()`
      }
    ];

    console.log('\n========================================');
    console.log('ACCEPTANCE TESTS: AI-DYNAMIC VIDEO DURATION SELECTOR');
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
    console.log('All Video Duration Acceptance Tests Passed:', allPass);
    console.log('========================================\n');

    ws.close();
    chrome.kill('SIGKILL');
    process.exit(allPass ? 0 : 1);
  } catch (err) {
    console.error('Fatal error in duration tests:', err);
    try { chrome.kill('SIGKILL'); } catch (_) {}
    process.exit(1);
  }
}

runDurationTests();
