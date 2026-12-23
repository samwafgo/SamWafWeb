#!/usr/bin/env node
/**
 * SamWaf 前端多语言自动化护栏脚本（Vue 2 / Vue 3 通用，零外部依赖）
 *
 * 用法：
 *   node build/check-i18n.mjs [options]
 *
 * 选项：
 *   --allow-community-missing   将社区语言（非 en_US）的缺失 key 降级为 Warning（默认 Error）
 *   --strict-refs               将源码中找不到的静态 t()/\$t() 引用升级为 Error（默认 Warning）
 *   --compare <repoDir>         与兄弟前端仓库对比语言包 key 差异（如 --compare ../SamWafWebVue3）
 *   --verbose                   打印全部条目（默认每项最多显示 30 条）
 */

import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import process from 'node:process';

const BASE_LOCALE = 'zh_CN';
const REQUIRED_LOCALES = new Set(['zh_CN', 'en_US']);
const LOCALE_FILE_RE = /^([a-z]{2,3}_[A-Z]{2})\.js$/;
const MAX_PRINT = 30;

function parseArgs(argv) {
  const opts = {
    allowCommunityMissing: false,
    strictRefs: false,
    compareDir: null,
    verbose: false,
  };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === '--allow-community-missing') opts.allowCommunityMissing = true;
    else if (a === '--strict-refs') opts.strictRefs = true;
    else if (a === '--verbose') opts.verbose = true;
    else if (a === '--compare' && argv[i + 1]) opts.compareDir = argv[++i];
    else if (a.startsWith('--compare=')) opts.compareDir = a.slice('--compare='.length);
  }
  return opts;
}

function findLocaleDir(repoRoot) {
  const candidates = [
    path.join(repoRoot, 'src', 'i18n'),
    path.join(repoRoot, 'src', 'locales'),
  ];
  for (const dir of candidates) {
    if (fs.existsSync(path.join(dir, `${BASE_LOCALE}.js`))) {
      return dir;
    }
  }
  return null;
}

function resolveSubModule(baseDir, spec) {
  const raw = path.resolve(baseDir, spec);
  const candidates = [raw, `${raw}.js`, `${raw}.ts`, path.join(raw, 'index.js'), path.join(raw, 'index.ts')];
  for (const p of candidates) {
    if (fs.existsSync(p) && fs.statSync(p).isFile()) return p;
  }
  throw new Error(`Cannot resolve locale sub-module "${spec}" from ${baseDir}`);
}

/**
 * 轻量加载只含 import/export const/export default 的语言包文件（兼容 .js/.ts，零三方依赖）
 */
function loadLocaleModule(filePath, cache = new Map()) {
  const abs = path.resolve(filePath);
  if (cache.has(abs)) return cache.get(abs);

  const src = fs.readFileSync(abs, 'utf8');
  const dir = path.dirname(abs);
  const injected = {};
  let depSeq = 0;

  // 1) 处理 import { a as b, c } from './xxx';
  let code = src.replace(
    /^\s*import\s+\{([^}]+)\}\s+from\s+['"]([^'"]+)['"]\s*;?\s*$/gm,
    (_m, specList, specPath) => {
      const target = resolveSubModule(dir, specPath);
      const depExports = loadLocaleModule(target, cache);
      const varName = `__dep_${depSeq++}`;
      injected[varName] = depExports;
      const lines = [];
      for (const item of specList.split(',')) {
        const trimmed = item.trim();
        if (!trimmed) continue;
        const asMatch = trimmed.match(/^(\w+)\s+as\s+(\w+)$/);
        if (asMatch) {
          lines.push(`const ${asMatch[2]} = ${varName}[${JSON.stringify(asMatch[1])}];`);
        } else {
          lines.push(`const ${trimmed} = ${varName}[${JSON.stringify(trimmed)}];`);
        }
      }
      return lines.join('\n');
    },
  );

  // 2) 处理 import foo from './xxx';
  code = code.replace(
    /^\s*import\s+(\w+)\s+from\s+['"]([^'"]+)['"]\s*;?\s*$/gm,
    (_m, ident, specPath) => {
      const target = resolveSubModule(dir, specPath);
      const depExports = loadLocaleModule(target, cache);
      const varName = `__dep_${depSeq++}`;
      injected[varName] = depExports;
      return `const ${ident} = ${varName}.default;`;
    },
  );

  // 3) 处理 export const foo = ... / export let / export var
  const exportedNames = [];
  code = code.replace(/^\s*export\s+(const|let|var)\s+(\w+)\s*=/gm, (_m, kind, name) => {
    exportedNames.push(name);
    return `${kind} ${name} =`;
  });

  // 4) 处理 export default ...
  let hasDefault = false;
  code = code.replace(/^\s*export\s+default\s+/m, () => {
    hasDefault = true;
    return '__exports.default = ';
  });

  if (exportedNames.length > 0) {
    code += '\n' + exportedNames.map((n) => `__exports[${JSON.stringify(n)}] = ${n};`).join('\n');
  }

  const exportsObj = {};
  const sandbox = { __exports: exportsObj, ...injected };
  const script = new vm.Script(code, { filename: abs });
  script.runInNewContext(sandbox, { timeout: 5000 });

  if (!hasDefault && exportedNames.length === 0) {
    throw new Error(`No export found in ${abs}`);
  }
  cache.set(abs, exportsObj);
  return exportsObj;
}

function loadRepoLocales(repoRoot) {
  const localeDir = findLocaleDir(repoRoot);
  if (!localeDir) {
    throw new Error(`Locale directory (src/i18n or src/locales) not found under ${repoRoot}`);
  }
  const files = fs.readdirSync(localeDir).filter((f) => LOCALE_FILE_RE.test(f)).sort();
  const cache = new Map();
  const locales = {};
  for (const f of files) {
    const lang = f.match(LOCALE_FILE_RE)[1];
    const mod = loadLocaleModule(path.join(localeDir, f), cache);
    locales[lang] = mod.default;
  }
  return { localeDir, locales };
}

/**
 * 将嵌套语言对象拍平为 Map<keyPath, { type: 'leaf'|'branch', value }>
 */
function flattenLocale(obj, prefix = '', out = new Map()) {
  if (obj === null || typeof obj !== 'object' || Array.isArray(obj)) {
    out.set(prefix, { type: 'leaf', value: obj });
    return out;
  }
  const keys = Object.keys(obj);
  if (keys.length === 0 && prefix) {
    out.set(prefix, { type: 'leaf', value: '' });
    return out;
  }
  for (const k of keys) {
    const nextKey = prefix ? `${prefix}.${k}` : k;
    const val = obj[k];
    if (val !== null && typeof val === 'object' && !Array.isArray(val)) {
      out.set(nextKey, { type: 'branch', value: null });
      flattenLocale(val, nextKey, out);
    } else {
      out.set(nextKey, { type: 'leaf', value: val });
    }
  }
  return out;
}

/**
 * 提取 vue-i18n 占位符（如 {count}、{0}、{min}）
 * 排除正则量词（如 {1,3}、{2,}）和普通花括号（如 JSON 示例 {"a":1}）
 */
function extractPlaceholders(str) {
  if (typeof str !== 'string') return [];
  // 先去掉转义双花括号 / 字面量占位符干扰：vue-i18n v9 用 {'@'} 表示字面量，排除单引号包裹项
  const cleaned = str.replace(/\{'[^']*'\}/g, '');
  const found = new Set();
  const re = /\{([A-Za-z_][A-Za-z0-9_]*|\d+)\}/g;
  let m;
  while ((m = re.exec(cleaned)) !== null) {
    const idx = m.index;
    const token = m[1];
    // 排除模板变量示例 ${variable}
    if (idx > 0 && cleaned[idx - 1] === '$') continue;
    // 排除 URL 路径示例，如 http(s)://host:port/{code}/api/v1/...
    if (
      idx > 0 &&
      cleaned[idx - 1] === '/' &&
      cleaned[idx + m[0].length] === '/' &&
      /https?(?:\(s\))?:\/\/[^\s]*$/.test(cleaned.slice(0, idx))
    ) {
      continue;
    }
    // 若前面紧跟反斜杠且后面是纯数字，可能是正则片段如 \d{4}，排除
    if (/^\d+$/.test(token)) {
      const before = cleaned.slice(Math.max(0, idx - 6), idx);
      if (/(?:\\d|\\w|\\s|\\[[^\]]*\]|\]|\))\s*$/.test(before)) continue;
    }
    found.add(token);
  }
  return Array.from(found).sort();
}

function walkSourceFiles(dir, out = []) {
  if (!fs.existsSync(dir)) return out;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (entry.name === 'node_modules' || entry.name === 'dist' || entry.name.startsWith('.')) continue;
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      walkSourceFiles(full, out);
    } else if (/\.(vue|js|ts|jsx|tsx)$/.test(entry.name)) {
      out.push(full);
    }
  }
  return out;
}

/**
 * 扫描源码中的静态 $t('...') / t('...') / i18n.t('...') / i18n.global.t('...') 调用
 */
function scanStaticRefs(repoRoot, localeDir) {
  const srcDir = path.join(repoRoot, 'src');
  const files = walkSourceFiles(srcDir);
  const refs = []; // { key, file, line }
  // 匹配独立边界的 $t( / .t( / t( 后接单/双引号静态 key
  const callRe = /(?:^|[^\w$])(?:\$t|i18n(?:\.global)?\.t|this\.\$t|\bt)\(\s*(['"])([A-Za-z0-9_]+(?:\.[A-Za-z0-9_-]+)+)\1\s*(?:,|\))/g;

  for (const file of files) {
    if (path.resolve(file).startsWith(path.resolve(localeDir))) continue;
    const content = fs.readFileSync(file, 'utf8');
    const lines = content.split(/\r?\n/);
    for (let i = 0; i < lines.length; i++) {
      const line = lines[i];
      // 跳过纯单行注释
      if (/^\s*\/\//.test(line)) continue;
      callRe.lastIndex = 0;
      let m;
      while ((m = callRe.exec(line)) !== null) {
        const key = m[2];
        // 排除明显拼接前缀（以 . 结尾）或带空格的文本
        if (key.endsWith('.')) continue;
        // 若紧跟 + 号说明是动态拼接（例如 t('prefix.' + x) 已被结尾点排除，但仍防 t('a.b' + x)）
        const afterQuote = line.slice(m.index + m[0].length - 1);
        if (/^\s*\+/.test(afterQuote)) continue;
        refs.push({
          key,
          file: path.relative(repoRoot, file).replace(/\\/g, '/'),
          line: i + 1,
        });
      }
    }
  }
  return refs;
}

function printList(title, items, verbose, prefix = '  - ') {
  if (items.length === 0) return;
  console.log(`${title} (${items.length}):`);
  const limit = verbose ? items.length : Math.min(items.length, MAX_PRINT);
  for (let i = 0; i < limit; i++) {
    console.log(`${prefix}${items[i]}`);
  }
  if (!verbose && items.length > limit) {
    console.log(`  ... 其余 ${items.length - limit} 条已折叠（加 --verbose 查看全部）`);
  }
}

function main() {
  const opts = parseArgs(process.argv.slice(2));
  const repoRoot = process.cwd();
  const repoName = path.basename(repoRoot);

  console.log(`[check:i18n] 仓库: ${repoName}`);
  const { localeDir, locales } = loadRepoLocales(repoRoot);
  const langNames = Object.keys(locales).sort();
  if (!locales[BASE_LOCALE]) {
    console.error(`[check:i18n] ERROR: 找不到基准语言包 ${BASE_LOCALE}.js`);
    process.exit(1);
  }
  console.log(`[check:i18n] 语言目录: ${path.relative(repoRoot, localeDir)} | 已发现语言: ${langNames.join(', ')}`);

  const flattened = {};
  const leafKeys = {};
  for (const lang of langNames) {
    flattened[lang] = flattenLocale(locales[lang]);
    leafKeys[lang] = new Set(
      Array.from(flattened[lang].entries())
        .filter(([, v]) => v.type === 'leaf')
        .map(([k]) => k),
    );
  }

  const baseFlat = flattened[BASE_LOCALE];
  const baseLeaves = leafKeys[BASE_LOCALE];
  console.log(`[check:i18n] 基准 ${BASE_LOCALE} 叶子 key 总数: ${baseLeaves.size}`);

  let errorCount = 0;
  let warnCount = 0;

  // 1) 逐语言比对：缺失 key、多余 key、类型冲突、空值、占位符一致
  for (const lang of langNames) {
    if (lang === BASE_LOCALE) continue;
    const isRequired = REQUIRED_LOCALES.has(lang);
    const missingAsWarn = !isRequired && opts.allowCommunityMissing;

    const targetFlat = flattened[lang];
    const targetLeaves = leafKeys[lang];

    const missing = [];
    const extra = [];
    const typeMismatch = [];
    const emptyVal = [];
    const placeholderDiff = [];

    for (const key of baseLeaves) {
      if (!targetFlat.has(key)) {
        missing.push(key);
        continue;
      }
      const targetNode = targetFlat.get(key);
      if (targetNode.type !== 'leaf') {
        typeMismatch.push(`${key} (${BASE_LOCALE}=leaf, ${lang}=branch)`);
        continue;
      }
      const baseVal = baseFlat.get(key).value;
      const targetVal = targetNode.value;
      if (typeof baseVal === 'string' && baseVal.trim() !== '' && (typeof targetVal !== 'string' || targetVal.trim() === '')) {
        emptyVal.push(key);
      }
      if (typeof baseVal === 'string' && typeof targetVal === 'string') {
        const bp = extractPlaceholders(baseVal);
        const tp = extractPlaceholders(targetVal);
        if (bp.join(',') !== tp.join(',')) {
          placeholderDiff.push(`${key} (${BASE_LOCALE}=[${bp.join(', ')}] vs ${lang}=[${tp.join(', ')}])`);
        }
      }
    }

    for (const key of targetLeaves) {
      if (!baseFlat.has(key)) {
        extra.push(key);
      } else if (baseFlat.get(key).type !== 'leaf') {
        typeMismatch.push(`${key} (${BASE_LOCALE}=branch, ${lang}=leaf)`);
      }
    }

    const langErrors =
      (missingAsWarn ? 0 : missing.length) +
      extra.length +
      typeMismatch.length +
      emptyVal.length +
      placeholderDiff.length;
    const langWarns = missingAsWarn ? missing.length : 0;

    errorCount += langErrors;
    warnCount += langWarns;

    if (langErrors === 0 && langWarns === 0) {
      console.log(`  [PASS] ${lang}: ${targetLeaves.size} keys，1:1 对齐，占位符全部一致`);
    } else {
      console.log(`  [${langErrors > 0 ? 'FAIL' : 'WARN'}] ${lang}: ${targetLeaves.size} keys (errors=${langErrors}, warns=${langWarns})`);
      printList(`    [${missingAsWarn ? 'WARN' : 'ERROR'}] 缺失 key`, missing, opts.verbose, '      - ');
      printList(`    [ERROR] 多余 key（基准 ${BASE_LOCALE} 不存在）`, extra, opts.verbose, '      - ');
      printList(`    [ERROR] 节点类型冲突（对象/字符串不一致）`, typeMismatch, opts.verbose, '      - ');
      printList(`    [ERROR] 空字符串值`, emptyVal, opts.verbose, '      - ');
      printList(`    [ERROR] 占位符不一致`, placeholderDiff, opts.verbose, '      - ');
    }
  }

  // 2) 源码静态 t() / $t() key 存在性检查
  const refs = scanStaticRefs(repoRoot, localeDir);
  const brokenRefs = [];
  const seenBroken = new Set();
  for (const r of refs) {
    if (!baseFlat.has(r.key)) {
      const sig = `${r.key} @ ${r.file}:${r.line}`;
      if (!seenBroken.has(sig)) {
        seenBroken.add(sig);
        brokenRefs.push(sig);
      }
    }
  }
  if (brokenRefs.length === 0) {
    console.log(`  [PASS] 源码静态 t()/\$t() 引用检查: 扫描 ${refs.length} 处，全部命中基准语言包`);
  } else {
    const level = opts.strictRefs ? 'ERROR' : 'WARN';
    if (opts.strictRefs) errorCount += brokenRefs.length;
    else warnCount += brokenRefs.length;
    printList(`  [${level}] 源码中引用了基准语言包不存在的静态 key`, brokenRefs, opts.verbose, '    - ');
  }

  // 3) 跨仓对比（可选 --compare <dir>）
  if (opts.compareDir) {
    const otherRoot = path.resolve(repoRoot, opts.compareDir);
    if (!fs.existsSync(otherRoot)) {
      console.log(`  [INFO] 跨仓对比目录不存在，已跳过: ${otherRoot}`);
    } else {
      const otherName = path.basename(otherRoot);
      const { locales: otherLocales } = loadRepoLocales(otherRoot);
      console.log(`\n[check:i18n] 跨仓对比: ${repoName} <-> ${otherName}`);
      for (const lang of langNames) {
        if (!otherLocales[lang]) {
          console.log(`  [INFO] ${otherName} 缺少语言包 ${lang}`);
          continue;
        }
        const otherFlat = flattenLocale(otherLocales[lang]);
        const otherLeaves = new Set(
          Array.from(otherFlat.entries())
            .filter(([, v]) => v.type === 'leaf')
            .map(([k]) => k),
        );
        const onlyHere = Array.from(leafKeys[lang]).filter((k) => !otherLeaves.has(k));
        const onlyOther = Array.from(otherLeaves).filter((k) => !leafKeys[lang].has(k));
        console.log(`  [DIFF] ${lang}: 仅 ${repoName} 有 ${onlyHere.length} 条 | 仅 ${otherName} 有 ${onlyOther.length} 条`);
        if (opts.verbose) {
          printList(`    仅 ${repoName} 有`, onlyHere, true, '      - ');
          printList(`    仅 ${otherName} 有`, onlyOther, true, '      - ');
        }
      }
    }
  }

  console.log(`\n[check:i18n] 汇总: errors=${errorCount}, warnings=${warnCount}`);
  if (errorCount > 0) {
    process.exit(1);
  }
}

main();
