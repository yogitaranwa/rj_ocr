/*!
 * rj_ocr / pdf.js
 * Writes a one-page PDF that embeds a JPEG image — no library, no server.
 * Used for the layout-preserving reprint: the scanned page stays the base and
 * the corrected text is drawn onto it at its original position before export.
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) { module.exports = factory(); }
  else { root.RJPDF = factory(); }
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';

  function ascii(str) {
    var out = new Uint8Array(str.length);
    for (var i = 0; i < str.length; i++) out[i] = str.charCodeAt(i) & 0xFF;
    return out;
  }

  function concat(chunks) {
    var len = 0, i, off = 0;
    for (i = 0; i < chunks.length; i++) len += chunks[i].length;
    var out = new Uint8Array(len);
    for (i = 0; i < chunks.length; i++) { out.set(chunks[i], off); off += chunks[i].length; }
    return out;
  }

  /**
   * @param {{jpeg:Uint8Array, width:number, height:number, dpi?:number, title?:string}} o
   *        width/height are the image's pixel size.
   * @returns {Uint8Array} a valid PDF 1.4 file
   */
  function fromJpeg(o) {
    var dpi = o.dpi || 300;
    var wPt = o.width * 72 / dpi;
    var hPt = o.height * 72 / dpi;

    var head = '%PDF-1.4\n%\xE2\xE3\xCF\xD3\n';
    var objects = [];
    objects.push('<< /Type /Catalog /Pages 2 0 R >>');
    objects.push('<< /Type /Pages /Kids [3 0 R] /Count 1 >>');
    objects.push('<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ' + wPt.toFixed(2) + ' ' + hPt.toFixed(2) + '] ' +
      '/Resources << /XObject << /Im0 4 0 R >> >> /Contents 5 0 R >>');
    objects.push('<< /Type /XObject /Subtype /Image /Width ' + o.width + ' /Height ' + o.height +
      ' /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ' + o.jpeg.length + ' >>\nstream\n');
    objects.push('q ' + wPt.toFixed(2) + ' 0 0 ' + hPt.toFixed(2) + ' 0 0 cm /Im0 Do Q');

    var chunks = [ascii(head)];
    var offsets = [];
    var pos = chunks[0].length;
    var i;

    for (i = 0; i < objects.length; i++) {
      offsets.push(pos);
      var body;
      if (i === 3) {
        body = concat([ascii((i + 1) + ' 0 obj\n' + objects[i]), o.jpeg, ascii('\nendstream\nendobj\n')]);
      } else if (i === 4) {
        var stream = objects[i];
        body = ascii((i + 1) + ' 0 obj\n<< /Length ' + stream.length + ' >>\nstream\n' + stream + '\nendstream\nendobj\n');
      } else {
        body = ascii((i + 1) + ' 0 obj\n' + objects[i] + '\nendobj\n');
      }
      chunks.push(body);
      pos += body.length;
    }

    var xrefPos = pos;
    var xref = 'xref\n0 ' + (objects.length + 1) + '\n0000000000 65535 f \n';
    for (i = 0; i < offsets.length; i++) {
      xref += ('0000000000' + offsets[i]).slice(-10) + ' 00000 n \n';
    }
    xref += 'trailer\n<< /Size ' + (objects.length + 1) + ' /Root 1 0 R' +
      (o.title ? ' /Info << /Title (' + String(o.title).replace(/[()\\]/g, '') + ') /Producer (RJ OCR) >>' : ' /Info << /Producer (RJ OCR) >>') +
      ' >>\nstartxref\n' + xrefPos + '\n%%EOF\n';
    chunks.push(ascii(xref));

    return concat(chunks);
  }

  /** JPEG bytes out of a data: URL produced by canvas.toDataURL('image/jpeg'). */
  function dataUrlToBytes(url) {
    var b64 = url.split(',')[1];
    var bin = atob(b64);
    var out = new Uint8Array(bin.length);
    for (var i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
    return out;
  }

  return { fromJpeg: fromJpeg, dataUrlToBytes: dataUrlToBytes };
});
