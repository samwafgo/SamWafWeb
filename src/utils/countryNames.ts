import i18n from '@/i18n';
import worldchsname from '@/assets/mapjson/worldchsname.json';

export type LocaleKey = 'zh_CN' | 'en_US' | 'ru_RU';

const HAN_RE = /\p{Script=Han}/u;

export function hasHan(s: string): boolean {
  return HAN_RE.test(String(s ?? ''));
}

// ISO 3166-1 alpha-2 assigned codes, same list as backend common/i18n/country_data.go.
const ISO_CODES = `
AD AE AF AG AI AL AM AO AQ AR AS AT AU AW AX AZ
BA BB BD BE BF BG BH BI BJ BL BM BN BO BQ BR BS
BT BV BW BY BZ CA CC CD CF CG CH CI CK CL CM CN
CO CR CU CV CW CX CY CZ DE DJ DK DM DO DZ EC EE
EG EH ER ES ET FI FJ FK FM FO FR GA GB GD GE GF
GG GH GI GL GM GN GP GQ GR GS GT GU GW GY HK HM
HN HR HT HU ID IE IL IM IN IO IQ IR IS IT JE JM
JO JP KE KG KH KI KM KN KP KR KW KY KZ LA LB LC
LI LK LR LS LT LU LV LY MA MC MD ME MF MG MH MK
ML MM MN MO MP MQ MR MS MT MU MV MW MX MY MZ NA
NC NE NF NG NI NL NO NP NR NU NZ OM PA PE PF PG
PH PK PL PM PN PR PS PT PW PY QA RE RO RS RU RW
SA SB SC SD SE SG SH SI SJ SK SL SM SN SO SR SS
ST SV SX SY SZ TC TD TF TG TH TJ TK TL TM TN TO
TR TT TV TW TZ UA UG UM US UY UZ VA VC VE VG VI
VN VU WF WS YE YT ZA ZM ZW
`;
const ISO_SET = new Set(ISO_CODES.split(/\s+/).filter(Boolean));

// Legacy/provider spellings from backend common/i18n/country_data.go countryAliasTable.
const COUNTRY_ALIAS_BLOB: Record<string, string> = {
  AE: "阿联酋|阿聯酋|United Arab Emirates|ОАЭ",
  AG: "Antigua and Barbuda",
  AX: "奥兰群岛|奧蘭群島|Åland",
  BA: "波黑|Bosnia and Herzegovina",
  BL: "圣巴泰勒米|聖巴泰勒米|Saint Barthélemy",
  BN: "Brunei Darussalam",
  CC: "Cocos Islands",
  CD: "刚果金|剛果金|刚果（金）|剛果（金）|刚果(金)|剛果(金)|刚果民主共和国|剛果民主共和國|DR Congo|Democratic Republic of the Congo",
  CF: "中非",
  CG: "刚果布|剛果布|刚果（布）|剛果（布）|刚果(布)|剛果(布)|刚果共和国|剛果共和國|Congo|Republic of the Congo",
  CN: "中国|中國|China|Китай|中华人民共和国|中華人民共和國",
  CV: "Cabo Verde|Cape Verde",
  CZ: "Czech Republic",
  DE: "德国|德國|Germany|Германия",
  DO: "多米尼加",
  FK: "福克兰群岛|福克蘭群島",
  FM: "密克罗尼西亚|密克羅尼西亞",
  FR: "法国|法國|France|Франция",
  GB: "大不列颠及北爱尔兰联合王国|Great Britain|UK|United Kingdom|Великобритания|英国|英國",
  GS: "南乔治亚岛和南桑威奇群岛|South Georgia and the South Sandwich Islands",
  HK: "香港|中国香港|中國香港|香港特别行政区|香港特別行政區|Hong Kong",
  JP: "日本|Japan|Япония",
  KN: "圣基茨和尼维斯|聖基茨和尼維斯|Saint Kitts and Nevis",
  KR: "South Korea|Republic of Korea|Южная Корея|韩国|韓國|南韩|南韓",
  LC: "Saint Lucia",
  MK: "马其顿|馬其頓|North Macedonia|Macedonia",
  MM: "Myanmar|Burma",
  MO: "澳门|澳門|中国澳门|中國澳門|澳门特别行政区|澳門特別行政區|Macao|Macau",
  MS: "蒙塞拉特岛|蒙塞拉特島",
  NL: "Holland",
  PM: "圣皮埃尔和密克隆群岛|Saint Pierre and Miquelon",
  PN: "Pitcairn",
  PS: "巴勒斯坦|Palestine",
  RU: "Russia|Россия|俄罗斯|俄羅斯|Russian Federation|Российская Федерация",
  SH: "阿森松岛|阿森松島|Saint Helena|Ascension Island",
  SJ: "Svalbard and Jan Mayen",
  ST: "圣多美和普林西比|Sao Tome and Principe",
  SX: "荷属圣马丁|荷屬聖馬丁",
  SZ: "斯威士兰|史瓦濟蘭|Eswatini|Swaziland",
  TC: "Turks and Caicos Islands",
  TF: "法国南部领地|French Southern Territories",
  TK: "托克劳群岛|托克勞群島",
  TR: "Turkey|Türkiye|Турция|土耳其",
  TT: "Trinidad and Tobago",
  TW: "台湾|台灣|臺灣|中国台湾|中國台灣|中國臺灣|Taiwan",
  UM: "US Minor Outlying Islands",
  US: "美利坚合众国|美利堅合眾國|United States of America|USA|США|美国|美國",
  VA: "梵蒂冈|梵蒂岡|Holy See",
  VC: "Saint Vincent and the Grenadines",
  VI: "United States Virgin Islands",
  VN: "Vietnam|Viet Nam|越南|Вьетнам",
  WF: "瓦利斯和富图纳群岛|Wallis and Futuna",
};

// English feature names from assets/mapjson/world.json mapped to ISO-2.
const GEO_NAME_TO_CODE: Record<string, string> = {
  "Afghanistan": "AF",
  "Aland": "AX",
  "Albania": "AL",
  "Algeria": "DZ",
  "American Samoa": "AS",
  "Andorra": "AD",
  "Angola": "AO",
  "Antigua and Barb.": "AG",
  "Argentina": "AR",
  "Armenia": "AM",
  "Australia": "AU",
  "Austria": "AT",
  "Azerbaijan": "AZ",
  "Bahamas": "BS",
  "Bahrain": "BH",
  "Bangladesh": "BD",
  "Barbados": "BB",
  "Belarus": "BY",
  "Belgium": "BE",
  "Belize": "BZ",
  "Benin": "BJ",
  "Bermuda": "BM",
  "Bhutan": "BT",
  "Bolivia": "BO",
  "Bosnia and Herz.": "BA",
  "Botswana": "BW",
  "Br. Indian Ocean Ter.": "IO",
  "Brazil": "BR",
  "Brunei": "BN",
  "Bulgaria": "BG",
  "Burkina Faso": "BF",
  "Burundi": "BI",
  "Cambodia": "KH",
  "Cameroon": "CM",
  "Canada": "CA",
  "Cape Verde": "CV",
  "Cayman Is.": "KY",
  "Central African Rep.": "CF",
  "Chad": "TD",
  "Chile": "CL",
  "China": "CN",
  "Colombia": "CO",
  "Comoros": "KM",
  "Congo": "CG",
  "Costa Rica": "CR",
  "Côte d'Ivoire": "CI",
  "Croatia": "HR",
  "Cuba": "CU",
  "Curaçao": "CW",
  "Cyprus": "CY",
  "Czech Rep.": "CZ",
  "Dem. Rep. Congo": "CD",
  "Dem. Rep. Korea": "KP",
  "Denmark": "DK",
  "Djibouti": "DJ",
  "Dominica": "DM",
  "Dominican Rep.": "DO",
  "Ecuador": "EC",
  "Egypt": "EG",
  "El Salvador": "SV",
  "Eq. Guinea": "GQ",
  "Eritrea": "ER",
  "Estonia": "EE",
  "Ethiopia": "ET",
  "Faeroe Is.": "FO",
  "Falkland Is.": "FK",
  "Fiji": "FJ",
  "Finland": "FI",
  "Fr. Polynesia": "PF",
  "Fr. S. Antarctic Lands": "TF",
  "France": "FR",
  "Gabon": "GA",
  "Gambia": "GM",
  "Georgia": "GE",
  "Germany": "DE",
  "Ghana": "GH",
  "Greece": "GR",
  "Greenland": "GL",
  "Grenada": "GD",
  "Guam": "GU",
  "Guatemala": "GT",
  "Guinea": "GN",
  "Guinea-Bissau": "GW",
  "Guyana": "GY",
  "Haiti": "HT",
  "Heard I. and McDonald Is.": "HM",
  "Honduras": "HN",
  "Hungary": "HU",
  "Iceland": "IS",
  "India": "IN",
  "Indonesia": "ID",
  "Iran": "IR",
  "Iraq": "IQ",
  "Ireland": "IE",
  "Isle of Man": "IM",
  "Israel": "IL",
  "Italy": "IT",
  "Jamaica": "JM",
  "Japan": "JP",
  "Jersey": "JE",
  "Jordan": "JO",
  "Kazakhstan": "KZ",
  "Kenya": "KE",
  "Kiribati": "KI",
  "Korea": "KR",
  "Kuwait": "KW",
  "Kyrgyzstan": "KG",
  "Lao PDR": "LA",
  "Latvia": "LV",
  "Lebanon": "LB",
  "Lesotho": "LS",
  "Liberia": "LR",
  "Libya": "LY",
  "Liechtenstein": "LI",
  "Lithuania": "LT",
  "Luxembourg": "LU",
  "Macedonia": "MK",
  "Madagascar": "MG",
  "Malawi": "MW",
  "Malaysia": "MY",
  "Mali": "ML",
  "Malta": "MT",
  "Mauritania": "MR",
  "Mauritius": "MU",
  "Mexico": "MX",
  "Micronesia": "FM",
  "Moldova": "MD",
  "Mongolia": "MN",
  "Montenegro": "ME",
  "Montserrat": "MS",
  "Morocco": "MA",
  "Mozambique": "MZ",
  "Myanmar": "MM",
  "N. Mariana Is.": "MP",
  "Namibia": "NA",
  "Nepal": "NP",
  "Netherlands": "NL",
  "New Caledonia": "NC",
  "New Zealand": "NZ",
  "Nicaragua": "NI",
  "Niger": "NE",
  "Nigeria": "NG",
  "Niue": "NU",
  "Norway": "NO",
  "Oman": "OM",
  "Pakistan": "PK",
  "Palau": "PW",
  "Palestine": "PS",
  "Panama": "PA",
  "Papua New Guinea": "PG",
  "Paraguay": "PY",
  "Peru": "PE",
  "Philippines": "PH",
  "Poland": "PL",
  "Portugal": "PT",
  "Puerto Rico": "PR",
  "Qatar": "QA",
  "Romania": "RO",
  "Russia": "RU",
  "Rwanda": "RW",
  "S. Geo. and S. Sandw. Is.": "GS",
  "S. Sudan": "SS",
  "Saint Helena": "SH",
  "Saint Lucia": "LC",
  "Samoa": "WS",
  "São Tomé and Principe": "ST",
  "Saudi Arabia": "SA",
  "Senegal": "SN",
  "Serbia": "RS",
  "Seychelles": "SC",
  "Sierra Leone": "SL",
  "Singapore": "SG",
  "Slovakia": "SK",
  "Slovenia": "SI",
  "Solomon Is.": "SB",
  "Somalia": "SO",
  "South Africa": "ZA",
  "Spain": "ES",
  "Sri Lanka": "LK",
  "St. Pierre and Miquelon": "PM",
  "St. Vin. and Gren.": "VC",
  "Sudan": "SD",
  "Suriname": "SR",
  "Swaziland": "SZ",
  "Sweden": "SE",
  "Switzerland": "CH",
  "Syria": "SY",
  "Tajikistan": "TJ",
  "Tanzania": "TZ",
  "Thailand": "TH",
  "Timor-Leste": "TL",
  "Togo": "TG",
  "Tonga": "TO",
  "Trinidad and Tobago": "TT",
  "Tunisia": "TN",
  "Turkey": "TR",
  "Turkmenistan": "TM",
  "Turks and Caicos Is.": "TC",
  "U.S. Virgin Is.": "VI",
  "Uganda": "UG",
  "Ukraine": "UA",
  "United Arab Emirates": "AE",
  "United Kingdom": "GB",
  "United States": "US",
  "Uruguay": "UY",
  "Uzbekistan": "UZ",
  "Vanuatu": "VU",
  "Venezuela": "VE",
  "Vietnam": "VN",
  "W. Sahara": "EH",
  "Yemen": "YE",
  "Zambia": "ZM",
  "Zimbabwe": "ZW",
};

// Features that have no ISO-3166 country code.
const SPECIAL_GEO_NAMES: Record<string, Record<LocaleKey, string>> = {
  'N. Cyprus': { zh_CN: '北塞浦路斯', en_US: 'Northern Cyprus', ru_RU: 'Северный Кипр' },
  'Siachen Glacier': { zh_CN: '锡亚琴冰川地区', en_US: 'Siachen Glacier', ru_RU: 'Ледник Сиачен' },
};

// Fixes for missing or wrong/mojibake entries in worldchsname.json.
const ZH_GEO_OVERRIDES: Record<string, string> = {
  "Côte d'Ivoire": '科特迪瓦',
  'Curaçao': '库拉索岛',
  'São Tomé and Principe': '圣多美和普林西比',
  Greenland: '格陵兰',
  'Fr. S. Antarctic Lands': '法属南部领地',
};

const WORLD_CHS = worldchsname as Record<string, string>;

const LAN_NAMES: Record<LocaleKey, string> = {
  zh_CN: '内网',
  en_US: 'Local network',
  ru_RU: 'Локальная сеть',
};

const REGION_TABLE: Array<{ zh_CN: string; en_US: string; ru_RU: string; variants: string[] }> = [
  { zh_CN: '欧洲', en_US: 'Europe', ru_RU: 'Европа', variants: ['欧洲', '歐洲', 'Europe', 'Европа'] },
  {
    zh_CN: '亚太地区',
    en_US: 'Asia-Pacific',
    ru_RU: 'Азиатско-Тихоокеанский регион',
    variants: ['亚太地区', '亞太地區', '亚太', 'Asia-Pacific', 'Asia Pacific', 'APAC', 'Азиатско-Тихоокеанский регион', 'АТР'],
  },
  { zh_CN: '北美洲', en_US: 'North America', ru_RU: 'Северная Америка', variants: ['北美洲', 'North America', 'Северная Америка'] },
  { zh_CN: '南美洲', en_US: 'South America', ru_RU: 'Южная Америка', variants: ['南美洲', 'South America', 'Южная Америка'] },
  { zh_CN: '非洲', en_US: 'Africa', ru_RU: 'Африка', variants: ['非洲', 'Africa', 'Африка'] },
  { zh_CN: '大洋洲', en_US: 'Oceania', ru_RU: 'Океания', variants: ['大洋洲', 'Oceania', 'Океания'] },
  { zh_CN: '亚洲', en_US: 'Asia', ru_RU: 'Азия', variants: ['亚洲', '亞洲', 'Asia', 'Азия'] },
  { zh_CN: '中东', en_US: 'Middle East', ru_RU: 'Ближний Восток', variants: ['中东', '中東', 'Middle East', 'Ближний Восток'] },
  { zh_CN: '其他', en_US: 'Other', ru_RU: 'Другое', variants: ['其他', '其它', 'Other', 'Другое'] },
  { zh_CN: '未知', en_US: 'Unknown', ru_RU: 'Неизвестно', variants: ['未知', 'Unknown', 'Неизвестно'] },
];

function aliasKey(raw: string): string {
  return String(raw ?? '')
    .normalize('NFC')
    .replace(/’/g, "'")
    .replace(/\s+/g, ' ')
    .trim()
    .toLowerCase();
}

const LAN_KEYS = new Set(['LAN', 'PRIVATE', '内网', '内网IP', 'Local network', 'Локальная сеть'].map(aliasKey));

function isLanName(raw: string): boolean {
  return LAN_KEYS.has(aliasKey(raw));
}

const REGION_INDEX = new Map<string, { zh_CN: string; en_US: string; ru_RU: string }>();
for (const entry of REGION_TABLE) {
  for (const variant of entry.variants) REGION_INDEX.set(aliasKey(variant), entry);
}

const SPECIAL_GEO_INDEX = new Map<string, Record<LocaleKey, string>>();
for (const [geo, names] of Object.entries(SPECIAL_GEO_NAMES)) {
  for (const name of [geo, names.zh_CN, names.en_US, names.ru_RU]) {
    const k = aliasKey(name);
    if (k) SPECIAL_GEO_INDEX.set(k, names);
  }
}

function currentLocale(): string {
  try {
    const v = (i18n as any)?.locale;
    return typeof v === 'string' ? v : 'zh_CN';
  } catch {
    return 'zh_CN';
  }
}

function normalizeLocale(locale?: string): LocaleKey {
  const v = String(locale ?? currentLocale()).toLowerCase().replace('-', '_');
  if (v.startsWith('ru')) return 'ru_RU';
  if (v.startsWith('en')) return 'en_US';
  return 'zh_CN';
}

type AnyDisplayNames = { of: (code: string) => string | undefined };
const displayNamesCache = new Map<string, AnyDisplayNames | null>();

function getDisplayNames(lang: 'en' | 'zh' | 'ru'): AnyDisplayNames | null {
  if (displayNamesCache.has(lang)) return displayNamesCache.get(lang) ?? null;
  let dn: AnyDisplayNames | null = null;
  try {
    const Ctor = (Intl as any).DisplayNames;
    if (typeof Ctor === 'function') {
      dn = new Ctor([lang], { type: 'region' }) as AnyDisplayNames;
    }
  } catch {
    dn = null;
  }
  displayNamesCache.set(lang, dn);
  return dn;
}

function intlRegionName(lang: 'en' | 'zh' | 'ru', code: string): string {
  try {
    const dn = getDisplayNames(lang);
    if (!dn) return '';
    const res = dn.of(code);
    if (!res || res === code) return '';
    return String(res);
  } catch {
    return '';
  }
}

function zhGeoName(geo: string): string {
  if (!geo) return '';
  const special = SPECIAL_GEO_NAMES[geo];
  if (special) return special.zh_CN;
  if (ZH_GEO_OVERRIDES[geo]) return ZH_GEO_OVERRIDES[geo];
  const v = WORLD_CHS[geo];
  if (typeof v === 'string' && v && !v.includes('?') && !v.includes('Ã')) return v;
  const code = GEO_NAME_TO_CODE[geo];
  return code ? intlRegionName('zh', code) : '';
}

const CODE_TO_GEO_ZH: Record<string, string> = {};
for (const [geo, code] of Object.entries(GEO_NAME_TO_CODE)) {
  if (!code) continue;
  const z = zhGeoName(geo);
  if (z && !CODE_TO_GEO_ZH[code]) CODE_TO_GEO_ZH[code] = z;
}

let aliasIndex: Map<string, string> | null = null;

function buildAliasIndex(): Map<string, string> {
  const idx = new Map<string, string>();
  const putIfAbsent = (name: string, code: string) => {
    const k = aliasKey(name);
    if (!k || idx.has(k)) return;
    idx.set(k, code);
  };
  const put = (name: string, code: string) => {
    const k = aliasKey(name);
    if (k) idx.set(k, code);
  };
  for (const code of ISO_SET) {
    putIfAbsent(intlRegionName('en', code), code);
    putIfAbsent(intlRegionName('zh', code), code);
    putIfAbsent(intlRegionName('ru', code), code);
  }
  for (const [code, blob] of Object.entries(COUNTRY_ALIAS_BLOB)) {
    for (const name of blob.split('|')) {
      const t = name.trim();
      if (t) put(t, code);
    }
  }
  for (const [geo, code] of Object.entries(GEO_NAME_TO_CODE)) {
    if (!code) continue;
    put(geo, code);
    put(zhGeoName(geo), code);
  }
  return idx;
}

function normalizeCode(code?: string): string {
  const t = String(code ?? '').trim();
  if (!t) return '';
  const up = t.toUpperCase();
  if (up === 'LAN' || up === 'PRIVATE') return 'LAN';
  if (ISO_SET.has(up)) return up;
  return countryCodeFromName(t);
}

export function countryCodeFromName(raw: string): string {
  const trimmed = String(raw ?? '').trim();
  if (!trimmed) return '';
  if (trimmed.length === 2) {
    const upper = trimmed.toUpperCase();
    if (ISO_SET.has(upper)) return upper;
  }
  if (isLanName(trimmed)) return 'LAN';
  if (!aliasIndex) aliasIndex = buildAliasIndex();
  return aliasIndex.get(aliasKey(trimmed)) || '';
}

function localizedCountryByCode(code: string, loc: LocaleKey): string {
  if (code === 'LAN') return LAN_NAMES[loc];
  if (loc === 'zh_CN') {
    const z = CODE_TO_GEO_ZH[code] || intlRegionName('zh', code);
    if (z) return z;
    return intlRegionName('en', code) || code;
  }
  if (loc === 'en_US') {
    return intlRegionName('en', code) || code;
  }
  const ru = intlRegionName('ru', code);
  if (ru && !hasHan(ru)) return ru;
  const en = intlRegionName('en', code);
  if (en && !hasHan(en)) return en;
  return code;
}

export function countryDisplayName(raw: string, code?: string, locale?: string): string {
  const loc = normalizeLocale(locale);
  const rawTrim = String(raw ?? '').trim();
  let resolved = normalizeCode(code);
  if (!resolved && rawTrim) {
    const region = REGION_INDEX.get(aliasKey(rawTrim));
    if (region) return region[loc] || region.en_US;
    if (isLanName(rawTrim)) {
      resolved = 'LAN';
    } else {
      const special = SPECIAL_GEO_INDEX.get(aliasKey(rawTrim));
      if (special) return special[loc] || special.en_US;
      resolved = countryCodeFromName(rawTrim);
    }
  }
  if (resolved === 'LAN') return LAN_NAMES[loc];
  if (resolved) {
    const name = localizedCountryByCode(resolved, loc);
    if (name && !(loc !== 'zh_CN' && hasHan(name))) return name;
  }
  if (!rawTrim) return '';
  if (loc === 'zh_CN') return rawTrim;
  if (!hasHan(rawTrim)) return rawTrim;
  const cleaned = rawTrim.replace(/\p{Script=Han}+/gu, '').replace(/\s+/g, ' ').trim();
  if (cleaned) return cleaned;
  const codeFallback = String(code ?? '').trim();
  if (codeFallback && !hasHan(codeFallback)) return codeFallback;
  return '';
}

export function countryNameFromBackend(raw: string, code?: string, locale?: string): string {
  return countryDisplayName(raw, code, locale);
}

function geoDisplayName(geo: string, code: string, loc: LocaleKey): string {
  if (!geo) return '';
  if (code) {
    const name = localizedCountryByCode(code, loc);
    if (name && !(loc !== 'zh_CN' && hasHan(name))) return name;
    if (loc !== 'zh_CN') return geo;
  }
  const special = SPECIAL_GEO_NAMES[geo];
  if (special) return special[loc] || special.en_US;
  if (loc === 'zh_CN') {
    const z = zhGeoName(geo);
    if (z) return z;
  }
  return geo;
}

export function localizedWorldNameMap(locale?: string): Record<string, string> {
  const loc = normalizeLocale(locale);
  const out: Record<string, string> = {};
  for (const [geo, code] of Object.entries(GEO_NAME_TO_CODE)) {
    out[geo] = geoDisplayName(geo, code, loc);
  }
  for (const geo of Object.keys(SPECIAL_GEO_NAMES)) {
    out[geo] = geoDisplayName(geo, '', loc);
  }
  out[''] = '';
  return out;
}
