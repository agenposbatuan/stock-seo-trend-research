const fs = require('fs');

// We will test all asset types and verify their prompts
const testCases = [
  {
    name: 'Social Media Icon Set (Test 1 check)',
    item: {
      idea: 'Vector Social Media Engagement Icons Set',
      description: 'Cohesive collection of social media engagement icons for common digital interaction activities',
      keywords: ['Like', 'Comment', 'Share', 'Save', 'Reaction', 'Reply', 'Repost', 'Follow', 'Notification', 'Direct Message', 'Mention', 'Bookmark']
    },
    asset: 'Vector Illustration',
    expect: ['Vector Social Media Engagement Icons Set', '**CORE CONCEPT AND SEMANTIC ACCURACY**', '**ICON DESIGN AND VISUAL LANGUAGE**', '**COMPOSITION AND GRID ARRANGEMENT**', 'Arrange exactly 12 individual icons in a perfectly aligned 4-column by 3-row grid.', '**COMMERCIAL APPLICATION AND USABILITY**', '**TECHNICAL VECTOR REQUIREMENTS**', '**FINAL QUALITY STANDARD**']
  },
  {
    name: 'Doctor Patient (Photo check)',
    item: {
      idea: 'Professional Doctor Consulting Senior Patient',
      description: 'Medical consultation in modern healthcare clinic'
    },
    asset: 'Photo',
    expect: ['Professional Doctor Consulting Senior Patient', '**PHOTOGRAPHIC DESIGN AND VISUAL LANGUAGE**', '**COMPOSITION AND FRAMING**', '**TECHNICAL PHOTOGRAPHIC REQUIREMENTS**', 'healthcare provider portals']
  },
  {
    name: 'Barista Coffee (Video 14s check)',
    item: {
      idea: 'Barista Crafting Artisan Pour-Over Coffee',
      description: 'Close-up slow motion coffee brewing sequence',
      videoDurationChoice: '14 Detik'
    },
    asset: 'Video / Stock Footage',
    expect: ['Barista Crafting Artisan Pour-Over Coffee', '**MOTION AND CINEMATIC VISUAL LANGUAGE**', '**TECHNICAL FOOTAGE REQUIREMENTS**', 'Target video duration: 14 seconds', 'animation timing and consistent motion pacing']
  },
  {
    name: 'Fintech Dashboard (Infographic check)',
    item: {
      idea: 'Fintech Investment Portfolio Dashboard',
      description: 'Executive financial metrics, ROI charts, and asset distribution cards',
      targetFormat: 'SVG'
    },
    asset: 'Infographic / UI Elements',
    expect: ['Fintech Investment Portfolio Dashboard', '**INFOGRAPHIC DESIGN AND INFORMATION ARCHITECTURE**', '**COMPOSITION AND MODULAR DASHBOARD HIERARCHY**', 'fintech mobile applications']
  },
  {
    name: 'Botanical Seamless Pattern (Pattern check)',
    item: {
      idea: 'Tropical Botanical Leaf Seamless Pattern',
      description: 'Lush exotic monstera and palm foliage repeating surface pattern',
      targetFormat: 'EPS'
    },
    asset: 'Pattern / Background',
    expect: ['Tropical Botanical Leaf Seamless Pattern', '**PATTERN DESIGN AND SURFACE AESTHETIC**', '**COMPOSITION AND SEAMLESS TILE CONTINUITY**']
  },
  {
    name: 'Cloud Computing 3D Render (3D check)',
    item: {
      idea: 'Cloud Computing Server Infrastructure 3D Icon',
      description: 'Volumetric floating 3D server rack with glowing cloud connectivity',
      targetFormat: 'PNG'
    },
    asset: '3D Render / Isolated 3D',
    expect: ['Cloud Computing Server Infrastructure 3D Icon', '**3D VOLUMETRIC DESIGN AND MATERIAL LANGUAGE**', '**COMPOSITION, PERSPECTIVE, AND 3D SPATIAL STAGING**', '**TECHNICAL 3D ARTWORK REQUIREMENTS**']
  }
];

console.log('Test cases prepared:', testCases.length);
