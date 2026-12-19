import { marked } from 'marked';
import DOMPurify from 'dompurify';

const LANG_MARKERS = {
  zh: {
    start: '<!-- samwaf-lang:zh:start -->',
    end: '<!-- samwaf-lang:zh:end -->',
  },
  en: {
    start: '<!-- samwaf-lang:en:start -->',
    end: '<!-- samwaf-lang:en:end -->',
  },
};

export function normalizeReleaseLang(lang?: string): 'zh' | 'en' {
  const v = String(lang || '').toLowerCase();
  if (v.startsWith('en') || v.startsWith('ru')) return 'en';
  return 'zh';
}

function sliceMarker(raw: string, startMarker: string, endMarker: string): string | null {
  const startIdx = raw.indexOf(startMarker);
  if (startIdx < 0) return null;
  const contentStart = startIdx + startMarker.length;
  const endIdx = raw.indexOf(endMarker, contentStart);
  if (endIdx < 0) return null;
  return raw.slice(contentStart, endIdx).trim();
}

/**
 * 从包含中英文锚点的 GitHub Release / 更新说明中只提取当前语言区块。
 * 若不存在语言锚点（兼容历史旧版本），原样返回。
 */
export function extractReleaseNotesByLang(raw?: string, lang?: string): string {
  const text = String(raw || '').trim();
  if (!text) return '';

  const target = normalizeReleaseLang(lang);
  const fallback: 'zh' | 'en' = target === 'zh' ? 'en' : 'zh';

  const primaryBlock = sliceMarker(text, LANG_MARKERS[target].start, LANG_MARKERS[target].end);
  if (primaryBlock !== null) return primaryBlock;

  const fallbackBlock = sliceMarker(text, LANG_MARKERS[fallback].start, LANG_MARKERS[fallback].end);
  if (fallbackBlock !== null) return fallbackBlock;

  return text;
}

/**
 * 渲染当前语言的更新说明为安全 HTML（marked + DOMPurify 净化，外链新开标签页）。
 */
export function renderReleaseNotesHtml(raw?: string, lang?: string): string {
  const md = extractReleaseNotesByLang(raw, lang);
  if (!md) return '';

  const html = marked.parse(md, { async: false }) as string;
  const clean = DOMPurify.sanitize(html, {
    ADD_ATTR: ['target', 'rel'],
  });

  return clean.replace(/<a\s+([^>]*href=)/gi, (match, rest) => {
    if (/target=/i.test(rest)) return match;
    return `<a target="_blank" rel="noopener noreferrer" ${rest}`;
  });
}

export interface ParsedUpgradeResult {
  version: string;
  releaseNotes: string;
  rawText: string;
}

/**
 * 解析升级完成后的 RELOAD_PAGE 消息：
 * 优先读取后端 MessageAttach（version / release_notes），
 * 兼容旧版后端纯文本拼接格式。
 */
export function parseUpgradeResultMessage(msgData: Record<string, any> | null | undefined): ParsedUpgradeResult {
  const rawText = String((msgData && msgData.message_data) || '');
  const attach = msgData && msgData.message_attach;
  if (attach && typeof attach === 'object') {
    const version = typeof attach.version === 'string' ? attach.version.trim() : '';
    const releaseNotes = typeof attach.release_notes === 'string' ? attach.release_notes.trim() : '';
    if (version || releaseNotes) {
      return { version, releaseNotes, rawText };
    }
  }

  const prefix = '升级成功，当前版本为：';
  const descSep = ' 版本说明:';
  if (rawText.startsWith(prefix)) {
    const rest = rawText.slice(prefix.length);
    const sepIdx = rest.indexOf(descSep);
    if (sepIdx >= 0) {
      return {
        version: rest.slice(0, sepIdx).trim(),
        releaseNotes: rest.slice(sepIdx + descSep.length).trim(),
        rawText,
      };
    }
    return {
      version: rest.trim(),
      releaseNotes: '',
      rawText,
    };
  }

  return {
    version: '',
    releaseNotes: rawText,
    rawText,
  };
}

export function getUpdateDocUrl(lang?: string): string {
  return normalizeReleaseLang(lang) === 'en'
    ? 'https://doc.samwaf.com/en/quickstart/Update.html'
    : 'https://doc.samwaf.com/quickstart/Update.html';
}
