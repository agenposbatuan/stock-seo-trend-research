const fs = require('fs');

function cleanText(str, max = 250) {
  return String(str || '').replace(/[\r\n\t]+/g, ' ').replace(/\s{2,}/g, ' ').trim().slice(0, max);
}

function isVideoOutputFormat(assetType, targetFormat){
  const tf = String(targetFormat || 'Auto').trim().toUpperCase();
  const a = String(assetType || '').trim().toLowerCase();
  const isVideoAsset = a.includes('video') || a.includes('footage') || a.includes('motion') || a.includes('animation') || a.includes('timelapse') || a.includes('time-lapse') || a.includes('aerial') || a.includes('drone') || a.includes('loop');

  if (tf === 'EPS' || tf.includes('JPEG') || tf.includes('JPG') || tf.includes('PNG') || tf === 'SVG' || tf === 'WEBP') {
    return false;
  }
  if (tf === 'MP4' || tf === 'MOV') {
    return true;
  }
  if (tf === 'GREEN SCREEN' || tf === 'CHROMA KEY' || tf.includes('GREEN') || tf.includes('CHROMA')) {
    return isVideoAsset;
  }
  return isVideoAsset;
}

function buildDynamicV170Prompt(item, assetProfile, formatInfo, rawAsset) {
  const rawConcept = item?.niche || item?.idea || item?.title || item?.keyword || 'commercial stock visual concept';
  const conceptA = cleanText(rawConcept, 250).replace(/[.]+$/, '');
  const itemTitle = cleanText(item?.idea || item?.title || item?.niche || conceptA, 250).replace(/[.]+$/, '');
  const commercialContext = cleanText(item?.description || item?.why || item?.intent || ('Commercial visual concept for ' + conceptA + ' with high utility for digital and print media.'), 350).replace(/[.]+$/, '');

  const isFootage = assetProfile === 'Commercial Stock Footage' || (rawAsset && (rawAsset.toLowerCase().includes('video') || rawAsset.toLowerCase().includes('footage') || rawAsset.toLowerCase().includes('motion')));
  const isPhoto = assetProfile === 'Commercial Stock Photography' || (rawAsset && rawAsset.toLowerCase().includes('photo'));
  const isRaster = assetProfile === 'Commercial Stock Raster Artwork' || (rawAsset && (rawAsset.toLowerCase().includes('raster') || rawAsset.toLowerCase().includes('3d')));
  const isVector = !isFootage && !isPhoto && !isRaster;

  const fullText = (itemTitle + ' ' + conceptA + ' ' + (rawAsset || '')).toLowerCase();
  const isIconOrSet = fullText.includes('icon') || fullText.includes('set') || fullText.includes('pack') || fullText.includes('collection') || fullText.includes('symbols');

  // Video Output & Duration Resolution
  const isVideo = isFootage || isVideoOutputFormat(rawAsset, formatInfo?.key);
  let videoDuration = null;
  if (isVideo) {
    let userChoice = item?.videoDurationChoice || (item?.videoDuration ? String(item.videoDuration) : '12 Detik');
    const m = String(userChoice).match(/\d+/);
    videoDuration = m ? parseInt(m[0], 10) : 12;
    if (isNaN(videoDuration) || videoDuration < 10 || videoDuration > 15) videoDuration = 12;
  }

  // 1. Header / Opening Sentence
  let opening = '';
  if (isIconOrSet && isVector) {
    opening = 'Create a premium commercial vector icon collection titled "' + itemTitle + '", designed for professional graphic designers, UI/UX designers, web developers, mobile application interfaces, and digital content creators.';
  } else if (isVector) {
    opening = 'Create a premium commercial vector illustration collection titled "' + itemTitle + '", designed for professional graphic designers, UI/UX designers, web developers, mobile application interfaces, and digital content creators.';
  } else if (isPhoto) {
    opening = 'Create a premium commercial photographic visual concept titled "' + itemTitle + '", designed for advertising agencies, creative directors, digital marketing campaigns, editorial publications, and commercial brands.';
  } else if (isFootage) {
    opening = 'Create a premium commercial stock video footage concept titled "' + itemTitle + '", designed for motion designers, video editors, creative directors, commercial filmmakers, and digital advertising production.';
  } else {
    opening = 'Create a premium commercial digital raster artwork titled "' + itemTitle + '", designed for creative directors, digital illustrators, concept artists, game developers, and commercial content creators.';
  }

  // 2. CORE CONCEPT AND SEMANTIC ACCURACY
  let coreConceptDesc = '';
  if (fullText.includes('social media engagement') || fullText.includes('social media icon')) {
    coreConceptDesc = 'Create a cohesive collection of social media engagement icons that clearly communicates common digital interaction activities. The collection must include recognizable visual representations of Like, Comment, Share, Save, Reaction, Reply, Repost, Follow, Notification, Direct Message, Mention, and Bookmark.\n\nEach icon must communicate its intended function immediately through universally recognizable visual symbolism. Preserve the exact meaning of every individual interaction and avoid unrelated decorative elements.';
  } else {
    let elementsList = '';
    if (Array.isArray(item?.keywords) && item.keywords.length >= 3) {
      elementsList = item.keywords.slice(0, 10).map(k => cleanText(k, 30)).join(', ');
    } else {
      elementsList = conceptA + ' core elements, practical commercial scenarios, contextual details, and primary subject actions';
    }
    const collectionNoun = isIconOrSet ? 'collection of ' + conceptA + ' icons' : (isVector ? 'vector illustration of ' + conceptA : (isPhoto ? 'commercial photograph of ' + conceptA : (isFootage ? 'commercial stock video footage of ' + conceptA : 'digital artwork of ' + conceptA)));
    const elementNoun = isIconOrSet ? 'icon' : (isFootage ? 'frame and motion phase' : 'visual element');
    const interactionNoun = isIconOrSet ? 'individual interaction' : 'subject action and relationship';
    coreConceptDesc = 'Create a cohesive ' + collectionNoun + ' that clearly communicates ' + commercialContext + '. The collection must include recognizable visual representations of ' + elementsList + '.\n\nEach ' + elementNoun + ' must communicate its intended function immediately through universally recognizable visual symbolism. Preserve the exact meaning of every ' + interactionNoun + ' and avoid unrelated decorative elements.';
  }

  // 3. DESIGN AND VISUAL LANGUAGE
  let designLangHeader = '**ICON DESIGN AND VISUAL LANGUAGE**';
  let designLangBody = '';
  if (isIconOrSet || isVector) {
    designLangHeader = isIconOrSet ? '**ICON DESIGN AND VISUAL LANGUAGE**' : '**VECTOR DESIGN AND VISUAL LANGUAGE**';
    designLangBody = 'Use a refined contemporary minimalist vector design language with clean geometric construction, smooth rounded corners, consistent stroke thickness, balanced proportions, and carefully optimized negative space.\n\nMaintain a unified visual identity across the entire collection. Every ' + (isIconOrSet ? 'icon' : 'element') + ' must share the same design logic, visual weight, corner treatment, stroke characteristics, and level of detail.\n\nUse a professional flat vector aesthetic with carefully controlled color accents and excellent visual clarity at both small and large display sizes.';
  } else if (isPhoto) {
    designLangHeader = '**PHOTOGRAPHIC DESIGN AND VISUAL LANGUAGE**';
    designLangBody = 'Use a refined contemporary commercial photographic visual language with authentic physical presence, natural skin tones, balanced exposure, realistic textures, and carefully optimized negative space.\n\nMaintain a unified visual identity across the entire composition. Every subject and environmental element must share the same photographic logic, lighting direction, tonal depth, and believable level of detail.\n\nUse a professional commercial stock aesthetic with carefully controlled color palette, balanced contrast, and excellent visual clarity at both small and large display sizes.';
  } else if (isFootage) {
    designLangHeader = '**MOTION AND CINEMATIC VISUAL LANGUAGE**';
    designLangBody = 'Use a refined contemporary commercial stock cinematography visual language with stable perspective, natural camera movement, balanced exposure, realistic physical motion, and carefully optimized negative space.\n\nMaintain a unified visual identity across the entire clip. Every subject and visual element must share the same production logic, motion weight, lighting continuity, and level of detail.\n\nUse a professional commercial footage aesthetic with coherent animation timing, consistent motion pacing, and excellent visual clarity at both small and large display sizes.';
  } else {
    designLangHeader = '**DIGITAL ARTWORK DESIGN AND VISUAL LANGUAGE**';
    designLangBody = 'Use a refined contemporary digital artwork design language with clean rendering, balanced proportions, rich material texture, and carefully optimized negative space.\n\nMaintain a unified visual identity across the entire artwork. Every element must share the same aesthetic logic, visual weight, textural depth, and level of detail.\n\nUse a professional commercial raster aesthetic with carefully controlled color accents, balanced contrast, and excellent visual clarity at both small and large display sizes.';
  }

  // 4. COMPOSITION AND GRID ARRANGEMENT / FRAMING
  let compHeader = isIconOrSet ? '**COMPOSITION AND GRID ARRANGEMENT**' : '**COMPOSITION AND FRAMING**';
  let compBody = '';
  if (isIconOrSet) {
    compBody = 'Arrange exactly 12 individual icons in a perfectly aligned 4-column by 3-row grid.\n\nEnsure consistent spacing, equal visual scale, balanced distribution, precise alignment, and sufficient separation between every icon.\n\nEach icon must remain visually independent, fully visible, and centered within its own imaginary grid cell.\n\nMaintain a clean, organized composition with generous negative space and consistent margins.';
  } else if (isVector) {
    compBody = 'Arrange the primary vector subject in a perfectly balanced commercial composition.\n\nEnsure consistent spacing, equal visual scale, balanced distribution, precise alignment, and sufficient separation around the subject.\n\nEach visual element must remain visually independent, fully visible, and centered within the composition.\n\nMaintain a clean, organized composition with generous negative space and consistent margins.';
  } else {
    compBody = 'Arrange the primary commercial subject in a perfectly balanced, stable composition appropriate for premium stock licensing.\n\nEnsure consistent framing, natural visual scale, balanced distribution, precise alignment, and clear subject separation from the background.\n\nEach focal element must remain visually distinct, fully visible, and deliberately positioned.\n\nMaintain a clean, organized composition with generous negative space, uncompromised margins, and optimal space for commercial copy.';
  }

  // 5. COMMERCIAL APPLICATION AND USABILITY
  const commBody = 'Design the collection for commercial use in social media platforms, mobile applications, website interfaces, dashboards, messaging systems, digital marketing materials, presentation graphics, and user interface design systems.\n\nPrioritize visual consistency, immediate recognition, scalability, versatility, and practical usability.';

  // 6. TECHNICAL REQUIREMENTS
  const fk = String(formatInfo?.key || 'Auto').toUpperCase();
  let techHeader = '**TECHNICAL VECTOR REQUIREMENTS**';
  let techBody = '';
  if (isIconOrSet || isVector) {
    techHeader = '**TECHNICAL VECTOR REQUIREMENTS**';
    let fmtNote = '';
    if (fk === 'SVG') {
      fmtNote = ' Scalable Vector Graphics (SVG) with clean XML structure, scalable viewBox coordinates, and pure alpha canvas transparency suitable for responsive UI/UX and web production.';
    } else if (fk === 'EPS') {
      fmtNote = ' High-resolution EPS-10 vector graphic with editable curves and CMYK/RGB compatibility suitable for professional print and digital licensing.';
    } else if (fk.includes('PNG')) {
      fmtNote = ' 300 DPI high-resolution PNG Transparan with true alpha channel transparency suitable for professional commercial licensing.';
    }
    techBody = 'Create clean, precise, scalable vector-style artwork with crisp edges, smooth contours, mathematically consistent geometry, and professional production quality.' + fmtNote + '\n\nUse a clean isolated presentation without unnecessary environmental elements, mockups, devices, interface screenshots, or decorative backgrounds.\n\nNo photorealism, no 3D rendering, no complex gradients, no unnecessary shadows, no distorted shapes, no inconsistent icon styles, no overlapping icons, no duplicated symbols, no text labels, no watermarks, and no recognizable third-party platform logos.';
  } else if (isPhoto) {
    techHeader = '**TECHNICAL PHOTOGRAPHIC REQUIREMENTS**';
    let fmtNote = fk.includes('JPEG') || fk.includes('JPG') ? ' High-resolution uncompressed JPEG / JPG in 24-bit sRGB color space suitable for professional commercial stock licensing.' : '';
    techBody = 'Create clean, high-resolution commercial stock photography with natural optical clarity, realistic depth of field, balanced exposure, and professional production quality.' + fmtNote + '\n\nUse a clean commercial stock presentation with balanced illumination, clean subject separation, and distraction-free background.\n\nNo deformation, no AI artifacts, no duplicated limbs, no distorted anatomy, no motion blur, no unnatural skin texture, no text labels, no watermarks, and no recognizable corporate logos or trademarks.';
  } else if (isFootage) {
    techHeader = '**TECHNICAL FOOTAGE REQUIREMENTS**';
    let bgNote = '';
    if (fk === 'GREEN SCREEN' || (fk.includes('GREEN') && fk.includes('SCREEN'))) {
      bgNote = ' Solid Green Screen (#00FF00) studio background. Uniform, evenly illuminated background with zero gradients, textures, shadows, or environmental distractions. Sharp subject separation and strict avoidance of green hues on the subject for clean conventional post-production green screen keying.';
    } else if (fk === 'CHROMA KEY' || (fk.includes('CHROMA') && fk.includes('KEY'))) {
      bgNote = ' Optimized high-contrast key studio backdrop (Chroma Green #00FF00, Chroma Blue #0000FF, or contrasting Custom key color providing contrast against the subject). Consistent solid backdrop without alpha transparency, engineered for clean edge extraction without color spill or contamination on the subject.';
    }
    techBody = 'Create clean, high-resolution commercial stock video footage (' + videoDuration + '-second duration) with smooth playback, stable perspective, and professional production quality.\n\nTarget video duration: ' + videoDuration + ' seconds. Maintain coherent animation timing and consistent motion pacing throughout the entire sequence. Ensure all essential visual actions and animation phases are completed naturally within the specified duration of ' + videoDuration + ' seconds. Preserve stable geometry, consistent perspective, and coherent temporal continuity with a seamless loop when appropriate.\n\nUse a clean commercial stock presentation with controlled camera movement, clean subject separation, and distraction-free background.' + bgNote + '\n\nNo sudden acceleration, no flickering, no morphing, no deformation, no jitter, no unnatural artifacts, no text labels, no watermarks, and no recognizable third-party platform logos.';
  } else {
    techHeader = '**TECHNICAL DIGITAL ARTWORK REQUIREMENTS**';
    techBody = 'Create clean, high-resolution digital artwork with crisp details, refined textures, smooth blending, and professional production quality.\n\nUse a clean isolated commercial presentation without unnecessary environmental clutter, mockups, or decorative distractions.\n\nNo blur, no compression artifacts, no distorted geometry, no inconsistent styles, no text labels, no watermarks, and no recognizable third-party platform logos.';
  }

  // 7. FINAL QUALITY STANDARD
  const assetPackName = isIconOrSet ? 'vector icon pack' : (isVector ? 'vector asset' : (isPhoto ? 'commercial photograph' : (isFootage ? 'commercial footage clip' : 'raster artwork')));
  const finalQuality = 'The final result must look like a professionally art-directed commercial stock ' + assetPackName + ', suitable for licensing and distribution on Adobe Stock, Shutterstock, and other professional stock asset marketplaces.';

  return [
    opening,
    '**CORE CONCEPT AND SEMANTIC ACCURACY**',
    coreConceptDesc,
    designLangHeader,
    designLangBody,
    compHeader,
    compBody,
    '**COMMERCIAL APPLICATION AND USABILITY**',
    commBody,
    techHeader,
    techBody,
    '**FINAL QUALITY STANDARD**',
    finalQuality
  ].join('\n\n');
}

// Test sample
const sampleIconItem = {
  idea: 'Vector Social Media Engagement Icons Set',
  description: 'Icons for like, comment, share, save, reaction'
};
const result = buildDynamicV170Prompt(sampleIconItem, 'Commercial Stock Vector Illustration', { key: 'SVG' }, 'Vector Illustration');
console.log('--- GENERATED PROMPT ---');
console.log(result);
console.log('------------------------');
console.log('Contains **CORE CONCEPT AND SEMANTIC ACCURACY**:', result.includes('**CORE CONCEPT AND SEMANTIC ACCURACY**'));
console.log('Contains **ICON DESIGN AND VISUAL LANGUAGE**:', result.includes('**ICON DESIGN AND VISUAL LANGUAGE**'));
console.log('Contains **COMPOSITION AND GRID ARRANGEMENT**:', result.includes('**COMPOSITION AND GRID ARRANGEMENT**'));
console.log('Contains **COMMERCIAL APPLICATION AND USABILITY**:', result.includes('**COMMERCIAL APPLICATION AND USABILITY**'));
console.log('Contains **TECHNICAL VECTOR REQUIREMENTS**:', result.includes('**TECHNICAL VECTOR REQUIREMENTS**'));
console.log('Contains **FINAL QUALITY STANDARD**:', result.includes('**FINAL QUALITY STANDARD**'));
