/* Конвертер .doc → .docx у браузері (OnlyOffice x2t, WebAssembly).
 * Працює в окремому потоці; після конвертації потік закривається, щоб звільнити пам'ять.
 * Повідомлення: {bytes: ArrayBuffer, from: 'doc', to: 'docx'} → {ok, bytes | error}
 */
'use strict';
var ready = null;

function init() {
  if (ready) return ready;
  ready = fetch('x2t.wasm.gz')
    .then(function (r) {
      if (!r.ok) throw new Error('не вдалося завантажити конвертер (' + r.status + ')');
      return new Response(r.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
    })
    .then(function (wasm) {
      return new Promise(function (resolve, reject) {
        var t = setTimeout(function () { reject(new Error('конвертер не запустився')); }, 60000);
        self.Module = {
          wasmBinary: wasm,
          print: function () {},
          printErr: function () {},
          onRuntimeInitialized: function () {
            clearTimeout(t);
            ['/working', '/working/media', '/working/fonts', '/working/themes'].forEach(function (d) {
              try { self.Module.FS.mkdir(d); } catch (e) {}
            });
            resolve(self.Module);
          }
        };
        importScripts('x2t.js');
      });
    });
  return ready;
}

self.onmessage = function (e) {
  var m = e.data || {};
  var from = String(m.from || 'doc').replace(/[^a-z]/g, '');
  var to = String(m.to || 'docx').replace(/[^a-z]/g, '');
  self.postMessage({ stage: 'loading' });
  init().then(function (M) {
    self.postMessage({ stage: 'converting' });
    var inp = '/working/in.' + from, out = '/working/out.' + to;
    try { M.FS.unlink(out); } catch (e) {}
    M.FS.writeFile(inp, new Uint8Array(m.bytes));
    var params = '<?xml version="1.0" encoding="utf-8"?>\n' +
      '<TaskQueueDataConvert xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance" xmlns:xsd="http://www.w3.org/2001/XMLSchema">\n' +
      '  <m_sFileFrom>' + inp + '</m_sFileFrom>\n' +
      '  <m_sThemeDir>/working/themes</m_sThemeDir>\n' +
      '  <m_sFileTo>' + out + '</m_sFileTo>\n' +
      '  <m_bIsNoBase64>true</m_bIsNoBase64>\n' +
      '</TaskQueueDataConvert>';
    M.FS.writeFile('/working/params.xml', params);
    var code = M.ccall('main1', 'number', ['string'], ['/working/params.xml']);
    if (code !== 0) throw new Error('конвертер повернув код ' + code);
    var res = M.FS.readFile(out);
    var buf = res.buffer.slice(res.byteOffset, res.byteOffset + res.byteLength);
    self.postMessage({ ok: true, bytes: buf }, [buf]);
  }).catch(function (err) {
    self.postMessage({ ok: false, error: (err && err.message) || String(err) });
  });
};
