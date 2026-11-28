# Конвертер документів (x2t)

`x2t.js` і `x2t.wasm.gz` — збірка конвертера ONLYOFFICE x2t у WebAssembly.

- Джерело збірки: https://github.com/ranuts/document (файли `public/sdkjs/common/wasm/x2t/`, коміт `4cc2bc5`, 22.11.2026). `x2t.wasm.gz` — той самий `x2t.wasm`, перепакований з brotli у gzip.
- Вихідний код x2t: https://github.com/ONLYOFFICE/core
- Збірка під WebAssembly: https://github.com/cryptpad/onlyoffice-x2t-wasm
- Ліцензія: GNU AGPL v3.

`convert-worker.js` — власний код «Відбитка»: запускає конвертер в окремому потоці й перетворює .doc → .docx прямо в браузері, без відправки файлу кудись.
