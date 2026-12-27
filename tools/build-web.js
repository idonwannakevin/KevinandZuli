'use strict';

/**
 * 把 CommonJS 源码打包为网页可直接加载的单文件 web/bundle.js。
 * 运行：node tools/build-web.js
 */
const fs = require('fs');
const path = require('path');

const ROOT = path.join(__dirname, '..');
const ENTRY = path.join(ROOT, 'src', 'platform', 'web.js');
const OUT = path.join(ROOT, 'web', 'bundle.js');

function normalize(p) {
  return p.split(path.sep).join('/');
}

function resolveRequire(fromFile, request) {
  if (!request.startsWith('.')) {
    throw new Error('Unsupported non-relative require: ' + request + ' in ' + fromFile);
  }
  let target = path.resolve(path.dirname(fromFile), request);
  if (fs.existsSync(target) && fs.statSync(target).isDirectory()) {
    target = path.join(target, 'index.js');
  } else if (!fs.existsSync(target)) {
    target += '.js';
  }
  return target;
}

const modules = new Map();
const visiting = new Set();

function collect(file) {
  const abs = path.resolve(file);
  if (modules.has(abs)) return;
  if (visiting.has(abs)) return;
  visiting.add(abs);
  const code = fs.readFileSync(abs, 'utf8');
  const requireRegex = /require\(\s*['"]([^'"]+)['"]\s*\)/g;
  let m;
  while ((m = requireRegex.exec(code)) !== null) {
    const dep = resolveRequire(abs, m[1]);
    collect(dep);
  }
  visiting.delete(abs);
  modules.set(abs, code);
}

collect(ENTRY);

const out = [];
out.push('(function () {');
out.push('  var __modules = {};');
out.push('  var __cache = {};');
modules.forEach((code, abs) => {
  const id = normalize(path.relative(ROOT, abs));
  out.push('  __modules[' + JSON.stringify(id) + '] = function (module, exports, require) {');
  out.push(code);
  out.push('  };');
});
out.push('  function resolveId(fromId, request) {');
out.push('    if (request.charAt(0) !== ".") throw new Error("Unsupported require: " + request);');
out.push('    var parts = fromId.split("/");');
out.push('    parts.pop();');
out.push('    var reqParts = request.split("/");');
out.push('    for (var i = 0; i < reqParts.length; i++) {');
out.push('      var seg = reqParts[i];');
out.push('      if (seg === "." || seg === "") continue;');
out.push('      if (seg === "..") parts.pop();');
out.push('      else parts.push(seg);');
out.push('    }');
out.push('    var id = parts.join("/");');
out.push('    if (!__modules[id]) id = id + ".js";');
out.push('    return id;');
out.push('  }');
out.push('  function __require(fromId, request) {');
out.push('    var id = resolveId(fromId, request);');
out.push('    if (!__modules[id]) throw new Error("Module not found: " + id + " from " + fromId);');
out.push('    if (__cache[id]) return __cache[id].exports;');
out.push('    var module = { exports: {} };');
out.push('    __cache[id] = module;');
out.push('    __modules[id](module, module.exports, function (req) { return __require(id, req); });');
out.push('    return module.exports;');
out.push('  }');
out.push('  __require("", "./' + normalize(path.relative(ROOT, ENTRY)) + '");');
out.push('})();');

mkdirp(path.dirname(OUT));
fs.writeFileSync(OUT, out.join('\n'), 'utf8');
console.log('Built ' + normalize(path.relative(ROOT, OUT)) + ' (' + modules.size + ' modules, ' + Buffer.byteLength(out.join('\n'), 'utf8') + ' bytes)');

function mkdirp(dir) {
  if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
}
