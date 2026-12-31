import i18n from '@/i18n';

const HAN_RE = /[\u3400-\u4dbf\u4e00-\u9fff\uf900-\ufaff]/;

export function hasHan(s: string): boolean {
  return HAN_RE.test(String(s ?? ''));
}

type UiLocale = 'zh_CN' | 'en_US' | 'ru_RU';

function normLocale(locale?: string): UiLocale {
  let value = locale;
  if (!value) {
    try {
      value = (i18n as any).locale;
    } catch {
      value = 'zh_CN';
    }
  }
  const v = String(value || 'zh_CN').toLowerCase().replace('-', '_');
  if (v.startsWith('ru')) return 'ru_RU';
  if (v.startsWith('en')) return 'en_US';
  return 'zh_CN';
}

function tkey(key: string, locale?: string, named?: Record<string, any>): string {
  try {
    const out = (i18n as any).t(key, normLocale(locale), named || {});
    return typeof out === 'string' ? out : key;
  } catch {
    return key;
  }
}

function cleanValue(s: any): string {
  return String(s ?? '')
    .trim()
    .replace(/,\s*$/, '')
    .trim();
}

// ---------- WAF rule / IP tag labels ----------
const RULE_TERMS: Record<string, string> = {
  目录穿越漏洞: 'fe.waf.rule.dir_traversal',
  SQL注入: 'fe.waf.rule.sql_injection',
  XSS跨站注入: 'fe.waf.rule.xss',
  扫描工具: 'fe.waf.rule.scanner',
  防盗链保护: 'fe.waf.rule.antileech',
  插件拦截: 'fe.waf.rule.plugin_block',
  网页防篡改: 'fe.waf.rule.page_tamper',
  CSRF跨站请求伪造防护: 'fe.waf.rule.csrf',
  IP黑名单: 'fe.waf.rule.ip_blacklist',
  '【全局】IP黑名单': 'fe.waf.rule.global_ip_blacklist',
  URL黑名单: 'fe.waf.rule.url_blacklist',
  '【全局】URL黑名单': 'fe.waf.rule.global_url_blacklist',
  触发IP频次访问限制: 'fe.waf.rule.ip_rate_limit',
  '【局部】触发IP频次访问限制': 'fe.waf.rule.ip_rate_limit_local',
  '【全局】触发IP频次访问限制': 'fe.waf.rule.ip_rate_limit_global',
  ACME证书校验: 'fe.waf.rule.acme',
  验证通过: 'fe.waf.rule.verify_pass',
  正常: 'dashboard.ip_rank.tag_normal',
  威胁情报IP: 'fe.waf.rule.threat_ip',
  统一访问认证: 'fe.waf.rule.access_auth',
  反向代理环路: 'fe.waf.rule.proxy_loop',
  CC封禁: 'fe.waf.rule.cc_ban',
  规则封禁: 'fe.waf.rule.rule_ban',
  CC紧急模式: 'fe.waf.rule.cc_emergency',
  'CC紧急模式-免挑战期内放行': 'fe.waf.rule.cc_emergency_grace',
  'CC紧急模式-本轮已通过': 'fe.waf.rule.cc_emergency_passed',
  CC人机验证: 'fe.waf.rule.cc_challenge',
  'CC人机验证-免挑战期内放行': 'fe.waf.rule.cc_challenge_grace',
  'CC人机验证-本轮已通过': 'fe.waf.rule.cc_challenge_passed',
  CC观察: 'fe.waf.rule.cc_observe',
  显示CapJs验证码: 'fe.waf.rule.show_capjs',
  显示图形验证码: 'fe.waf.rule.show_captcha',
  CapJs验证码验证通过: 'fe.waf.rule.capjs_verify_pass',
  CapJs验证码验证失败: 'fe.waf.rule.capjs_verify_fail',
  图形验证码验证通过: 'fe.waf.rule.captcha_verify_pass',
  图形验证码验证失败: 'fe.waf.rule.captcha_verify_fail',
  图形验证码行为校验未通过: 'fe.waf.rule.captcha_behavior_fail',
  黑名单: 'fe.waf.rule.blacklist',
  白名单: 'fe.waf.rule.whitelist',
  未知: 'fe.waf.rule.unknown',
  敏感词检测: 'fe.waf.rule.stop_word_prefix',
  自定义规则放行: 'fe.waf.rule.custom_allow_prefix',
  自定义规则记录: 'fe.waf.rule.custom_log_prefix',
  观察模式: 'fe.waf.rule.observe_mode',
  触发CC防护规则: 'fe.waf.rule.cc_rule_triggered',
  AI检测: 'fe.waf.rule.ai_detection',
  静态文件安全检查: 'fe.waf.rule.static_file_check',
  专项防护: 'fe.waf.rule.special_protection',
  异常请求: 'fe.waf.rule.ai_anomaly',
  命令执行: 'fe.waf.rule.ai_cmd',
  注入攻击: 'fe.waf.rule.ai_injection',
  目录穿越: 'fe.waf.rule.dir_traversal_short',
  存在OS命令注入: 'fe.waf.rule.rce_os_cmd',
  '存在OS命令注入(反混淆)': 'fe.waf.rule.rce_os_cmd_obf',
  '存在PHP rce攻击': 'fe.waf.rule.rce_php',
  伪装Google爬虫: 'fe.waf.rule.bot_fake_google',
  伪装Bing爬虫: 'fe.waf.rule.bot_fake_bing',
  伪装百度爬虫: 'fe.waf.rule.bot_fake_baidu',
  伪装搜狗爬虫: 'fe.waf.rule.bot_fake_sogou',
  伪装360爬虫: 'fe.waf.rule.bot_fake_360',
  伪装神马搜索爬虫: 'fe.waf.rule.bot_fake_shenma',
  伪装字节跳动爬虫: 'fe.waf.rule.bot_fake_bytedance',
  伪装Apple爬虫: 'fe.waf.rule.bot_fake_apple',
};

const STATIC_EVENTS: Record<string, string> = {
  非法HTTP方法: 'fe.waf.rule.event_bad_method',
  URL过长: 'fe.waf.rule.event_url_too_long',
  检测到编码攻击: 'fe.waf.rule.event_encoded_attack',
  路径穿越攻击: 'fe.waf.rule.event_path_traversal',
  访问敏感路径: 'fe.waf.rule.event_sensitive_path',
  访问敏感文件: 'fe.waf.rule.event_sensitive_file',
  清理后仍存在路径穿越: 'fe.waf.rule.event_traversal_after_clean',
  目录遍历攻击: 'fe.waf.rule.event_dir_traversal',
  文件权限拒绝: 'fe.waf.rule.event_file_perm_denied',
  尝试访问目录: 'fe.waf.rule.event_try_dir',
  不允许的文件类型: 'fe.waf.rule.event_disallowed_ext',
  访问程序自身文件: 'fe.waf.rule.event_own_file',
};

const CAPTCHA_REASONS: Record<string, string> = {
  行为数据格式错误: 'fe.waf.rule.captcha_reason_format',
  检测到自动化环境特征: 'fe.waf.rule.captcha_reason_auto',
  缺少答题耗时: 'fe.waf.rule.captcha_reason_elapsed_missing',
  答题耗时异常: 'fe.waf.rule.captcha_reason_elapsed_abnormal',
  缺少人机交互轨迹: 'fe.waf.rule.captcha_reason_interaction_missing',
  点击次数异常: 'fe.waf.rule.captcha_reason_clicks',
  交互轨迹时间戳异常: 'fe.waf.rule.captcha_reason_track_time',
};

const RCE_NAMES: Record<string, string> = {
  存在OS命令注入: 'fe.waf.rule.rce_os_cmd',
  '存在OS命令注入(反混淆)': 'fe.waf.rule.rce_os_cmd_obf',
  '存在PHP rce攻击': 'fe.waf.rule.rce_php',
  未知: 'fe.waf.rule.unknown',
};

const SPECIAL_NAMES: Array<[string, string]> = [
  ['Fastjson反序列化', 'fe.waf.rule.special_100001'],
  ['JNDI/Log4Shell注入', 'fe.waf.rule.special_100002'],
  ['SpEL/OGNL表达式注入', 'fe.waf.rule.special_100003'],
  ['PHP上传进度注入', 'fe.waf.rule.special_100004'],
  ['NemesIIS路径注入', 'fe.waf.rule.special_200001'],
  ['响应报错泄露', 'fe.waf.rule.special_300001'],
  ['敏感凭证响应泄露', 'fe.waf.rule.special_300002'],
];

function stripPrefix(s: string, prefix: string): string | null {
  if (!s.startsWith(prefix)) return null;
  const next = s.charAt(prefix.length);
  if (next && next !== ':' && next !== '：' && next !== ' ' && next !== '(' && next !== '（') {
    return null;
  }
  return s
    .slice(prefix.length)
    .replace(/^\s*[:：]\s*/, '')
    .trim();
}

function localizeScopePrefix(rest: string, loc: UiLocale): string {
  if (!rest || loc === 'zh_CN') return rest;
  const markers: Array<[string, string]> = [
    ['【全局】', 'fe.waf.rule.global_scope_prefix'],
    ['【局部】', 'fe.waf.rule.local_scope_prefix'],
  ];
  for (const [marker, key] of markers) {
    if (!rest.startsWith(marker)) continue;
    const tail = rest.slice(marker.length).trimStart();
    const label = tkey(key, loc);
    return tail ? `${label} ${tail}` : label;
  }
  return rest;
}

function translateSpecial(s: string, loc: UiLocale): string {
  const rest = stripPrefix(s, '专项防护');
  const label = tkey('fe.waf.rule.special_protection', loc);
  if (!rest) return label;
  let out = rest;
  for (const [zh, key] of SPECIAL_NAMES) {
    if (out.includes(zh)) out = out.split(zh).join(tkey(key, loc));
  }
  const suffix = (m: string, inner: string) =>
    m.replace(inner, tkey(inner === '观察' ? 'fe.waf.rule.special_suffix_observe' : 'fe.waf.rule.special_suffix_mask', loc));
  out = out.replace(/[（(](观察|脱敏)[）)]/g, suffix);
  out = out.replace(/\s+(观察|脱敏)\s*$/g, (_m, inner) => ' ' + tkey(inner === '观察' ? 'fe.waf.rule.special_suffix_observe' : 'fe.waf.rule.special_suffix_mask', loc));
  out = out.replace(/(SAMWAF-\d+)(观察|脱敏)/g, (_m, id, inner) =>
    id + '(' + tkey(inner === '观察' ? 'fe.waf.rule.special_suffix_observe' : 'fe.waf.rule.special_suffix_mask', loc) + ')'
  );
  return `${label}: ${out}`;
}

function translateRule(s: string, loc: UiLocale): string {
  // OWASP ids stay stable; only translate known Chinese suffixes.
  if (/^OWASP:/i.test(s)) {
    return s
      .replace(/\((引擎内置拦截)\)/g, `(${tkey('fe.waf.rule.owasp_builtin_block', loc)})`)
      .replace(/（引擎内置拦截）/g, `(${tkey('fe.waf.rule.owasp_builtin_block', loc)})`)
      .replace(/\((请求体超限)\)/g, `(${tkey('fe.waf.rule.owasp_body_limit', loc)})`)
      .replace(/（请求体超限）/g, `(${tkey('fe.waf.rule.owasp_body_limit', loc)})`);
  }

  const exactKey = RULE_TERMS[s];
  if (exactKey) return tkey(exactKey, loc);

  if (stripPrefix(s, '专项防护') !== null) return translateSpecial(s, loc);

  // prefixes whose tail is a user-defined label/value and must stay unchanged
  const tailPrefixes: Array<[string, string]> = [
    ['敏感词检测', 'fe.waf.rule.stop_word_prefix'],
    ['自定义规则放行', 'fe.waf.rule.custom_allow_prefix'],
    ['自定义规则记录', 'fe.waf.rule.custom_log_prefix'],
    ['触发CC防护规则', 'fe.waf.rule.cc_rule_triggered'],
    ['CC人机验证-免挑战期内放行', 'fe.waf.rule.cc_challenge_grace'],
    ['CC人机验证-本轮已通过', 'fe.waf.rule.cc_challenge_passed'],
    ['CC人机验证', 'fe.waf.rule.cc_challenge'],
    ['CC观察', 'fe.waf.rule.cc_observe'],
    ['威胁情报IP', 'fe.waf.rule.threat_ip'],
  ];
  for (const [prefix, key] of tailPrefixes) {
    const rawRest = stripPrefix(s, prefix);
    if (rawRest !== null) {
      const label = tkey(key, loc);
      const rest = localizeScopePrefix(rawRest, loc);
      return rest ? `${label}: ${rest}` : label;
    }
  }

  {
    const rest = stripPrefix(s, '观察模式');
    if (rest !== null) {
      const label = tkey('fe.waf.rule.observe_mode', loc);
      if (!rest) return label;
      if (rest.startsWith('疑似')) {
        const inner = translateRule(rest.slice(2).trim(), loc);
        return `${label}: ${tkey('fe.waf.rule.suspected', loc, { name: inner })}`;
      }
      return `${label}: ${translateRule(rest, loc)}`;
    }
  }

  {
    const rest = stripPrefix(s, 'AI检测');
    if (rest !== null) {
      const label = tkey('fe.waf.rule.ai_detection', loc);
      if (!rest) return label;
      return `${label}: ${hasHan(rest) ? translateRule(rest, loc) : rest}`;
    }
  }

  {
    const rest = stripPrefix(s, '静态文件安全检查');
    if (rest !== null) {
      const label = tkey('fe.waf.rule.static_file_check', loc);
      if (!rest) return label;
      const ev = STATIC_EVENTS[rest];
      return `${label}: ${ev ? tkey(ev, loc) : rest}`;
    }
  }

  {
    const rest = stripPrefix(s, '图形验证码行为校验未通过');
    if (rest !== null) {
      const label = tkey('fe.waf.rule.captcha_behavior_fail', loc);
      if (!rest) return label;
      const reason = CAPTCHA_REASONS[rest];
      return `${label}: ${reason ? tkey(reason, loc) : rest}`;
    }
  }

  {
    const rest = stripPrefix(s, 'RCE');
    if (rest !== null) {
      if (!rest) return 'RCE';
      const nameKey = RCE_NAMES[rest];
      const name = nameKey ? tkey(nameKey, loc) : hasHan(rest) ? translateRule(rest, loc) : rest;
      return `RCE: ${name}`;
    }
  }

  return s;
}

export function ruleDisplayLabel(raw: string, rawAlt?: string, locale?: string): string {
  const base = cleanValue(raw) || cleanValue(rawAlt);
  if (!base) return '';
  if (!hasHan(base)) return cleanValue(base);
  const loc = normLocale(locale);
  if (loc === 'zh_CN') return cleanValue(base);
  return cleanValue(translateRule(base, loc));
}

export function ruleRawValue(row: any): string {
  if (!row) return '';
  const v = row.rule_raw ?? row.rule ?? '';
  return v === null || v === undefined ? '' : String(v);
}

export function ruleFilterValue(row: any): string {
  return ruleRawValue(row);
}

// ---------- WAF action labels ----------
type ActionTheme = 'success' | 'danger' | 'warning' | 'primary' | 'default';

const ACTION_TERMS: Record<string, string> = {
  阻止: 'common.defense_status.stop',
  放行: 'common.defense_status.pass',
  禁止: 'common.defense_status.forbid',
  通过: 'fe.waf.action.pass_through',
  客户端断开: 'fe.waf.action.client_closed',
};

const ACTION_CODE_KEYS: Record<string, string> = {
  pass: 'common.defense_status.pass',
  block: 'common.defense_status.stop',
  forbid: 'common.defense_status.forbid',
  close: 'fe.waf.action.client_closed',
};

export function actionDisplayLabel(raw: string, code?: string, locale?: string): string {
  const r = String(raw ?? '').trim();
  const c = String(code ?? '')
    .trim()
    .toLowerCase();
  if (r && !hasHan(r)) return r;
  if (r) {
    const key = ACTION_TERMS[r];
    if (key) return tkey(key, locale);
  }
  if (c) {
    const key = ACTION_CODE_KEYS[c];
    if (key) return tkey(key, locale);
    if (c === 'other') return r || tkey('fe.waf.action.other', locale);
  }
  return r;
}

export function actionFilterValue(row: any): string {
  if (!row) return '';
  const code = row.action_code;
  if (code !== undefined && code !== null && String(code).trim() !== '') return String(code).trim();
  const raw = row.action_raw ?? row.action ?? '';
  return raw === null || raw === undefined ? '' : String(raw);
}

export function actionTheme(raw: string, code?: string): ActionTheme {
  const r = String(raw ?? '').trim();
  const c = String(code ?? '')
    .trim()
    .toLowerCase();
  const byTerm: Record<string, ActionTheme> = {
    放行: 'success',
    通过: 'success',
    阻止: 'danger',
    禁止: 'warning',
    客户端断开: 'warning',
  };
  if (r && byTerm[r]) return byTerm[r];
  if (r && (!hasHan(r) || !!c)) {
    const lower = r.toLowerCase();
    if (/(forbid|forbidden|запрещ)/.test(lower)) return 'warning';
    if (/(disconnect|closed|close|отключ)/.test(lower)) return 'warning';
    if (/(block|deny|denied|заблок|блокир)/.test(lower)) return 'danger';
    if (/(allow|pass|passed|разреш|пропуск|пропущ)/.test(lower)) return 'success';
  }
  if (c === 'block') return 'danger';
  if (c === 'forbid') return 'warning';
  if (c === 'pass') return 'success';
  if (c === 'close') return 'warning';
  return 'default';
}

export function actionKind(raw: string, code?: string): 'pass' | 'block' | 'forbid' | 'close' | 'other' {
  const r = String(raw ?? '').trim();
  const c = String(code ?? '')
    .trim()
    .toLowerCase();
  const byTerm: Record<string, 'pass' | 'block' | 'forbid' | 'close'> = {
    放行: 'pass',
    通过: 'pass',
    阻止: 'block',
    禁止: 'forbid',
    客户端断开: 'close',
  };
  if (r && byTerm[r]) return byTerm[r];
  if (c === 'pass' || c === 'block' || c === 'forbid' || c === 'close') return c;
  const lower = r.toLowerCase();
  if (/(disconnect|closed|close|отключ)/.test(lower)) return 'close';
  if (/(forbid|forbidden|запрещ)/.test(lower)) return 'forbid';
  if (/(block|deny|denied|заблок|блокир)/.test(lower)) return 'block';
  if (/(allow|pass|passed|разреш|пропуск|пропущ)/.test(lower)) return 'pass';
  return 'other';
}

// ---------- IP tag classification ----------
type RuleCategory = 'attack' | 'owasp' | 'list' | 'other' | 'pass';

const ATTACK_ZH = [
  'SQL注入',
  'XSS',
  '目录穿越',
  '敏感词检测',
  '扫描工具',
  'CSRF',
  '防盗链',
  '插件拦截',
  '频次访问限制',
  '网页防篡改',
  '静态文件安全检查',
];

const PASS_ZH = ['验证通过', 'ACME证书校验'];

export function ruleCategory(raw: string): RuleCategory {
  const s = cleanValue(raw);
  if (!s) return 'other';
  const lower = s.toLowerCase();

  if (s === '正常' || s.startsWith('自定义规则放行')) return 'pass';
  if (PASS_ZH.some((k) => s.includes(k))) return 'pass';
  if (
    lower === 'normal' ||
    lower === 'обычный' ||
    lower === 'норма' ||
    lower === 'нормальный' ||
    lower.startsWith('custom rule allow') ||
    lower.startsWith('разрешено пользовательским правилом') ||
    lower.includes('acme') ||
    lower.includes('verified') ||
    lower.includes('captcha passed') ||
    lower.includes('verification passed') ||
    lower.includes('пройдена') ||
    lower.includes('подтвержден') ||
    lower.includes('подтверждён')
  ) {
    return 'pass';
  }
  if (/^OWASP:/i.test(s)) return 'owasp';

  if (
    ['黑名单', '白名单', '威胁情报IP', 'IP组'].some((k) => s.includes(k)) ||
    [
      'blacklist',
      'black list',
      'whitelist',
      'white list',
      'allowlist',
      'allow list',
      'threat intelligence',
      'threat intel',
      'чёрный список',
      'черный список',
      'белый список',
      'список угроз',
      'из базы угроз',
      'база угроз',
      'ip group',
      'ip-группа',
      'группа ip',
    ].some((k) => lower.includes(k))
  ) {
    return 'list';
  }

  if (
    ATTACK_ZH.some((k) => (k === 'XSS' ? s.toUpperCase().includes('XSS') : s.includes(k))) ||
    lower.includes('sql') ||
    lower.includes('xss') ||
    /\brce\b/i.test(s) ||
    lower.includes('directory traversal') ||
    lower.includes('path traversal') ||
    /обход[а-яё]*\s+(каталог|директор)/.test(lower) ||
    lower.includes('stop-word') ||
    lower.includes('stop word') ||
    lower.includes('stopword') ||
    lower.includes('стоп-слов') ||
    lower.includes('стоп слов') ||
    lower.includes('scanner') ||
    lower.includes('сканер') ||
    lower.includes('сканирован') ||
    lower.includes('csrf') ||
    lower.includes('hotlink') ||
    lower.includes('хотлинк') ||
    lower.includes('plugin') ||
    lower.includes('плагин') ||
    lower.includes('rate limit') ||
    lower.includes('frequency') ||
    lower.includes('частот') ||
    lower.includes('tamper') ||
    lower.includes('подмен') ||
    lower.includes('static file') ||
    lower.includes('статическ')
  ) {
    return 'attack';
  }
  return 'other';
}

export function ipTagDisplayLabel(raw: string, locale?: string): string {
  return cleanValue(ruleDisplayLabel(raw, undefined, locale));
}

// ---------- log field helpers ----------
export function statusDisplayLabel(raw: string, locale?: string): string {
  const s = String(raw ?? '').trim();
  if (!s || !hasHan(s)) return s;
  const map: Record<string, string> = {
    阻止访问: 'fe.waf.status.blocked',
    连接关闭: 'fe.waf.status.connection_closed',
  };
  const key = map[s];
  return key ? tkey(key, locale) : s;
}

export function guestDisplayLabel(raw: string, locale?: string): string {
  const s = String(raw ?? '').trim();
  if (!s || !hasHan(s)) return s;
  const map: Record<string, string> = {
    正常访客: 'fe.waf.guest.normal',
    可疑用户: 'fe.waf.guest.suspicious',
    触发敏感词: 'fe.waf.guest.sensitive_word',
    网页篡改: 'fe.waf.guest.tamper',
    未解析域名: 'fe.waf.guest.unresolved_host',
    查询超时: 'fe.waf.guest.lookup_timeout',
    查询失败: 'fe.waf.guest.lookup_failed',
  };
  const key = map[s];
  if (key) return tkey(key, locale);
  // wafbot fake_name (伪装*爬虫) также встречается в guest_identification.
  if (s.startsWith('伪装')) return translateRule(s, normLocale(locale));
  return s;
}

export function hostDisplayLabel(raw: string, locale?: string): string {
  const s = String(raw ?? '').trim();
  if (!s) return '';
  if (s === '全局网站:0' || s === '全局网站：0') return tkey('fe.common.all_sites_global', locale);
  if (s.startsWith('全局网站')) {
    const rest = s.slice('全局网站'.length);
    return `${tkey('fe.waf.host.global_prefix', locale)}${rest}`;
  }
  return s;
}

function toNumber(v: any): number | null {
  if (v === null || v === undefined || v === '' || typeof v === 'boolean') return null;
  const n = Number(v);
  return Number.isFinite(n) ? n : null;
}

function dayUnit(n: number, loc: UiLocale): string {
  if (loc === 'ru_RU') {
    const m10 = n % 10;
    const m100 = n % 100;
    if (m10 === 1 && m100 !== 11) return tkey('fe.ssl.day_one', loc);
    if (m10 >= 2 && m10 <= 4 && !(m100 >= 12 && m100 <= 14)) return tkey('fe.ssl.day_few', loc);
    return tkey('fe.ssl.day_many', loc);
  }
  if (loc === 'en_US') {
    return tkey(n === 1 ? 'fe.ssl.day_one' : 'fe.ssl.day_many', loc);
  }
  return tkey('fe.ssl.day_many', loc);
}

function formatDays(days: number, loc: UiLocale, forceExpired?: boolean): string {
  const negative = forceExpired === undefined ? days < 0 : forceExpired;
  const n = Math.round(Math.abs(days));
  const unit = dayUnit(n, loc);
  return tkey(negative ? 'fe.ssl.expired' : 'fe.ssl.expires_in', loc, { n, unit });
}

function formatSslRaw(raw: string, loc: UiLocale): string {
  const s = String(raw ?? '').trim();
  if (!s) return '';
  if (!hasHan(s)) return s;
  if (loc === 'zh_CN') return s;

  let m = s.match(/(?:还有|剩余)\s*(\d+(?:\.\d+)?)\s*天(?:到期)?/);
  if (m) return formatDays(Number(m[1]), loc, false);
  m = s.match(/已过期\s*(\d+(?:\.\d+)?)\s*天/);
  if (m) return formatDays(-Number(m[1]), loc, true);
  m = s.match(/(\d+(?:\.\d+)?)\s*天后过期/);
  if (m) return formatDays(Number(m[1]), loc, false);

  if (s === '已过期') return tkey('fe.waf.ssl.expired', loc);
  if (s.includes('未配置')) return tkey('fe.waf.ssl.not_configured', loc);
  if (s.includes('永不过期') || s.includes('永久有效')) return tkey('fe.waf.ssl.never_expires', loc);
  if (s.includes('未获取到期时间') || s.includes('未获取')) return tkey('fe.waf.ssl.no_expiry_time', loc);
  return s;
}

export function formatSslExpiration(row: any, locale?: string): string {
  if (row === null || row === undefined) return '';
  const loc = normLocale(locale);
  if (typeof row === 'string' || typeof row === 'number') return formatSslRaw(String(row), loc);
  const obj = row as Record<string, any>;
  const rawStr =
    [obj.ssl_expiration_info, obj.ssl_expire_time, obj.ssl_end_time]
      .map((v) => (v === null || v === undefined ? '' : String(v).trim()))
      .find((v) => v !== '') || '';
  if (obj.localized === true && rawStr) return rawStr;
  const d1 = toNumber(obj.days_left);
  const d2 = toNumber(obj.ssl_expiration_days);
  const days = d1 !== null ? d1 : d2;
  if (days !== null) return formatDays(days, loc);
  return formatSslRaw(rawStr, loc);
}
