import request from '@/utils/request';
import { decryptIncoming, resetSecSession } from '@/utils/seccrypto';

const base = '/configbackup';

export function getConfigBackupSummaryApi() {
  return request({
    url: `${base}/summary`,
    method: 'get',
    background: true,
  });
}

export async function exportConfigBackupApi(
  data: {
    modules: string[];
    include_secrets: boolean;
    passphrase: string;
    note: string;
  },
  retried = false,
): Promise<{ blob: Blob; fileName: string }> {
  let body: any;
  let fileName = `samwaf_backup_${formatNowStamp()}.samwafconfig`;
  try {
    body = await request({
      url: `${base}/export`,
      method: 'post',
      data,
      responseType: 'blob',
      timeout: 120000,
      headers: {
        Accept: 'application/octet-stream, application/json',
        'Content-Type': 'application/x-www-form-urlencoded',
      },
    });
  } catch (error: any) {
    if (!(error && error.response && error.response.data instanceof Blob)) {
      throw error;
    }
    body = error.response.data;
  }

  if (body instanceof Blob && !body.type.toLowerCase().includes('application/json')) {
    // 非 JSON 即为二进制 .samwafconfig 包；若被错误包成 text/plain 且以 { 开头再兜底解析
    const headText = await body.slice(0, 2).text();
    if (headText !== '{' && !headText.startsWith('{')) {
      return { blob: body, fileName };
    }
  }

  if (body instanceof Blob) {
    try {
      body = JSON.parse(await body.text());
    } catch (_) {
      return { blob: body, fileName };
    }
  }

  if (body && body.code === -5 && !retried) {
    resetSecSession();
    return exportConfigBackupApi(data, true);
  }
  if (body && typeof body.data === 'string' && body.data) {
    try {
      body.data = JSON.parse(decryptIncoming(body.data));
    } catch (_) {
      // keep msg
    }
  }
  const err: any = new Error((body && body.msg) || '导出配置备份失败');
  err.apiCode = body && body.code;
  throw err;
}

export function inspectConfigBackupApi(file: File) {
  const form = new FormData();
  form.append('file', file);
  return request({
    url: `${base}/inspect`,
    method: 'post',
    data: form,
    timeout: 60000,
    headers: {
      'Content-Type': 'multipart/form-data',
    },
  });
}

export function previewConfigBackupUploadApi(file: File, passphrase: string) {
  const form = new FormData();
  form.append('file', file);
  form.append('passphrase', passphrase);
  return request({
    url: `${base}/preview`,
    method: 'post',
    data: form,
    timeout: 120000,
    headers: {
      'Content-Type': 'multipart/form-data',
    },
  });
}

export function rePreviewConfigBackupApi(data: {
  preview_token: string;
  modules: string[];
  mode: string;
  conflict_policy: string;
}) {
  return request({
    url: `${base}/preview`,
    method: 'post',
    data,
    timeout: 60000,
  });
}

export function applyConfigBackupApi(data: {
  preview_token: string;
  modules: string[];
  mode: string;
  conflict_policy: string;
  confirm: boolean;
}) {
  return request({
    url: `${base}/apply`,
    method: 'post',
    data,
    timeout: 180000,
  });
}

export function rollbackConfigBackupApi(data: { file_name: string; confirm: boolean }) {
  return request({
    url: `${base}/rollback`,
    method: 'post',
    data,
    timeout: 180000,
  });
}

export function deleteConfigBackupSnapshotApi(file_name: string) {
  return request({
    url: `${base}/snapshot/delete`,
    method: 'post',
    data: { file_name },
  });
}

function formatNowStamp(): string {
  const d = new Date();
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}${pad(d.getMonth() + 1)}${pad(d.getDate())}_${pad(d.getHours())}${pad(d.getMinutes())}${pad(d.getSeconds())}`;
}
