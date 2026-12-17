# Third-Party Notices and Licenses

Original code authored for **ResiLens AI 2.0** is licensed under the root [MIT License](LICENSE). Third-party components, libraries, and fonts incorporated into or used by this repository remain governed by their own respective upstream licenses and are excluded from ResiLens AI's MIT License grant.

---

## 1. React Bits WebGL Background Components

The following animated WebGL2 background components originate from **React Bits** by David Haz:

- **Upstream Repository:** https://github.com/DavidHDev/react-bits
- **Website:** https://reactbits.dev/
- **Upstream License Reference:** https://github.com/DavidHDev/react-bits/blob/main/LICENSE.md (revision `d965399df489c7b8da3874e07d716c0d98ab39fd`, 2026-10-18, active at the time of integration into ResiLens AI 2.0 on 2026-12-17)

### Affected Files in This Repository

| Local File | Upstream Source (`DavidHDev/react-bits`) | Notes |
| :--- | :--- | :--- |
| `frontend/app/components/backgrounds/Grainient.jsx` | `src/content/Backgrounds/Grainient/Grainient.jsx` (latest upstream commit `2d616b2e0428225537d51d1ddaae00fa7f50b050`) | Adapted locally for `paused` / `prefers-reduced-motion` control, viewport/visibility pausing, and `onFallback` handling |
| `frontend/app/components/backgrounds/Grainient.css` | `src/content/Backgrounds/Grainient/Grainient.css` (commit `496968c4117e21278f13917201b7d615bc5e7450`) | Unmodified upstream stylesheet |
| `frontend/app/components/backgrounds/Aurora.jsx` | `src/content/Backgrounds/Aurora/Aurora.jsx` (commit `c11eb578ae1c50f0cc04116554a4f23d58ccb24f`) | Adapted locally for `paused` / `prefers-reduced-motion` control, viewport/visibility pausing, and `onFallback` handling |
| `frontend/app/components/backgrounds/Aurora.css` | `src/content/Backgrounds/Aurora/Aurora.css` (commit `482ab1cd3f567467a8dc9f49683bcefe54223e2c`) | Unmodified upstream stylesheet |
| `frontend/app/components/backgrounds/Silk.jsx` | `src/content/Backgrounds/Silk/Silk.jsx` (commit `c11eb578ae1c50f0cc04116554a4f23d58ccb24f`) | Adapted locally for `paused` / `prefers-reduced-motion` control, viewport/visibility pausing, and `onFallback` handling |
| `frontend/app/components/backgrounds/Silk.css` | `src/content/Backgrounds/Silk/Silk.css` (commit `482ab1cd3f567467a8dc9f49683bcefe54223e2c`) | Unmodified upstream stylesheet |

### Applicable Upstream License Text (Verbatim)

```text
MIT + Commons Clause License Condition v1.0

Copyright (c) 2026 David Haz

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

## Commons Clause Restriction

You may use this Software, including for any commercial purpose, **so long as you do not sell, sublicense, or redistribute the components themselves-whether alone, in a bundle, or as a ported version.**

The same restriction covers the React Bits tools (Background Studio, Texture Lab, Shape Magic, Center Stage, Sound Lab and any tools added later) and the sounds in the sound library. **You may not sell, sublicense, or redistribute the tools or the sounds themselves, or offer the tools or a substantially similar copy of them as a hosted service-whether alone, in a bundle, or as a ported version.**

What you make with the tools is yours to use. You can use exported code, images, videos, and audio files in any personal or commercial application, website, or product, including paid ones. **You may not sell or redistribute the exports on their own, either individually as the product itself, such as a sound, texture, background, or template pack.**

## No Warranty

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
```

---

## 2. Third-Party Packages & Fonts

- **Frontend Dependencies (`frontend/package.json` / `frontend/package-lock.json`):** `next`, `react`, `react-dom`, `firebase`, `lucide-react`, `react-icons`, `react-markdown`, `remark-gfm`, `tailwindcss`, `@tailwindcss/postcss`, `postcss`, `autoprefixer`, `typescript`, `eslint`, `eslint-config-next`, `@eslint/eslintrc`, and their transitive dependencies are licensed separately by their respective authors.
- **Backend Dependencies (`backend/requirements.txt`):** `fastapi`, `uvicorn`, `pymongo`, `pydantic`, `openai`, `python-dotenv`, `python-multipart`, `PyMuPDF`, `scikit-learn`, `python-docx`, `werkzeug`, `certifi`, `numpy`, `scipy`, `joblib`, `threadpoolctl`, `PyJWT`, `firebase-admin`, `reportlab`, `pytest`, `httpx`, and their transitive dependencies remain under their respective licenses (such as MIT, BSD-3-Clause, Apache-2.0, AGPL-3.0 / commercial options for PyMuPDF depending on distribution usage).
- **Fonts:** `Cormorant Garamond`, `Outfit`, and `JetBrains Mono` (loaded via `next/font/google` under the SIL Open Font License 1.1) and standard ReportLab PDF Type1 fonts (`Times`, `Helvetica`, `Courier`).
