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

// 后端本地化接口目前只区分 en/zh；俄语界面先取英文，后续后端支持 ru_RU 后再改
export function backendLang(lang) {
  const v = String(lang || "zh_CN");
  return v.toLowerCase().startsWith("ru") ? "en_US" : v;
}

export function applyDocumentLang(lang) {
  if (typeof document !== "undefined") {
    document.documentElement.lang = htmlLang(lang);
  }
}

const i18n = new VueI18n({
  locale: localStorage.getItem("lang") || "zh_CN", // 语言标识
  fallbackLocale: { ru_RU: ["en_US"], default: ["zh_CN"] },
  // 老语言包存在少量占位符格式差异，关闭编译告警噪音
  missingWarn: false,
  fallbackWarn: false,
  messages: {
    zh_CN, // 中文语言包
    en_US, // 英文语言包
    ru_RU, // 俄文语言包
  },
});

applyDocumentLang(i18n.locale);

export default i18n;
