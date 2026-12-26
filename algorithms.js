/*!
 * rj_ocr / algorithms.js
 * Pure text algorithms for Devanagari (Rajasthani) OCR post-processing.
 * No dependencies. Runs in the browser (window.RJAlgo) and in Node (module.exports).
 *
 * Everything works on GRAPHEME CLUSTERS, not UTF-16 code units, because in
 * Devanagari a single visible letter can be a base consonant plus matras
 * (क + ि = कि). Naive .length / charAt() distance gives nonsense there.
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) { module.exports = factory(); }
  else { root.RJAlgo = factory(); }
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';

  /* ------------------------------------------------------------------ *
   * 0. Text normalisation + tokenising
   * ------------------------------------------------------------------ */

  var ZW = /[\u200B\u200C\u200D\uFEFF\u00AD]/g;   // zero-width chars, soft hyphen
  var DANDA = /[\u0964\u0965]/g;                  // । ॥

  // Comparison form: decomposed, zero-width stripped, danda unified.
  // क़ (U+0958) and क + ़ (U+0915 U+093C) both end up identical here.
  var _nCache = new Map();
  function normalize(s) {
    if (s == null) return '';
    var key = typeof s === 'string' ? s : String(s);
    var hit = _nCache.get(key);
    if (hit !== undefined) return hit;
    var val = normalizeRaw(key);
    if (_nCache.size > 8000) _nCache.clear();
    _nCache.set(key, val);
    return val;
  }

  function normalizeRaw(s) {
    return String(s)
    .replace(ZW, '')
      .normalize('NFD')
      .replace(/\u0958/g, '\u0915\u093C')
      .replace(/\u0959/g, '\u0916\u093C')
      .replace(/\u095A/g, '\u0917\u093C')
      .replace(/\u095B/g, '\u091C\u093C')
      .replace(/\u095C/g, '\u0921\u093C')
      .replace(/\u095D/g, '\u0922\u093C')
      .replace(/\u095E/g, '\u092B\u093C')
      .replace(/\u095F/g, '\u092F\u093C')
      .replace(DANDA, '।');
  }

  // Display form: composed, zero-width stripped (what we show and save).
  function clean(s) {
    if (s == null) return '';
    return String(s).replace(ZW, '').replace(/\r\n?/g, '\n').normalize('NFC');
  }

  var segmenter = null;
  try {
    if (typeof Intl !== 'undefined' && Intl.Segmenter) {
      segmenter = new Intl.Segmenter('hi', { granularity: 'grapheme' });
    }
  } catch (e) { segmenter = null; }

  var _gCache = new Map();
  function graphemes(s) {
    s = s == null ? '' : String(s);
    if (!s) return [];
    var hit = _gCache.get(s);
    if (hit !== undefined) return hit;
    var out;
    if (segmenter) {
      out = [];
      for (var r of segmenter.segment(s)) out.push(r.segment);
    } else {
      out = s.match(/\P{M}\p{M}*|[\s\S]/gu) || [];
    }
    if (_gCache.size > 8000) _gCache.clear();
    _gCache.set(s, out);
    return out;
  }

  function glen(s) { return graphemes(s).length; }

  // Characters that never belong to a word token.
  var EDGE_PUNCT = '.,;:!?"\'`()[]{}<>«»“”‘’…—–-–/\\|*#@~^+=_₹$%&।॥०१२३४५६७८९0123456789';
  function trimEdges(tok) {
    var a = 0, b = tok.length;
    while (a < b && EDGE_PUNCT.indexOf(tok[a]) !== -1) a++;
    while (b > a && EDGE_PUNCT.indexOf(tok[b - 1]) !== -1) b--;
    return { text: tok.slice(a, b), offset: a };
  }

  var HAS_LETTER = /[\u0900-\u097F]|[A-Za-z]/;

  /**
   * Split text into word tokens WITH their exact positions, so the editor can
   * replace one occurrence without touching an identical word elsewhere.
   * @returns {{word:string,start:number,end:number,index:number}[]}
   */
  function tokens(text) {
    text = text == null ? '' : String(text);
    var out = [], m, re = /\S+/g, i = 0;
    while ((m = re.exec(text)) !== null) {
      var raw = m[0];
      if (!HAS_LETTER.test(raw)) continue;
      var t = trimEdges(raw);
      if (!t.text || !HAS_LETTER.test(t.text)) continue;
      var start = m.index + t.offset;
      out.push({ word: t.text, start: start, end: start + t.text.length, index: i++ });
    }
    return out;
  }

  function words(text) { return tokens(text).map(function (t) { return t.word; }); }

  /* ------------------------------------------------------------------ *
   * 1. The five classic distance / similarity measures
   *    (all on grapheme arrays)
   * ------------------------------------------------------------------ */

  // Hamming: number of positions where two EQUAL-LENGTH strings differ.
  // Returns null when lengths differ (the measure is undefined there).
  function hamming(a, b) {
    var x = Array.isArray(a) ? a : graphemes(a);
    var y = Array.isArray(b) ? b : graphemes(b);
    if (x.length !== y.length) return null;
    var d = 0;
    for (var i = 0; i < x.length; i++) if (x[i] !== y[i]) d++;
    return d;
  }

  // Longest common subsequence LENGTH (classic DP, rolling rows).
  function lcsLength(a, b) {
    var x = Array.isArray(a) ? a : graphemes(a);
    var y = Array.isArray(b) ? b : graphemes(b);
    if (!x.length || !y.length) return 0;
    var prev = new Array(y.length + 1).fill(0);
    var cur = new Array(y.length + 1).fill(0);
    for (var i = 1; i <= x.length; i++) {
      for (var j = 1; j <= y.length; j++) {
        cur[j] = x[i - 1] === y[j - 1]
          ? prev[j - 1] + 1
          : (prev[j] >= cur[j - 1] ? prev[j] : cur[j - 1]);
      }
      var t = prev; prev = cur; cur = t;
      cur.fill(0);
    }
    return prev[y.length];
  }

  // LCS distance = how many characters must be inserted/deleted.
  function lcsDistance(a, b) {
    var x = Array.isArray(a) ? a : graphemes(a);
    var y = Array.isArray(b) ? b : graphemes(b);
    return Math.max(x.length, y.length) - lcsLength(x, y);
  }

  // Levenshtein: insert / delete / substitute.
  function levenshtein(a, b) {
    var x = Array.isArray(a) ? a : graphemes(a);
    var y = Array.isArray(b) ? b : graphemes(b);
    var n = x.length, m = y.length;
    if (!n) return m;
    if (!m) return n;
    var prev = new Array(m + 1), cur = new Array(m + 1), i, j;
    for (j = 0; j <= m; j++) prev[j] = j;
    for (i = 1; i <= n; i++) {
      cur[0] = i;
      for (j = 1; j <= m; j++) {
        var cost = x[i - 1] === y[j - 1] ? 0 : 1;
        var del = prev[j] + 1, ins = cur[j - 1] + 1, sub = prev[j - 1] + cost;
        cur[j] = del < ins ? (del < sub ? del : sub) : (ins < sub ? ins : sub);
      }
      var t = prev; prev = cur; cur = t;
    }
    return prev[m];
  }

  // Damerau-Levenshtein (optimal string alignment: also counts transpositions,
  // e.g. िक <-> कि, a very common OCR slip).
  function damerau(a, b) {
    var x = Array.isArray(a) ? a : graphemes(a);
    var y = Array.isArray(b) ? b : graphemes(b);
    var n = x.length, m = y.length;
    if (!n) return m;
    if (!m) return n;
    var d = [], i, j;
    for (i = 0; i <= n; i++) { d[i] = new Array(m + 1); d[i][0] = i; }
    for (j = 0; j <= m; j++) d[0][j] = j;
    for (i = 1; i <= n; i++) {
      for (j = 1; j <= m; j++) {
        var cost = x[i - 1] === y[j - 1] ? 0 : 1;
        d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + cost);
        if (i > 1 && j > 1 && x[i - 1] === y[j - 2] && x[i - 2] === y[j - 1]) {
          d[i][j] = Math.min(d[i][j], d[i - 2][j - 2] + 1);
        }
      }
    }
    return d[n][m];
  }

  // Jaro similarity, 0..1 (1 = identical).
  function jaro(a, b) {
    var s1 = Array.isArray(a) ? a : graphemes(a);
    var s2 = Array.isArray(b) ? b : graphemes(b);
    var l1 = s1.length, l2 = s2.length;
    if (!l1 && !l2) return 1;
    if (!l1 || !l2) return 0;
    var range = Math.max(0, Math.floor(Math.max(l1, l2) / 2) - 1);
    var m1 = new Array(l1).fill(false), m2 = new Array(l2).fill(false);
    var matches = 0, i, j;
    for (i = 0; i < l1; i++) {
      var lo = Math.max(0, i - range), hi = Math.min(i + range + 1, l2);
      for (j = lo; j < hi; j++) {
        if (m2[j] || s1[i] !== s2[j]) continue;
        m1[i] = true; m2[j] = true; matches++; break;
      }
    }
    if (!matches) return 0;
    var t = 0, k = 0;
    for (i = 0; i < l1; i++) {
      if (!m1[i]) continue;
      while (!m2[k]) k++;
      if (s1[i] !== s2[k]) t++;
      k++;
    }
    var trans = t / 2;
    return (matches / l1 + matches / l2 + (matches - trans) / matches) / 3;
  }

  // Jaro-Winkler: Jaro with a bonus for a shared prefix (max 4 chars).
  function jaroWinkler(a, b, p) {
    var s1 = Array.isArray(a) ? a : graphemes(a);
    var s2 = Array.isArray(b) ? b : graphemes(b);
    var j = jaro(s1, s2);
    var prefix = 0, max = Math.min(4, s1.length, s2.length);
    for (var i = 0; i < max; i++) { if (s1[i] === s2[i]) prefix++; else break; }
    var scale = p == null ? 0.1 : p;
    return j + prefix * scale * (1 - j);
  }

  /* ------------------------------------------------------------------ *
   * 2. Rajasthani / Devanagari OCR confusion pairs
   *    Used to re-rank suggestions: a candidate that differs only by a
   *    known look-alike pair is far more likely to be the real word.
   * ------------------------------------------------------------------ */
  var CONFUSIONS = [
    ['ि', 'ी'], ['ु', 'ू'], ['े', 'ै'], ['ो', 'ौ'], ['ं', 'ँ'],
    ['श', 'ष'], ['श', 'स'], ['ण', 'न'], ['ड', 'ड़'], ['ढ', 'ढ़'],
    ['ब', 'व'], ['ज', 'ज़'], ['फ', 'फ़'], ['य', 'य़'], ['त', 'त़'],
    ['ळ', 'ल'], ['ळ', 'ड़'], ['ळ', 'ष'],
    ['क', 'क़'], ['ख', 'ख़'], ['ग', 'ग़'], ['द', 'ड'], ['ह', 'ह'],
    ['।', '.'], ['०', '0'], ['१', '1'], ['२', '2'], ['३', '3'],
    ['४', '4'], ['५', '5'], ['६', '6'], ['७', '7'], ['८', '8'], ['९', '9']
  ];
  var CONFUSION_SET = (function () {
    var set = Object.create(null);
    CONFUSIONS.forEach(function (p) {
      if (p[0] === p[1]) return;
      set[p[0] + '\u0000' + p[1]] = true;
      set[p[1] + '\u0000' + p[0]] = true;
    });
    return set;
  })();

  function isConfusion(x, y) {
    return !!(CONFUSION_SET[x + '\u0000' + y]);
  }

  /* ------------------------------------------------------------------ *
   * 3. Suggest the dictionary word a token was probably meant to be
   * ------------------------------------------------------------------ */

  /**
   * @param {string} word  the token as OCR produced it
   * @param {string[]} dict dictionary words
   * @param {{limit?:number,maxDist?:number,metric?:string}} [opts]
   * @returns {{word:string,dist:number,similarity:number,confusions:number}[]}
   */
  function suggest(word, dict, opts) {
    opts = opts || {};
    var limit = opts.limit || 3;
    var maxDist = opts.maxDist == null ? 3 : opts.maxDist;
    var w = graphemes(normalize(word));
    var wCP = Array.from(normalize(word));
    var out = [];
    if (!w.length || !dict || !dict.length) return out;
    var wnorm = normalize(word);

    for (var i = 0; i < dict.length; i++) {
      var cand = dict[i];
      var cn = normalize(cand);
      if (cn === wnorm) {
        out.push({ word: cand, dist: 0, similarity: 1, confusions: 0, simCP: 1, lenGap: 0 });
        continue;
      }
      var cg = graphemes(cn);
      if (Math.abs(cg.length - w.length) > maxDist) continue;
      var d = levenshtein(w, cg);
      if (d > maxDist) continue;
      var conf = 0;
      if (d > 0 && d <= 3 && w.length === cg.length) {
        for (var k = 0; k < w.length; k++) if (w[k] !== cg[k] && isConfusion(w[k], cg[k])) conf++;
      }
      out.push({ word: cand, dist: d, similarity: jaroWinkler(w, cg), confusions: conf, _cp: Array.from(cn) });
    }

    // Second pass: character-level overlap, only for the words that already
    // survived the edit-distance filter. This is what separates घणी from घर
    // when both are one edit away from घनी.
    out.forEach(function (p) {
      if (!p._cp) { p.simCP = 1; p.lenGap = 0; return; }
      var longest = Math.max(wCP.length, p._cp.length);
      p.simCP = longest ? 1 - levenshtein(wCP, p._cp) / longest : 0;
      p.lenGap = Math.abs(p._cp.length - wCP.length);
      delete p._cp;
    });

    out.sort(function (a, b) {
      if (a.dist !== b.dist) return a.dist - b.dist;
      if (b.simCP !== a.simCP) return b.simCP - a.simCP;
      if (b.confusions !== a.confusions) return b.confusions - a.confusions;
      if (b.similarity !== a.similarity) return b.similarity - a.similarity;
      return a.lenGap - b.lenGap;
    });
    return out.slice(0, limit);
  }

  /* ------------------------------------------------------------------ *
   * 4. Analyse one token against the whole dictionary, per metric
   * ------------------------------------------------------------------ */

  /**
   * For each of the four metrics find that metric's own best candidate, so the
   * comparison table shows what each algorithm would have chosen (that is the
   * point of the exercise) rather than one number repeated four times.
   */
  function analyseWord(word, dict, opts) {
    opts = opts || {};
    var maxDist = opts.maxDist == null ? 3 : opts.maxDist;
    var w = graphemes(normalize(word));
    var wnorm = normalize(word);
    var res = {
      word: word, inDict: false, length: w.length,
      hamming: { dist: null, match: null },
      lcs: { dist: null, match: null },
      levenshtein: { dist: null, match: null },
      jaro: { sim: 0, match: null },
      best: null, verdict: 'unknown'
    };
    var n = dict ? dict.length : 0, i, cand, cn, cg, d;
    for (i = 0; i < n; i++) {
      cand = dict[i];
      cn = normalize(cand);
      if (cn === wnorm) { res.inDict = true; }
      cg = graphemes(cn);
      var gap = Math.abs(cg.length - w.length);

      if (gap === 0) {
        d = hamming(w, cg);
        if (res.hamming.dist === null || d < res.hamming.dist) {
          res.hamming.dist = d; res.hamming.match = cand;
        }
      }
      if (gap <= maxDist + 1) {
        d = lcsDistance(w, cg);
        if (res.lcs.dist === null || d < res.lcs.dist) { res.lcs.dist = d; res.lcs.match = cand; }
        d = levenshtein(w, cg);
        if (res.levenshtein.dist === null || d < res.levenshtein.dist) {
          res.levenshtein.dist = d; res.levenshtein.match = cand;
        }
      }
      if (gap <= 4) {
        var s = jaroWinkler(w, cg);
        if (s > res.jaro.sim) { res.jaro.sim = s; res.jaro.match = cand; }
      }
    }
    var top = suggest(word, opts.suggestDict || dict, { limit: 1, maxDist: maxDist });
    res.best = top.length ? top[0] : null;

    // How much of the word actually survives the change, counted in
    // characters (code points). A short proper name must not be
    // "corrected" into an unrelated short word just because both are short.
    res.similarity = res.best ? res.best.simCP : 0;
    var lenGap = res.best ? res.best.lenGap : 99;

    if (res.inDict) res.verdict = 'correct';
    else if (res.best && res.best.dist <= maxDist && res.similarity >= 0.6 && lenGap <= 2) res.verdict = 'fix';
    else res.verdict = 'unknown';
    return res;
  }

  /* ------------------------------------------------------------------ *
   * 5. Document statistics (danda-aware) + accuracy scoring
   * ------------------------------------------------------------------ */

  // Code-point length: "खम्मा" counts as 6 characters (what a reader counts),
  // while distances use grapheme clusters (what a reader sees as one letter).
  function cpLen(s) { return Array.from(s == null ? '' : String(s)).length; }

  function stats(text) {
    text = text == null ? '' : String(text);
    var toks = tokens(text);
    var chars = cpLen(text);
    var charsNoSpace = cpLen(text.replace(/\s+/g, ''));
    var sentences = text.split(/[।॥.!?\n]+/).filter(function (s) { return s.trim().length > 0; });
    var letters = 0, longest = '';
    toks.forEach(function (t) {
      var g = cpLen(t.word);
      letters += g;
      if (g > cpLen(longest)) longest = t.word;
    });
    return {
      chars: chars,
      charsNoSpace: charsNoSpace,
      words: toks.length,
      uniqueWords: new Set(toks.map(function (t) { return normalize(t.word); })).size,
      sentences: sentences.length,
      lines: text.split('\n').length,
      avgWordLength: toks.length ? +(letters / toks.length).toFixed(2) : 0,
      longestWord: longest
    };
  }

  /**
   * Compare OCR output with the truth.
   * CER = grapheme edit distance / reference graphemes  (0 = perfect)
   * WER = token edit distance / reference tokens
   */
  function score(reference, hypothesis) {
    var ref = clean(reference).replace(/\s+/g, ' ').trim();
    var hyp = clean(hypothesis).replace(/\s+/g, ' ').trim();
    var refG = graphemes(ref), hypG = graphemes(hyp);
    var cer = refG.length ? levenshtein(refG, hypG) / refG.length : (hypG.length ? 1 : 0);
    var refW = ref ? ref.split(' ') : [];
    var hypW = hyp ? hyp.split(' ') : [];
    var wer = refW.length ? levenshtein(refW, hypW) / refW.length : (hypW.length ? 1 : 0);
    var lcs = lcsLength(refG, hypG);
    return {
      cer: +cer.toFixed(4),
      wer: +wer.toFixed(4),
      accuracy: +((1 - cer) * 100).toFixed(2),
      charErrors: levenshtein(refG, hypG),
      chars: refG.length,
      wordErrors: levenshtein(refW, hypW),
      words: refW.length,
      lcs: lcs
    };
  }

  /* ------------------------------------------------------------------ *
   * 6. OCR noise cleanup that is safe to apply automatically
   * ------------------------------------------------------------------ */

  function tidy(text) {
    return clean(text)
      .replace(/[ \t\u00A0]+/g, ' ')      // runs of spaces
      .replace(/ *\n */g, '\n')           // padding around newlines
      .replace(/\n{3,}/g, '\n\n')         // more than one blank line
      .replace(/ +([,.;:!?।॥])/g, '$1')   // space before punctuation
      .replace(/([,;:]){2,}/g, '$1')      // repeated commas
      .trim();
  }

  return {
    // text
    normalize: normalize, clean: clean, graphemes: graphemes, glen: glen, cpLen: cpLen,
    tokens: tokens, words: words, tidy: tidy, stats: stats, score: score,
    // distances
    hamming: hamming, lcsLength: lcsLength, lcsDistance: lcsDistance,
    levenshtein: levenshtein, damerau: damerau, jaro: jaro, jaroWinkler: jaroWinkler,
    // search
    suggest: suggest, analyseWord: analyseWord, isConfusion: isConfusion,
    CONFUSIONS: CONFUSIONS
  };
});
