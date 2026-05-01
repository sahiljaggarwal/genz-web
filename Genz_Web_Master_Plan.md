# Genz Reader Web (PWA) - Master Implementation Plan

This document serves as the ultimate source of truth for the Genz Reader Web project. It outlines the architecture, requirements, and roadmap from basic setup to advanced AI features.

## Project Vision
A "Local-first" premium reading platform that respects user privacy. All books and data are stored in the user's browser (IndexedDB). Online services are used **only** for AI-powered features like translation.

---

## 🛠 Tech Stack
- **Framework**: [Astro](https://astro.build/) (For maximum performance and Zero-JS baseline).
- **Styling**: [Tailwind CSS](https://tailwindcss.com/) (For modern, responsive UI).
- **State Management**: [Nanostores](https://github.com/nanostores/nanostores) (Framework-agnostic, extremely lightweight).
- **Storage**: [IndexedDB](https://developer.mozilla.org/en-US/docs/Web/API/IndexedDB_API) via **Dexie.js** (To store large EPUB files and user settings).
- **Reader Engine**: [EPUB.js](http://futurepress.github.io/epub.js/) (To parse and render EPUB files).
- **AI Integration**: Gemini API / OpenAI (For translation and summarization).
- **PWA**: `@vite-pwa/astro` (For offline support and installation).

---

## 🚀 Roadmap

### Phase 1: The Foundation (Basic)
- [ ] Initialize Astro project with Tailwind CSS.
- [ ] Setup PWA configuration (Manifest, Icons, Service Workers).
- [ ] Implement File Upload system (Drag & Drop EPUB files).
- [ ] **Storage Logic**: Create Dexie.js schemas to store `books`, `metadata`, and `user_settings`.

### Phase 2: Core Reading Experience
- [ ] **EPUB Renderer**: Integrate EPUB.js to display chapters.
- [ ] **Reader Controls**: Font size, Line height, Theme switching (Light/Dark/Sepia).
- [ ] **Bionic Reading Engine**: A custom JS algorithm that bolds the initial parts of words to increase reading speed.
- [ ] **Progress Tracking**: Save current page/chapter locally so the user can resume anytime.

### Phase 3: AI Power-up (The "Genz" Edge)
- [ ] **Selection Menu**: A custom popup when text is selected (Translate, Define, Summarize).
- [ ] **AI Translation Service**: 
    - Connect to Gemini API.
    - Implement "Hinglish" and "Hindi" translation modes.
    - **Caching**: Store translated paragraphs in IndexedDB to avoid redundant API calls.
- [ ] **AI Summarizer**: One-click summary of a chapter or selected text.

### Phase 4: UI/UX & Polish (Premium Feel)
- [ ] **View Transitions**: Use Astro's built-in View Transitions for app-like smooth animations between pages.
- [ ] **Library View**: A beautiful dashboard showing all uploaded books with covers.
- [ ] **Mobile Optimization**: Ensure the PWA feels exactly like a native app on iOS and Android.

### Phase 5: Advanced Features
- [ ] **Custom Fonts**: Allow users to upload their own `.ttf` or `.otf` fonts.
- [ ] **Export/Import**: Allow users to backup their IndexedDB data as a single file.
- [ ] **Multi-format Support**: Add PDF or TXT support in addition to EPUB.

---

## 🔒 Privacy & Data Policy
1. **Zero Server Storage**: No user books are ever uploaded to a server.
2. **Local Processing**: Bionic reading and text extraction happen 100% on the client side.
3. **Secure API Usage**: AI translation requests are sent via secure endpoints. API keys should be handled via environment variables (server-side) to prevent exposure.

## 🧠 Dev Notes (For Future AIs/Devs)
- When implementing **Bionic Reading**, do not break HTML tags. The algorithm must parse text nodes only.
- For **IndexedDB**, remember that storage limits depend on the browser, but generally allow several GBs—perfect for a library.
- Use **Astro Islands** (`client:load`) only for interactive parts (Reader, Settings). Keep the landing/library pages as static as possible.

---
*Created by Antigravity (AI) for the Genz Reader Project.*
