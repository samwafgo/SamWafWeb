import request from '@/utils/request';

export function getLiveIncidentActiveApi(params?: { hours?: number }) {
  return request({
    url: '/live_incident/active',
    method: 'get',
    params,
  });
}

export function getLiveIncidentListApi(data: Record<string, any>) {
  return request({
    url: '/live_incident/list',
    method: 'post',
    data,
  });
}

export function muteLiveIncidentApi(id: string) {
  return request({
    url: '/live_incident/mute',
    method: 'post',
    data: { id },
  });
}

export function getLiveIncidentPolicyApi() {
  return request({
    url: '/live_incident/policy',
    method: 'get',
  });
}

export function saveLiveIncidentPolicyApi(data: Record<string, any>) {
  return request({
    url: '/live_incident/policy',
    method: 'post',
    data,
  });
}
