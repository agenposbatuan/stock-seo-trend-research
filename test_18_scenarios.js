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
    '--remote-debugging-port=9227',
    '--user-data-dir=' + require('os').tmpdir() + '/chrome_18_scenarios_' + Date.now(),
    fullPath
  ]);

  try {
    let wsUrl = null;
    for (let i = 0; i < 30; i++) {
      await new Promise(r => setTimeout(r, 200));
      try {
        const res = await fetch('http://127.0.0.1:9227/json');
        const list = await res.json();
        if (list && list[0]?.webSocketDebuggerUrl) {
          wsUrl = list[0].webSocketDebuggerUrl;
          break;
        }
      } catch (e) {}
    }
    if (!wsUrl) throw new Error('Cannot connect to Chrome on port 9227');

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
    await new Promise(r => setTimeout(r, 1000));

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

    const tests = [
      // 1. AI Assistant Vector Illustration + Auto
      {
        id: 1,
        title: 'AI Assistant Vector Illustration + Format Auto',
        fn: `(() => {
          $('discoverTargetFormat').value = 'Auto';
          const p = window.v170PromptBuilder({ idea: 'Futuristic AI Assistant Chatbot' }, 'Vector Illustration');
          const isVec = p.includes('# PREMIUM COMMERCIAL STOCK VECTOR ILLUSTRATION');
          const hasFmt = p.includes('Native Master Vector Formats: SVG') && p.includes('EPS');
          const preserves = p.includes('Futuristic AI Assistant Chatbot');
          return { pass: isVec && hasFmt && preserves, details: { isVec, hasFmt, preserves } };
        })()`
      },
      // 2. AI Assistant Vector Illustration + SVG
      {
        id: 2,
        title: 'AI Assistant Vector Illustration + Format SVG',
        fn: `(() => {
          $('discoverTargetFormat').value = 'SVG';
          const p = window.v170PromptBuilder({ idea: 'Futuristic AI Assistant Chatbot' }, 'Vector Illustration');
          const isVec = p.includes('# PREMIUM COMMERCIAL STOCK VECTOR ILLUSTRATION');
          const hasSvg = p.includes('Target Format: SVG');
          const isTrans = p.includes('Transparent Background (Primary Mode)');
          return { pass: isVec && hasSvg && isTrans, details: { isVec, hasSvg, isTrans } };
        })()`
      },
      // 3. AI Assistant Vector Illustration + PNG Transparan
      {
        id: 3,
        title: 'AI Assistant Vector Illustration + Format PNG Transparan',
        fn: `(() => {
          $('discoverTargetFormat').value = 'PNG';
          const p = window.v170PromptBuilder({ idea: 'Futuristic AI Assistant Chatbot' }, 'Vector Illustration');
          const isVec = p.includes('# PREMIUM COMMERCIAL STOCK VECTOR ILLUSTRATION');
          const hasPng = p.includes('300 DPI high-resolution PNG Transparan render');
          const isComp = p.includes('Compatible Raster Preview / Export');
          return { pass: isVec && hasPng && isComp, details: { isVec, hasPng, isComp } };
        })()`
      },
      // 4. Modern Doctor Consultation Photography + Auto
      {
        id: 4,
        title: 'Modern Doctor Consultation Photography + Format Auto',
        fn: `(() => {
          $('discoverTargetFormat').value = 'Auto';
          const p = window.v170PromptBuilder({ idea: 'Modern Doctor Consultation with Patient' }, 'Photo');
          const isPhoto = p.includes('# PREMIUM COMMERCIAL STOCK PHOTOGRAPHY');
          const hasJpeg = p.includes('JPEG / JPG') && p.includes('Native Photographic Master');
          const hasSemantic = p.includes('Healthcare professional') || p.includes('clinical');
          return { pass: isPhoto && hasJpeg && hasSemantic, details: { isPhoto, hasJpeg, hasSemantic } };
        })()`
      },
      // 5. Modern Doctor Consultation Photography + JPEG
      {
        id: 5,
        title: 'Modern Doctor Consultation Photography + Format JPEG / JPG',
        fn: `(() => {
          $('discoverTargetFormat').value = 'JPEG / JPG';
          const p = window.v170PromptBuilder({ idea: 'Modern Doctor Consultation with Patient' }, 'Photo');
          const isPhoto = p.includes('# PREMIUM COMMERCIAL STOCK PHOTOGRAPHY');
          const hasFmt = p.includes('Target Format: JPEG / JPG') && p.includes('sRGB color space');
          return { pass: isPhoto && hasFmt, details: { isPhoto, hasFmt } };
        })()`
      },
      // 6. Modern Doctor Consultation Photography + AI (Incompatible)
      {
        id: 6,
        title: 'Modern Doctor Consultation Photography + Format AI (Incompatible Advisory)',
        fn: `(() => {
          $('discoverTargetFormat').value = 'AI';
          const p = window.v170PromptBuilder({ idea: 'Modern Doctor Consultation with Patient' }, 'Photo');
          const isPhoto = p.includes('# PREMIUM COMMERCIAL STOCK PHOTOGRAPHY');
          const hasConflict = p.includes('FORMAT INCOMPATIBILITY ADVISORY') && p.includes('editable vector format');
          const preservesProfile = p.includes('Produced as authentic high-resolution photography');
          return { pass: isPhoto && hasConflict && preservesProfile, details: { isPhoto, hasConflict, preservesProfile } };
        })()`
      },
      // 7. Gourmet Chef Plating Raster Artwork + PNG Transparan
      {
        id: 7,
        title: 'Gourmet Chef Plating Raster Artwork + Format PNG Transparan',
        fn: `(() => {
          $('discoverTargetFormat').value = 'PNG';
          const p = window.v170PromptBuilder({ idea: 'Gourmet Chef Plating Culinary Dish' }, 'Raster Illustration');
          const isRaster = p.includes('# PREMIUM COMMERCIAL STOCK RASTER ARTWORK');
          const hasPng = p.includes('Target Format: PNG Transparan') && p.includes('true 8-bit/16-bit alpha channel');
          return { pass: isRaster && hasPng, details: { isRaster, hasPng } };
        })()`
      },
      // 8. Gourmet Chef Plating Raster Artwork + MP4 (Incompatible)
      {
        id: 8,
        title: 'Gourmet Chef Plating Raster Artwork + Format MP4 (Incompatible Advisory)',
        fn: `(() => {
          $('discoverTargetFormat').value = 'MP4';
          const p = window.v170PromptBuilder({ idea: 'Gourmet Chef Plating Culinary Dish' }, 'Raster Illustration');
          const isRaster = p.includes('# PREMIUM COMMERCIAL STOCK RASTER ARTWORK');
          const hasConflict = p.includes('FORMAT INCOMPATIBILITY ADVISORY') && p.includes('video container');
          return { pass: isRaster && hasConflict, details: { isRaster, hasConflict } };
        })()`
      },
      // 9. Solar Energy Drone Commercial Footage + MP4
      {
        id: 9,
        title: 'Solar Energy Drone Commercial Footage + Format MP4',
        fn: `(() => {
          $('discoverTargetFormat').value = 'MP4';
          const p = window.v170PromptBuilder({ idea: 'Solar Energy Drone Aerial Inspection' }, 'Stock Video Footage');
          const isVideo = p.includes('# UNIVERSAL MASTER PROMPT — PREMIUM COMMERCIAL STOCK FOOTAGE');
          const hasMp4 = p.includes('Target Format: MP4 Container') && p.includes('4K UHD (3840x2160)');
          return { pass: isVideo && hasMp4, details: { isVideo, hasMp4 } };
        })()`
      },
      // 10. Solar Energy Drone Commercial Footage + MOV
      {
        id: 10,
        title: 'Solar Energy Drone Commercial Footage + Format MOV (ProRes)',
        fn: `(() => {
          $('discoverTargetFormat').value = 'MOV';
          const p = window.v170PromptBuilder({ idea: 'Solar Energy Drone Aerial Inspection' }, 'Stock Video Footage');
          const isVideo = p.includes('# UNIVERSAL MASTER PROMPT — PREMIUM COMMERCIAL STOCK FOOTAGE');
          const hasMov = p.includes('Target Format: QuickTime MOV') && p.includes('Apple ProRes 422 HQ');
          return { pass: isVideo && hasMov, details: { isVideo, hasMov } };
        })()`
      },
      // 11. Motion Graphics Animation + Chroma Key MP4
      {
        id: 11,
        title: 'Motion Graphics Animation + Chroma Key MP4',
        fn: `(() => {
          $('discoverTargetFormat').value = 'MP4';
          const p = window.v170PromptBuilder({ idea: 'Futuristic Tech Lower Third Animation' }, 'Motion Graphics / Animation');
          const isVideo = p.includes('# UNIVERSAL MASTER PROMPT — PREMIUM COMMERCIAL STOCK FOOTAGE');
          const hasChroma = p.includes('#00FF00') || p.includes('green screen') || p.includes('Chroma Key');
          return { pass: isVideo && hasChroma, details: { isVideo, hasChroma } };
        })()`
      },
      // 12. Solar Energy Drone Commercial Footage + SVG (Incompatible)
      {
        id: 12,
        title: 'Solar Energy Drone Commercial Footage + Format SVG (Incompatible Advisory)',
        fn: `(() => {
          $('discoverTargetFormat').value = 'SVG';
          const p = window.v170PromptBuilder({ idea: 'Solar Energy Drone Aerial Inspection' }, 'Stock Video Footage');
          const isVideo = p.includes('# UNIVERSAL MASTER PROMPT — PREMIUM COMMERCIAL STOCK FOOTAGE');
          const hasConflict = p.includes('FORMAT INCOMPATIBILITY ADVISORY') && p.includes('static still image or vector format');
          const preservesFootage = p.includes('strictly produced as a commercial stock video clip');
          return { pass: isVideo && hasConflict && preservesFootage, details: { isVideo, hasConflict, preservesFootage } };
        })()`
      },
      // 13. Cybersecurity Specialist Vector Illustration + Semua Format
      {
        id: 13,
        title: 'Cybersecurity Specialist Vector Illustration + Semua Format',
        fn: `(() => {
          $('discoverTargetFormat').value = 'Semua Format';
          const p = window.v170PromptBuilder({ idea: 'Cybersecurity Specialist Network Defense' }, 'Vector Illustration');
          const isVec = p.includes('# PREMIUM COMMERCIAL STOCK VECTOR ILLUSTRATION');
          const hasPackage = p.includes('Complete Vector Distribution Package: SVG') && p.includes('AI') && p.includes('EPS');
          return { pass: isVec && hasPackage, details: { isVec, hasPackage } };
        })()`
      },
      // 14. E-commerce Delivery Electric Van Photography + WEBP
      {
        id: 14,
        title: 'E-commerce Delivery Electric Van Photography + Format WEBP',
        fn: `(() => {
          $('discoverTargetFormat').value = 'WEBP';
          const p = window.v170PromptBuilder({ idea: 'E-commerce Delivery Electric Van in Urban Street' }, 'Photo');
          const isPhoto = p.includes('# PREMIUM COMMERCIAL STOCK PHOTOGRAPHY');
          const hasWebp = p.includes('Target Format: WEBP') && p.includes('high-efficiency photographic master');
          return { pass: isPhoto && hasWebp, details: { isPhoto, hasWebp } };
        })()`
      },
      // 15. Artisan Ceramic Pottery Raster Artwork + EPS (Bridge Advisory)
      {
        id: 15,
        title: 'Artisan Ceramic Pottery Raster Artwork + Format EPS (Vector Bridge Advisory)',
        fn: `(() => {
          $('discoverTargetFormat').value = 'EPS';
          const p = window.v170PromptBuilder({ idea: 'Artisan Ceramic Pottery Handcrafting' }, 'Raster Illustration');
          const isRaster = p.includes('# PREMIUM COMMERCIAL STOCK RASTER ARTWORK');
          const hasBridge = p.includes('FORMAT INCOMPATIBILITY ADVISORY') && p.includes('vector tracing bridge');
          return { pass: isRaster && hasBridge, details: { isRaster, hasBridge } };
        })()`
      },
      // 16. Fitness Athlete Workout Video Footage + Otomatis
      {
        id: 16,
        title: 'Fitness Athlete Workout Video Footage + Format Otomatis',
        fn: `(() => {
          $('discoverTargetFormat').value = 'Auto';
          const p = window.v170PromptBuilder({ idea: 'Fitness Athlete Intense Workout in Gym' }, 'Stock Video Footage');
          const isVideo = p.includes('# UNIVERSAL MASTER PROMPT — PREMIUM COMMERCIAL STOCK FOOTAGE');
          const hasAuto = p.includes('Native Video Master: MP4') && p.includes('4K UHD');
          return { pass: isVideo && hasAuto, details: { isVideo, hasAuto } };
        })()`
      },
      // 17. Clipboard copy sanitizer verification
      {
        id: 17,
        title: 'Clipboard Copy Sanitizer: IP Safety Stripped, Final Directive Preserved',
        fn: `(async () => {
          const raw = window.v170PromptBuilder({ idea: 'Doctor Consultation' }, 'Photo');
          const hasIpSafetyRaw = raw.includes('### 11. COMMERCIAL IP AND BRAND SAFETY');
          const hasFinalRaw = raw.includes('### FINAL EXECUTION DIRECTIVE');

          let interceptedValue = '';
          const orig = navigator.clipboard.writeText;
          navigator.clipboard.writeText = async (text) => { interceptedValue = text; };
          try {
            await window.copyText(raw);
          } finally {
            navigator.clipboard.writeText = orig;
          }

          const ipSafetyStripped = !interceptedValue.includes('### 11. COMMERCIAL IP AND BRAND SAFETY') && !interceptedValue.includes('Completely original, generic, brand-free');
          const finalPreserved = interceptedValue.includes('### FINAL EXECUTION DIRECTIVE') && interceptedValue.includes('Doctor Consultation');

          return {
            pass: hasIpSafetyRaw && hasFinalRaw && ipSafetyStripped && finalPreserved,
            details: { hasIpSafetyRaw, hasFinalRaw, ipSafetyStripped, finalPreserved }
          };
        })()`
      },
      // 18. Batch render performance verification
      {
        id: 18,
        title: 'Batch Render Performance (20+ Items in < 1000ms)',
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
          const allValid = results.every(r => r.length > 500);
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
