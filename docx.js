/*!
 * rj_ocr / docx.js
 * Writes a real .docx (Office Open XML) with zero dependencies.
 *
 * A .docx is just a ZIP of XML parts. This builds the ZIP itself in
 * "stored" (uncompressed) mode, which every word processor accepts, so the
 * page needs no CDN library and works offline.
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) { module.exports = factory(); }
  else { root.RJDocx = factory(); }
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';

  /* ---------------- CRC-32 ---------------- */
  var CRC_TABLE = (function () {
    var t = new Uint32Array(256), c, n, k;
    for (n = 0; n < 256; n++) {
      c = n;
      for (k = 0; k < 8; k++) c = (c & 1) ? (0xEDB88320 ^ (c >>> 1)) : (c >>> 1);
      t[n] = c >>> 0;
    }
    return t;
  })();

  function crc32(bytes) {
    var c = 0xFFFFFFFF;
    for (var i = 0; i < bytes.length; i++) {
      c = CRC_TABLE[(c ^ bytes[i]) & 0xFF] ^ (c >>> 8);
    }
    return (c ^ 0xFFFFFFFF) >>> 0;
  }

  /* ---------------- byte helpers ---------------- */
  var TE = typeof TextEncoder !== 'undefined' ? new TextEncoder() : null;
  function utf8(str) {
    if (TE) return TE.encode(str);
    var out = [], i, c;
    for (i = 0; i < str.length; i++) {
      c = str.charCodeAt(i);
      if (c < 0x80) out.push(c);
      else if (c < 0x800) out.push(0xC0 | (c >> 6), 0x80 | (c & 63));
      else if (c < 0xD800 || c >= 0xE000) out.push(0xE0 | (c >> 12), 0x80 | ((c >> 6) & 63), 0x80 | (c & 63));
      else { c = 0x10000 + (((c & 0x3FF) << 10) | (str.charCodeAt(++i) & 0x3FF)); out.push(0xF0 | (c >> 18), 0x80 | ((c >> 12) & 63), 0x80 | ((c >> 6) & 63), 0x80 | (c & 63)); }
    }
    return new Uint8Array(out);
  }

  function u16(n) { return new Uint8Array([n & 0xFF, (n >>> 8) & 0xFF]); }
  function u32(n) { return new Uint8Array([n & 0xFF, (n >>> 8) & 0xFF, (n >>> 16) & 0xFF, (n >>> 24) & 0xFF]); }
  function concat(chunks) {
    var len = 0, i, off = 0;
    for (i = 0; i < chunks.length; i++) len += chunks[i].length;
    var out = new Uint8Array(len);
    for (i = 0; i < chunks.length; i++) { out.set(chunks[i], off); off += chunks[i].length; }
    return out;
  }

  function dosDateTime(d) {
    d = d || new Date();
    var time = ((d.getHours() & 31) << 11) | ((d.getMinutes() & 63) << 5) | ((d.getSeconds() / 2) & 31);
    var date = (((d.getFullYear() - 1980) & 127) << 9) | (((d.getMonth() + 1) & 15) << 5) | (d.getDate() & 31);
    return { time: time, date: date };
  }

  /**
   * Build a ZIP archive, stored (no compression).
   * @param {{name:string, data:Uint8Array}[]} files
   * @returns {Uint8Array}
   */
  function zip(files, when) {
    var dt = dosDateTime(when), locals = [], centrals = [], offset = 0, i;
    for (i = 0; i < files.length; i++) {
      var nameBytes = utf8(files[i].name);
      var data = files[i].data;
      var crc = crc32(data);
      var local = concat([
        u32(0x04034b50), u16(20), u16(0x0800), u16(0),   // sig, version, flags(UTF-8), method store
        u16(dt.time), u16(dt.date),
        u32(crc), u32(data.length), u32(data.length),
        u16(nameBytes.length), u16(0),
        nameBytes, data
      ]);
      locals.push(local);
      centrals.push(concat([
        u32(0x02014b50), u16(20), u16(20), u16(0x0800), u16(0),
        u16(dt.time), u16(dt.date),
        u32(crc), u32(data.length), u32(data.length),
        u16(nameBytes.length), u16(0), u16(0), u16(0), u16(0), u32(0),
        u32(offset), nameBytes
      ]));
      offset += local.length;
    }
    var central = concat(centrals);
    var eocd = concat([
      u32(0x06054b50), u16(0), u16(0),
      u16(files.length), u16(files.length),
      u32(central.length), u32(offset), u16(0)
    ]);
    return concat(locals.concat([central, eocd]));
  }

  /* ---------------- XML ---------------- */
  function esc(s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;').replace(/'/g, '&apos;')
      .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, '');  // XML 1.0 illegal chars
  }

  var W_NS = 'http://schemas.openxmlformats.org/wordprocessingml/2006/main';

  function run(text, opts) {
    opts = opts || {};
    var sz = Math.round((opts.pt || 12) * 2);          // half-points
    var font = opts.font || 'Nirmala UI';
    return '<w:r><w:rPr>' +
      '<w:rFonts w:ascii="' + esc(font) + '" w:hAnsi="' + esc(font) + '" w:cs="' + esc(font) + '"/>' +
      (opts.bold ? '<w:b/><w:bCs/>' : '') +
      (opts.italic ? '<w:i/>' : '') +
      '<w:sz w:val="' + sz + '"/><w:szCs w:val="' + sz + '"/>' +
      '<w:lang w:val="hi-IN" w:bidi="hi-IN"/>' +
      '</w:rPr><w:t xml:space="preserve">' + esc(text) + '</w:t></w:r>';
  }

  function para(text, opts) {
    opts = opts || {};
    var pPr = '<w:pPr>' +
      '<w:spacing w:after="' + (opts.after == null ? 120 : opts.after) + '" w:line="' + (opts.line || 300) + '" w:lineRule="auto"/>' +
      (opts.align ? '<w:jc w:val="' + opts.align + '"/>' : '') +
      '</w:pPr>';
    return '<w:p>' + pPr + (text === '' ? '' : run(text, opts)) + '</w:p>';
  }

  /**
   * Build a .docx from plain text.
   * @param {{title?:string, text:string, font?:string, pt?:number, author?:string, date?:Date}} opts
   * @returns {Uint8Array}
   */
  function build(opts) {
    opts = opts || {};
    var text = String(opts.text == null ? '' : opts.text).replace(/\r\n?/g, '\n');
    var lines = text.split('\n');
    var body = '';
    if (opts.title) body += para(opts.title, { bold: true, pt: (opts.pt || 12) + 4, after: 240 });
    for (var i = 0; i < lines.length; i++) {
      body += para(lines[i], { pt: opts.pt || 12, font: opts.font });
    }
    if (!lines.length) body += para('', {});

    var document = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' +
      '<w:document xmlns:w="' + W_NS + '"><w:body>' + body +
      '<w:sectPr><w:pgSz w:w="11906" w:h="16838"/>' +
      '<w:pgMar w:top="1134" w:right="1134" w:bottom="1134" w:left="1134" w:header="709" w:footer="709" w:gutter="0"/>' +
      '</w:sectPr></w:body></w:document>';

    var styles = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' +
      '<w:styles xmlns:w="' + W_NS + '"><w:docDefaults><w:rPrDefault><w:rPr>' +
      '<w:rFonts w:ascii="Nirmala UI" w:hAnsi="Nirmala UI" w:cs="Nirmala UI"/>' +
      '<w:sz w:val="24"/><w:szCs w:val="24"/><w:lang w:val="hi-IN" w:bidi="hi-IN"/>' +
      '</w:rPr></w:rPrDefault></w:docDefaults></w:styles>';

    var contentTypes = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' +
      '<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">' +
      '<Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>' +
      '<Default Extension="xml" ContentType="application/xml"/>' +
      '<Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/>' +
      '<Override PartName="/word/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.styles+xml"/>' +
      '<Override PartName="/docProps/core.xml" ContentType="application/vnd.openxmlformats-package.core-properties+xml"/>' +
      '<Override PartName="/docProps/app.xml" ContentType="application/vnd.openxmlformats-officedocument.extended-properties+xml"/>' +
      '</Types>';

    var rels = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' +
      '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">' +
      '<Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/>' +
      '<Relationship Id="rId2" Type="http://schemas.openxmlformats.org/package/2006/relationships/metadata/core-properties" Target="docProps/core.xml"/>' +
      '<Relationship Id="rId3" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/extended-properties" Target="docProps/app.xml"/>' +
      '</Relationships>';

    var docRels = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' +
      '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">' +
      '<Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/>' +
      '</Relationships>';

    var when = (opts.date || new Date()).toISOString().replace(/\.\d{3}Z$/, 'Z');
    var core = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' +
      '<cp:coreProperties xmlns:cp="http://schemas.openxmlformats.org/package/2006/metadata/core-properties" ' +
      'xmlns:dc="http://purl.org/dc/elements/1.1/" xmlns:dcterms="http://purl.org/dc/terms/" ' +
      'xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance">' +
      '<dc:title>' + esc(opts.title || 'RJ OCR document') + '</dc:title>' +
      '<dc:creator>' + esc(opts.author || 'RJ OCR') + '</dc:creator>' +
      '<cp:lastModifiedBy>' + esc(opts.author || 'RJ OCR') + '</cp:lastModifiedBy>' +
      '<dcterms:created xsi:type="dcterms:W3CDTF">' + when + '</dcterms:created>' +
      '<dcterms:modified xsi:type="dcterms:W3CDTF">' + when + '</dcterms:modified>' +
      '</cp:coreProperties>';

    var app = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' +
      '<Properties xmlns="http://schemas.openxmlformats.org/officeDocument/2006/extended-properties">' +
      '<Application>RJ OCR</Application></Properties>';

    return zip([
      { name: '[Content_Types].xml', data: utf8(contentTypes) },
      { name: '_rels/.rels', data: utf8(rels) },
      { name: 'docProps/core.xml', data: utf8(core) },
      { name: 'docProps/app.xml', data: utf8(app) },
      { name: 'word/document.xml', data: utf8(document) },
      { name: 'word/_rels/document.xml.rels', data: utf8(docRels) },
      { name: 'word/styles.xml', data: utf8(styles) }
    ], opts.date);
  }

  return { build: build, zip: zip, crc32: crc32, utf8: utf8, esc: esc };
});
