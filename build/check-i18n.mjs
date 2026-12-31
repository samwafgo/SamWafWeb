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
import assert from 'node:assert/strict';
import * as nodeModule from 'node:module';

const BASE_LOCALE = 'zh_CN';
const REQUIRED_LOCALES = new Set(['zh_CN', 'en_US']);
const LOCALE_FILE_RE = /^([a-z]{2,3}_[A-Z]{2})\.js$/;
const MAX_PRINT = 30;
const HAN_RE = /[\u3400-\u4dbf\u4e00-\u9fff\uf900-\ufaff]/;
// Vue3 vue-i18n v9 字面量转义语法 {'...'}；Vue2 vue-i18n v8 会原样输出，必须禁止
const VUE3_LITERAL_ESCAPE_RE = /\{'[^']*'\}/;
const SIMPLE_PLACEHOLDER_RE = /\{([A-Za-z0-9_]+)\}/g;
const stripTypeScriptTypes = nodeModule.stripTypeScriptTypes;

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

function resolveImport(spec, dir, cache, opts) {
  if (opts.virtual && Object.prototype.hasOwnProperty.call(opts.virtual, spec)) {
    return opts.virtual[spec];
  }
  let target = spec;
  if (opts.alias) {
    for (const [prefix, aliasDir] of Object.entries(opts.alias)) {
      if (spec.startsWith(prefix)) {
        target = path.join(aliasDir, spec.slice(prefix.length));
        break;
      }
    }
  }
  const resolved = resolveSubModule(dir, target);
  if (resolved.endsWith('.json')) {
    return { default: JSON.parse(fs.readFileSync(resolved, 'utf8')) };
  }
  return loadLocaleModule(resolved, cache, opts);
}

/**
 * 轻量加载只含 import/export const/export function/export default 的语言包与辅助模块（兼容 .js/.ts，零三方依赖）
 */
function loadLocaleModule(filePath, cache = new Map(), opts = {}) {
  const abs = path.resolve(filePath);
  if (cache.has(abs)) return cache.get(abs);

  let src = fs.readFileSync(abs, 'utf8');
  if (abs.endsWith('.ts') && typeof stripTypeScriptTypes === 'function') {
    src = stripTypeScriptTypes(src, { mode: 'transform' });
  }
  const dir = path.dirname(abs);
  const injected = {};
  let depSeq = 0;

  // 1) 处理 import { a as b, c } from './xxx';
  let code = src.replace(
    /^\s*import\s+\{([^}]+)\}\s+from\s+['"]([^'"]+)['"]\s*;?\s*$/gm,
    (_m, specList, specPath) => {
      const depExports = resolveImport(specPath, dir, cache, opts);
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
      const depExports = resolveImport(specPath, dir, cache, opts);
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

  // 4) 处理 export [async] function foo(...)
  code = code.replace(/^(\s*)export\s+(async\s+)?function\s+(\w+)/gm, (_m, indent, asyncKw, name) => {
    exportedNames.push(name);
    return `${indent}${asyncKw || ''}function ${name}`;
  });

  // 5) 处理 export default ...
  let hasDefault = false;
  code = code.replace(/^\s*export\s+default\s+/m, () => {
    hasDefault = true;
    return '__exports.default = ';
  });

  if (exportedNames.length > 0) {
    code += '\n' + exportedNames.map((n) => `__exports[${JSON.stringify(n)}] = ${n};`).join('\n');
  }

  const exportsObj = {};
  const sandbox = { __exports: exportsObj, ...injected, ...(opts.globals || {}) };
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
    if (/^\d+$/.test(token)) {
      const before = cleaned.slice(Math.max(0, idx - 6), idx);
      if (/(?:\\d|\\w|\\s|\\[[^\]]*\]|\]|\))\s*$/.test(before)) continue;
    }
    found.add(token);
  }
  return Array.from(found).sort();
}

function naivePlaceholders(str) {
  if (typeof str !== 'string') return [];
  // 排除 ${var} 模板变量示例与 URL 路径示例 /{code}/（它们不是 vue-i18n 插值参数）
  const cleaned = str
    .replace(/\$\{[^}]*\}/g, '')
    .replace(/(\/)\{[^}\/]+\}(\/)/g, '$1$2');
  const found = new Set();
  for (const m of cleaned.matchAll(SIMPLE_PLACEHOLDER_RE)) found.add(m[1]);
  return Array.from(found).sort();
}

function buildI18nStub(locales) {
  const lookup = (obj, key) => key.split('.').reduce((o, k) => (o == null ? undefined : o[k]), obj);
  // Vue 2 (vue-i18n v8) 实例形态：locale 为字符串，t(key, locale, named)
  const instance = {
    locale: 'zh_CN',
    t(key, localeOrNamed, maybeNamed) {
      const loc = typeof localeOrNamed === 'string' ? localeOrNamed : instance.locale;
      const named = typeof localeOrNamed === 'string' ? maybeNamed || {} : localeOrNamed || {};
      let v = lookup(locales[loc] || locales.zh_CN, key);
      if (v === undefined) v = lookup(locales.zh_CN, key);
      if (typeof v !== 'string') return key;
      return v.replace(/\{(\w+)\}/g, (m, k) => (named && named[k] !== undefined ? String(named[k]) : m));
    },
    te(key) {
      return lookup(locales.zh_CN, key) !== undefined;
    },
  };
  return { default: instance };
}

function runLabelChecks(repoRoot, locales) {
  const srcDir = path.join(repoRoot, 'src');
  const labelsPath = path.join(srcDir, 'utils', 'wafLabels.ts');
  const countriesPath = path.join(srcDir, 'utils', 'countryNames.ts');
  const i18nPath = [path.join(srcDir, 'i18n', 'index.ts'), path.join(srcDir, 'i18n', 'index.js')].find((p) =>
    fs.existsSync(p),
  );
  if (!fs.existsSync(labelsPath) || !fs.existsSync(countriesPath) || !i18nPath) {
    return 'helper modules not found';
  }
  if (!locales.ru_RU) return 'ru_RU locale not found';
  if (typeof stripTypeScriptTypes !== 'function') {
    return `Node.js ${process.version} lacks module.stripTypeScriptTypes`;
  }

  const alias = { '@/': srcDir + path.sep };
  const helperOpts = { alias, virtual: { '@/i18n': buildI18nStub(locales) } };
  const helperCache = new Map();
  const labels = loadLocaleModule(labelsPath, helperCache, helperOpts);
  const countries = loadLocaleModule(countriesPath, helperCache, helperOpts);

  // action/rule/ip-tag labels differ from raw values and are Han-free in ru/en; raw filter values stay raw.
  const actionRu = labels.actionDisplayLabel('阻止', undefined, 'ru_RU');
  assert.notEqual(actionRu, '阻止');
  assert.ok(!HAN_RE.test(actionRu), actionRu);
  assert.equal(labels.actionFilterValue({ action: '阻止' }), '阻止');
  assert.equal(labels.actionFilterValue({ action: '阻止', action_code: 'block' }), 'block');
  // attack_type filter raw values (阻止/放行/禁止) stay raw while UI labels localize.
  for (const rawAction of ['阻止', '放行', '禁止']) {
    for (const loc of ['en_US', 'ru_RU']) {
      const lbl = labels.actionDisplayLabel(rawAction, undefined, loc);
      assert.notEqual(lbl, rawAction, `${loc} ${rawAction}`);
      assert.ok(!HAN_RE.test(lbl), `${loc} ${rawAction} -> ${lbl}`);
    }
    assert.equal(labels.actionFilterValue({ action: rawAction }), rawAction);
  }
  const ipTagEn = labels.ipTagDisplayLabel('SQL注入', 'en_US');
  assert.notEqual(ipTagEn, 'SQL注入');
  assert.ok(!HAN_RE.test(ipTagEn), ipTagEn);
  const ruleEn = labels.ruleDisplayLabel('SQL注入,', undefined, 'en_US');
  assert.notEqual(ruleEn, 'SQL注入');
  assert.ok(!HAN_RE.test(ruleEn), ruleEn);
  assert.equal(labels.ruleRawValue({ rule: 'raw', rule_raw: 'SQL注入,' }), 'SQL注入,');
  assert.equal(labels.ruleFilterValue({ rule: 'SQL注入,' }), 'SQL注入,');
  assert.equal(labels.ruleCategory('SQL注入'), 'attack');
  assert.equal(labels.ruleCategory(ruleEn), 'attack');

  // wafbot fake_name bot tags (wafbot/packs/builtin.yaml) localize as tags and guest_identification, zh stays raw.
  for (const zhBot of [
    '伪装Google爬虫',
    '伪装Bing爬虫',
    '伪装百度爬虫',
    '伪装搜狗爬虫',
    '伪装360爬虫',
    '伪装神马搜索爬虫',
    '伪装字节跳动爬虫',
    '伪装Apple爬虫',
  ]) {
    for (const loc of ['en_US', 'ru_RU']) {
      const tag = labels.ipTagDisplayLabel(zhBot, loc);
      const guest = labels.guestDisplayLabel(zhBot, loc);
      assert.notEqual(tag, zhBot, `${loc} ipTag ${zhBot}`);
      assert.ok(!HAN_RE.test(tag), `${loc} ipTag ${zhBot} -> ${tag}`);
      assert.notEqual(guest, zhBot, `${loc} guest ${zhBot}`);
      assert.ok(!HAN_RE.test(guest), `${loc} guest ${zhBot} -> ${guest}`);
    }
    assert.equal(labels.ipTagDisplayLabel(zhBot, 'zh_CN'), zhBot);
    assert.equal(labels.guestDisplayLabel(zhBot, 'zh_CN'), zhBot);
  }

  // OWASP ids stay stable, suffix localized.
  const owaspEn = labels.ruleDisplayLabel('OWASP:942100(引擎内置拦截)', undefined, 'en_US');
  assert.ok(owaspEn.startsWith('OWASP:942100'), owaspEn);
  assert.ok(!HAN_RE.test(owaspEn), owaspEn);
  assert.equal(labels.ruleDisplayLabel('OWASP:942100(引擎内置拦截)', undefined, 'zh_CN'), 'OWASP:942100(引擎内置拦截)');

  // Special protection accepts ASCII and full-width colon.
  const spEn1 = labels.ruleDisplayLabel('专项防护:SAMWAF-100001 Fastjson反序列化', undefined, 'en_US');
  const spEn2 = labels.ruleDisplayLabel('专项防护：SAMWAF-100001 Fastjson反序列化', undefined, 'en_US');
  assert.ok(spEn1.startsWith('Special protection: '), spEn1);
  assert.equal(spEn1, spEn2);
  assert.ok(!HAN_RE.test(spEn1), spEn1);
  const spRu = labels.ruleDisplayLabel('专项防护：SAMWAF-100001 Fastjson反序列化(观察)', undefined, 'ru_RU');
  assert.ok(spRu.startsWith('Специальная защита: '), spRu);
  assert.ok(!HAN_RE.test(spRu), spRu);

  // User-defined tails are preserved; only engine/system prefixes are localized.
  const stopRu = labels.ruleDisplayLabel('敏感词检测：自定义敏感词', undefined, 'ru_RU');
  assert.ok(stopRu.startsWith('Обнаружено стоп-слово: '), stopRu);
  assert.ok(stopRu.endsWith('自定义敏感词'), stopRu);
  const customRu = labels.ruleDisplayLabel('自定义规则记录:【全局】demo-rule-alpha,', undefined, 'ru_RU');
  assert.equal(customRu, 'Запись пользовательского правила: [Глобально] demo-rule-alpha');
  const customEn = labels.ruleDisplayLabel('自定义规则记录：【局部】我的规则', undefined, 'en_US');
  assert.equal(customEn, 'Custom rule log: [Local] 我的规则');
  const customZh = labels.ruleDisplayLabel('自定义规则记录:【全局】demo-rule-alpha', undefined, 'zh_CN');
  assert.equal(customZh, '自定义规则记录:【全局】demo-rule-alpha');
  assert.equal(labels.ruleDisplayLabel('我的规则', undefined, 'en_US'), '我的规则');
  assert.equal(labels.ruleDisplayLabel('Custom user rule', undefined, 'ru_RU'), 'Custom user rule');

  // Trailing comma removed; non-Han input returned unchanged.
  assert.equal(labels.ruleDisplayLabel('SQL注入,', undefined, 'ru_RU'), 'SQL-инъекция');
  assert.equal(labels.actionDisplayLabel('Blocked', undefined, 'ru_RU'), 'Blocked');
  assert.equal(labels.hostDisplayLabel('example.com:443', 'en_US'), 'example.com:443');
  assert.equal(labels.hostDisplayLabel('全局网站:0', 'ru_RU'), 'Все сайты (глобально)');

  // Country aliases collapse to one ISO code and one localized name per locale.
  for (const [loc, expected] of [
    ['ru_RU', 'Россия'],
    ['en_US', 'Russia'],
    ['zh_CN', '俄罗斯'],
  ]) {
    const names = ['俄罗斯', 'Russia', 'RU', 'Россия'].map((raw) => countries.countryDisplayName(raw, undefined, loc));
    assert.deepEqual(names, [expected, expected, expected, expected], `${loc}: ${names.join('|')}`);
    assert.equal(countries.countryCodeFromName('俄罗斯'), 'RU');
    assert.equal(countries.countryCodeFromName('Russia'), 'RU');
    assert.equal(countries.countryCodeFromName('RU'), 'RU');
    assert.equal(countries.countryCodeFromName('Россия'), 'RU');
    // CountryFilterValues in BE includes ISO code + En/Zh/Ru names; every filter alias must resolve to RU.
    for (const aliasName of ['RU', 'Russia', 'Россия', '俄罗斯']) assert.equal(countries.countryCodeFromName(aliasName), 'RU');
  }
  assert.ok(!HAN_RE.test(countries.countryDisplayName('俄罗斯', undefined, 'en_US')));
  assert.ok(!HAN_RE.test(countries.countryDisplayName('俄罗斯', undefined, 'ru_RU')));

  // initialLang normalizes legacy saved values (ru, ru-RU, ru_RU, en, en-US, zh, zh-CN) to canonical locales.
  const saved = {};
  const i18nBundle = loadLocaleModule(i18nPath, new Map(), {
    alias,
    virtual: {
      vue: { default: { use() {} } },
      'vue-i18n': {
        default: class VueI18nStub {
          constructor(options) {
            this.locale = options && options.locale;
          }
          t(k) {
            return k;
          }
          te() {
            return false;
          }
        },
      },
    },
    globals: {
      localStorage: { getItem: (k) => (k === 'lang' ? saved.lang : null) },
      navigator: { language: '' },
    },
  });
  for (const [raw, canonical] of [
    ['ru', 'ru_RU'],
    ['ru-RU', 'ru_RU'],
    ['ru_RU', 'ru_RU'],
    ['RU', 'ru_RU'],
    ['en', 'en_US'],
    ['en-US', 'en_US'],
    ['en_US', 'en_US'],
    ['zh', 'zh_CN'],
    ['zh-CN', 'zh_CN'],
    ['zh_CN', 'zh_CN'],
  ]) {
    saved.lang = raw;
    assert.equal(i18nBundle.initialLang(), canonical, `initialLang(${raw})`);
    assert.equal(i18nBundle.backendLang(raw), canonical, `backendLang(${raw})`);
  }
  saved.lang = 'fr-FR';
  assert.equal(i18nBundle.normalizeLang('fr-FR'), null);
  assert.ok(['en_US', 'zh_CN', 'ru_RU'].includes(i18nBundle.initialLang()));
  saved.lang = '';
  assert.equal(i18nBundle.backendLang(''), 'zh_CN');
  return null;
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
  const callRe = /(?:^|[^\w$])(?:\$t|i18n(?:\.global)?\.t|this\.\$t|\bt)\(\s*(['"])([A-Za-z0-9_]+(?:\.[A-Za-z0-9_-]+)+)\1\s*(?:,|\))/g;

  for (const file of files) {
    if (path.resolve(file).startsWith(path.resolve(localeDir))) continue;
    const content = fs.readFileSync(file, 'utf8');
    const lines = content.split(/\r?\n/);
    for (let i = 0; i < lines.length; i++) {
      const line = lines[i];
      if (/^\s*\/\//.test(line)) continue;
      callRe.lastIndex = 0;
      let m;
      while ((m = callRe.exec(line)) !== null) {
        const key = m[2];
        if (key.endsWith('.')) continue;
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

  // ru_RU 仅在仓库存在该语言包时视为必需；其余非必需语言可用 --allow-community-missing 降级
  const requiredLocales = new Set(REQUIRED_LOCALES);
  if (locales.ru_RU) requiredLocales.add('ru_RU');

  // 基准语言包空值检查
  const baseEmpty = [];
  for (const key of baseLeaves) {
    const v = baseFlat.get(key).value;
    if (typeof v === 'string' && v === '') baseEmpty.push(key);
  }
  errorCount += baseEmpty.length;
  printList(`  [ERROR] ${BASE_LOCALE} 空字符串值`, baseEmpty, opts.verbose, '    - ');

  // 1) 逐语言比对：缺失 key、多余 key、类型冲突、空值、占位符一致
  for (const lang of langNames) {
    if (lang === BASE_LOCALE) continue;
    const isRequired = requiredLocales.has(lang);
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
      if (
        (typeof targetVal === 'string' && targetVal === '') ||
        (typeof baseVal === 'string' && baseVal.trim() !== '' && (typeof targetVal !== 'string' || targetVal.trim() === ''))
      ) {
        emptyVal.push(key);
      }
      if (typeof baseVal === 'string' && typeof targetVal === 'string') {
        const bp = extractPlaceholders(baseVal);
        const tp = extractPlaceholders(targetVal);
        if (bp.join(',') !== tp.join(',')) {
          placeholderDiff.push(`${key} (${BASE_LOCALE}=[${bp.join(', ')}] vs ${lang}=[${tp.join(', ')}])`);
        } else {
          const bps = naivePlaceholders(baseVal);
          const tps = naivePlaceholders(targetVal);
          if (bps.join(',') !== tps.join(',')) {
            placeholderDiff.push(`${key} (${BASE_LOCALE}=[${bps.join(', ')}] vs ${lang}=[${tps.join(', ')}])`);
          }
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

  // 2) 字符串级护栏：Vue2 不支持的 Vue3 转义语法 {'...'}、en_US/ru_RU 中的汉字
  // 注：vue-i18n v8 不把 ${var} 当插值（原样输出），因此 ${var} 本身合法
  const vue3EscapeHits = [];
  const hanHits = [];
  for (const lang of langNames) {
    for (const [key, node] of flattened[lang]) {
      if (node.type !== 'leaf' || typeof node.value !== 'string') continue;
      if (VUE3_LITERAL_ESCAPE_RE.test(node.value)) {
        vue3EscapeHits.push(`${lang} ${key}: ${node.value.slice(0, 80)}`);
      }
      if ((lang === 'en_US' || lang === 'ru_RU') && HAN_RE.test(node.value)) {
        hanHits.push(`${lang} ${key}: ${node.value.slice(0, 80)}`);
      }
    }
  }
  if (vue3EscapeHits.length === 0) {
    console.log('  [PASS] Vue3 字面量转义 {\'...\'} 检查（Vue2 v8 不支持）: 0 处');
  } else {
    errorCount += vue3EscapeHits.length;
    printList('  [ERROR] 含 Vue3 字面量转义 {\'...\'}（vue-i18n v8 会原样输出，应写原文）', vue3EscapeHits, opts.verbose, '    - ');
  }
  if (hanHits.length === 0) {
    console.log('  [PASS] en_US/ru_RU 汉字检查: 0 处');
  } else {
    errorCount += hanHits.length;
    printList('  [ERROR] 非中文语言包中出现汉字', hanHits, opts.verbose, '    - ');
  }

  // 3) 源码静态 t() / $t() key 存在性检查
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

  // 4) 语言包辅助函数回归检查（wafLabels / countryNames / i18n 语言归一化）
  try {
    const skipped = runLabelChecks(repoRoot, locales);
    if (skipped) {
      console.log(`  [INFO] 跳过语言包辅助函数回归检查: ${skipped}`);
    } else {
      console.log('  [PASS] 语言包辅助函数回归检查: wafLabels/countryNames/i18n 全部通过');
    }
  } catch (err) {
    errorCount += 1;
    const msg = String((err && err.message) || err).split('\n')[0];
    console.log(`  [FAIL] 语言包辅助函数回归检查: ${msg}`);
  }

  // 5) 跨仓对比（可选 --compare <dir>）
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
