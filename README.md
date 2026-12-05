# Rikuto Mikado — Personal Portfolio

A command-palette portfolio covering my path across **Physical Infrastructure & Electrical Engineering**
and **Full-Stack Software Development**.

On desktop the whole site lives inside one fixed, hardware-style window that floats over a live field of
silver light waves; on phones it becomes a native, vertically scrolling app.

---

## ✨ Features

- **Fixed command-palette shell (desktop)** — a double-bezel window that keeps the exact same size and
  position on every page; only its centre scrolls. Phosphor-green instrument inside, cold monochrome
  outside.
- **Live wave field** — a zero-dependency HTML5 Canvas of layered sine waves in three depth tiers that
  gently bend away from the cursor (static under `prefers-reduced-motion`).
- **Vertical-first mobile** — native scrolling, a sticky top bar, a thumb-friendly home screen and a
  full-screen `[/]` search sheet.
- **Search everything** — sections, projects, essays, credentials, trajectory entries and study-log days,
  with `↑/↓`, `Enter`, `Esc`, `/` and `⌘K`.
- **Real URLs for every view** — `/about`, `/projects/<id>`, `/blog/<id>`, `/study-log`, … with browser
  Back/Forward and per-page scroll restoration.
- **Live study log** — weekly totals and categories pulled from my [typbox](https://typbox.me)
  account.
- **Copy as Markdown** — `[copy]` (or `⌘C`) copies the current page as Markdown, or its link.
- **Dark & light themes** and **English / 日本語**, both remembered between visits.
- **Accessible** — WCAG AA text contrast in both themes, keyboard navigation throughout, reduced-motion
  support.

---

## 🛠 Tech Stack

- **Framework**: [React 19](https://react.dev/)
- **Language**: [TypeScript](https://www.typescriptlang.org/)
- **Build Tool**: [Vite](https://vitejs.dev/)
- **Styling**: [Tailwind CSS v4](https://tailwindcss.com/)
- **Graphics**: HTML5 Canvas (custom `requestAnimationFrame` renderer)
- **Linting**: ESLint + typescript-eslint

No runtime dependencies beyond React.

---

## 🚀 Getting Started

```bash
npm install
npm run dev       # start the dev server
npm run build     # type-check and build to dist/
npm run preview   # serve the production build
npm run lint      # lint the project
```

The site uses client-side routing, so the host must serve `index.html` for unknown paths (SPA fallback).

---

## 📁 Project Structure

```text
src/
├── App.tsx              # shell, routing, search, keyboard, scroll memory
├── components/
│   ├── shell/           # top/bottom bars, root palette, search, wave canvases, brand mark
│   ├── views/           # about, trajectory, projects, blog, study log, contact, …
│   └── doc/             # shared document building blocks (titles, rows, media, spec tables)
├── data/                # all content: translations, essays, projects, credentials, links
├── hooks/               # theme, language, toast, list keyboard navigation
└── lib/                 # router, search index, study-log feed, tints, clipboard
```

---

## 📄 License

This project is licensed under the [MIT License](LICENSE).
