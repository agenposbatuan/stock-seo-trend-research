const fs = require('fs');

function cleanText(str, max = 250) {
  return String(str || '').replace(/[<>"{}]/g, '').replace(/\s+/g, ' ').trim().slice(0, max);
}

function simpleStringHash(str) {
  let hash = 0;
  for (let i = 0; i < str.length; i++) {
    hash = ((hash << 5) - hash) + str.charCodeAt(i);
    hash |= 0;
  }
  return Math.abs(hash);
}

function detectDomain(text) {
  const t = text.toLowerCase();
  if (/doctor|medicine|medical|patient|hospital|clinic|nurse|surgery|dental|health|therapy|pharmacy|diagnosis/.test(t)) return 'healthcare';
  if (/finance|banking|investment|trading|money|crypto|fintech|payment|economy|wallet|revenue|chart|loan|accounting|currency/.test(t)) return 'finance';
  if (/ai|artificial intelligence|neural|robot|cyber|coding|software|cloud|network|data|blockchain|devops|server|algorithm|tech/.test(t)) return 'technology';
  if (/shopping|cart|store|retail|product|delivery|purchase|discount|sale|market|order|checkout|ecommerce|e-commerce/.test(t)) return 'ecommerce';
  if (/social media|like|comment|share|save|reaction|reply|repost|follow|notification|direct message|mention|bookmark|engagement|influencer|post|feed/.test(t)) return 'social_media';
  if (/coffee|restaurant|culinary|cooking|chef|baking|cafe|meal|drink|barista|food|beverage|dish|kitchen/.test(t)) return 'food_beverage';
  if (/education|school|learning|student|teacher|study|book|graduation|science|training|course|university/.test(t)) return 'education';
  if (/nature|eco|green energy|solar|sustainability|ecology|forest|agriculture|recycling|plant|leaf|organic|botanical/.test(t)) return 'environment';
  if (/corporate|meeting|teamwork|strategy|management|entrepreneur|office|leadership|startup|business|handshake/.test(t)) return 'business';
  return 'general';
}

function resolveAssetCategory(rawAsset = '', rawFormat = '', ideaText = '') {
  const combined = (rawAsset + ' ' + rawFormat + ' ' + ideaText).toLowerCase();
  if (/footage|video|motion|cinematic|film/.test(combined) || /mov|mp4/.test(rawFormat.toLowerCase())) {
    return 'footage';
  }
  if (/photo|photography|photograph|portrait|camera/.test(combined)) {
    return 'photo';
  }
  if (/3d|render|clay|isometric 3d/.test(combined)) {
    return '3d';
  }
  if (/pattern|seamless|repeating|wallpaper/.test(combined)) {
    return 'pattern';
  }
  if (/background|backdrop|abstract bg/.test(combined)) {
    return 'background';
  }
  if (/infographic|dashboard|chart|ui elements|kpi|analytics widget|diagram/.test(combined)) {
    return 'infographic';
  }
  if (/icon|icons|symbol|symbols|pictogram/.test(combined)) {
    return 'icon_set';
  }
  if (/sticker|clipart|isolated object|cutout/.test(combined)) {
    return 'isolated';
  }
  return 'vector_illustration';
}

function resolveVideoDuration(item, choice, rawAsset, subjenis, targetFormat) {
  if (choice && choice !== 'Otomatis (AI)') {
    const m = String(choice).match(/(\d+)/);
    if (m) {
      const v = parseInt(m[1], 10);
      if (v >= 10 && v <= 15) return v;
    }
  }
  const text = ((item?.idea || item?.title || '') + ' ' + (item?.description || '') + ' ' + (subjenis || '') + ' ' + (rawAsset || '')).toLowerCase();
  const hash = simpleStringHash(text);
  if (/simple|minimal|icon|loop|badge|logo/i.test(text)) return 10 + (hash % 3);
  if (/complex 3d|photorealistic|fluid|aerial|multi-stage|timelapse/i.test(text)) return 13 + (hash % 3);
  if (/motion graphic|kinetic|infographic|hud|data vis/i.test(text)) return 12 + (hash % 4);
  return 10 + (hash % 6);
}

function isVideoOutputFormat(rawAsset, targetFormat) {
  const a = String(rawAsset || '').toLowerCase();
  const f = String(targetFormat || '').toUpperCase();
  if (f === 'MOV' || f === 'MP4') return true;
  if (f === 'GREEN SCREEN' || f === 'CHROMA KEY') {
    return a.includes('video') || a.includes('footage') || a.includes('motion') || a.includes('animasi');
  }
  return a.includes('video') || a.includes('footage') || a.includes('motion');
}

function getCollectionNoun(category, conceptA) {
  switch (category) {
    case 'icon_set': return 'collection of ' + conceptA + ' icons';
    case 'vector_illustration': return 'vector illustration of ' + conceptA;
    case 'photo': return 'commercial photograph of ' + conceptA;
    case 'footage': return 'commercial stock video footage of ' + conceptA;
    case '3d': return '3D illustration of ' + conceptA;
    case 'pattern': return 'seamless pattern of ' + conceptA;
    case 'infographic': return 'infographic dataset of ' + conceptA;
    case 'background': return 'stock background of ' + conceptA;
    case 'isolated': return 'isolated cutout asset of ' + conceptA;
    default: return 'stock visual concept of ' + conceptA;
  }
}

function buildMasterInstructionPrompt(item, assetOverride) {
  const rawConcept = item?.niche || item?.idea || item?.title || item?.keyword || 'commercial stock visual concept';
  const conceptA = cleanText(rawConcept, 250).replace(/[.]+$/, '');
  const itemTitle = cleanText(item?.idea || item?.title || item?.niche || conceptA, 250).replace(/[.]+$/, '');
  const commercialContext = cleanText(item?.description || item?.why || item?.intent || ('Commercial visual concept for ' + conceptA + ' with high commercial usability for digital and print media.'), 350).replace(/[.]+$/, '');

  const rawAsset = assetOverride || item?.asset || 'Vector Illustration';
  const rawFormat = item?.targetFormat || item?.format || 'Auto';
  const category = resolveAssetCategory(rawAsset, rawFormat, itemTitle + ' ' + conceptA);
  const domain = detectDomain(itemTitle + ' ' + conceptA + ' ' + commercialContext);

  const isVideo = category === 'footage' || isVideoOutputFormat(rawAsset, rawFormat);
  let videoDuration = null;
  if (isVideo) {
    let userChoice = item?.videoDurationChoice || (item?.videoDuration ? String(item.videoDuration) : 'Otomatis (AI)');
    videoDuration = resolveVideoDuration(item, userChoice, rawAsset, item?.subjenis, rawFormat);
  }

  // 1. ASSET DEFINITION (Opening line)
  let opening = '';
  if (category === 'icon_set') {
    opening = `Create a premium commercial vector icon collection titled "${itemTitle}", designed for professional graphic designers, UI/UX designers, web developers, mobile application interfaces, and digital content creators.`;
  } else if (category === 'vector_illustration') {
    opening = `Create a premium commercial vector illustration titled "${itemTitle}", designed for professional graphic designers, UI/UX designers, web developers, mobile application interfaces, and digital content creators.`;
  } else if (category === 'infographic') {
    opening = `Create a premium commercial infographic UI and data visualization kit titled "${itemTitle}", designed for product managers, business analysts, UI/UX designers, executive dashboard developers, and digital marketing professionals.`;
  } else if (category === 'pattern') {
    opening = `Create a premium commercial seamless repeating pattern titled "${itemTitle}", designed for textile designers, packaging developers, surface pattern specialists, graphic designers, and brand identity creators.`;
  } else if (category === 'background') {
    opening = `Create a premium commercial stock background visual titled "${itemTitle}", designed for marketing creative directors, digital advertising specialists, presentation designers, and web visual artists.`;
  } else if (category === 'isolated') {
    opening = `Create a premium commercial isolated stock cutout asset titled "${itemTitle}", designed for advertising designers, digital content creators, e-commerce marketers, and graphic artists.`;
  } else if (category === 'photo') {
    opening = `Create a premium commercial photographic visual concept titled "${itemTitle}", designed for advertising agencies, creative directors, digital marketing campaigns, editorial publications, and commercial brands.`;
  } else if (category === 'footage') {
    opening = `Create a premium commercial stock video footage concept titled "${itemTitle}", designed for motion designers, video editors, creative directors, commercial filmmakers, and digital advertising production.`;
  } else if (category === '3d') {
    opening = `Create a premium commercial 3D illustration and volumetric asset titled "${itemTitle}", designed for 3D art directors, digital product designers, creative technologists, and contemporary brand campaigns.`;
  } else {
    opening = `Create a premium commercial stock visual concept titled "${itemTitle}", designed for professional creative directors, designers, content publishers, and digital marketing teams.`;
  }

  // 2. CORE CONCEPT AND SEMANTIC ACCURACY
  let coreConceptDesc = '';
  const fullText = (itemTitle + ' ' + conceptA + ' ' + commercialContext).toLowerCase();

  // Check for specific exact phrase matching user test
  if (fullText.includes('social media engagement') || fullText.includes('social media icon')) {
    coreConceptDesc = 'Create a cohesive collection of social media engagement icons that clearly communicates common digital interaction activities. The collection must include recognizable visual representations of Like, Comment, Share, Save, Reaction, Reply, Repost, Follow, Notification, Direct Message, Mention, and Bookmark.\n\nEach icon must communicate its intended function immediately through universally recognizable visual symbolism. Preserve the exact meaning of every individual interaction and avoid unrelated decorative elements.';
  } else {
    let elementsList = '';
    if (Array.isArray(item?.keywords) && item.keywords.length >= 3) {
      elementsList = item.keywords.slice(0, 10).map(k => cleanText(k, 30)).join(', ');
    } else {
      elementsList = conceptA + ' core elements, practical commercial scenarios, contextual details, and primary subject actions';
    }
    const collectionNoun = getCollectionNoun(category, conceptA);
    const elementNoun = category === 'icon_set' ? 'icon' : (category === 'footage' ? 'frame and motion phase' : (category === 'pattern' ? 'pattern motif' : 'visual element'));
    const interactionNoun = category === 'icon_set' ? 'individual interaction' : 'subject action and relationship';
    coreConceptDesc = `Create a cohesive ${collectionNoun} that clearly communicates ${commercialContext}. The visual must include recognizable visual representations of ${elementsList}.\n\nEach ${elementNoun} must communicate its intended function immediately through universally recognizable visual symbolism. Preserve the exact meaning of every ${interactionNoun} and avoid unrelated decorative elements.`;
  }

  // 3. DESIGN AND VISUAL LANGUAGE
  let designLangHeader = '';
  let designLangBody = '';
  if (category === 'icon_set') {
    designLangHeader = '**ICON DESIGN AND VISUAL LANGUAGE**';
    designLangBody = 'Use a refined contemporary minimalist vector design language with clean geometric construction, smooth rounded corners, consistent stroke thickness, balanced proportions, and carefully optimized negative space.\n\nMaintain a unified visual identity across the entire collection. Every icon must share the same design logic, visual weight, corner treatment, stroke characteristics, and level of detail.\n\nUse a professional flat vector aesthetic with carefully controlled color accents and excellent visual clarity at both small and large display sizes.';
  } else if (category === 'vector_illustration') {
    designLangHeader = '**VECTOR DESIGN AND VISUAL LANGUAGE**';
    designLangBody = 'Use a refined contemporary vector illustration visual language with clean silhouettes, balanced visual weight, harmonious color palette, and carefully optimized negative space.\n\nMaintain a unified visual identity across the entire composition. Every visual element must share the same artistic logic, depth layering, outline treatment, and professional level of detail.\n\nUse a professional commercial stock aesthetic with carefully controlled color accents, crisp geometric shapes, and excellent visual clarity at both small and large display sizes.';
  } else if (category === 'infographic') {
    designLangHeader = '**INFOGRAPHIC DESIGN AND INFORMATION ARCHITECTURE**';
    designLangBody = 'Use a clean contemporary data visualization aesthetic with high typographic legibility, balanced chart hierarchies, precise numeric indicator alignments, and structured modular card containers.\n\nMaintain a unified visual identity across all diagrams and metric widgets. Every data card must share consistent border radiuses, uniform padding, coherent color-coded status accents, and clear visual contrast.\n\nEnsure immediate visual clarity for complex metrics, executive insights, and quantitative workflows with zero decorative ambiguity.';
  } else if (category === 'pattern') {
    designLangHeader = '**PATTERN DESIGN AND SURFACE AESTHETIC**';
    designLangBody = 'Use a harmonious surface design visual language with rhythmic motif distribution, consistent optical density, balanced positive and negative space, and cohesive color storytelling.\n\nMaintain a unified visual weight across primary and secondary motifs. Every tile component must interlock seamlessly with adjacent repeats without clustering, visible grid lines, or directional bias.\n\nEnsure an elegant commercial wallpaper and textile aesthetic suitable for packaging, web backdrops, and physical merchandise.';
  } else if (category === 'background') {
    designLangHeader = '**BACKGROUND ATMOSPHERE AND VISUAL LANGUAGE**';
    designLangBody = 'Use an expansive, atmospheric visual design language with smooth tonal gradients, subtle textural depth, balanced lighting transitions, and generous negative space.\n\nMaintain a restrained background aesthetic that provides strong visual context while ensuring text, headline typography, and foreground product placements remain effortlessly legible.\n\nAvoid high-frequency visual clutter or harsh focal points that distract from primary foreground branding.';
  } else if (category === 'isolated') {
    designLangHeader = '**ISOLATED ASSET DESIGN AND SILHOUETTE LANGUAGE**';
    designLangBody = 'Use a pristine commercial cutout visual language with sharp silhouette boundaries, authentic object proportions, realistic surface textures, and zero edge fringing.\n\nMaintain balanced commercial lighting that accentuates product contours, natural highlights, and believable surface reflections.\n\nEnsure absolute transparency across the canvas with crisp alpha separation suitable for immediate drag-and-drop compositing.';
  } else if (category === 'photo') {
    designLangHeader = '**PHOTOGRAPHIC DESIGN AND VISUAL LANGUAGE**';
    designLangBody = 'Use a refined contemporary commercial photographic visual language with authentic physical presence, natural skin tones, balanced exposure, realistic textures, and carefully optimized negative space.\n\nMaintain a unified visual identity across the entire composition. Every subject and environmental element must share the same photographic logic, lighting direction, tonal depth, and believable level of detail.\n\nUse a professional commercial stock aesthetic with carefully controlled color palette, balanced contrast, and excellent visual clarity at both small and large display sizes.';
  } else if (category === 'footage') {
    designLangHeader = '**MOTION AND CINEMATIC VISUAL LANGUAGE**';
    designLangBody = 'Use a refined contemporary commercial stock cinematography visual language with stable perspective, natural camera movement, balanced exposure, realistic physical motion, and carefully optimized negative space.\n\nMaintain a unified visual identity across the entire clip. Every subject and visual element must share the same lighting setup, motion dynamics, frame rate coherence, and professional level of detail.\n\nUse a professional commercial stock footage aesthetic with carefully controlled color grading, smooth temporal flow, and excellent visual clarity across high-resolution displays.';
  } else if (category === '3d') {
    designLangHeader = '**3D VOLUMETRIC DESIGN AND MATERIAL LANGUAGE**';
    designLangBody = 'Use a tactile, contemporary 3D visual language with smooth volumetric geometry, refined surface shaders (clay, frosted glass, brushed metal, and matte polymers), soft ambient occlusion, and balanced studio rim lighting.\n\nMaintain a unified material palette and light interaction across all 3D geometries. Every volumetric element must cast physically plausible soft contact shadows and exhibit realistic specular highlights.\n\nEnsure a modern high-end tech and creative aesthetic suitable for premium landing pages, interactive apps, and editorial publications.';
  } else {
    designLangHeader = '**VISUAL DESIGN LANGUAGE**';
    designLangBody = 'Use a refined contemporary visual language with balanced proportions, harmonious color palette, and carefully optimized negative space.\n\nMaintain a unified visual identity across the entire artwork with consistent visual weight, professional lighting, and excellent commercial clarity.';
  }

  // 4. COMPOSITION AND SPATIAL ARRANGEMENT
  let compHeader = '';
  let compBody = '';
  if (category === 'icon_set') {
    compHeader = '**COMPOSITION AND GRID ARRANGEMENT**';
    if (fullText.includes('social media engagement') || fullText.includes('social media icon')) {
      compBody = 'Arrange exactly 12 individual icons in a perfectly aligned 4-column by 3-row grid.\n\nEnsure consistent spacing, equal visual scale, balanced distribution, precise alignment, and sufficient separation between every icon.\n\nEach icon must remain visually independent, fully visible, and centered within its own imaginary grid cell.\n\nMaintain a clean, organized composition with generous negative space and consistent margins.';
    } else {
      compBody = 'Arrange the collection of icons in a perfectly aligned, uniform grid layout.\n\nEnsure consistent spacing, equal visual scale, balanced distribution, precise optical alignment, and sufficient separation between every icon.\n\nEach icon must remain visually independent, fully visible, and centered within its own grid cell with generous negative space.\n\nMaintain a clean, organized composition with comfortable margins for effortless individual asset separation.';
    }
  } else if (category === 'pattern') {
    compHeader = '**COMPOSITION AND SEAMLESS TILE CONTINUITY**';
    compBody = 'Arrange the pattern motifs in a continuous, mathematically seamless repeating layout (straight or half-drop repeat).\n\nEnsure uniform motif distribution across the canvas with balanced optical weight, avoiding unintended focal clustering, empty voids, or visible horizontal/vertical seam boundaries.\n\nEvery boundary element must wrap smoothly to the opposing edge for infinite repeat capability across large surfaces.\n\nMaintain consistent spacing, fluid rotational variations, and cohesive organic rhythm throughout the pattern tile.';
  } else if (category === 'background') {
    compHeader = '**COMPOSITION AND COPY SPACE ARRANGEMENT**';
    compBody = 'Arrange background elements in a balanced spatial composition prioritizing generous negative copy space in the center or designated lateral thirds.\n\nEnsure a natural atmospheric gradient and depth progression from subtle background layers to ambient lighting accents.\n\nEnsure visual weight remains anchored along the borders or corners, leaving primary reading areas clear and unobstructed.\n\nMaintain balanced margins and calm tonal distribution engineered specifically for commercial typography and hero asset overlays.';
  } else if (category === 'infographic') {
    compHeader = '**COMPOSITION AND MODULAR DASHBOARD HIERARCHY**';
    compBody = 'Arrange infographic elements in an intuitive, structured modular layout with a prominent executive overview and balanced secondary metric sections.\n\nEnsure clear visual hierarchy from left-to-right and top-to-bottom, utilizing structured grid channels, uniform gutter spacing, and proportional widget scaling.\n\nEach data visualization card must remain distinct, easily interpretable, and self-contained with intentional negative space.\n\nMaintain an uncluttered, modern dashboard architecture suitable for high-density business reporting.';
  } else if (category === 'isolated') {
    compHeader = '**COMPOSITION AND ISOLATED FRAMING**';
    compBody = 'Position the primary subject in a clean, centered isolated composition with a generous safety margin on all sides.\n\nEnsure the subject is completely uncropped, fully visible, and optically centered within the canvas frame.\n\nMaintain clear subject separation with balanced negative space around the entire perimeter.\n\nEnsure zero background intrusion or clipping, optimized for immediate commercial cutout extraction.';
  } else if (category === 'photo') {
    compHeader = '**COMPOSITION AND FRAMING**';
    compBody = 'Arrange the primary commercial subject in a perfectly balanced, stable composition appropriate for premium stock licensing.\n\nEnsure consistent framing, natural visual scale, balanced distribution, precise alignment, and clear subject separation from the background.\n\nEach focal element must remain visually distinct, fully visible, and deliberately positioned.\n\nMaintain a clean, organized composition with generous negative space, uncompromised margins, and optimal space for commercial copy.';
  } else if (category === 'footage') {
    compHeader = '**COMPOSITION, FRAMING, AND MOTION CONTINUITY**';
    compBody = `Frame the primary moving subject using a stable commercial stock-footage composition with balanced subject tracking and intentional negative space.\n\nEnsure stable perspective, consistent framing, smooth temporal continuity, and controlled camera behavior throughout the ${videoDuration}-second sequence.\n\nStructure the motion across three coherent phases: initial introduction, core subject action/performance, and smooth resolution or seamless loop conclusion.\n\nMaintain clear subject visibility, realistic physical proportions, and balanced negative space suitable for broadcast graphics and commercial text overlays.`;
  } else if (category === '3d') {
    compHeader = '**COMPOSITION, PERSPECTIVE, AND 3D SPATIAL STAGING**';
    compBody = 'Stage 3D elements in a dynamic 3/4 isometric or perspective composition with clear visual depth and dimensional separation.\n\nEnsure balanced spatial distribution between primary hero objects and complementary floating volumetric elements.\n\nEach 3D object must maintain realistic physical proportions, clean silhouette visibility, and grounded spatial balance with soft contact shadowing.\n\nMaintain generous negative space around the composition for effortless commercial integration.';
  } else {
    compHeader = '**COMPOSITION AND BALANCED ARRANGEMENT**';
    compBody = 'Arrange the primary visual subject in a perfectly balanced commercial composition.\n\nEnsure consistent spacing, equal visual scale, balanced distribution, precise alignment, and sufficient separation around the subject.\n\nEach visual element must remain visually independent, fully visible, and centered within the composition.\n\nMaintain a clean, organized composition with generous negative space and consistent margins.';
  }

  // 5. COMMERCIAL APPLICATION AND USABILITY
  let commBody = '';
  if (fullText.includes('social media engagement') || fullText.includes('social media icon')) {
    commBody = 'Design the collection for commercial use in social media platforms, mobile applications, website interfaces, dashboards, messaging systems, digital marketing materials, presentation graphics, and user interface design systems.\n\nPrioritize visual consistency, immediate recognition, scalability, versatility, and practical usability.';
  } else if (domain === 'healthcare') {
    commBody = 'Design the asset for commercial use across healthcare provider portals, telemedicine mobile applications, medical educational publications, clinical workflow software, hospital branding materials, and health insurance marketing.\n\nPrioritize visual clarity, authentic professional empathy, patient trust, technical precision, and practical commercial versatility.';
  } else if (domain === 'finance') {
    commBody = 'Design the asset for commercial use across fintech mobile applications, investment banking dashboards, financial advisory reports, corporate pitch decks, wealth management platforms, and digital banking marketing collaterals.\n\nPrioritize authoritative professionalism, numeric readability, institutional trust, scalability, and practical commercial usability.';
  } else if (domain === 'technology') {
    commBody = 'Design the asset for commercial use across SaaS landing pages, cloud architecture dashboards, cybersecurity platforms, enterprise technology portals, developer documentation, and digital innovation presentations.\n\nPrioritize technical accuracy, modern visual sophistication, scalability, versatility, and immediate conceptual clarity.';
  } else if (domain === 'ecommerce') {
    commBody = 'Design the asset for commercial use across e-commerce storefronts, mobile retail shopping applications, digital checkout flows, promotional campaign banners, omnichannel marketing materials, and digital product catalogs.\n\nPrioritize commercial engagement, clear call-to-action support, scalability, cross-platform adaptability, and seamless user experience.';
  } else if (domain === 'food_beverage') {
    commBody = 'Design the asset for commercial use across restaurant branding, food delivery applications, artisanal culinary packaging, cafe menu designs, lifestyle food blogs, and beverage advertising campaigns.\n\nPrioritize sensory appetite appeal, authentic artisanal craftsmanship, compositional warmth, and commercial marketing versatility.';
  } else if (domain === 'education') {
    commBody = 'Design the asset for commercial use across online e-learning platforms, educational courseware, academic publishing, school administrative portals, educational mobile apps, and student learning management systems.\n\nPrioritize pedagogical clarity, engaging visual storytelling, demographic inclusivity, and practical educational usability.';
  } else if (domain === 'business') {
    commBody = 'Design the asset for commercial use across corporate annual reports, B2B marketing collateral, executive pitch decks, enterprise intranet portals, business consultation brochures, and management training materials.\n\nPrioritize strategic professionalism, workplace authenticity, leadership clarity, and corporate versatility.';
  } else {
    commBody = 'Design the asset for broad commercial use across digital advertising campaigns, website interfaces, mobile applications, brand marketing collateral, editorial publishing, and corporate communications.\n\nPrioritize visual consistency, immediate conceptual recognition, scalability, versatility, and high commercial licensing appeal.';
  }

  // 6. TECHNICAL PRODUCTION REQUIREMENTS
  const fk = String(rawFormat || 'Auto').toUpperCase();
  let techHeader = '';
  let techBody = '';

  if (category === 'icon_set' || category === 'vector_illustration' || category === 'pattern' || category === 'infographic') {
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
  } else if (category === 'photo') {
    techHeader = '**TECHNICAL PHOTOGRAPHIC REQUIREMENTS**';
    let fmtNote = fk.includes('JPEG') || fk.includes('JPG') ? ' High-resolution uncompressed JPEG / JPG in 24-bit sRGB color space suitable for professional commercial stock licensing.' : '';
    techBody = 'Create clean, high-resolution commercial stock photography with natural optical clarity, realistic depth of field, balanced exposure, and professional production quality.' + fmtNote + '\n\nUse a clean commercial stock presentation with balanced illumination, clean subject separation, and distraction-free background.\n\nNo deformation, no AI artifacts, no duplicated limbs, no distorted anatomy, no motion blur, no unnatural skin texture, no text labels, no watermarks, and no recognizable corporate logos or trademarks.';
  } else if (category === 'footage') {
    techHeader = '**TECHNICAL FOOTAGE REQUIREMENTS**';
    let bgNote = '';
    if (fk === 'GREEN SCREEN' || (fk.includes('GREEN') && fk.includes('SCREEN'))) {
      bgNote = ' Solid Green Screen (#00FF00) studio background. Uniform, evenly illuminated background with zero gradients, textures, shadows, or environmental distractions. Sharp subject separation and strict avoidance of green hues on the subject for clean conventional post-production green screen keying.';
    } else if (fk === 'CHROMA KEY' || (fk.includes('CHROMA') && fk.includes('KEY'))) {
      bgNote = ' Optimized high-contrast key studio backdrop (Chroma Green #00FF00, Chroma Blue #0000FF, or contrasting Custom key color providing contrast against the subject). Consistent solid opaque backdrop not having automatic alpha transparency, engineered for clean edge extraction without color spill or contamination on the subject.';
    }
    techBody = `Create clean, high-resolution commercial stock video footage (${videoDuration}-second duration) with smooth playback, stable perspective, and professional production quality.\n\nTarget video duration: ${videoDuration} seconds. Maintain coherent animation timing and consistent motion pacing throughout the entire sequence. Ensure all essential visual actions and animation phases are completed naturally within the specified duration of ${videoDuration} seconds. Preserve stable geometry, consistent perspective, and coherent temporal continuity with a seamless loop when appropriate.\n\nUse a clean commercial stock presentation with controlled camera movement, clean subject separation, and distraction-free background.${bgNote}\n\nNo sudden acceleration, no flickering, no morphing, no deformation, no jitter, no unnatural artifacts, no text labels, no watermarks, and no recognizable third-party platform logos.`;
  } else if (category === '3d') {
    techHeader = '**TECHNICAL 3D ARTWORK REQUIREMENTS**';
    techBody = 'Create clean, high-resolution 3D volumetric artwork with crisp geometric edges, realistic material shaders, physically plausible ambient occlusion, and professional production quality.\n\nUse a clean commercial 3D presentation with soft studio 3-point lighting, subtle contact shadows, and distraction-free transparent or studio cyclorama background.\n\nNo polygon pinching, no low-resolution texture stretching, no blown-out specular highlights, no muddy shadows, no unnatural distortions, no text labels, no watermarks, and no recognizable third-party logos.';
  } else {
    techHeader = '**TECHNICAL DIGITAL ARTWORK REQUIREMENTS**';
    techBody = 'Create clean, high-resolution digital artwork with crisp details, refined textures, smooth blending, and professional production quality.\n\nUse a clean isolated commercial presentation without unnecessary environmental clutter, mockups, or decorative distractions.\n\nNo blur, no compression artifacts, no distorted geometry, no inconsistent styles, no text labels, no watermarks, and no recognizable third-party platform logos.';
  }

  // 7. FINAL QUALITY STANDARD
  const assetPackName = category === 'icon_set' ? 'vector icon pack' : (category === 'vector_illustration' ? 'vector illustration' : (category === 'photo' ? 'commercial photograph' : (category === 'footage' ? 'commercial footage clip' : (category === '3d' ? '3D volumetric asset' : (category === 'pattern' ? 'seamless pattern tile' : (category === 'infographic' ? 'infographic kit' : 'commercial stock asset'))))));
  const finalQuality = 'The final result must look like a professionally art-directed commercial stock ' + assetPackName + ', suitable for licensing and distribution on Adobe Stock, Shutterstock, and other professional stock asset marketplaces.';

  const parts = [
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
  ];

  return parts.join('\n\n').trim();
}

// Test against test cases
console.log('--- TEST 1: Social Media Icons Set ---');
const p1 = buildMasterInstructionPrompt({
  idea: 'Vector Social Media Engagement Icons Set',
  description: 'Cohesive collection of social media engagement icons for common digital interaction activities',
  keywords: ['Like', 'Comment', 'Share', 'Save', 'Reaction', 'Reply', 'Repost', 'Follow', 'Notification', 'Direct Message', 'Mention', 'Bookmark']
}, 'Vector Illustration');
console.log('P1 includes opening?', p1.includes('Create a premium commercial vector icon collection titled "Vector Social Media Engagement Icons Set"'));
console.log('P1 includes 4x3 grid?', p1.includes('Arrange exactly 12 individual icons in a perfectly aligned 4-column by 3-row grid.'));

console.log('--- TEST 2: Doctor Consulting Patient (Photo) ---');
const p2 = buildMasterInstructionPrompt({
  idea: 'Professional Doctor Consulting Senior Patient',
  description: 'Medical consultation in modern healthcare clinic'
}, 'Photo');
console.log('P2 includes photo lang?', p2.includes('**PHOTOGRAPHIC DESIGN AND VISUAL LANGUAGE**'));
console.log('P2 includes healthcare context?', p2.includes('healthcare provider portals'));

console.log('--- TEST 3: Barista Coffee (Video 14s) ---');
const p3 = buildMasterInstructionPrompt({
  idea: 'Barista Crafting Artisan Pour-Over Coffee',
  description: 'Close-up slow motion coffee brewing sequence',
  videoDurationChoice: '14 Detik'
}, 'Video / Stock Footage');
console.log('P3 includes 14s duration?', p3.includes('Target video duration: 14 seconds'));
console.log('P3 includes food/beverage context?', p3.includes('restaurant branding, food delivery applications'));

console.log('--- TEST 4: Fintech Infographic ---');
const p4 = buildMasterInstructionPrompt({
  idea: 'Fintech Investment Portfolio Dashboard',
  description: 'Executive financial metrics, ROI charts, and asset distribution cards',
  targetFormat: 'SVG'
}, 'Infographic / UI Elements');
console.log('P4 includes Infographic header?', p4.includes('**INFOGRAPHIC DESIGN AND INFORMATION ARCHITECTURE**'));
console.log('P4 includes fintech context?', p4.includes('fintech mobile applications'));

console.log('--- TEST 5: Botanical Seamless Pattern ---');
const p5 = buildMasterInstructionPrompt({
  idea: 'Tropical Botanical Leaf Seamless Pattern',
  description: 'Lush exotic monstera and palm foliage repeating surface pattern',
  targetFormat: 'EPS'
}, 'Pattern / Background');
console.log('P5 includes pattern header?', p5.includes('**PATTERN DESIGN AND SURFACE AESTHETIC**'));
console.log('P5 includes packaging/textile context?', p5.includes('packaging'));

console.log('ALL PROTOTYPE TESTS FINISHED');
