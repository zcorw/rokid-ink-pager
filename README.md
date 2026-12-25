# Rokid Ink Pager (`rokid-ink-pager`)

English · [简体中文](README.zh-CN.md)

This toolkit is released under the [Zero-Clause BSD License (0BSD)](LICENSE). You may use, modify, and redistribute it in commercial or closed-source Agents without attribution.

Dependency-free text wrapping, strict fixed-line CJK/Unicode pagination, UTF-16 anchor positioning, viewport geometry, interactive viewport height/position adjustment, cross-line highlight slicing, and a reusable 16-slot Ink text viewport component for Rokid AIUI Pages.

## Integrate into an Ink Agent

Requires Node.js 22+. Run from the root of an npm project containing `agent/app.json`:

```sh
npm install -D rokid-ink-pager
npx rokid-ink-pager init --with-component
npx rokid-ink-pager check
npm run build
```

Without `--with-component`, the CLI generates only the dependency-free single-file module `agent/lib/ink-pager.js`. With `--with-component`, it also syncs `agent/components/ink-text-viewport/index.ink`.

| Command | Purpose |
| --- | --- |
| `init [agent-dir] [--with-component]` | Generates `lib/ink-pager.js` (and optional `components/ink-text-viewport/index.ink`), writes `rokidInkPager` into `package.json`, and wires `rokid-ink-pager sync` into `prebuild`. |
| `sync [agent-dir] [--with-component] [--update]` | Refreshes generated files from the installed toolkit version. |
| `check [agent-dir] [--with-component]` | Read-only verification of generated files, SHA256 stamps, dependency declaration, and build scripts. |

**Tamper & Upgrade Protection.** Generated files carry a trailing SHA256 stamp. `sync` updates untouched copies automatically, refuses to overwrite locally edited copies unless `--update` is passed, and never overwrites unrelated files even with `--update`.

**Manual Sync / Bundler Usage.** You can run `node ../rokid-ink-pager/copy-to-agent.mjs ./agent [--with-component] [--update]` without touching `package.json`, or import directly from `rokid-ink-pager` in bundled/TypeScript projects (complete declarations in [types/index.d.ts](types/index.d.ts)).

## Core API Overview

- **Wrapping & Measurement**: `segmentGraphemes`, `measureGraphemeWidth`, `measureTextWidth`, `wrapLines`, `stripLineEnding`, `DEFAULT_OPENING`, `DEFAULT_CLOSING`.
  - Handles East Asian wide punctuation (`……`, `——`, `“”`, `·`, `°`, etc.), kinsoku opening/closing boundaries, multi-digit atomic markers (e.g. `[50]`), emoji/ZWJ/flag/combining clusters with a full fallback when `Intl.Segmenter` is absent, and strict zero-drop reconstruction (`lines.join('') === text`).
- **Pagination & Anchors**: `paginateText`, `paginateSections`, `validateTextSpans`, `buildAnnotatedPages`, `pageIndexForOffset`, `pageIndexForRange`, `pageIndexForSpan`, `spanForPage`, `createReflowAnchor`, `resolveReflowAnchor`, `PagerError`.
  - Strict fixed-line pagination, surrogate-pair boundary validation, inline prefix injection (`buildAnnotatedPages`) with exact UTF-16 coordinate remapping, and lossless round-trip reflow anchors.
- **Viewport Geometry & Static Slots**: `DEFAULT_GEOMETRY`, `resolveGeometry`, `getHostViewport`, `layoutForViewport`, `getAgentLayout`, `menuWindow`, `lineFields`, `highlightLineFields`, `MAX_READER_LINES`.
  - Computes safe column/row budgets (default 480×352 fallback, 20px body, 28px line height, 1-column safety margin, up to 16 slots) and projects UTF-16 highlight ranges into fixed scalar `line{n}Pre/Hl/Post` triplets.
- **Custom Viewport & Editor**: `resolveViewportBox`, `createViewportSettings`, `createViewportEditor`.
  - Persists custom viewport height and vertical offset with configurable `storageKey` and automatic session-memory fallback when storage is unavailable or throws.

## Development & Preview

```sh
npm run build
npm test
npm run preview:check
npm run preview
```

> Note: Browser-based native Ink preview validates template rendering, layout math, and keyboard/viewport interactions, but does not replace hardware verification of glasses font metrics or physical temple gestures.
