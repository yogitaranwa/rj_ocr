/* Run with:  node --test tests/ */
const test = require('node:test');
const assert = require('node:assert');
const A = require('../algorithms.js');
const D = require('../dictionary.js');
const X = require('../docx.js');

/* ---------- the five measures, against textbook answers ---------- */

test('Levenshtein matches published examples', () => {
  assert.equal(A.levenshtein('kitten', 'sitting'), 3);
  assert.equal(A.levenshtein('', 'abc'), 3);
  assert.equal(A.levenshtein('abc', ''), 3);
  assert.equal(A.levenshtein('same', 'same'), 0);
  assert.equal(A.levenshtein('flaw', 'lawn'), 2);
});

test('Hamming counts substitutions and refuses unequal lengths', () => {
  assert.equal(A.hamming('karolin', 'kathrin'), 3);
  assert.equal(A.hamming('1011101', '1001001'), 2);
  assert.equal(A.hamming('abc', 'ab'), null);
});

test('LCS length and LCS distance', () => {
  assert.equal(A.lcsLength('AGGTAB', 'GXTXAYB'), 4);      // GTAB
  assert.equal(A.lcsLength('abc', 'abc'), 3);
  assert.equal(A.lcsLength('abc', 'xyz'), 0);
  assert.equal(A.lcsDistance('abc', 'abd'), 1);
  assert.equal(A.lcsDistance('abc', 'ab'), 1);
});

test('Damerau counts an adjacent swap as one edit', () => {
  assert.equal(A.damerau('ca', 'ac'), 1);
  assert.equal(A.levenshtein('ca', 'ac'), 2);
  assert.equal(A.damerau('abcd', 'abdc'), 1);
});

test('Jaro and Jaro-Winkler match published examples', () => {
  assert.ok(Math.abs(A.jaro('MARTHA', 'MARHTA') - 0.9444) < 0.001);
  assert.ok(Math.abs(A.jaro('DIXON', 'DICKSONX') - 0.7667) < 0.001);
  assert.ok(Math.abs(A.jaroWinkler('MARTHA', 'MARHTA') - 0.9611) < 0.001);
  assert.ok(Math.abs(A.jaroWinkler('DIXON', 'DICKSONX') - 0.8133) < 0.001);
  assert.equal(A.jaro('abc', 'abc'), 1);
  assert.equal(A.jaro('', ''), 1);
});

/* ---------- Devanagari specifics ---------- */

test('graphemes keep matras with their consonant', () => {
  assert.deepEqual(A.graphemes('कि'), ['कि']);
  assert.deepEqual(A.graphemes('खम्मा'), ['ख', 'म्मा']);
  assert.equal(A.graphemes('कि').length, 1);
  assert.equal('कि'.length, 2);              // the naive way would say 2
});

test('normalize treats precomposed and decomposed nukta alike', () => {
  assert.equal(A.normalize('\u0958'), A.normalize('\u0915\u093C'));   // क़
  assert.equal(A.normalize('क्\u200Dष'), A.normalize('क्\u200Dष'));   // ZWJ preserved in the middle
  assert.equal(A.normalize('राम\u200B'), A.normalize('राम'));          // zero-width stripped
});

test('tokens give exact offsets and drop punctuation', () => {
  const text = 'खम्मा, घणी! म्हारो नाम रूपेश है।';
  const t = A.tokens(text);
  assert.deepEqual(t.map(x => x.word), ['खम्मा', 'घणी', 'म्हारो', 'नाम', 'रूपेश', 'है']);
  t.forEach(x => assert.equal(text.slice(x.start, x.end), x.word));
});

test('tokens keep hyphenated compounds together', () => {
  assert.deepEqual(A.tokens('कणी-कणी मीठो').map(t => t.word), ['कणी-कणी', 'मीठो']);
});

test('statistics are danda-aware', () => {
  const s = A.stats('खम्मा घणी। म्हारो नाम रूपेश है।');
  assert.equal(s.words, 6);
  assert.equal(s.sentences, 2);
  assert.equal(s.chars, 31);
  assert.ok(s.avgWordLength > 3);
});

test('score reports CER/WER for an OCR result', () => {
  const s = A.score('खम्मा घणी', 'खम्मा घनी');
  assert.equal(s.chars, 5);
  assert.equal(s.charErrors, 1);
  assert.ok(Math.abs(s.accuracy - 80) < 0.01);
  assert.equal(s.words, 2);
  assert.equal(s.wordErrors, 1);
});

/* ---------- suggestions and analysis ---------- */

test('suggest repairs a one-letter OCR slip', () => {
  const top = A.suggest('राजसथान', D.words, { limit: 3, maxDist: 2 });
  assert.equal(top[0].word, 'राजस्थान');
  assert.ok(top[0].dist <= 2);
});

test('suggest prefers the word that differs only by a look-alike pair', () => {
  // ि / ी is the classic OCR confusion
  const top = A.suggest('घनी', ['घणी', 'घना', 'धनी'], { limit: 3, maxDist: 2 });
  assert.equal(top[0].word, 'घणी');
});

test('suggest returns nothing for a word far from every entry', () => {
  assert.deepEqual(A.suggest('xyzzyq', D.words, { limit: 3, maxDist: 1 }), []);
});

test('analyseWord fills every metric and a verdict', () => {
  const ok = A.analyseWord('राजस्थान', D.words, { maxDist: 2 });
  assert.equal(ok.inDict, true);
  assert.equal(ok.verdict, 'correct');
  assert.equal(ok.levenshtein.dist, 0);
  assert.equal(ok.jaro.sim, 1);

  const typo = A.analyseWord('राजसथान', D.words, { maxDist: 2 });
  assert.equal(typo.inDict, false);
  assert.equal(typo.verdict, 'fix');
  assert.equal(typo.best.word, 'राजस्थान');
  assert.ok(typo.hamming.dist !== null);

  const junk = A.analyseWord('क्झ़गफ़', D.words, { maxDist: 1 });
  assert.equal(junk.verdict, 'unknown');
});

test('Marwari ळ / ण / ड़ forms win over the Hindi spelling', () => {
  assert.equal(A.isConfusion('ळ', 'ल'), true);
  assert.equal(A.analyseWord('अस्पताल', D.words, { maxDist: 2 }).best.word, 'अस्पताळ');
  assert.equal(A.analyseWord('बोलणालो', D.words, { maxDist: 2 }).best.word, 'बोलणाळो');
  assert.equal(A.analyseWord('बचावनो', D.words, { maxDist: 2 }).best.word, 'बचावणो');
  assert.equal(A.analyseWord('आपातकालीन', D.words, { maxDist: 2 }).best.word, 'आपातकाळीन');
});

test('a proper name is known, and never used as a correction', () => {
  const name = A.analyseWord('मनोज', D.words, { maxDist: 2 });
  assert.equal(name.inDict, true);
  assert.equal(name.verdict, 'correct');
  const noNames = D.entries.filter(e => e.cat !== 'name' && e.cat !== 'community').map(e => e.w);
  const r = A.analyseWord('मनोस', D.words, { maxDist: 2, suggestDict: noNames });
  assert.notEqual(r.best && r.best.word, 'मनोज');
});

test('a one-matra slip is still offered as a fix', () => {
  const r = A.analyseWord('घनी', D.words, { maxDist: 2 });
  assert.equal(r.verdict, 'fix');
  assert.equal(r.best.word, 'घणी');
});

test('analyseWord leaves Hamming empty when no candidate has the same length', () => {
  const r = A.analyseWord('अ', ['राजस्थान'], { maxDist: 1 });
  assert.equal(r.hamming.dist, null);
  assert.equal(r.verdict, 'unknown');
});

test('tidy removes OCR spacing noise without touching words', () => {
  assert.equal(A.tidy('  राम   राम  ।\n\n\n\nसीता '), 'राम राम।\n\nसीता');
});

/* ---------- dictionary data ---------- */

test('dictionary is well formed', () => {
  assert.ok(D.entries.length >= 600, 'expected 600+ entries, got ' + D.entries.length);
  const seen = new Set();
  D.entries.forEach(e => {
    assert.ok(e.w && e.w.trim(), 'entry without a word');
    assert.ok(e.hi, 'entry without a Hindi gloss: ' + e.w);
    assert.ok(e.cat, 'entry without a category: ' + e.w);
    assert.ok(D.categories.some(c => c.id === e.cat), 'unknown category ' + e.cat + ' on ' + e.w);
    assert.ok(!seen.has(e.w), 'duplicate word ' + e.w);
    seen.add(e.w);
  });
});

test('dictionary contains his original words', () => {
  ['खम्मा', 'घणी', 'पधारो', 'म्हारो', 'राजस्थान', 'तीज', 'ऊंट'].forEach(w => {
    assert.ok(D.words.includes(w), 'missing original word ' + w);
  });
});

/* ---------- docx writer ---------- */

test('docx builds a valid stored ZIP', () => {
  const bytes = X.build({ title: 'राजस्थानी OCR', text: 'खम्मा घणी\nदूसरी पंक्ति', pt: 11 });
  const sig = [0x50, 0x4b, 0x03, 0x04];
  assert.deepEqual(Array.from(bytes.slice(0, 4)), sig, 'not a ZIP');
  assert.ok(bytes.length > 2000);
  const text = Buffer.from(bytes).toString('utf8');
  assert.ok(text.includes('word/document.xml'));
  assert.ok(text.includes('[Content_Types].xml'));
  assert.ok(text.includes('खम्मा घणी'), 'Devanagari must survive UTF-8 encoding');
});

test('CRC-32 matches the standard check value', () => {
  assert.equal(X.crc32(X.utf8('123456789')), 0xCBF43926);
});

test('XML escaping keeps angle brackets out of the document body', () => {
  assert.equal(X.esc('a<b>&"c"'), 'a&lt;b&gt;&amp;&quot;c&quot;');
});

/* ---------- performance guard ---------- */

test('spell-checking a page stays interactive', () => {
  const sample = 'खम्मा घणी! म्हारो नाम रूपेश है। राजस्थान री धरती सोनारी है। म्हारै पधारो।'.repeat(6);
  const toks = A.tokens(sample);
  const t0 = Date.now();
  toks.forEach(t => A.analyseWord(t.word, D.words, { maxDist: 2 }));
  const ms = Date.now() - t0;
  assert.ok(ms < 8000, 'too slow: ' + toks.length + ' words took ' + ms + 'ms');
  console.log('      ' + toks.length + ' words vs ' + D.words.length + ' entries: ' + ms + ' ms');
});
