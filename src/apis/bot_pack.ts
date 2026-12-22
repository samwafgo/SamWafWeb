import request from '@/utils/request';

export function wafBotPackListApi() {
  return request({
    url: '/wafhost/botpack/list',
    method: 'get',
  });
}

export function wafBotPackSaveApi(data: {
  code: string;
  name: string;
  is_custom: boolean;
  enabled: boolean;
  ua_keywords: string;
  ptr_suffixes: string;
  extra_cidrs: string;
  remarks: string;
}) {
  return request({
    url: '/wafhost/botpack/save',
    method: 'post',
    data,
  });
}

export function wafBotPackToggleApi(data: { code: string; enabled: boolean }) {
  return request({
    url: '/wafhost/botpack/toggle',
    method: 'post',
    data,
  });
}

export function wafBotPackDelApi(data: { code: string }) {
  return request({
    url: '/wafhost/botpack/del',
    method: 'post',
    data,
  });
}

export function wafBotPackTestApi(data: { ip: string; user_agent: string }) {
  return request({
    url: '/wafhost/botpack/test',
    method: 'post',
    data,
  });
}

export function wafBotPackThreatLinkApi(data: { enabled: boolean }) {
  return request({
    url: '/wafhost/botpack/threat_link',
    method: 'post',
    data,
  });
}

export function wafBotPackUpdateCheckApi() {
  return request({
    url: '/wafhost/botpack/update/check',
    method: 'get',
  });
}

export function wafBotPackUpdateApplyApi() {
  return request({
    url: '/wafhost/botpack/update/apply',
    method: 'post',
  });
}

export function wafBotPackReloadApi() {
  return request({
    url: '/wafhost/botpack/reload',
    method: 'post',
  });
}
