import Vue from "vue";
import VueI18n from "vue-i18n";
import zh_CN from "./zh_CN";
import en_US from "./en_US";
import ru_RU from "./ru_RU";

Vue.use(VueI18n);

export function htmlLang(lang) {
  const v = String(lang || "zh_CN").toLowerCase();
  if (v.startsWith("ru")) return "ru";
  if (v.startsWith("en")) return "en";
  return "zh-CN";
}

export function normalizeLang(value) {
  const v = String(value ?? "")
    .trim()
    .toLowerCase()
    .replace(/_/g, "-");
  if (v === "ru" || v.startsWith("ru-")) return "ru_RU";
  if (v === "en" || v.startsWith("en-")) return "en_US";
  if (v === "zh" || v.startsWith("zh-")) return "zh_CN";
  return null;
}

export function initialLang() {
  try {
    const saved = normalizeLang(localStorage.getItem("lang"));
    if (saved) return saved;
    const nav = normalizeLang(navigator.language);
    if (nav) return nav;
    return "en_US";
  } catch {
    return "zh_CN";
  }
}

// 后端 NormalizeLang 支持 zh_CN/en_US/ru_RU
export function backendLang(lang) {
  return normalizeLang(lang) || "zh_CN";
}

export function applyDocumentLang(lang) {
  if (typeof document !== "undefined") {
    document.documentElement.lang = htmlLang(lang);
  }
}

const i18n = new VueI18n({
  locale: initialLang(), // 语言标识
  fallbackLocale: { ru_RU: ["en_US"], default: ["en_US"] },
  // 老语言包存在少量占位符格式差异，关闭编译告警噪音
  silentTranslationWarn: true,
  silentFallbackWarn: true,
  messages: {
    zh_CN, // 中文语言包
    en_US, // 英文语言包
    ru_RU, // 俄文语言包
  },
});

applyDocumentLang(i18n.locale);

export default i18n;
