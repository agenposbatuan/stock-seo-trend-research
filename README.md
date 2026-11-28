# STOCK SEO TREND RESEARCH V1.7.0

A web application designed for microstock contributors (Adobe Stock, Freepik, Shutterstock, etc.) to discover trending niches, analyze commercial opportunities, extract signals from Google Trends, generate stock series, analyze images, and build production-ready stock prompts with commercial IP safety filtering.

---

## 🌟 Key Features

1. **🔥 Temukan Niche Trending (Trending Niche Discovery):**
   - Combines Google Trends Trending Now CSV signals with heuristic stock derivation.
   - Dynamic recommendation rotation with 5-session cooldown, novelty bonuses, repeat penalties, and batch diversity.
   - Master Idea Pool with manual "Ide Stock Berikutnya" batch rotation.

2. **🔎 Analisis Niche (Niche Analysis):**
   - In-depth commercial opportunity scoring, competition gap analysis, and asset suitability assessment.
   - Generates Adobe Stock titles, relevant commercial keywords, and production prompts.

3. **📈 Google Trends CSV — Real Signal Parser:**
   - Parses Google Trends exports directly: `Trend Query`, `Search Volume`, `Growth / Trend Status`, `Start Time`, `Related Queries`.
   - Classifies signals into:
     - `REAL SIGNAL`
     - `REAL SIGNAL → DERIVED NICHE`
     - `AI / ESTIMATED`

4. **🎯 Generator Seri Stock (Stock Series Generator):**
   - Automatically builds themed microstock series with diverse visual variations, filenames, titles, keywords, and prompts.
   - Instant CSV export formatted for batch stock contributors.

5. **🖼 Analisis Gambar (Image Analysis):**
   - Direct image inspection via Gemini Multimodal Vision API.
   - Extracts stock suitability ratings, SEO titles, top tags, metadata quality, and production reproduction prompts.

6. **⚙ API & Pengaturan (Settings & BYOK):**
   - Bring Your Own Key (BYOK) architecture for Google Gemini API (`gemini-3.5-flash-lite`, `gemini-3.5-flash`, `gemini-3.8-flash`).
   - API testing utility with error handling for quotas, invalid keys, and network timeouts.
   - Dual-language support (**Bahasa Indonesia** and **English**).

7. **🛡 Commercial Stock IP Safety Filter:**
   - Detects brand names, trademarks, crypto logos, and copyrighted character risks.
   - Automatically guides prompts toward 100% original, brand-free, generic commercial concepts.
   - Internal safety rules are automatically stripped before copying to the clipboard.

8. **🔗 Akses Cepat (Web Shortcuts):**
   - Quick-access drawer in the sidebar for tools like ChatGPT, Google Gemini, Google AI Studio, Adobe Stock Contributor, and custom user bookmarks.

---

## 🚀 How to Run

This is a standalone single-file web application with zero dependencies. No Node.js build, React, or backend server required.

Simply open `STOCK_SEO_TREND_RESEARCH_ANTIGRAVITY.html` or `index.html` in any modern web browser (Google Chrome, Microsoft Edge, Safari, Firefox).

### 🌐 Live on GitHub Pages
If GitHub Pages is enabled on the `main` branch, the app can be accessed directly at:
```text
https://agenposbatuan.github.io/stock-seo-trend-research/
```

---

## ⚖ Scoring Formula
$$\text{Priority} = (\text{Peluang} \times 40\%) + (\text{Komersial} \times 30\%) + (\text{Kecocokan Jenis Aset} \times 30\%)$$

*Note: Scores are decision-support heuristics, not actual sales predictions.*

---

## 📄 License
MIT License.
