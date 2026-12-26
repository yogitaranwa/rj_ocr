// Builds forms.js: rule-based Marwari inflections from the glossed roots.
// Nothing here is a sourced word — every form is marked as generated.
const fs = require('fs');
const D = require('../dictionary.js');
const sourced = [];

const roots = new Map();                       // word -> {cat, src}
D.entries.forEach(e => roots.set(e.w, { cat: e.cat, src: 'curated' }));


const verbs = [], nouns = [], adjs = [];
for (const [w, meta] of roots) {
  if (meta.cat === 'verb') verbs.push(w);
  else if (meta.cat === 'adj' || meta.cat === 'color' || meta.cat === 'num') adjs.push(w);
  else nouns.push(w);
}

const forms = new Map();                       // form -> root
function add(f, root) {
  if (!f || f.length < 2 || f === root) return;
  if (!/^[\u0900-\u097F]+$/.test(f)) return;
  if (roots.has(f)) return;                    // a real headword wins
  if (!forms.has(f)) forms.set(f, root);
}

// ---- nouns / adjectives: gender + number + case endings ----
for (const w of nouns.concat(adjs)) {
  if (w.endsWith('ो')) {
    const stem = w.slice(0, -1);
    ['ा', 'े', 'ां', 'ै', 'ी', 'ीं'].forEach(s => add(stem + s, w));
  } else if (w.endsWith('ी')) {
    const stem = w.slice(0, -1);
    ['ी', 'ियां', 'ियों', 'ीयां'].forEach(s => add(stem + s, w));
  } else if (w.endsWith('ा')) {
    ['े', 'ों', 'ां'].forEach(s => add(w.slice(0, -1) + s, w));
  } else if (/[\u0915-\u0939]$/.test(w)) {     // consonant-final: घर -> घरां
    ['ां', 'ों', 'ै'].forEach(s => add(w + s, w));
  }
}

// ---- verbs: infinitive (…णो / …वो / …बो) -> core paradigm ----
const PRESENT = ['ूं', 'ै', 'ो', 'ां', 'ैं', 'े'];
const PAST = ['्यो', 'ी', '्या', 'ीं'];
const FUTURE = ['स्यूं', 'सी', 'सां'];
const IMPER = ['', 'ो', 'जो'];
const PART = ['तो', 'ती', 'ता', 'तीं'];
for (const w of verbs) {
  let stem = null;
  if (/(णो|नो)$/.test(w)) stem = w.slice(0, -2);
  else if (/(वो|बो)$/.test(w)) stem = w.slice(0, -2);
  if (stem && stem.length >= 2) {
    PRESENT.forEach(s => add(stem + s, w));
    PAST.forEach(s => add(stem + s, w));
    FUTURE.forEach(s => add(stem + s, w));
    IMPER.forEach(s => add(stem + s, w));
    PART.forEach(s => add(stem + s, w));
  } else if (w.endsWith('ो')) {
    const st = w.slice(0, -1);
    ['जो', 'स्यूं', 'सी', 'णो'].forEach(s => add(st + s, w));
  }
}

const list = Array.from(forms.keys()).sort((a, b) => a.localeCompare(b, 'hi'));
const out = {
  generatedAt: new Date().toISOString().slice(0, 10),
  note: 'Rule-based Marwari inflections generated from glossed roots. Not sourced words; no meanings attached.',
  count: list.length,
  forms: list
};
fs.writeFileSync(__dirname + '/../forms.js',
  '/*! rj_ocr / forms.js — generated Marwari inflections (rule-based, not sourced).\n' +
  '    Regenerate with tools/gen_forms.cjs. Each form points back to its root, which stays in dictionary.js. */\n' +
  'window.RJForms = ' + JSON.stringify(out) + ';\n');
// forms.json is a build artefact; forms.js is the file the app loads.
console.log(JSON.stringify({
  glossedRoots: roots.size, verbs: verbs.length, nouns: nouns.length, adjs: adjs.length,
  generatedForms: list.length, totalRecognition: roots.size + list.length
}, null, 1));
