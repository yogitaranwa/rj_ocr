/*!
 * rj_ocr / app.js
 * The whole interface. No framework, no build step, no server.
 *
 * Sections:
 *   1  helpers + state + settings
 *   2  photos and image clean-up
 *   3  OCR (Tesseract.js, loaded on demand)
 *   4  editor, statistics, spell check, fixes
 *   5  speak, copy, export (.txt / .docx / PDF), share
 *   6  dictionary browser
 *   7  font & accuracy lab
 *   8  history, settings UI, keyboard, start-up
 */
(function () {
  'use strict';

  var A = window.RJAlgo, DICT = window.RJDict, DOCX = window.RJDocx;
  if (!A || !DICT) { document.body.innerHTML = '<p style="padding:2rem">फ़ाइलें लोड नहीं हुईं (algorithms.js / dictionary.js).</p>'; return; }

  /* ================= 1. helpers, state, settings ================= */

  function $(sel, root) { return (root || document).querySelector(sel); }
  function $$(sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); }
  function on(el, ev, fn, opts) { if (el) el.addEventListener(ev, fn, opts); }
  function el(tag, attrs, kids) {
    var n = document.createElement(tag);
    if (attrs) Object.keys(attrs).forEach(function (k) {
      if (k === 'text') n.textContent = attrs[k];
      else if (k === 'html') n.innerHTML = attrs[k];
      else if (k === 'class') n.className = attrs[k];
      else if (k.slice(0, 2) === 'on') n.addEventListener(k.slice(2), attrs[k]);
      else if (attrs[k] != null) n.setAttribute(k, attrs[k]);
    });
    (kids || []).forEach(function (k) { if (k) n.appendChild(typeof k === 'string' ? document.createTextNode(k) : k); });
    return n;
  }
  function debounce(fn, ms) {
    var t;
    return function () { var args = arguments, self = this; clearTimeout(t); t = setTimeout(function () { fn.apply(self, args); }, ms); };
  }

  var LS = {
    get: function (k, dflt) {
      try { var v = localStorage.getItem(k); return v == null ? dflt : JSON.parse(v); }
      catch (e) { return dflt; }
    },
    set: function (k, v) {
      try { localStorage.setItem(k, JSON.stringify(v)); return true; }
      catch (e) { return false; }
    }
  };

  var I18N = window.RJI18N || { en: {}, hi: {}, mw: {}, langs: [] };

  function detectLang() {
    var nav = (navigator.language || 'hi').toLowerCase();
    return nav.indexOf('en') === 0 ? 'en' : 'hi';
  }

  var DEFAULT_SETTINGS = {
    theme: 'light', mode: 'simple', fontSize: 17, voiceRate: 0.9,
    autoSave: true, maxDist: 2, langHin: true, langEng: false, psm: '3',
    lang: detectLang()
  };

  var S = {
    settings: Object.assign({}, DEFAULT_SETTINGS, LS.get('rjocr.settings.v1', {})),
    images: [],          // {file, url, name}
    pre: { scale: 2, rotate: 0, contrast: 1.3, threshold: 0, gray: true, invert: false },
    entries: [],         // dictionary entries incl. my words
    words: [],           // plain word list for the algorithms
    analysis: [],        // spell-check rows
    ocrWords: [],        // {text, conf, bbox}
    ocrScale: 1,         // preprocessing scale used for the last OCR
    ocrRotate: 0,
    lastOcrText: '',     // what the last OCR run produced
    history: LS.get('rjocr.history.v1', []),
    myWords: LS.get('rjocr.mywords.v1', []),
    undoText: null,
    busy: false,
    cancel: false,
    labRows: []
  };

  function saveSettings() { LS.set('rjocr.settings.v1', S.settings); }

  function t(key) {
    var lang = S.settings.lang || 'hi';
    var table = I18N[lang] || I18N.hi || {};
    return table[key] || (I18N.hi && I18N.hi[key]) || (I18N.en && I18N.en[key]) || key;
  }

  function applyLanguage(lang) {
    if (!I18N[lang]) lang = 'hi';
    S.settings.lang = lang;
    saveSettings();
    document.documentElement.setAttribute('lang', lang === 'en' ? 'en' : 'hi');
    document.documentElement.setAttribute('data-lang', lang);

    $$('[data-i18n]').forEach(function (node) {
      var v = t(node.getAttribute('data-i18n'));
      if (v) node.textContent = v;
    });
    $$('[data-i18n-ph]').forEach(function (node) {
      node.setAttribute('placeholder', t(node.getAttribute('data-i18n-ph')));
    });

    document.title = t('hero.title') + ' — ' + t('app.tagline');
    var sel = $('#setLang');
    if (sel) sel.value = lang;
    var top = $('#langTop');
    if (top) top.value = lang;

    // parts of the page that are built in JS
    if (S.entries.length) { buildCatSelect(); buildLetters(); renderDict(); }
    if (S.analysis.length) renderTable();
    if (S.history) renderHistory();
    updateLexStats();
    setStatus(t('msg.ready') || $('#statusText').textContent);
  }

  function buildLangSelect() {
    var sel = $('#setLang');
    if (!sel) return;
    sel.innerHTML = '';
    (I18N.langs || []).forEach(function (l) {
      sel.appendChild(el('option', { value: l.id, text: l.label }));
    });
    sel.value = S.settings.lang || 'hi';
  }

  function toast(msg, ms) {
    var t = $('#toast');
    t.textContent = msg;
    t.classList.add('show');
    clearTimeout(toast._t);
    toast._t = setTimeout(function () { t.classList.remove('show'); }, ms || 2600);
  }

  function setStatus(text, kind) {
    var s = $('#statusText');
    s.textContent = text;
    s.className = 'status' + (kind ? ' ' + kind : '');
  }

  function setProgress(fraction, label, barEl) {
    var pct = Math.max(0, Math.min(100, Math.round(fraction * 100)));
    var bar = barEl || $('#progressBar');
    if (bar) bar.style.width = pct + '%';
    var wrap = $('.progress[role="progressbar"]');
    if (wrap) wrap.setAttribute('aria-valuenow', String(pct));
    if (label) setStatus(label);
  }

  /* ---- theme / mode / text size ---- */
  var FONTS = [
    { id: 'Noto Sans Devanagari', label: 'Noto Sans Devanagari (open, bundled in most Linux/Android)' },
    { id: 'Nirmala UI', label: 'Nirmala UI (Windows 8+)' },
    { id: 'Mangal', label: 'Mangal (Windows)' },
    { id: 'Kokila', label: 'Kokila (Windows)' },
    { id: 'Aparajita', label: 'Aparajita (Windows)' },
    { id: 'Utsaah', label: 'Utsaah (Windows)' },
    { id: 'Sanskrit Text', label: 'Sanskrit Text (Windows)' },
    { id: 'Noto Serif Devanagari', label: 'Noto Serif Devanagari (open)' },
    { id: 'Kohinoor Devanagari', label: 'Kohinoor Devanagari (macOS/iOS)' },
    { id: 'Devanagari Sangam MN', label: 'Devanagari Sangam MN (macOS)' }
  ];

  // Is a family actually installed? Compare the width of a test string in
  // that family against a deliberately absent one.
  function fontAvailable(family) {
    try {
      var c = document.createElement('canvas').getContext('2d');
      var text = 'खम्मा घणी राजस्थान';
      c.font = '32px "__rj_missing_font__"';
      var base = c.measureText(text).width;
      c.font = '32px "' + family + '", "__rj_missing_font__"';
      return Math.abs(c.measureText(text).width - base) > 0.5;
    } catch (e) { return false; }
  }

  function buildFontSelect() {
    var sel = $('#setEditorFont');
    if (!sel) return;
    sel.innerHTML = '';
    FONTS.forEach(function (f) {
      var ok = fontAvailable(f.id);
      sel.appendChild(el('option', {
        value: f.id,
        text: f.id + (ok ? '' : ' — इस डिवाइस पर नहीं')
      }));
    });
    sel.value = S.settings.font || 'Noto Sans Devanagari';
    if (!fontAvailable(sel.value)) sel.value = 'Noto Sans Devanagari';
  }

  function applyFont(family) {
    S.settings.font = family;
    document.documentElement.style.setProperty('--dev',
      '"' + family + '", "Noto Sans Devanagari", "Nirmala UI", Mangal, system-ui, sans-serif');
    saveSettings();
  }

  function icon(name, cls) {
    return '<svg class="' + (cls || 'ico') + '" aria-hidden="true"><use href="#i-' + name + '"></use></svg>';
  }

  function applyTheme(theme) {
    document.documentElement.setAttribute('data-theme', theme);
    S.settings.theme = theme;
    var btn = $('#themeToggle');
    var name = theme === 'dark' ? 'sun' : theme === 'contrast' ? 'contrast' : 'moon';
    btn.innerHTML = icon(name) + '<span class="sr-only">Theme: ' + theme + '</span>';
    btn.setAttribute('aria-label', 'Theme: ' + theme);
    var sel = $('#setTheme');
    if (sel) sel.value = theme;
    saveSettings();
  }

  function applyMode(mode) {
    document.body.setAttribute('data-mode', mode);
    S.settings.mode = mode;
    $('#modeLabel').textContent = mode === 'pro' ? 'पूरा' : 'आसान';
    saveSettings();
  }

  function applyFontSize(px) {
    S.settings.fontSize = px;
    document.documentElement.style.setProperty('--fs', px + 'px');
    var r = $('#setFontSize');
    if (r) r.value = String(px);
    saveSettings();
  }

  /* ================= 2. photos and image clean-up ================= */

  function addFiles(list) {
    var added = 0;
    Array.prototype.forEach.call(list || [], function (f) {
      if (!f || !/^image\//.test(f.type)) return;
      S.images.push({ file: f, url: URL.createObjectURL(f), name: f.name || 'photo' });
      added++;
    });
    if (added) {
      renderThumbs();
      rememberPhoto();
      toast(added + ' · ' + t('step2.run'));
    } else if (list && list.length) {
      toast(t('msg.needPhoto'));
    }
  }

  function renderThumbs() {
    var box = $('#thumbs');
    box.innerHTML = '';
    S.images.forEach(function (img, i) {
      var card = el('div', { class: 'thumb' }, [
        el('img', { src: img.url, alt: img.name }),
        el('div', { class: 'cap', text: img.name }),
        el('button', {
          type: 'button', title: 'हटाओ', 'aria-label': 'हटाओ ' + img.name,
          onclick: function () { removeImage(i); }
        }, ['✕'])
      ]);
      box.appendChild(card);
    });
    var has = S.images.length > 0;
    $('#recognizeBtn').disabled = !has || S.busy;
    var di = $('#downloadInput'), pi = $('#previewInput');
    if (di) di.disabled = !has;
    if (pi) pi.disabled = !has;
    $('#imgSummary').textContent = has
      ? S.images.length + ' तस्वीर · ' + (S.images.length > 1 ? 'एक के बाद एक पढ़ी जाएँगी' : 'पढ़ने को तैयार')
      : '';
    if (has) drawPreview();
  }

  function removeImage(i) {
    try { URL.revokeObjectURL(S.images[i].url); } catch (e) {}
    S.images.splice(i, 1);
    renderThumbs();
  }

  function loadImage(url) {
    return new Promise(function (resolve, reject) {
      var img = new Image();
      img.onload = function () { resolve(img); };
      img.onerror = function () { reject(new Error('image load failed')); };
      img.src = url;
    });
  }

  // Draw the chosen photo with the current clean-up settings.
  function preprocess(img, o) {
    var w = Math.max(1, Math.round(img.naturalWidth * o.scale));
    var h = Math.max(1, Math.round(img.naturalHeight * o.scale));
    var rot = ((o.rotate % 360) + 360) % 360;
    var swap = rot === 90 || rot === 270;
    var c = document.createElement('canvas');
    c.width = swap ? h : w;
    c.height = swap ? w : h;
    var ctx = c.getContext('2d', { willReadFrequently: true });
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, c.width, c.height);
    ctx.save();
    ctx.translate(c.width / 2, c.height / 2);
    ctx.rotate(rot * Math.PI / 180);
    ctx.drawImage(img, -w / 2, -h / 2, w, h);
    ctx.restore();

    var needPixels = o.gray || o.threshold > 0 || o.invert || o.contrast !== 1;
    if (!needPixels) return c;

    var data = ctx.getImageData(0, 0, c.width, c.height);
    var px = data.data, i, v, forceGray = o.gray || o.threshold > 0 || o.invert;
    for (i = 0; i < px.length; i += 4) {
      v = 0.299 * px[i] + 0.587 * px[i + 1] + 0.114 * px[i + 2];
      if (forceGray) {
        if (o.contrast !== 1) v = (v - 128) * o.contrast + 128;
        if (o.threshold > 0) v = v >= o.threshold ? 255 : 0;
        if (o.invert) v = 255 - v;
        px[i] = px[i + 1] = px[i + 2] = Math.max(0, Math.min(255, v));
      } else if (o.contrast !== 1) {
        px[i] = Math.max(0, Math.min(255, (px[i] - 128) * o.contrast + 128));
        px[i + 1] = Math.max(0, Math.min(255, (px[i + 1] - 128) * o.contrast + 128));
        px[i + 2] = Math.max(0, Math.min(255, (px[i + 2] - 128) * o.contrast + 128));
      }
      px[i + 3] = 255;
    }
    ctx.putImageData(data, 0, 0);
    return c;
  }

  var drawPreview = debounce(function () {
    if (!S.images.length) { var pc = $('#preCanvas'); pc.width = 0; pc.height = 0; return; }
    loadImage(S.images[0].url).then(function (img) {
      var out = preprocess(img, S.pre);
      var pc = $('#preCanvas');
      pc.width = out.width;
      pc.height = out.height;
      pc.getContext('2d').drawImage(out, 0, 0);
      pc.style.width = '100%';
      pc.style.height = 'auto';
    }).catch(function () {});
  }, 120);

  function readPreControls() {
    S.pre.scale = parseFloat($('#scaleRange').value);
    S.pre.rotate = parseInt($('#rotateSel').value, 10);
    S.pre.contrast = parseFloat($('#contrastRange').value);
    S.pre.threshold = parseInt($('#thresholdRange').value, 10);
    S.pre.gray = $('#grayChk').checked;
    S.pre.invert = $('#invertChk').checked;
    $('#scaleOut').textContent = S.pre.scale + '×';
    $('#contrastOut').textContent = S.pre.contrast.toFixed(1);
    $('#thresholdOut').textContent = S.pre.threshold === 0 ? 'बंद' : String(S.pre.threshold);
    drawPreview();
  }

  /* ================= 3. OCR ================= */

  var tessPromise = null, worker = null, workerLangs = '';

  var TESS_URL = 'https://cdn.jsdelivr.net/npm/tesseract.js@5.1.1/dist/tesseract.min.js';
  var TESS_SRI = 'sha384-GJqSu7vueQ9qN0E9yLPb3Wtpd7OrgK8KmYzC8T1IysG1bcvxvIO4qtYR/D3A991F';

  function loadTesseract() {
    if (window.Tesseract) return Promise.resolve(window.Tesseract);
    if (tessPromise) return tessPromise;
    tessPromise = new Promise(function (resolve, reject) {
      var done = false;
      var timer = setTimeout(function () {
        if (done) return;
        done = true;
        reject(new Error('CDN_TIMEOUT'));
      }, 20000);
      var s = document.createElement('script');
      s.src = TESS_URL;
      s.async = true;
      s.crossOrigin = 'anonymous';
      s.integrity = TESS_SRI;          // pinned file, verified by the browser
      s.onload = function () {
        if (done) return;
        done = true; clearTimeout(timer);
        window.Tesseract ? resolve(window.Tesseract) : reject(new Error('CDN_EMPTY'));
      };
      s.onerror = function () {
        if (done) return;
        done = true; clearTimeout(timer);
        reject(new Error('CDN_FAILED'));
      };
      document.head.appendChild(s);
    }).catch(function (err) {
      tessPromise = null;              // allow a retry without a reload
      throw err;
    });
    return tessPromise;
  }

  function chosenLangs() {
    var langs = [];
    if ($('#langHin').checked) langs.push('hin');
    if ($('#langEng').checked) langs.push('eng');
    if (!langs.length) langs.push('hin');
    return langs.join('+');
  }

  async function getWorker(langs) {
    if (worker && workerLangs === langs) return worker;
    if (worker) { try { await worker.terminate(); } catch (e) {} worker = null; }
    var T = await loadTesseract();
    worker = await T.createWorker(langs, 1, {
      logger: function (m) {
        if (m.status === 'recognizing text') setProgress(m.progress || 0, 'पढ़ा जा रहा है… ' + Math.round((m.progress || 0) * 100) + '%');
        else if (m.status) setStatus(m.status + (m.progress ? ' ' + Math.round(m.progress * 100) + '%' : ''));
      }
    });
    workerLangs = langs;
    try {
      await worker.setParameters({
        tessedit_pageseg_mode: $('#psmSelect').value || '3',
        preserve_interword_spaces: '1',
        user_defined_dpi: '300'
      });
    } catch (e) { /* older models ignore these */ }
    return worker;
  }

  function collectWords(data) {
    var out = [];
    function push(w) {
      if (!w || !w.text || !w.text.trim()) return;
      out.push({
        text: w.text.trim(),
        conf: typeof w.confidence === 'number' ? w.confidence : null,
        bbox: w.bbox ? { x0: w.bbox.x0, y0: w.bbox.y0, x1: w.bbox.x1, y1: w.bbox.y1 } : null
      });
    }
    if (Array.isArray(data.words) && data.words.length) data.words.forEach(push);
    else if (Array.isArray(data.blocks)) {
      data.blocks.forEach(function (b) {
        (b.paragraphs || []).forEach(function (p) {
          (p.lines || []).forEach(function (l) { (l.words || []).forEach(push); });
        });
      });
    }
    return out;
  }

  var watchdog = null;

  function startWatchdog() {
    clearTimeout(watchdog);
    watchdog = setTimeout(function () {
      if (!S.busy) return;
      setStatus(t('msg.slow') || 'यह बहुत धीमा चल रहा है (धीमा नेटवर्क?)। रोक कर दोबारा कोशिश कर सकते हैं।', 'err');
      $('#cancelBtn').hidden = false;
    }, 90000);
  }

  function stopWatchdog() { clearTimeout(watchdog); watchdog = null; }

  async function recognise() {
    if (S.busy || !S.images.length) return;
    S.busy = true; S.cancel = false;
    startWatchdog();
    $('#recognizeBtn').disabled = true;
    $('#cancelBtn').hidden = false;
    setProgress(0, 'भाषा-फ़ाइल तैयार हो रही है… (पहली बार डाउनलोड)');
    var pieces = [], allWords = [];
    try {
      var w = await getWorker(chosenLangs());
      for (var i = 0; i < S.images.length; i++) {
        if (S.cancel) break;
        setStatus('तस्वीर ' + (i + 1) + ' / ' + S.images.length + ' पढ़ी जा रही है…');
        var img = await loadImage(S.images[i].url);
        var canvas = preprocess(img, S.pre);
        // Word boxes come back in the preprocessed canvas's pixels; remember the
        // factor so the layout view can map them onto the untouched photo.
        S.ocrScale = canvas.width / img.naturalWidth;
        S.ocrRotate = S.pre.rotate;
        var res = await w.recognize(canvas, {}, { text: true, blocks: true });
        var text = (res.data && res.data.text) || '';
        pieces.push(text);
        allWords = allWords.concat(collectWords(res.data || {}));
      }
      if (S.cancel) {
        setStatus('रोक दिया गया। जो पढ़ा गया है वह टेक्स्ट-बॉक्स में रखा है।', '');
      } else {
        setStatus('हो गया! नीचे टेक्स्ट जाँचो और सुधारो।', 'ok');
        setProgress(1);
      }
      var joined = A.tidy(pieces.join('\n\n'));
      var area = $('#outputArea');
      var prev = area.value.trim();
      var prevWasOcr = prev && S.lastOcrText && prev === S.lastOcrText.trim();
      // A second run on the same photo should replace the old result, not
      // stack a duplicate under it. Text the user typed is kept and appended to.
      area.value = (prev && !prevWasOcr) ? (prev + '\n\n' + joined) : joined;
      S.lastOcrText = joined;
      S.ocrWords = allWords;
      afterTextChange(true);
      if (allWords.length) showUnsure(allWords);
    } catch (err) {
      console.error(err);
      var why = err && err.message;
      var msg = why === 'CDN_TIMEOUT'
        ? 'OCR इंजन (CDN) से जवाब नहीं आया। इंटरनेट धीमा है या कुछ ब्लॉक कर रहा है — दोबारा कोशिश करो।'
        : why === 'CDN_FAILED' || why === 'CDN_EMPTY'
          ? 'OCR इंजन डाउनलोड नहीं हो पाया (cdn.jsdelivr.net)। नेटवर्क/फ़ायरवॉल जाँचो, फिर दोबारा दबाओ।'
          : 'पढ़ने में दिक़्क़त: ' + (why || 'अज्ञात कारण') + ' — दोबारा कोशिश करो।';
      setStatus(msg, 'err');
      toast(msg, 6000);
    } finally {
      S.busy = false;
      stopWatchdog();
      $('#recognizeBtn').disabled = !S.images.length;
      $('#cancelBtn').hidden = true;
    }
  }

  function showUnsure(words) {
    var weak = words.filter(function (w) { return w.conf != null && w.conf < 70; }).slice(0, 40);
    var panel = $('#unsurePanel'), list = $('#unsureList');
    list.innerHTML = '';
    if (!weak.length) { panel.hidden = true; return; }
    weak.forEach(function (w) {
      list.appendChild(el('button', {
        class: 'chip', type: 'button', title: 'भरोसा ' + Math.round(w.conf) + '%',
        onclick: function () { selectInText(w.text); }
      }, [w.text + ' · ' + Math.round(w.conf) + '%']));
    });
    panel.hidden = false;
  }

  function selectInText(word) {
    var ta = $('#outputArea'), v = ta.value, idx = v.indexOf(word);
    if (idx < 0) return;
    ta.focus();
    ta.setSelectionRange(idx, idx + word.length);
    var lineHeight = 28;
    ta.scrollTop = Math.max(0, v.slice(0, idx).split('\n').length * lineHeight - 60);
  }

  /* ================= 4. editor, statistics, spell check ================= */

  var area = $('#outputArea');

  function updateStats() {
    var st = A.stats(area.value);
    $('#statWords').textContent = st.words;
    $('#statSentences').textContent = st.sentences;
    $('#statChars').textContent = st.chars;
    $('#statAvg').textContent = st.avgWordLength;
    $('#statUnique').textContent = st.uniqueWords;
    $('#statLines').textContent = st.lines;
  }

  var autoSaveLater = debounce(function () {
    if (!S.settings.autoSave) return;
    var text = area.value.trim();
    if (text.length < 12) return;
    saveHistory(text);
  }, 1500);

  var refreshTableSoon = debounce(function () {
    if ($('#spellWrap').hidden === false) runSpellCheck();   // keep the table in sync
  }, 500);

  function afterTextChange(fromOcr) {
    updateStats();
    autoSaveLater();
    refreshTableSoon();
  }

  on(area, 'input', function () { afterTextChange(false); });

  /* ---- the analysis table ---- */

  function dictWordsForSearch() { return S.words; }

  function runSpellCheck() {
    var text = area.value;
    if (!text.trim()) { toast(t('msg.needText')); return; }
    var maxDist = parseInt($('#maxDistRange').value, 10);
    var toks = A.tokens(text);
    if (toks.length > 1200) {
      toast('बहुत लंबा टेक्स्ट (' + toks.length + ' शब्द) — पहले 1200 शब्द जाँचे जा रहे हैं।', 4000);
      toks = toks.slice(0, 1200);
    }
    var t0 = performance.now();
    var dict = dictWordsForSearch();
    S.analysis = toks.map(function (t) {
      var row = A.analyseWord(t.word, dict, { maxDist: maxDist, suggestDict: S.suggestWords });
      row.start = t.start; row.end = t.end; row.index = t.index;
      return row;
    });
    var ms = Math.round(performance.now() - t0);
    renderTable();
    $('#spellWrap').hidden = false;
    var bad = S.analysis.filter(function (r) { return r.verdict !== 'correct'; }).length;
    toast(bad + ' शब्द ध्यान देने लायक · ' + ms + ' ms');
  }

  function cellDist(obj, kind) {
    var td = el('td', { class: 'num' });
    if (!obj || obj.dist === null || obj.dist === undefined) { td.textContent = '—'; return td; }
    td.appendChild(document.createTextNode(String(obj.dist)));
    if (obj.match && obj.dist !== 0) td.appendChild(el('span', { class: 'cell-match', text: obj.match }));
    return td;
  }

  function cellJaro(obj) {
    var td = el('td', { class: 'num' });
    if (!obj || !obj.match) { td.textContent = '—'; return td; }
    td.appendChild(document.createTextNode(obj.sim.toFixed(2)));
    td.appendChild(el('span', { class: 'cell-match', text: obj.match }));
    return td;
  }

  function renderTable() {
    var body = $('#resultBody');
    var onlyProblems = $('#onlyProblems').checked;
    var sortBy = $('#sortBy').value;
    var rows = S.analysis.slice();
    if (onlyProblems) rows = rows.filter(function (r) { return r.verdict !== 'correct'; });
    if (sortBy === 'lev') rows.sort(function (a, b) { return (b.levenshtein.dist || 0) - (a.levenshtein.dist || 0); });
    if (sortBy === 'jaro') rows.sort(function (a, b) { return (a.jaro.sim || 0) - (b.jaro.sim || 0); });
    if (sortBy === 'word') rows.sort(function (a, b) { return a.word.localeCompare(b.word, 'hi'); });

    body.innerHTML = '';
    if (!rows.length) {
      body.appendChild(el('tr', {}, [el('td', { colspan: '8', class: 'empty', text: 'कोई शब्द नहीं मिला।' })]));
      return;
    }
    var frag = document.createDocumentFragment();
    rows.forEach(function (r) {
      var tr = el('tr');
      tr.appendChild(el('td', {}, [el('b', { text: r.word })]));
      tr.appendChild(cellDist(r.hamming));
      tr.appendChild(cellDist(r.lcs));
      tr.appendChild(cellDist(r.levenshtein));
      tr.appendChild(cellJaro(r.jaro));
      var sug = el('td');
      if (r.verdict === 'fix' && r.best) {
        sug.appendChild(el('b', { text: r.best.word }));
        if (r.best.confusions) sug.appendChild(el('span', { class: 'cell-match', text: 'आम OCR ग़लती' }));
      } else if (r.inDict) {
        sug.appendChild(el('span', { class: 'cell-match', text: 'शब्दकोश में है' }));
      } else {
        sug.appendChild(el('span', { class: 'cell-match', text: '—' }));
      }
      tr.appendChild(sug);
      var verdict = r.verdict === 'correct' ? 'सही' : r.verdict === 'fix' ? 'सुधारो' : 'नया शब्द';
      tr.appendChild(el('td', {}, [el('span', { class: 'badge ' + r.verdict, text: verdict })]));
      var act = el('td');
      if (r.verdict === 'fix' && r.best) {
        act.appendChild(el('button', {
          class: 'btn btn-sm', type: 'button', text: '✓ लगाओ',
          'aria-label': r.word + ' की जगह ' + r.best.word,
          onclick: function () { applyFix(r); }
        }));
      }
      tr.appendChild(act);
      frag.appendChild(tr);
    });
    body.appendChild(frag);
  }

  // Replace one token in the textarea, using its recorded offsets.
  function replaceRange(start, end, replacement) {
    if (start == null || end == null) return false;
    area.setRangeText(replacement, start, end, 'end');
    afterTextChange(false);
    return true;
  }

  function applyFix(row) {
    if (!row.best) return;
    var toks = A.tokens(area.value);
    var t = toks.filter(function (x) { return x.index === row.index && x.word === row.word; })[0]
         || toks.filter(function (x) { return x.start === row.start; })[0];
    if (!t) { toast('यह शब्द अब नहीं मिला — दोबारा जाँच करो।'); return; }
    replaceRange(t.start, t.end, row.best.word);
    toast('“' + row.word + '” → “' + row.best.word + '”');
  }

  function fixAll() {
    var rows = S.analysis.filter(function (r) { return r.verdict === 'fix' && r.best && r.best.dist > 0; });
    if (!rows.length) { toast('सुधारने लायक कुछ नहीं मिला।'); return; }
    var text = area.value;
    // Apply right-to-left so earlier offsets stay valid.
    rows.sort(function (a, b) { return b.start - a.start; });
    var out = text;
    rows.forEach(function (r) { out = out.slice(0, r.start) + r.best.word + out.slice(r.end); });
    S.undoText = text;
    area.value = out;
    $('#undoFixBtn').hidden = false;
    afterTextChange(false);
    toast(rows.length + ' शब्द सुधारे गए। ग़लत लगे तो “पूर्ववत” दबाओ।', 4000);
  }

  function undoFix() {
    if (S.undoText == null) return;
    area.value = S.undoText;
    S.undoText = null;
    $('#undoFixBtn').hidden = true;
    afterTextChange(false);
    toast('पिछला टेक्स्ट वापस आया।');
  }



  /* ---- the last photo survives a refresh (IndexedDB, device only) ---- */

  var DB_NAME = 'rjocr', DB_STORE = 'lastrun';

  function idbOpen() {
    return new Promise(function (resolve, reject) {
      if (!('indexedDB' in window)) { reject(new Error('no idb')); return; }
      var req = indexedDB.open(DB_NAME, 1);
      req.onupgradeneeded = function () { req.result.createObjectStore(DB_STORE); };
      req.onsuccess = function () { resolve(req.result); };
      req.onerror = function () { reject(req.error); };
    });
  }

  function idbPut(key, value) {
    return idbOpen().then(function (db) {
      return new Promise(function (resolve, reject) {
        var tx = db.transaction(DB_STORE, 'readwrite');
        tx.objectStore(DB_STORE).put(value, key);
        tx.oncomplete = function () { resolve(true); };
        tx.onerror = function () { reject(tx.error); };
      });
    }).catch(function () { return false; });      // private mode, quota: app still works
  }

  function idbGet(key) {
    return idbOpen().then(function (db) {
      return new Promise(function (resolve, reject) {
        var tx = db.transaction(DB_STORE, 'readonly');
        var r = tx.objectStore(DB_STORE).get(key);
        r.onsuccess = function () { resolve(r.result); };
        r.onerror = function () { reject(r.error); };
      });
    }).catch(function () { return null; });
  }

  function rememberPhoto() {
    var img = S.images[0];
    if (!img) return;
    idbPut('photo', { blob: img.file, name: img.name, type: img.file.type });
  }

  function restorePhoto() {
    return idbGet('photo').then(function (rec) {
      if (!rec || !rec.blob || S.images.length) return false;
      var file = new File([rec.blob], rec.name || 'last-photo', { type: rec.type || rec.blob.type });
      S.images.push({ file: file, url: URL.createObjectURL(file), name: file.name });
      renderThumbs();
      return true;
    }).catch(function () { return false; });
  }

  /* ---- preview + take-everything-with-you ---- */

  function openPreview(title, node) {
    $('#previewTitle').textContent = title;
    var body = $('#previewBody');
    body.innerHTML = '';
    body.appendChild(node);
    $('#previewModal').hidden = false;
    $('#previewClose').focus();
  }

  function closePreview() { $('#previewModal').hidden = true; }

  // The file exactly as it arrived: original name, original bytes, original resolution.
  function downloadOriginal() {
    var img = S.images[0];
    if (!img) { toast(t('msg.needPhoto')); return; }
    var name = img.file.name || ('scan-' + fileStamp() + '.png');
    download(img.file, name);
    toast(name + ' · ' + Math.round(img.file.size / 1024) + ' KB');
  }

  function previewOriginal() {
    var img = S.images[0];
    if (!img) { toast(t('msg.needPhoto')); return; }
    var fig = el('div');
    fig.appendChild(el('img', { src: img.url, alt: img.file.name }));
    fig.appendChild(el('p', { class: 'hint', text: img.file.name + ' · ' + Math.round(img.file.size / 1024) + ' KB · ' + img.file.type }));
    openPreview(t('io.previewIn'), fig);
  }

  function previewOutput() {
    var text = area.value.trim();
    if (!text) { toast(t('msg.needText')); return; }
    var box = el('div');
    box.appendChild(el('pre', { text: text }));
    var st = A.stats(text);
    box.appendChild(el('p', { class: 'hint', text: st.words + ' · ' + st.sentences + ' · ' + st.chars }));
    openPreview(t('io.previewOut'), box);
  }

  // Everything this run produced, as one machine-readable file.
  function downloadRunJson() {
    var text = area.value;
    if (!text.trim()) { toast(t('msg.needText')); return; }
    var payload = {
      app: 'RJ OCR', exportedAt: new Date().toISOString(),
      language: S.settings.lang, font: S.settings.font,
      source: S.images.map(function (i) { return { name: i.file.name, type: i.file.type, bytes: i.file.size }; }),
      text: text,
      stats: A.stats(text),
      spellcheck: S.analysis.map(function (r) {
        return { word: r.word, hamming: r.hamming.dist, lcs: r.lcs.dist, levenshtein: r.levenshtein.dist,
                 jaro: +r.jaro.sim.toFixed(3), suggestion: r.best ? r.best.word : null, verdict: r.verdict };
      })
    };
    download(new Blob([JSON.stringify(payload, null, 1)], { type: 'application/json' }),
      'rj-ocr-' + fileStamp() + '.json');
    toast(t('msg.saved'));
  }

  // Last run survives a refresh: restore the text and the image preview.
  function restoreLastRun() {
    if (!S.history.length) return;
    var last = S.history[0];
    if (!last || !last.text) return;
    area.value = last.text;
    updateStats();
  }

  /* ================= 5. speak, copy, export, share ================= */

  var speaking = false;

  function speak(text) {
    if (!('speechSynthesis' in window)) { toast('इस ब्राउज़र में आवाज़ नहीं चलती।'); return; }
    window.speechSynthesis.cancel();
    var u = new SpeechSynthesisUtterance(text || area.value || '');
    u.lang = 'hi-IN';
    u.rate = S.settings.voiceRate;
    var voices = window.speechSynthesis.getVoices() || [];
    var hi = voices.filter(function (v) { return /hi[-_]IN/i.test(v.lang); })[0]
          || voices.filter(function (v) { return /^hi/i.test(v.lang); })[0];
    if (hi) u.voice = hi;
    speaking = true;
    $('#stopSpeakBtn').hidden = false;
    u.onend = u.onerror = function () { speaking = false; $('#stopSpeakBtn').hidden = true; };
    window.speechSynthesis.speak(u);
  }

  function stopSpeak() {
    if ('speechSynthesis' in window) window.speechSynthesis.cancel();
    speaking = false;
    $('#stopSpeakBtn').hidden = true;
  }

  function download(blob, filename) {
    var a = document.createElement('a');
    var url = URL.createObjectURL(blob);
    a.href = url; a.download = filename;
    document.body.appendChild(a);
    a.click();
    setTimeout(function () { URL.revokeObjectURL(url); a.remove(); }, 1500);
  }

  function fileStamp() {
    var d = new Date(), p = function (n) { return String(n).padStart(2, '0'); };
    return d.getFullYear() + '-' + p(d.getMonth() + 1) + '-' + p(d.getDate()) + '-' + p(d.getHours()) + p(d.getMinutes());
  }

  function exportTxt() {
    var text = area.value.trim();
    if (!text) { toast('पहले कुछ टेक्स्ट चाहिए।'); return; }
    download(new Blob([text], { type: 'text/plain;charset=utf-8' }), 'rj-ocr-' + fileStamp() + '.txt');
    toast(t('msg.saved'));
  }

  function exportDocx() {
    var text = area.value.trim();
    if (!text) { toast('पहले कुछ टेक्स्ट चाहिए।'); return; }
    try {
      var bytes = DOCX.build({ title: 'राजस्थानी OCR', text: text, pt: 11, author: 'RJ OCR' });
      download(new Blob([bytes], { type: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' }),
        'rj-ocr-' + fileStamp() + '.docx');
      toast('.docx सेव हो गया — Word में 11 pt Nirmala UI में खुलेगा।');
    } catch (e) {
      console.error(e);
      toast('docx बनाने में दिक़्क़त: ' + e.message);
    }
  }

  function printDoc() {
    var text = area.value.trim();
    if (!text) { toast('पहले कुछ टेक्स्ट चाहिए।'); return; }
    $('#printBody').textContent = text;
    window.print();
  }

  function copyText() {
    var text = area.value;
    if (!text.trim()) { toast('कुछ नहीं है कॉपी करने को।'); return; }
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(function () { toast('कॉपी हो गया।'); },
        function () { fallbackCopy(text); });
    } else fallbackCopy(text);
  }

  function fallbackCopy(text) {
    area.focus(); area.select();
    try { document.execCommand('copy'); toast('कॉपी हो गया।'); }
    catch (e) { toast('कॉपी नहीं हो पाया।'); }
    area.setSelectionRange(0, 0);
  }

  function shareText() {
    var text = area.value.trim();
    if (!text) { toast('कुछ नहीं है शेयर करने को।'); return; }
    navigator.share({ title: 'राजस्थानी OCR', text: text }).catch(function () {});
  }

  /* ---- history ---- */

  function saveHistory(text) {
    var title = text.split('\n').filter(function (l) { return l.trim(); })[0] || 'दस्तावेज़';
    var entry = { id: Date.now(), title: title.slice(0, 70), text: text, ts: new Date().toISOString(), words: A.stats(text).words };
    S.history = [entry].concat(S.history.filter(function (h) { return h.text !== text; })).slice(0, 20);
    LS.set('rjocr.history.v1', S.history);
    renderHistory();
  }

  function renderHistory() {
    var box = $('#histList');
    if (!box) return;
    box.innerHTML = '';
    if (!S.history.length) { box.appendChild(el('p', { class: 'empty', text: 'अभी कुछ सुरक्षित नहीं है।' })); return; }
    S.history.forEach(function (h) {
      var when = new Date(h.ts).toLocaleString('hi-IN');
      box.appendChild(el('div', { class: 'hist-item' }, [
        el('div', { class: 't' }, [
          el('b', { text: h.title }),
          el('span', { text: when + ' · ' + h.words + ' शब्द' })
        ]),
        el('button', { class: 'btn btn-sm', type: 'button', text: 'खोलो', onclick: function () { area.value = h.text; afterTextChange(false); toast('दस्तावेज़ खुल गया।'); } }),
        el('button', {
          class: 'btn btn-sm btn-danger', type: 'button', text: '✕',
          onclick: function () {
            S.history = S.history.filter(function (x) { return x.id !== h.id; });
            LS.set('rjocr.history.v1', S.history); renderHistory();
          }
        })
      ]));
    });
  }

  /* ================= 6. dictionary browser ================= */

  var dictLimit = 60;

  function loadDictionary() {
    S.entries = DICT.entries.map(function (e) { return { w: e.w, hi: e.hi, cat: e.cat, en: e.en, src: 'curated' }; });
    S.myWords.forEach(function (m) {
      if (!S.entries.some(function (e) { return e.w === m.w; })) {
        S.entries.push({ w: m.w, hi: m.hi || '', cat: 'my', en: '', src: 'my' });
      }
    });
    S.words = S.entries.map(function (e) { return e.w; });
    // Proper nouns and community names are recognised but must never be
    // proposed as a "correction" for some other word.
    S.suggestWords = S.entries.filter(function (e) { return e.cat !== 'name' && e.cat !== 'community'; })
      .map(function (e) { return e.w; });
    REV = null;
    S.entries.forEach(function (e) {
      e.nw = A.normalize(e.w.toLowerCase());
      e.nhi = A.normalize((e.hi || '').toLowerCase());
      e.nen = (e.en || '').toLowerCase();
    });
    updateLexStats();
    buildCatSelect();
    buildLetters();
    renderDict();
  }

  function updateLexStats() {
    var withHi = S.entries.filter(function (e) { return e.hi; }).length;
    var forms = (window.RJForms && window.RJForms.count) || 0;
    var total = S.entries.length + forms;
    $('#dictCount').textContent = total.toLocaleString('en-IN');
    var box = $('#lexStats');
    if (box) {
      box.textContent = total.toLocaleString('en-IN') + ' शब्द पहचाने जाते हैं · ' +
        withHi + ' के हिंदी अर्थ हैं · ' +
        forms.toLocaleString('en-IN') + ' रूप नियमों से बने (अर्थ नहीं)' +
        ' — recognised / with meanings / generated forms';
    }
  }

  // forms.js is not needed to paint the page: it is fetched after first paint
  // and merged into the spell-check list when it arrives.
  function loadFormsLazily() {
    if (window.RJForms) { mergeForms(); return; }
    var s = document.createElement('script');
    s.src = 'forms.js';
    s.async = true;
    s.onload = mergeForms;
    s.onerror = function () { /* app still works with the glossed list only */ };
    document.head.appendChild(s);
  }

  function mergeForms() {
    if (!window.RJForms || !window.RJForms.forms) return;
    var have = Object.create(null);
    S.words.forEach(function (w) { have[w] = 1; });
    var added = 0;
    window.RJForms.forms.forEach(function (f) { if (!have[f]) { S.words.push(f); added++; } });
    REV = null;
    updateLexStats();
    if (added) toast('+' + added.toLocaleString('en-IN') + ' · ' + t('msg.forms'), 3200);
  }

  function buildCatSelect() {
    var sel = $('#dictCat');
    sel.innerHTML = '';
    sel.appendChild(el('option', { value: '', text: t('dict.all') }));
    DICT.categories.forEach(function (c) {
      sel.appendChild(el('option', { value: c.id, text: c.hi }));
    });
    if (S.myWords.length) sel.appendChild(el('option', { value: 'my', text: 'मेरे शब्द · mine' }));
  }

  var letterFilter = '';

  function buildLetters() {
    var seen = Object.create(null), letters = [];
    S.entries.forEach(function (e) {
      var ch = e.w.charAt(0);
      if (ch && !seen[ch]) { seen[ch] = true; letters.push(ch); }
    });
    letters.sort(function (a, b) { return a.localeCompare(b, 'hi'); });
    var box = $('#dictLetters');
    box.innerHTML = '';
    box.appendChild(el('button', {
      type: 'button', text: 'सब', 'aria-pressed': letterFilter === '' ? 'true' : 'false',
      onclick: function () { letterFilter = ''; buildLetters(); renderDict(); }
    }));
    letters.forEach(function (ch) {
      box.appendChild(el('button', {
        type: 'button', text: ch, 'aria-pressed': letterFilter === ch ? 'true' : 'false',
        onclick: function () { letterFilter = (letterFilter === ch ? '' : ch); buildLetters(); renderDict(); }
      }));
    });
  }

  function dictMatches() {
    var q = A.normalize($('#dictSearch').value.trim().toLowerCase());
    var cat = $('#dictCat').value;
    return S.entries.filter(function (e) {
      if (cat && e.cat !== cat) return false;
      if (letterFilter && e.w.charAt(0) !== letterFilter) return false;
      if (!q) return true;
      return (e.nw || '').indexOf(q) !== -1 ||
             (e.nhi || '').indexOf(q) !== -1 ||
             (e.nen || '').indexOf(q) !== -1;
    });
  }

  function renderDict() {
    var list = $('#dictList');
    var all = dictMatches();
    list.innerHTML = '';
    if (!all.length) {
      list.appendChild(el('p', { class: 'empty', text: 'कोई शब्द नहीं मिला। दूसरा शब्द आज़माओ।' }));
      $('#dictMore').hidden = true;
      return;
    }
    all.slice(0, dictLimit).forEach(function (e) {
      list.appendChild(el('div', { class: 'word-card' }, [
        el('div', { class: 'w', text: e.w }),
        el('div', { class: 'm', text: e.hi || e.en || '—' }),
        el('div', { class: 'meta' }, [
          el('span', { text: (DICT.categories.filter(function (c) { return c.id === e.cat; })[0] || { hi: 'मेरा' }).hi }),
          e.en ? el('span', { text: e.en }) : null
        ]),
        el('div', { class: 'acts' }, [
          el('button', { type: 'button', html: icon('speaker') + ' सुनो', 'aria-label': e.w + ' सुनो', onclick: function () { speak(e.w); } }),
          el('button', { type: 'button', html: icon('copy') + ' कॉपी', 'aria-label': e.w + ' कॉपी', onclick: function () { copyPlain(e.w); } }),
          el('button', { type: 'button', html: '+' + ' टेक्स्ट में', onclick: function () { insertAtCursor(e.w); } })
        ])
      ]));
    });
    $('#dictMore').hidden = all.length <= dictLimit;
    $('#dictMore').textContent = 'और दिखाओ (' + Math.min(all.length - dictLimit, 60) + ' बाक़ी)';
  }

  function copyPlain(text) {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(function () { toast('कॉपी: ' + text); });
    } else { toast(text); }
  }

  function insertAtCursor(text) {
    var focused = document.activeElement === area;
    area.focus();
    var start = focused ? (area.selectionStart || area.value.length) : area.value.length;
    var end = focused ? (area.selectionEnd || start) : start;
    area.setRangeText((start > 0 && !/\s$/.test(area.value.slice(0, start)) ? ' ' : '') + text + ' ', start, end, 'end');
    afterTextChange(false);
    toast('“' + text + '” जोड़ दिया।');
  }

  function addMyWord() {
    var w = $('#addWord').value.trim();
    var hi = $('#addMeaning').value.trim();
    if (!w) { toast('शब्द लिखो।'); return; }
    if (S.entries.some(function (e) { return e.w === w; })) { toast('यह शब्द पहले से है।'); return; }
    S.myWords.push({ w: w, hi: hi });
    LS.set('rjocr.mywords.v1', S.myWords);
    $('#addWord').value = ''; $('#addMeaning').value = '';
    loadDictionary();
    toast('“' + w + '” शब्दकोश में जुड़ गया।');
  }

  function exportDict() {
    var data = S.entries.map(function (e) { return { w: e.w, hi: e.hi, cat: e.cat, en: e.en }; });
    download(new Blob([JSON.stringify(data, null, 1)], { type: 'application/json' }),
      'rj-ocr-dictionary-' + fileStamp() + '.json');
    toast(S.entries.length + ' शब्द JSON में सेव हुए।');
  }

  function importDict(file) {
    var reader = new FileReader();
    reader.onload = function () {
      try {
        var data = JSON.parse(reader.result);
        if (!Array.isArray(data)) throw new Error('सूची (array) चाहिए');
        var added = 0;
        data.forEach(function (item) {
          var w = typeof item === 'string' ? item : item && (item.w || item.word);
          var hi = typeof item === 'string' ? '' : (item && (item.hi || item.meaning)) || '';
          if (!w || S.entries.some(function (e) { return e.w === w; })) return;
          S.myWords.push({ w: w, hi: hi }); added++;
        });
        LS.set('rjocr.mywords.v1', S.myWords);
        loadDictionary();
        toast(added + ' नए शब्द जोड़े गए।');
      } catch (e) { toast('फ़ाइल समझ नहीं आई: ' + e.message); }
    };
    reader.readAsText(file);
  }


  /* ---- हिंदी → मारवाड़ी helper: reads the Hindi glosses backwards ---- */

  var REV = null;

  function buildReverse() {
    var map = Object.create(null);
    S.entries.forEach(function (e) {
      if (!e.hi) return;
      e.hi.replace(/\([^)]*\)/g, ' ')
        .split(/[\/,;]|\s+या\s+/)
        .forEach(function (g) {
          var k = A.normalize(g.trim());
          if (!k) return;
          if (!map[k]) map[k] = [];
          if (map[k].indexOf(e.w) === -1) map[k].push(e.w);
        });
    });
    return map;
  }

  function hindiToMarwari() {
    if (!REV) REV = buildReverse();
    var text = $('#hiIn').value;
    var toks = A.tokens(text);
    var out = $('#hiOut');
    out.innerHTML = '';
    if (!toks.length) { out.appendChild(el('p', { class: 'empty', text: 'पहले हिंदी में कुछ लिखो।' })); return; }

    var rows = toks.map(function (t) {
      return { word: t.word, start: t.start, end: t.end, hits: REV[A.normalize(t.word)] || [] };
    });
    var result = text;
    rows.slice().sort(function (a, b) { return b.start - a.start; }).forEach(function (r) {
      if (r.hits.length) result = result.slice(0, r.start) + r.hits[0] + result.slice(r.end);
    });
    S.hiResult = result;

    var found = rows.filter(function (r) { return r.hits.length; });
    var missing = rows.filter(function (r) { return !r.hits.length; });

    out.appendChild(el('div', { class: 'word-card' }, [
      el('div', { class: 'm' }, [el('b', { text: 'मारवाड़ी: ' }), document.createTextNode(result)]),
      el('div', { class: 'meta', text: found.length + ' शब्द बदले · ' + missing.length + ' वैसे ही रहे (शब्दकोश में नहीं)' })
    ]));

    if (found.length) {
      var chips = el('div', { class: 'chips', style: 'margin-top:.6rem' });
      found.forEach(function (r) {
        chips.appendChild(el('button', {
          class: 'chip', type: 'button',
          title: r.word + ' → ' + r.hits.slice(0, 3).join(' / '),
          onclick: function () { speak(r.hits[0]); }
        }, [r.word + ' → ' + r.hits.slice(0, 3).join(' / ')]));
      });
      out.appendChild(chips);
    }
    if (missing.length) {
      out.appendChild(el('p', { class: 'hint', style: 'margin-top:.5rem' },
        ['इन शब्दों का मारवाड़ी रूप शब्दकोश में नहीं है: ' + missing.map(function (r) { return r.word; }).join(', ')]));
    }
  }


  /* ================= 7b. layout-preserving reprint ================= */

  var L = { img: null, words: [], scale: 1, dirty: false };

  async function buildLayout() {
    if (!S.images.length) { toast('पहले फ़ोटो चुनो।'); return; }
    if (!S.ocrWords.length || !S.ocrWords.some(function (w) { return w.bbox; })) {
      toast('पहले "पढ़ो" दबाओ — शब्दों की जगह चाहिए।'); return;
    }
    var img = await loadImage(S.images[0].url);
    L.img = img;
    var k = S.ocrScale || 1;
    if (S.ocrRotate) { toast('घुमाई हुई तस्वीर: लेआउट के लिए 0° रखना बेहतर है।', 4000); }
    L.words = S.ocrWords.filter(function (w) { return w.bbox; }).map(function (w) {
      return {
        text: w.text, conf: w.conf,
        box: { x0: w.bbox.x0 / k, y0: w.bbox.y0 / k, x1: w.bbox.x1 / k, y1: w.bbox.y1 / k }
      };
    });
    var stage = $('#layoutStage');
    stage.innerHTML = '';
    stage.style.width = img.naturalWidth + 'px';
    stage.style.height = img.naturalHeight + 'px';
    var base = el('img', { src: S.images[0].url, alt: 'मूल पन्ना', style: 'position:absolute;inset:0;width:100%;height:100%' });
    stage.appendChild(base);

    var refC = document.createElement('canvas');
    refC.width = img.naturalWidth; refC.height = img.naturalHeight;
    var refCtx = refC.getContext('2d', { willReadFrequently: true });
    refCtx.drawImage(img, 0, 0);

    L.words.forEach(function (w, i) {
      w.ink = inkBox(refCtx, w.box);
      var bx = w.ink || w.box;
      var span = el('span', {
        contenteditable: 'true', spellcheck: 'false',
        'data-i': String(i),
        'aria-label': w.text,
        style: 'position:absolute;left:' + bx.x0 + 'px;top:' + bx.y0 + 'px;' +
          'width:' + Math.max(4, bx.x1 - bx.x0) + 'px;' +
          'min-height:' + Math.max(8, bx.y1 - bx.y0) + 'px;' +
          'font-size:' + Math.max(6, (bx.y1 - bx.y0) * 1.0) + 'px;line-height:1;' +
          'font-family:var(--dev);white-space:pre;overflow:visible;' +
          'color:#111;background:rgba(255,255,255,.72);outline:1px dashed rgba(179,68,42,.35)'
      }, [w.text]);
      span.addEventListener('input', function () { L.dirty = true; });
      span.addEventListener('blur', function () { L.words[i].text = span.textContent; L.dirty = true; });
      stage.appendChild(span);
    });

    var wrap = $('#layoutWrap');
    wrap.style.display = 'block';
    fitStage();
    $('#layoutPdf').disabled = false;
    $('#layoutCompare').disabled = false;
    $('#layoutStatus').textContent = L.words.length + ' शब्द अपनी जगह पर रखे गए। क्लिक करके सुधारो, फिर PDF बनाओ।';
  }

  function fitStage() {
    var wrap = $('#layoutWrap');
    var stage = $('#layoutStage');
    var fit = $('#layoutFit');
    if (!L.img || !wrap || !stage || !fit) return;
    var avail = wrap.clientWidth - 4;
    var s = Math.min(1, avail / L.img.naturalWidth);
    L.scale = s;
    stage.style.transform = 'scale(' + s + ')';
    // the stage keeps its natural size for the transform; the fit box takes the
    // scaled size so the wrapper never scrolls sideways on a phone
    fit.style.width = Math.round(L.img.naturalWidth * s) + 'px';
    fit.style.height = Math.round(L.img.naturalHeight * s) + 'px';
  }

  /* --- measuring the original ink, so the new text lands on the old text --- */

  // Bounding box of the dark pixels inside a word box, in page pixels.
  function inkBox(refCtx, box) {
    var x0 = Math.max(0, Math.floor(box.x0)), y0 = Math.max(0, Math.floor(box.y0));
    var x1 = Math.min(refCtx.canvas.width, Math.ceil(box.x1)), y1 = Math.min(refCtx.canvas.height, Math.ceil(box.y1));
    if (x1 <= x0 || y1 <= y0) return null;
    var d = refCtx.getImageData(x0, y0, x1 - x0, y1 - y0).data;
    var w = x1 - x0, minX = 1e9, minY = 1e9, maxX = -1, maxY = -1, count = 0;
    for (var y = 0; y < y1 - y0; y++) {
      for (var x = 0; x < w; x++) {
        var k = (y * w + x) * 4;
        if ((d[k] + d[k + 1] + d[k + 2]) / 3 < 150) {
          count++;
          if (x < minX) minX = x;
          if (x > maxX) maxX = x;
          if (y < minY) minY = y;
          if (y > maxY) maxY = y;
        }
      }
    }
    if (maxX < 0 || count < 6) return null;          // blank box: nothing to match
    return { x0: x0 + minX, y0: y0 + minY, x1: x0 + maxX + 1, y1: y0 + maxY + 1, ink: count };
  }

  // Render one word off-screen and measure where its ink actually falls.
  function renderWordInk(text, family, sizePx) {
    var probe = document.createElement('canvas');
    var pctx = probe.getContext('2d');
    pctx.font = sizePx + 'px "' + family + '", "Noto Sans Devanagari", sans-serif';
    var width = Math.ceil(pctx.measureText(text).width) + Math.ceil(sizePx * 2);
    var height = Math.ceil(sizePx * 2.6);
    var c = document.createElement('canvas');
    c.width = width; c.height = height;
    var ctx = c.getContext('2d', { willReadFrequently: true });
    ctx.font = pctx.font;
    ctx.fillStyle = '#000';
    ctx.textBaseline = 'alphabetic';
    ctx.fillText(text, Math.ceil(sizePx), Math.ceil(sizePx * 1.8));
    var d = ctx.getImageData(0, 0, width, height).data;
    var minX = 1e9, minY = 1e9, maxX = -1, maxY = -1;
    for (var y = 0; y < height; y++) {
      for (var x = 0; x < width; x++) {
        var k = (y * width + x) * 4;
        if (d[k + 3] > 128 && d[k] < 150) {
          if (x < minX) minX = x;
          if (x > maxX) maxX = x;
          if (y < minY) minY = y;
          if (y > maxY) maxY = y;
        }
      }
    }
    if (maxX < 0) return null;
    return { canvas: c, x0: minX, y0: minY, x1: maxX + 1, y1: maxY + 1, w: maxX + 1 - minX, h: maxY + 1 - minY };
  }

  // Draw the scan, then each edited word fitted onto the ink it replaces.
  function renderComposite(scale) {
    scale = scale || 1;
    var img = L.img;
    var c = document.createElement('canvas');
    c.width = Math.round(img.naturalWidth * scale);
    c.height = Math.round(img.naturalHeight * scale);
    var ctx = c.getContext('2d', { willReadFrequently: true });
    ctx.fillStyle = '#fff';
    ctx.fillRect(0, 0, c.width, c.height);
    ctx.drawImage(img, 0, 0, c.width, c.height);

    // reference at page scale, for ink measurement
    var ref = document.createElement('canvas');
    ref.width = img.naturalWidth; ref.height = img.naturalHeight;
    var rctx = ref.getContext('2d', { willReadFrequently: true });
    rctx.drawImage(img, 0, 0);

    // ink for every word first, then each word's nearest neighbour on its line,
    // so the clear box can reach a stray punctuation mark without touching the
    // word beside it
    L.words.forEach(function (w) { if (w.box && !w.ink) { w.ink = inkBox(rctx, w.box); } });
    L.words.forEach(function (w) {
      if (!w.ink) return;
      var overlap = function (a, b) { return Math.min(a.y1, b.y1) - Math.max(a.y0, b.y0) > Math.min(a.y1 - a.y0, b.y1 - b.y0) * 0.4; };
      L.words.forEach(function (o) {
        if (o === w || !o.ink || !overlap(w.ink, o.ink)) return;
        if (o.ink.x1 <= w.ink.x0 && (w.leftEnd == null || o.ink.x1 > w.leftEnd)) w.leftEnd = o.ink.x1;
        if (o.ink.x0 >= w.ink.x1 && (w.rightStart == null || o.ink.x0 < w.rightStart)) w.rightStart = o.ink.x0;
      });
    });

    var family = S.settings.font || 'Noto Sans Devanagari';
    var stats = { fitted: 0, widthLimited: 0, noInk: 0, empty: 0 };
    L.unmatched = [];

    L.words.forEach(function (w, idx) {
      var text = (w.text || '').trim();
      if (!text) { stats.empty++; return; }
      var ink = w.ink || (w.ink = inkBox(rctx, w.box));
      if (!ink) { stats.noInk++; L.unmatched.push(w.text); return; }

      var targetW = ink.x1 - ink.x0, targetH = ink.y1 - ink.y0;
      var size = Math.max(6, targetH * 1.6);
      var r = null;
      for (var pass = 0; pass < 5; pass++) {
        r = renderWordInk(text, family, size);
        if (!r) break;
        var ratio = targetH / r.h;
        if (Math.abs(ratio - 1) < 0.02) break;
        size = Math.max(5, Math.min(size * ratio, targetH * 4));
      }
      if (!r) { stats.noInk++; L.unmatched.push(text); return; }

      // a word that is simply too wide for its ink box gets scaled to fit the width
      var status = 'fitted';
      if (r.w > targetW * 1.06) {
        size = size * (targetW / r.w);
        var r2 = renderWordInk(text, family, size);
        if (r2) { r = r2; status = 'width-limited'; }
      }

      // clear only the old ink, then drop the new ink exactly on it.
      // The pad covers a trailing mark the OCR box left just outside the word
      // (a "!" or "।" that Tesseract counted in the text but not in the box),
      // which would otherwise stay on the page and print twice.
      // horizontal reach is wider than vertical: a trailing "!" or "।" can sit
      // outside the box Tesseract gave the word, and leaving it behind prints
      // the mark twice once the word is redrawn. The reach stops short of the
      // neighbouring word's ink so the clear box never eats its letters.
      var reach = Math.max(2, Math.round(targetH * 0.32));
      var leftRoom = w.ink.x0 - (w.leftEnd == null ? w.ink.x0 - reach : w.leftEnd);
      var rightRoom = (w.rightStart == null ? w.ink.x1 + reach : w.rightStart) - w.ink.x1;
      var padXL = Math.max(2, Math.min(reach, Math.round(leftRoom * 0.45)));
      var padXR = Math.max(2, Math.min(reach, Math.round(rightRoom * 0.45)));
      var padY = Math.max(2, Math.round(targetH * 0.08));
      var clearX = (ink.x0 - padXL) * scale, clearY = (ink.y0 - padY) * scale;
      var clearW = (targetW + padXL + padXR) * scale, clearH = (targetH + padY * 2) * scale;
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(clearX, clearY, clearW, clearH);
      ctx.save();
      ctx.beginPath();
      ctx.rect(clearX, clearY, clearW, clearH);
      ctx.clip();
      ctx.drawImage(r.canvas,
        (ink.x0 - r.x0) * scale, (ink.y0 - r.y0) * scale,
        r.canvas.width * scale, r.canvas.height * scale);
      ctx.restore();

      w.status = status;
      w.sizePx = size;
      if (status === 'fitted') stats.fitted++; else stats.widthLimited++;
    });

    L.stats = stats;
    return c;
  }

  function exportLayoutPdf() {
    if (!L.img || !L.words.length) { toast('पहले लेआउट बनाओ।'); return; }
    var c = renderComposite(2);
    var dataUrl = c.toDataURL('image/jpeg', 0.94);
    var bytes = RJPDF.dataUrlToBytes(dataUrl);
    var pdf = RJPDF.fromJpeg({
      jpeg: bytes, width: c.width, height: c.height, dpi: 300,
      title: 'RJ OCR — ' + (S.images[0] ? S.images[0].name : 'page')
    });
    download(new Blob([pdf], { type: 'application/pdf' }), 'rj-ocr-layout-' + fileStamp() + '.pdf');
    $('#layoutStatus').textContent = 'PDF बन गया — ' + Math.round(pdf.length / 1024) + ' KB, ' + c.width + '×' + c.height + ' px @ 300 dpi.';
  }

  // Pixel comparison of the reprint against the untouched scan: outside the
  // text boxes the page must be identical, inside them the glyphs are redrawn.
  function compareLayout() {
    if (!L.img || !L.words.length) { toast('पहले लेआउट बनाओ।'); return; }
    var out = renderComposite(1);
    var ref = document.createElement('canvas');
    ref.width = L.img.naturalWidth; ref.height = L.img.naturalHeight;
    var rctx = ref.getContext('2d');
    rctx.drawImage(L.img, 0, 0);
    var a = rctx.getImageData(0, 0, ref.width, ref.height).data;
    var b = out.getContext('2d').getImageData(0, 0, out.width, out.height).data;
    var inside = new Uint8Array(ref.width * ref.height);
    L.words.forEach(function (w) {
      var x0 = Math.max(0, Math.floor(w.box.x0)), x1 = Math.min(ref.width, Math.ceil(w.box.x1));
      var y0 = Math.max(0, Math.floor(w.box.y0)), y1 = Math.min(ref.height, Math.ceil(w.box.y1));
      for (var y = y0; y < y1; y++) inside.fill(1, y * ref.width + x0, y * ref.width + x1);
    });
    var inSum = 0, inN = 0, outSum = 0, outN = 0, changed = 0;
    for (var i = 0, p = 0; i < a.length; i += 4, p++) {
      var d = (Math.abs(a[i] - b[i]) + Math.abs(a[i + 1] - b[i + 1]) + Math.abs(a[i + 2] - b[i + 2])) / 3;
      if (d > 20) changed++;
      if (inside[p]) { inSum += d; inN++; } else { outSum += d; outN++; }
    }
    var st = L.stats || { fitted: 0, widthLimited: 0, noInk: 0 };
    var extra = ' · मिलाए गए ' + st.fitted + '/' + L.words.length +
      (st.widthLimited ? ' · चौड़ाई से बँधे ' + st.widthLimited : '') +
      (st.noInk ? ' · स्याही नहीं मिली ' + st.noInk : '');
    $('#layoutStatus').textContent = extra + ' | ' +
      'तुलना (0–255, कम = ज़्यादा मिलता): टेक्स्ट के बाहर ' + (outN ? (outSum / outN).toFixed(2) : '0') +
      ' · खानों के अंदर ' + (inN ? (inSum / inN).toFixed(1) : '0') +
      ' · ' + changed.toLocaleString('en-IN') + ' पिक्सेल बदले / ' + (a.length / 4).toLocaleString('en-IN');
  }

  /* ================= 7. font & accuracy lab ================= */

  var labCancel = false;

  function labFonts() {
    return $('#labFonts').value.split(',').map(function (s) { return s.trim(); }).filter(Boolean);
  }

  function renderSample(font, text) {
    var pt = Math.max(6, Math.min(48, parseFloat($('#labSize').value) || 11));
    var scale = Math.max(1, Math.min(5, parseFloat($('#labScale').value) || 3));
    var px = pt * (96 / 72) * scale;               // 11 pt at 3× ≈ 288 dpi
    var spec = px + 'px "' + font + '", "Noto Sans Devanagari", sans-serif';
    var lines = String(text).split('\n');
    var probe = document.createElement('canvas').getContext('2d');
    probe.font = spec;
    var widest = 0;
    lines.forEach(function (l) { widest = Math.max(widest, probe.measureText(l).width); });
    var c = document.createElement('canvas');
    c.width = Math.max(320, Math.ceil(widest) + 80);
    c.height = Math.max(140, Math.ceil(lines.length * px * 1.6) + 60);
    var ctx = c.getContext('2d');
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, c.width, c.height);
    ctx.fillStyle = '#000000';
    ctx.font = spec;
    ctx.textBaseline = 'top';
    lines.forEach(function (l, i) { ctx.fillText(l, 40, 30 + i * px * 1.6); });
    c.dataset.font = font;
    return c;
  }

  function labPreview() {
    var box = $('#labPreview');
    box.innerHTML = '';
    var text = $('#labText').value;
    labFonts().forEach(function (f) {
      var c = renderSample(f, text);
      c.style.maxWidth = '260px';
      box.appendChild(el('figure', {}, [c, el('figcaption', { text: f })]));
    });
    toast(labFonts().length + ' नमूने बने।');
  }

  async function runLab() {
    if (S.busy) { toast('पहले चल रहा काम पूरा होने दो।'); return; }
    var fonts = labFonts();
    var ref = $('#labText').value;
    if (!fonts.length) { toast('कम से कम एक फ़ॉन्ट लिखो।'); return; }
    S.busy = true; labCancel = false;
    $('#labRun').disabled = true;
    $('#labCancel').hidden = false;
    $('#labBody').innerHTML = '';
    $('#labBars').innerHTML = '';
    S.labRows = [];
    var preview = $('#labPreview');
    preview.innerHTML = '';
    try {
      var w = await getWorker(chosenLangs());
      for (var i = 0; i < fonts.length; i++) {
        if (labCancel) break;
        var f = fonts[i];
        $('#labStatus').textContent = 'फ़ॉन्ट ' + (i + 1) + '/' + fonts.length + ': ' + f;
        setProgress(0, null, $('#labProgress'));
        var canvas = renderSample(f, ref);
        canvas.style.maxWidth = '260px';
        preview.appendChild(el('figure', {}, [canvas, el('figcaption', { text: f })]));
        var res = await w.recognize(canvas, {}, { text: true });
        var out = (res.data && res.data.text) || '';
        var sc = A.score(ref, out);
        S.labRows.push({ font: f, cer: sc.cer, wer: sc.wer, accuracy: sc.accuracy, text: out.replace(/\s+/g, ' ').trim().slice(0, 160) });
        renderLab();
        setProgress((i + 1) / fonts.length, null, $('#labProgress'));
      }
      $('#labStatus').textContent = labCancel ? 'रोक दिया गया।' : 'टेस्ट पूरा। सबसे अच्छा फ़ॉन्ट ऊपर है।';
      $('#labStatus').className = 'status ok';
    } catch (e) {
      console.error(e);
      $('#labStatus').textContent = 'टेस्ट नहीं चला: ' + e.message;
      $('#labStatus').className = 'status err';
    } finally {
      S.busy = false;
      $('#labRun').disabled = false;
      $('#labCancel').hidden = true;
    }
  }

  function renderLab() {
    var body = $('#labBody'), bars = $('#labBars');
    body.innerHTML = ''; bars.innerHTML = '';
    if (!S.labRows.length) return;
    S.labRows.slice().sort(function (a, b) { return b.accuracy - a.accuracy; }).forEach(function (r) {
      body.appendChild(el('tr', {}, [
        el('td', {}, [el('b', { text: r.font })]),
        el('td', { class: 'num', text: r.cer.toFixed(3) }),
        el('td', { class: 'num', text: r.wer.toFixed(3) }),
        el('td', { class: 'num', text: r.accuracy.toFixed(1) + '%' }),
        el('td', { text: r.text || '—' })
      ]));
      bars.appendChild(el('div', { class: 'bar-row' }, [
        el('span', { text: r.font }),
        el('div', { class: 'track' }, [el('i', { style: 'width:' + Math.max(2, r.accuracy) + '%' })]),
        el('span', { class: 'num', text: r.accuracy.toFixed(0) + '%' })
      ]));
    });
  }

  function labCsv() {
    if (!S.labRows.length) { toast('पहले टेस्ट चलाओ।'); return; }
    var lines = ['font,cer,wer,accuracy_percent,ocr_text'];
    S.labRows.forEach(function (r) {
      lines.push([r.font, r.cer, r.wer, r.accuracy, '"' + r.text.replace(/"/g, '""') + '"'].join(','));
    });
    download(new Blob([lines.join('\n')], { type: 'text/csv;charset=utf-8' }), 'rj-ocr-font-lab.csv');
  }

  /* ================= 8. wiring, keyboard, start-up ================= */

  function bind() {
    // step 1
    on($('#pickBtn'), 'click', function (e) { e.stopPropagation(); $('#fileInput').click(); });
    on($('#cameraBtn'), 'click', function (e) { e.stopPropagation(); $('#cameraInput').click(); });
    on($('#pasteBtn'), 'click', async function () {
      try {
        var items = await navigator.clipboard.read();
        for (var i = 0; i < items.length; i++) {
          var type = items[i].types.filter(function (t) { return t.indexOf('image/') === 0; })[0];
          if (type) { addFiles([await items[i].getType(type)]); return; }
        }
        toast('क्लिपबोर्ड में तस्वीर नहीं मिली।');
      } catch (err) { toast('चिपकाने की अनुमति नहीं मिली — फ़ोटो चुनो बटन आज़माओ।'); }
    });
    on($('#dropZone'), 'click', function (e) { if (e.target.closest('button')) return; $('#fileInput').click(); });
    on($('#dropZone'), 'keydown', function (e) {
      if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); $('#fileInput').click(); }
    });
    ['dragenter', 'dragover'].forEach(function (ev) {
      on($('#dropZone'), ev, function (e) { e.preventDefault(); $('#dropZone').classList.add('is-over'); });
    });
    ['dragleave', 'drop'].forEach(function (ev) {
      on($('#dropZone'), ev, function (e) { e.preventDefault(); $('#dropZone').classList.remove('is-over'); });
    });
    on($('#dropZone'), 'drop', function (e) { if (e.dataTransfer) addFiles(e.dataTransfer.files); });
    on($('#fileInput'), 'change', function (e) { addFiles(e.target.files); e.target.value = ''; });
    on($('#cameraInput'), 'change', function (e) { addFiles(e.target.files); e.target.value = ''; });
    on($('#clearImagesBtn'), 'click', function () {
      S.images.forEach(function (i) { try { URL.revokeObjectURL(i.url); } catch (e) {} });
      S.images = []; renderThumbs(); toast('तस्वीरें हट गईं।');
    });
    document.addEventListener('paste', function (e) {
      var items = (e.clipboardData && e.clipboardData.items) || [];
      var files = [];
      for (var i = 0; i < items.length; i++) if (items[i].type.indexOf('image/') === 0) files.push(items[i].getAsFile());
      if (files.length) { addFiles(files); e.preventDefault(); }
    });

    ['#scaleRange', '#rotateSel', '#contrastRange', '#thresholdRange', '#grayChk', '#invertChk'].forEach(function (s) {
      on($(s), 'input', readPreControls); on($(s), 'change', readPreControls);
    });
    on($('#resetPreBtn'), 'click', function () {
      $('#scaleRange').value = 2; $('#rotateSel').value = 0; $('#contrastRange').value = 1.3;
      $('#thresholdRange').value = 0; $('#grayChk').checked = true; $('#invertChk').checked = false;
      readPreControls();
    });

    // step 2
    on($('#recognizeBtn'), 'click', recognise);
    on($('#cancelBtn'), 'click', async function () {
      S.cancel = true;
      if (worker) { try { await worker.terminate(); } catch (e) {} worker = null; workerLangs = ''; }
      setStatus('रोक दिया गया।');
      S.busy = false;
      $('#recognizeBtn').disabled = !S.images.length;
      $('#cancelBtn').hidden = true;
    });

    // step 3
    var undoBtn = el('button', { id: 'undoFixBtn', class: 'btn btn-sm', type: 'button', html: '↩ पूर्ववत', hidden: 'hidden' });
    on(undoBtn, 'click', undoFix);
    $('#fixAllBtn').parentNode.insertBefore(undoBtn, $('#fixAllBtn').nextSibling);

    on($('#spellBtn'), 'click', runSpellCheck);
    on($('#fixAllBtn'), 'click', fixAll);
    on($('#tidyBtn'), 'click', function () {
      var before = area.value;
      area.value = A.tidy(before);
      afterTextChange(false);
      toast(before === area.value ? 'पहले से साफ़ है।' : 'सफ़ाई हो गई।');
    });
    on($('#speakBtn'), 'click', function () { speak(); });
    on($('#stopSpeakBtn'), 'click', stopSpeak);
    on($('#copyBtn'), 'click', copyText);
    on($('#clearTextBtn'), 'click', function () {
      if (!area.value.trim() || confirm('टेक्स्ट खाली कर दें?')) { area.value = ''; afterTextChange(false); $('#spellWrap').hidden = true; $('#unsurePanel').hidden = true; }
    });
    on($('#downloadInput'), 'click', downloadOriginal);
    on($('#previewInput'), 'click', previewOriginal);
    on($('#previewOut'), 'click', previewOutput);
    on($('#downloadJson'), 'click', downloadRunJson);
    on($('#previewClose'), 'click', closePreview);
    on($('#previewModal'), 'click', function (e) { if (e.target === $('#previewModal')) closePreview(); });
    on($('#exportTxt'), 'click', exportTxt);
    on($('#exportDocx'), 'click', exportDocx);
    on($('#printBtn'), 'click', printDoc);
    if (navigator.share) { $('#shareBtn').hidden = false; on($('#shareBtn'), 'click', shareText); }
    on($('#onlyProblems'), 'change', renderTable);
    on($('#sortBy'), 'change', renderTable);
    on($('#csvBtn'), 'click', function () {
      if (!S.analysis.length) { toast('पहले जाँच करो।'); return; }
      var rows = [['word', 'hamming', 'lcs', 'levenshtein', 'jaro_winkler', 'best_match', 'status']];
      S.analysis.forEach(function (r) {
        rows.push([r.word, r.hamming.dist == null ? '' : r.hamming.dist, r.lcs.dist, r.levenshtein.dist,
          r.jaro.sim.toFixed(3), r.best ? r.best.word : '', r.verdict]);
      });
      download(new Blob([rows.map(function (x) { return x.join(','); }).join('\n')], { type: 'text/csv;charset=utf-8' }),
        'rj-ocr-spellcheck.csv');
    });
    on($('#maxDistRange'), 'input', function () {
      $('#maxDistOut').textContent = $('#maxDistRange').value;
      S.settings.maxDist = parseInt($('#maxDistRange').value, 10); saveSettings();
      if (!$('#spellWrap').hidden) runSpellCheck();
    });

    // dictionary
    on($('#dictSearch'), 'input', debounce(function () { dictLimit = 60; renderDict(); }, 180));
    on($('#dictCat'), 'change', function () { dictLimit = 60; renderDict(); });
    on($('#dictMore'), 'click', function () { dictLimit += 60; renderDict(); });
    on($('#dictExport'), 'click', exportDict);
    on($('#dictImportFile'), 'change', function (e) { if (e.target.files[0]) importDict(e.target.files[0]); e.target.value = ''; });
    on($('#addWordBtn'), 'click', addMyWord);
    on($('#hiGo'), 'click', hindiToMarwari);
    on($('#hiCopy'), 'click', function () { copyPlain(S.hiResult || ''); });
    on($('#clearMyWords'), 'click', function () {
      if (!S.myWords.length) { toast('कोई अपना शब्द नहीं है।'); return; }
      if (confirm('अपने जोड़े ' + S.myWords.length + ' शब्द हटा दें?')) {
        S.myWords = []; LS.set('rjocr.mywords.v1', []); loadDictionary();
      }
    });

    // lab
    on($('#layoutBuild'), 'click', buildLayout);
    on($('#layoutPdf'), 'click', exportLayoutPdf);
    on($('#layoutCompare'), 'click', compareLayout);
    on($('#layoutReset'), 'click', function () {
      L = { img: null, words: [], scale: 1, dirty: false };
      $('#layoutWrap').style.display = 'none';
      $('#layoutStage').innerHTML = '';
      $('#layoutPdf').disabled = true; $('#layoutCompare').disabled = true;
      $('#layoutStatus').textContent = 'रीसेट हो गया।';
    });
    window.addEventListener('resize', debounce(fitStage, 200));
    on($('#labPreviewBtn'), 'click', labPreview);
    on($('#labRun'), 'click', runLab);
    on($('#labCancel'), 'click', function () { labCancel = true; });
    on($('#labCsv'), 'click', labCsv);

    // history + settings
    on($('#histClear'), 'click', function () {
      if (confirm('पूरा इतिहास मिटा दें?')) { S.history = []; LS.set('rjocr.history.v1', []); renderHistory(); }
    });
    on($('#setFontSize'), 'input', function () { applyFontSize(parseInt(this.value, 10)); });
    on($('#setTheme'), 'change', function () { applyTheme(this.value); });
    on($('#setLang'), 'change', function () { applyLanguage(this.value); });
    on($('#setEditorFont'), 'change', function () { applyFont(this.value); toast('फ़ॉन्ट: ' + this.value); });
    on($('#setVoiceRate'), 'input', function () {
      S.settings.voiceRate = parseFloat(this.value); $('#voiceOut').textContent = this.value; saveSettings();
    });
    on($('#setAutoSave'), 'change', function () { S.settings.autoSave = this.checked; saveSettings(); });
    on($('#resetAll'), 'click', function () {
      if (!confirm('सारी सेटिंग, इतिहास और अपने शब्द मिटा दें?')) return;
      ['rjocr.settings.v1', 'rjocr.history.v1', 'rjocr.mywords.v1'].forEach(function (k) { try { localStorage.removeItem(k); } catch (e) {} });
      location.reload();
    });

    // top bar
    on($('#themeToggle'), 'click', function () {
      var order = ['light', 'dark', 'contrast'];
      applyTheme(order[(order.indexOf(S.settings.theme) + 1) % order.length]);
    });
    on($('#modeToggle'), 'click', function () { applyMode(S.settings.mode === 'pro' ? 'simple' : 'pro'); });
    on($('#heroStart'), 'click', function () { $('#step1').scrollIntoView({ block: 'start' }); setTimeout(function () { $('#fileInput').click(); }, 300); });
    $$('.nav button').forEach(function (b) {
      on(b, 'click', function () {
        var target = $(b.getAttribute('data-goto'));
        if (target) target.scrollIntoView({ block: 'start' });
      });
    });

    // keyboard
    document.addEventListener('keydown', function (e) {
      var mod = e.ctrlKey || e.metaKey;
      if (mod && e.key === 'Enter') { e.preventDefault(); recognise(); }
      else if (mod && (e.key === 's' || e.key === 'S')) { e.preventDefault(); exportTxt(); }
      else if (mod && (e.key === 'k' || e.key === 'K')) { e.preventDefault(); runSpellCheck(); }
      else if (e.key === 'Escape') { if (!$('#previewModal').hidden) closePreview(); else if (S.busy) $('#cancelBtn').click(); stopSpeak(); }
    });

    // install prompt
    window.addEventListener('beforeinstallprompt', function (e) {
      e.preventDefault();
      var btn = $('#installBtn');
      btn.hidden = false;
      btn.addEventListener('click', function () { e.prompt(); });
    });
  }

  function scrollSpy() {
    if (!('IntersectionObserver' in window)) return;
    var map = {};
    $$('.nav button').forEach(function (b) { map[b.getAttribute('data-goto').slice(1)] = b; });
    var obs = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (!en.isIntersecting) return;
        $$('.nav button').forEach(function (b) { b.setAttribute('aria-current', 'false'); });
        var b = map[en.target.id];
        if (b) b.setAttribute('aria-current', 'true');
      });
    }, { rootMargin: '-40% 0px -55% 0px' });
    ['step1', 'step2', 'step3', 'dictionary', 'lab', 'history', 'settings', 'help'].forEach(function (id) {
      var n = document.getElementById(id); if (n) obs.observe(n);
    });
  }

  function init() {
    applyTheme(S.settings.theme || 'light');
    applyMode(S.settings.mode || 'simple');
    applyFontSize(S.settings.fontSize || 17);
    $('#setVoiceRate').value = String(S.settings.voiceRate);
    $('#voiceOut').textContent = String(S.settings.voiceRate);
    $('#setAutoSave').checked = !!S.settings.autoSave;
    buildLangSelect();
    applyLanguage(S.settings.lang || 'hi');
    on($('#langTop'), 'change', function () { applyLanguage(this.value); });
    buildFontSelect();
    applyFont(S.settings.font || 'Noto Sans Devanagari');
    $('#maxDistRange').value = String(S.settings.maxDist || 2);
    $('#maxDistOut').textContent = String(S.settings.maxDist || 2);
    $('#langHin').checked = S.settings.langHin !== false;
    $('#langEng').checked = !!S.settings.langEng;
    $('#psmSelect').value = String(S.settings.psm || '3');

    restoreLastRun();
    restorePhoto().then(function (ok) {
      if (ok) toast(t('io.restored') || 'पिछली फ़ोटो वापस आ गई।', 3000);
    });
    loadDictionary();
    loadFormsLazily();
    renderHistory();
    readPreControls();
    updateStats();
    bind();
    scrollSpy();

    if ('serviceWorker' in navigator && /^https?:/.test(location.protocol)) {
      navigator.serviceWorker.register('sw.js').catch(function () {});
    }

    // keep the text box safe if the tab closes
    window.addEventListener('beforeunload', function () {
      if (S.settings.autoSave && area.value.trim().length > 12) saveHistory(area.value.trim());
    });

    // public hooks (used by the test page and by power users in the console)
    window.RJApp = {
      state: S,
      setText: function (t) { area.value = t; afterTextChange(false); },
      getText: function () { return area.value; },
      spellCheck: runSpellCheck,
      analyse: function (text) { return A.tokens(text).map(function (t) { return A.analyseWord(t.word, S.words, { maxDist: 2 }); }); },
      buildDocx: function (t) { return DOCX.build({ title: 'RJ OCR', text: t, pt: 11 }); },
      buildLayout: buildLayout,
      layoutWords: function () { return L.words; },
      composite: function (s) { return renderComposite(s || 1); },
      layoutPdfBytes: function () {
        var c = renderComposite(2);
        return RJPDF.fromJpeg({ jpeg: RJPDF.dataUrlToBytes(c.toDataURL('image/jpeg', 0.94)), width: c.width, height: c.height, dpi: 300 });
      },
      compareLayout: compareLayout,
      hindiToMarwari: function (t) { $('#hiIn').value = t; hindiToMarwari(); return S.hiResult; },
      version: '1.0.0'
    };
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
