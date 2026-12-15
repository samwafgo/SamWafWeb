import request from '@/utils/request';

export function wafSpecialRuleListApi(params: { host_code?: string }) {
  return request({
    url: '/wafhost/specialrule/list',
    method: 'get',
    params,
  });
}

export function wafSpecialRuleSaveApi(data: {
  host_code: string;
  actions: Record<string, string>;
  upgrade_policy?: string;
}) {
  return request({
    url: '/wafhost/specialrule/save',
    method: 'post',
    data,
  });
}

export function wafSpecialRuleResetApi(data: { host_code: string }) {
  return request({
    url: '/wafhost/specialrule/reset',
    method: 'post',
    data,
  });
}

export function wafSpecialRuleUpdateCheckApi() {
  return request({
    url: '/wafhost/specialrule/update/check',
    method: 'get',
  });
}

export function wafSpecialRuleUpdateApplyApi() {
  return request({
    url: '/wafhost/specialrule/update/apply',
    method: 'post',
  });
}

export function wafSpecialRuleReloadApi() {
  return request({
    url: '/wafhost/specialrule/reload',
    method: 'post',
  });
}
