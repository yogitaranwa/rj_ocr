# Rajasthani OCR

## Overview

RJ OCR turns a photo of a Marwari page into editable Devanagari text, checks that text against a 3,164-word Marwari list, lets the reader correct it, and puts the corrected words back on the scan so the page can be printed again looking like the original.

It is one page of plain HTML, CSS and JavaScript. There is no build step, no package manager and no backend, and nothing is uploaded anywhere: the folder is the whole application.

**Three steps.** Choose a photo (file, camera, drag-and-drop or paste), read it, fix the words and save.

**What comes out.** Editable text, live statistics, a per-word comparison of five string measures, `.txt`, `.docx`, `.json`, PDF, and a layout-preserving PDF that keeps the scan as its base.

**Three languages.** The whole interface switches between English, Hindi and Marwari from the first screen, and remembers the choice.

**Two modes.** *Simple* for a first-time reader: three big steps and nothing else. *Full* adds image clean-up, page-layout options, the reprint editor, the font lab, history and settings.

---

## Problem

Marwari is written in Devanagari, and the pages that need reading are paper: printed books, land and shop records, community histories, invitations, notices. Putting one of those through a general OCR tool leaves three gaps.

**There is no Marwari model.** Marwari is not Marathi, and `mar` is Marathi. No released Marwari recognition model exists anywhere, so every engine reading these pages is reading Devanagari script rather than Marwari words. The output looks right and goes wrong exactly where a reader would not notice: `ि/ी`, `ड़/ड`, `ळ/ल`.

**The output cannot be checked.** A wall of plain OCR text gives no way to tell which words are real Marwari and which are the engine's guess. The reader ends up checking every word with the same attention, which is the work the tool was meant to save.

**A correction destroys the page.** Fixing a word in a word processor fixes the word and loses the page: line breaks, spacing, the look of the printed sheet. Nothing can go back in place of the original.

The pages that need this most are usually private, so sending them to a server is not an option worth offering.

---

## Solution

One page that runs on the reader's own machine, built around the three gaps.

**Read with what exists, then do the language work locally.** The Devanagari script model reads the page. A 3,164-form Marwari word list then decides which of those words are real Marwari, and a set of known look-alike pairs decides what a doubtful word most likely should have been. That is how `अस्पताल` becomes the Marwari `अस्पताळ`.

**Show the working, per word.** Five string measures are computed for every word and laid side by side, each with the candidate it would have chosen, so the reader sees why a word was questioned instead of being told to trust a score. One suggestion is offered, and one click takes it.

**Put the words back on the page.** Every recognised word gets its own box on the scan, with its own ink measured, and is redrawn at the size that ink calls for. The result exports as a PDF, so a corrected page can be printed in place of the original.

**Keep it on the device.** No server, no account, no upload. The export formats are the only way text leaves the browser.

---

## Screenshots

### Choosing and reading

<p align="center">
  <img src="docs/screenshots/start.png" alt="Start screen: the heading, the three steps and the start button" width="820">
  <br>
  <sub>The first screen in Simple mode: three steps, one button, and the language switch in the header.</sub>
</p>

<p align="center">
  <img src="docs/screenshots/phone.png" alt="The same screen on a narrow phone viewport" width="230">
  <br>
  <sub>The same screen at 360 px wide: one column, no sideways scrolling, the same three steps.</sub>
</p>

### Checking and reprinting

<p align="center">
  <img src="docs/screenshots/input-output.png" alt="A Marwari page, the text the engine returned, and the reprint after one edit" width="860">
</p>

<p align="center">
  <img src="docs/screenshots/spellcheck.png" alt="The spell-check table: one row per word, five measures, a suggestion and a fix button" width="820">
  <br>
  <sub>शब्द जाँच: one row per word, each measure's own best candidate under its score, the suggestion, and one button to take it.</sub>
</p>

<p align="center">
  <img src="docs/screenshots/reprint.png" alt="Words laid back onto the scanned page, each in its own box" width="820">
  <br>
  <sub>The reprint: every word in its own box on the scan, redrawn at the size its ink measured, and still editable.</sub>
</p>

### Reference tools

<p align="center">
  <img src="docs/screenshots/dictionary.png" alt="The Marwari dictionary: counts, search, alphabet filter and word cards" width="820">
  <br>
  <sub>The word list: 3,164 recognised forms, 791 with meanings, search by word or by meaning, and a place for your own words.</sub>
</p>

<p align="center">
  <img src="docs/screenshots/font-lab.png" alt="The font lab: one sentence in seven fonts, each read back and scored" width="820">
  <br>
  <sub>The font lab: one sentence in seven fonts at 11 pt, each one read back for real and scored as character and word error.</sub>
</p>

---

## Features

| Area | What it does |
|---|---|
| **Input** | File picker, rear camera on a phone, drag-and-drop, clipboard paste, several photos queued in order |
| **Image clean-up** | 1–3× upscale, rotation, greyscale, contrast, black-and-white threshold, invert, with a live preview of exactly what the reader will see |
| **Recognition** | Devanagari + optional Latin, progress percentage, stop button, page-layout choice, per-word confidence |
| **Editing** | Free editing, words the reader was unsure about listed as tappable chips, Hindi read-aloud |
| **Spelling** | Five measures computed per word: Hamming, LCS, Levenshtein, Damerau, Jaro-Winkler, each showing the word it would have chosen, plus one suggestion and a one-click fix |
| **Reprint** | Every recognised word placed back on the scan as an editable box, then redrawn in a matched font and size and exported as PDF |
| **Word list** | 3,164 recognised forms, 791 with Hindi and English meanings, 25 categories, search by word or meaning, your own words, import and export |
| **Font lab** | Renders the same sentence in several fonts at 11 pt, reads each one for real, and scores character and word error |
| **Take it away** | Original file downloadable byte-for-byte, every output format separately, previews before download, last 20 runs kept on the device |
| **Accessibility** | 52 px targets, 15–24 px text, light/dark/high-contrast, keyboard shortcuts, screen-reader labels, no sideways scrolling at 360 px |

---

## How it works

### Reading the page

The photo is drawn to a canvas at up to 3× with the chosen clean-up applied, then handed to a recognition engine that runs in a web worker. The first use downloads the Devanagari model once; the service worker keeps it, so later runs work offline. Word positions come back with the text and are kept for the reprint step.

Marwari is written in Devanagari, and there is no separate Marwari recognition model anywhere, so the Devanagari model does the reading. The language work happens afterwards, in the word list.

### Comparing five measures

Every distance is computed on **grapheme clusters**, not code units. In Devanagari one visible letter can be several code points (`कि` is two code units, one letter), so a naive character count makes every result meaningless.

| Measure | What it counts |
|---|---|
| Hamming | Positions that differ between equal-length words; undefined otherwise |
| LCS | Insertions and deletions against the longest common subsequence |
| Levenshtein | Insertions, deletions and substitutions |
| Damerau | Levenshtein plus an adjacent swap (`िक` ↔ `कि`), a common reading slip |
| Jaro-Winkler | Similarity from 0 to 1, with a bonus for a shared prefix |

A suggestion is only offered when at least 60% of the characters survive the change, so a name is never "corrected" into an unrelated word. Known look-alike pairs (`ि/ी`, `ु/ू`, `श/ष`, `ण/न`, `ड़/ड`, `ळ/ल`) raise a candidate's rank, which is what turns `अस्पताल` into the Marwari `अस्पताळ`.

### Reprinting the page

Each word's own ink is measured inside its box: the dark pixels, not the box the layout engine reported. The replacement text is rendered off-screen, measured, and scaled until its ink height matches the original; then it is clipped to that box and pasted with ink left on ink left and ink bottom on ink bottom. A word that cannot be matched is reported as such instead of being forced.

### The word list

Two layers, kept apart on purpose:

- **Glossed entries**: 791 words, each with a Hindi meaning and an English gloss. These are the dictionary.
- **Generated forms**: 2,373 inflections derived from those roots by Marwari gender, number, case and verb rules. They are recognised, never given a meaning, and labelled as generated everywhere they appear.

The interface states both numbers, so a large recognition list never passes itself off as a large dictionary.

---

## Run it

There is nothing to build and nothing to install. The folder is the application; the only steps are getting it and serving it.

### 1. Get the folder

```bash
git clone https://github.com/yogitaranwa/rj_ocr rj_ocr
cd rj_ocr
```

If you were handed the archive instead of a URL, unzip it and `cd` into the folder. Nothing after this step changes.

### 2. Serve it on localhost

Double-clicking `index.html` will draw the page, but serve it over `http://localhost` to actually use it. A page opened from disk runs on an opaque origin, and three things depend on having a real one:

- **The service worker** only registers over `http:` or `https:`, so offline caching and the install prompt are dead on a `file://` page.
- **The paste button** uses the Clipboard API, which browsers only allow on a secure page. `http://localhost` counts as secure; `file://` does not.
- **The recognition engine** starts a background worker to run the model, and some browsers refuse to start one from a page with no origin.

From inside the project folder:

```bash
python3 -m http.server 8000
```

On Windows, use `py -m http.server 8000` if `python3` is not on the PATH. Any static file server does the same job; there is no build step to run first and no output directory to point at.

Then open <http://localhost:8000>.

### 3. Expect a download on the first read

The page itself needs no network. The first time you press read, the recognition engine (Tesseract.js 5.1.1, a pinned build from `cdn.jsdelivr.net`) and the Devanagari model are fetched, which takes a few seconds on a good connection. The service worker caches both, so every read after that works offline, including from the installed app. If the engine cannot be reached, the app says so and offers a retry rather than sitting there.

### 4. Which browser

Any current Chrome, Edge, Firefox or Safari. The engine needs WebAssembly and Web Workers, which all current browsers ship.

Chrome and Edge let the paste button read an image straight out of the clipboard. Where a browser or a permission setting refuses, the button says so, and Ctrl+V (`Cmd+V` on macOS) on the page, drag-and-drop, the file picker and the phone camera all still work.

Devanagari also needs a font with Devanagari coverage, which every current phone and the usual Windows and macOS installs include; a bare Linux machine may need a Devanagari font package. A font the machine does not have falls back to one it does, and the font lab will then score both the same.

### 5. Run the tests

```bash
node --test tests/*.test.cjs
```

Node 18 or newer, no dependencies and nothing to install. 26 tests cover the five measures against published values, Devanagari grapheme behaviour, token positions, statistics, error rates, suggestion ranking, the name-safety rule, Marwari look-alike corrections, word-list integrity, the document writer, and a speed guard.

### 6. Regenerate the word list, if you change the dictionary

```bash
node tools/gen_forms.cjs
```

This rebuilds `forms.js` from `dictionary.js` and prints the counts: glossed roots, verbs, nouns, adjectives, generated forms and the total the app recognises. Run it only after editing `dictionary.js`. `forms.js` is committed, so the app loads the committed file and never runs the generator itself.

---

## Structure

```
rj_ocr/
├── index.html            all markup, one page, inline icon sprite
├── style.css             three themes, big targets, print styles
├── hero.jpg              the picture behind the heading
├── app.js                interface: photos, reading, editing, reprint, lab, history
├── algorithms.js         the five measures, tokenising, statistics, suggestions
├── dictionary.js         the glossed word list, one line per word
├── forms.js              generated inflections (regenerate with tools/gen_forms.cjs)
├── strings.js            every interface string, English / Hindi / Marwari
├── docx.js               writes a real .docx (ZIP + OOXML), no library
├── pdf.js                writes a one-page image PDF, no library
├── sw.js                 offline cache
├── manifest.webmanifest  installable app
├── tools/gen_forms.cjs   rebuilds forms.js from dictionary.js
├── tests/                26 tests, run with node --test
└── docs/
    ├── screenshots/      the images in this file
    └── Technical-Documentation.md   how it is built, module by module
```

Twelve files make the app, four of them optional (`forms.js` loads after first paint, `hero.jpg` is only the picture behind the heading, `sw.js` and the manifest only matter when installed). Everything is plain script tags in dependency order, so there is no bundler and no import graph to resolve, and the files load in order even when the page is opened straight from disk. That is why the layout is flat: the smallest number of files that keeps the algorithms testable in Node, the strings editable in one place, and the writers independent of the interface.

---

## Privacy

No server, no account, no upload. Photos, text, the word list and history never leave the browser. The last run is kept in the browser's own storage on the device so a refresh does not lose work, and **Settings → Reset everything** wipes it. The only network requests the app makes after the page loads are the recognition engine and its model, fetched once and cached.

---

## Limits

- Recognition is good on clean print and weak on blurry photos, curved pages and handwriting. Read anything important once before you rely on it.
- No released Marwari recognition model exists; the Devanagari model reads the page and the Marwari word list does the language work.
- The 791 meanings are a starter set, not a complete dictionary. Words can be added in the app or in `dictionary.js`.
- The Marwari interface wording is provisional: 31 of the 150 interface strings are coined, marked in `strings.js`, and can be corrected in that one file.
- The reprint matches position and size, not typeface: a different font will never be pixel-identical to the scan.
- The first read needs a network connection for the engine and the model; after that the app runs offline.