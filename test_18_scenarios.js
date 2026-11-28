const { spawn } = require('child_process');
const path = require('path');

const chromePath = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
const htmlFilePath = 'STOCK_SEO_TREND_RESEARCH_V1.7.0.html';
const fullPath = 'file:///' + path.resolve(htmlFilePath).replace(/\\/g, '/');

async function run18Scenarios() {
  console.log('Running 18 Scenarios Test Suite on:', fullPath);

  const chrome = spawn(chromePath, [
    '--headless=new',
    '--disable-gpu',
    '--no-sandbox',
    '--remote-debugging-port=9233',
    '--user-data-dir=' + require('os').tmpdir() + '/chrome_18_scenarios_' + Date.now(),
    fullPath
  ]);

  try {
    let wsUrl = null;
    for (let i = 0; i < 30; i++) {
      await new Promise(r => setTimeout(r, 200));
      try {
        const res = await fetch('http://127.0.0.1:9233/json');
        const list = await res.json();
        if (list && list[0]?.webSocketDebuggerUrl) {
          wsUrl = list[0].webSocketDebuggerUrl;
          break;
        }
      } catch (e) {}
    }
    if (!wsUrl) throw new Error('Cannot connect to Chrome on port 9233');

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

    // Wait until document and dynamic fields are ready
    await evalJs(`new Promise(resolve => {
      const start = Date.now();
      const check = () => {
        if (window.v170PromptBuilder && document.getElementById('discoverTargetFormat')) resolve(true);
        else if (Date.now() - start > 15000) resolve(false);
        else setTimeout(check, 100);
      };
      check();
    })`);

    const setFormatHelper = `
      const setFmt = (val) => {
        ['discoverTargetFormat', 'assetTargetFormat', 'seriesTargetFormat'].forEach(id => {
          const el = document.getElementById(id);
          if (el) el.value = val;
        });
      };
    `;

    const tests = [
      // 1. AI Assistant Vector Illustration + Auto
      {
        id: 1,
        title: 'AI Assistant Vector Illustration + Format Auto (15-Section Standard)',
        fn: `(() => {
          ${setFormatHelper}
          setFmt('Auto');
          const p = window.v170PromptBuilder({ idea: 'Futuristic AI Assistant Chatbot' }, 'Vector Illustration');
          const isVec = p.includes('# PREMIUM COMMERCIAL STOCK VECTOR ILLUSTRATION');
          const has15Sec = p.includes('### 1. PRIMARY OBJECTIVE') && p.includes('### 10. BACKGROUND AND NEGATIVE SPACE') && p.includes('### 15. FINAL PRODUCTION DIRECTIVE');
          const hasWhiteBg = p.includes('#FFFFFF') || p.includes('white');
          const preserves = p.includes('FUTURISTIC AI ASSISTANT CHATBOT') || p.includes('Futuristic AI Assistant Chatbot');
          return { pass: isVec && has15Sec && hasWhiteBg && preserves, details: { isVec, has15Sec, hasWhiteBg, preserves } };
        })()`
      },
      // 2. AI Assistant Vector Illustration + SVG
      {
        id: 2,
        title: 'AI Assistant Vector Illustration + Format SVG',
        fn: `(() => {
          ${setFormatHelper}
          setFmt('SVG');
          const p = window.v170PromptBuilder({ idea: 'Futuristic AI Assistant Chatbot' }, 'Vector Illustration');
          const isVec = p.includes('# PREMIUM COMMERCIAL STOCK VECTOR ILLUSTRATION');
          const hasSvg = p.includes('SVG') && (p.includes('Scalable Vector Graphics') || p.includes('XML'));
          const isTrans = p.includes('transparent') || p.includes('Transparent') || p.includes('alpha');
          const hasSec15 = p.includes('### 15. FINAL PRODUCTION DIRECTIVE') && p.includes('SVG');
          return { pass: isVec && hasSvg && isTrans && hasSec15, details: { isVec, hasSvg, isTrans, hasSec15 } };
        })()`
      },
      // 3. AI Assistant Vector Illustration + PNG Transparan
      {
        id: 3,
        title: 'AI Assistant Vector Illustration + Format PNG Transparan',
        fn: `(() => {
          ${setFormatHelper}
          setFmt('PNG');
          const p = window.v170PromptBuilder({ idea: 'Futuristic AI Assistant Chatbot' }, 'Vector Illustration');
          const isVec = p.includes('# PREMIUM COMMERCIAL STOCK VECTOR ILLUSTRATION');
          const hasPng = p.includes('PNG') && (p.includes('300 DPI') || p.includes('alpha'));
          const isTrans = p.includes('transparent') || p.includes('Transparent');
          return { pass: isVec && hasPng && isTrans, details: { isVec, hasPng, isTrans } };
        })()`
      },
      // 4. Modern Doctor Consultation Photography + Auto
      {
        id: 4,
        title: 'Modern Doctor Consultation Photography + Format Auto',
        fn: `(() => {
          ${setFormatHelper}
          setFmt('Auto');
          const p = window.v170PromptBuilder({ idea: 'Modern Doctor Consultation with Patient' }, 'Photo');
          const isPhoto = p.includes('# PREMIUM COMMERCIAL STOCK PHOTOGRAPHY');
          const has15Sec = p.includes('### 1. PRIMARY OBJECTIVE') && p.includes('### 15. FINAL PRODUCTION DIRECTIVE');
          const hasJpeg = p.includes('JPEG') || p.includes('JPG') || p.includes('sRGB');
          const hasSemantic = p.includes('Doctor') || p.includes('Consultation') || p.includes('Patient') || p.includes('CLINICAL');
          return { pass: isPhoto && has15Sec && hasJpeg && hasSemantic, details: { isPhoto, has15Sec, hasJpeg, hasSemantic } };
        })()`
      },
      // 5. Modern Doctor Consultation Photography + JPEG
      {
        id: 5,
        title: 'Modern Doctor Consultation Photography + Format JPEG / JPG',
        fn: `(() => {
          ${setFormatHelper}
          setFmt('JPEG / JPG');
          const p = window.v170PromptBuilder({ idea: 'Modern Doctor Consultation with Patient' }, 'Photo');
          const isPhoto = p.includes('# PREMIUM COMMERCIAL STOCK PHOTOGRAPHY');
          const hasFmt = p.includes('JPEG') && (p.includes('sRGB') || p.includes('300 DPI'));
          return { pass: isPhoto && hasFmt, details: { isPhoto, hasFmt } };
        })()`
      },
      // 6. Modern Doctor Consultation Photography + AI (Incompatible)
      {
        id: 6,
        title: 'Modern Doctor Consultation Photography + Format AI (Incompatible Advisory)',
        fn: `(() => {
          ${setFormatHelper}
          setFmt('AI');
          const p = window.v170PromptBuilder({ idea: 'Modern Doctor Consultation with Patient' }, 'Photo');
          const isPhoto = p.includes('# PREMIUM COMMERCIAL STOCK PHOTOGRAPHY');
          const hasConflict = p.includes('INCOMPATIBILITY') || p.includes('vector format') || p.includes('Adobe Illustrator');
          const preservesProfile = p.includes('Photo') || p.includes('authentic') || p.includes('camera') || p.includes('photography');
          return { pass: isPhoto && hasConflict && preservesProfile, details: { isPhoto, hasConflict, preservesProfile } };
        })()`
      },
      // 7. Gourmet Chef Plating Raster Artwork + PNG Transparan
      {
        id: 7,
        title: 'Gourmet Chef Plating Raster Artwork + Format PNG Transparan',
        fn: `(() => {
          ${setFormatHelper}
          setFmt('PNG');
          const p = window.v170PromptBuilder({ idea: 'Gourmet Chef Plating Culinary Dish' }, 'Raster Illustration');
          const isRaster = p.includes('# PREMIUM COMMERCIAL STOCK RASTER ARTWORK');
          const hasPng = p.includes('PNG') && (p.includes('alpha') || p.includes('300 DPI'));
          return { pass: isRaster && hasPng, details: { isRaster, hasPng } };
        })()`
      },
      // 8. Gourmet Chef Plating Raster Artwork + MP4 (Incompatible)
      {
        id: 8,
        title: 'Gourmet Chef Plating Raster Artwork + Format MP4 (Incompatible Advisory)',
        fn: `(() => {
          ${setFormatHelper}
          setFmt('MP4');
          const p = window.v170PromptBuilder({ idea: 'Gourmet Chef Plating Culinary Dish' }, 'Raster Illustration');
          const isRaster = p.includes('# PREMIUM COMMERCIAL STOCK RASTER ARTWORK');
          const hasConflict = p.includes('INCOMPATIBILITY') || p.includes('video container');
          return { pass: isRaster && hasConflict, details: { isRaster, hasConflict } };
        })()`
      },
      // 9. Solar Energy Drone Commercial Footage + MP4
      {
        id: 9,
        title: 'Solar Energy Drone Commercial Footage + Format MP4',
        fn: `(() => {
          ${setFormatHelper}
          setFmt('MP4');
          const p = window.v170PromptBuilder({ idea: 'Solar Energy Drone Aerial Inspection' }, 'Stock Video Footage');
          const isVideo = p.includes('COMMERCIAL STOCK FOOTAGE');
          const hasMp4 = p.includes('MP4') && (p.includes('4K UHD') || p.includes('3840x2160') || p.includes('H.264'));
          return { pass: isVideo && hasMp4, details: { isVideo, hasMp4 } };
        })()`
      },
      // 10. Solar Energy Drone Commercial Footage + MOV
      {
        id: 10,
        title: 'Solar Energy Drone Commercial Footage + Format MOV (ProRes)',
        fn: `(() => {
          ${setFormatHelper}
          setFmt('MOV');
          const p = window.v170PromptBuilder({ idea: 'Solar Energy Drone Aerial Inspection' }, 'Stock Video Footage');
          const isVideo = p.includes('COMMERCIAL STOCK FOOTAGE');
          const hasMov = p.includes('MOV') && (p.includes('ProRes') || p.includes('QuickTime'));
          return { pass: isVideo && hasMov, details: { isVideo, hasMov } };
        })()`
      },
      // 11. Motion Graphics Animation + Chroma Key MP4
      {
        id: 11,
        title: 'Motion Graphics Animation + Chroma Key MP4',
        fn: `(() => {
          ${setFormatHelper}
          setFmt('MP4');
          const p = window.v170PromptBuilder({ idea: 'Futuristic Tech Lower Third Animation' }, 'Motion Graphics / Animation');
          const isVideo = p.includes('COMMERCIAL STOCK FOOTAGE');
          const hasChroma = p.includes('#00FF00') || p.includes('green screen') || p.includes('Chroma Key');
          return { pass: isVideo && hasChroma, details: { isVideo, hasChroma } };
        })()`
      },
      // 12. Solar Energy Drone Commercial Footage + SVG (Incompatible)
      {
        id: 12,
        title: 'Solar Energy Drone Commercial Footage + Format SVG (Incompatible Advisory)',
        fn: `(() => {
          ${setFormatHelper}
          setFmt('SVG');
          const p = window.v170PromptBuilder({ idea: 'Solar Energy Drone Aerial Inspection' }, 'Stock Video Footage');
          const isVideo = p.includes('COMMERCIAL STOCK FOOTAGE');
          const hasConflict = p.includes('INCOMPATIBILITY') || p.includes('static still image') || p.includes('vector');
          return { pass: isVideo && hasConflict, details: { isVideo, hasConflict } };
        })()`
      },
      // 13. Cybersecurity Specialist Vector Illustration + Semua Format
      {
        id: 13,
        title: 'Cybersecurity Specialist Vector Illustration + Semua Format',
        fn: `(() => {
          ${setFormatHelper}
          setFmt('Semua Format');
          const p = window.v170PromptBuilder({ idea: 'Cybersecurity Specialist Network Defense' }, 'Vector Illustration');
          const isVec = p.includes('# PREMIUM COMMERCIAL STOCK VECTOR ILLUSTRATION');
          const hasPackage = p.includes('SVG') && p.includes('AI') && p.includes('EPS');
          return { pass: isVec && hasPackage, details: { isVec, hasPackage } };
        })()`
      },
      // 14. E-commerce Delivery Electric Van Photography + WEBP
      {
        id: 14,
        title: 'E-commerce Delivery Electric Van Photography + Format WEBP',
        fn: `(() => {
          ${setFormatHelper}
          setFmt('WEBP');
          const p = window.v170PromptBuilder({ idea: 'E-commerce Delivery Electric Van in Urban Street' }, 'Photo');
          const isPhoto = p.includes('# PREMIUM COMMERCIAL STOCK PHOTOGRAPHY');
          const hasWebp = p.includes('WEBP');
          return { pass: isPhoto && hasWebp, details: { isPhoto, hasWebp } };
        })()`
      },
      // 15. Artisan Ceramic Pottery Raster Artwork + EPS (Bridge Advisory)
      {
        id: 15,
        title: 'Artisan Ceramic Pottery Raster Artwork + Format EPS (Vector Bridge Advisory)',
        fn: `(() => {
          ${setFormatHelper}
          setFmt('EPS');
          const p = window.v170PromptBuilder({ idea: 'Artisan Ceramic Pottery Handcrafting' }, 'Raster Illustration');
          const isRaster = p.includes('# PREMIUM COMMERCIAL STOCK RASTER ARTWORK');
          const hasBridge = p.includes('INCOMPATIBILITY') || p.includes('vector') || p.includes('EPS');
          return { pass: isRaster && hasBridge, details: { isRaster, hasBridge } };
        })()`
      },
      // 16. Fitness Athlete Workout Video Footage + Format Otomatis
      {
        id: 16,
        title: 'Fitness Athlete Workout Video Footage + Format Otomatis',
        fn: `(() => {
          ${setFormatHelper}
          setFmt('Auto');
          const p = window.v170PromptBuilder({ idea: 'Fitness Athlete Intense Workout in Gym' }, 'Stock Video Footage');
          const isVideo = p.includes('COMMERCIAL STOCK FOOTAGE');
          const hasAuto = p.includes('MP4') && (p.includes('4K UHD') || p.includes('3840x2160') || p.includes('progressive'));
          return { pass: isVideo && hasAuto, details: { isVideo, hasAuto } };
        })()`
      },
      // 17. Clipboard copy sanitizer verification
      {
        id: 17,
        title: 'Clipboard Copy Sanitizer: Background Preserved, IP Safety Cleaned, Final Directive Preserved',
        fn: `(async () => {
          const raw = window.v170PromptBuilder({ idea: 'Doctor Consultation' }, 'Photo');
          const hasBg = raw.includes('### 10. BACKGROUND AND NEGATIVE SPACE');
          const hasFinal = raw.includes('### 15. FINAL PRODUCTION DIRECTIVE');

          let interceptedValue = '';
          const orig = navigator.clipboard.writeText;
          navigator.clipboard.writeText = async (text) => { interceptedValue = text; };
          try {
            await window.copyText(raw);
          } finally {
            navigator.clipboard.writeText = orig;
          }

          const bgPreserved = interceptedValue.includes('### 10. BACKGROUND AND NEGATIVE SPACE');
          const finalPreserved = interceptedValue.includes('### 15. FINAL PRODUCTION DIRECTIVE') && interceptedValue.includes('Doctor Consultation');

          return {
            pass: hasBg && hasFinal && bgPreserved && finalPreserved,
            details: { hasBg, hasFinal, bgPreserved, finalPreserved }
          };
        })()`
      },
      // 18. Batch render performance verification
      {
        id: 18,
        title: 'Batch Render Performance (25 Items in < 1000ms)',
        fn: `(() => {
          const t0 = performance.now();
          const items = [];
          for (let i = 0; i < 25; i++) {
            items.push({
              idea: 'Stock Idea ' + i + ' in High Demand Niche',
              description: 'Commercial stock description for concept ' + i,
              intent: 'Commercial advertising licensing'
            });
          }
          const results = items.map((item, i) => window.v170PromptBuilder(item, i % 2 === 0 ? 'Vector Illustration' : 'Stock Video Footage'));
          const elapsed = performance.now() - t0;
          const allValid = results.every(r => r.length > 500 && r.includes('### 1. PRIMARY OBJECTIVE'));
          return { pass: elapsed < 1000 && allValid, details: { elapsed: elapsed.toFixed(1) + 'ms', count: results.length, allValid } };
        })()`
      }
    ];

    console.log('\n========================================');
    console.log('18 SCENARIOS VERIFICATION RESULTS:');
    console.log('========================================');

    let allPass = true;
    for (const t of tests) {
      try {
        const res = await evalJs(t.fn);
        if (res && res.pass) {
          console.log(`[PASS] Scenario ${t.id}: ${t.title}`);
        } else {
          allPass = false;
          console.log(`[FAIL] Scenario ${t.id}: ${t.title} ->`, JSON.stringify(res?.details || res));
        }
      } catch (err) {
        allPass = false;
        console.log(`[ERROR] Scenario ${t.id}: ${t.title} -> ${err.message}`);
      }
    }

    console.log('========================================');
    console.log('All 18 Scenarios Passed:', allPass);
    console.log('========================================\n');

    chrome.kill();
    process.exit(allPass ? 0 : 1);
  } catch (err) {
    console.error('Test Runner Failed:', err.message);
    chrome.kill();
    process.exit(1);
  }
}

run18Scenarios();
