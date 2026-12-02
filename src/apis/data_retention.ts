import request from '@/utils/request'

// 列表
export function wafDataRetentionListApi(params) {
  return request({
    url: '/wafhost/dataretention/list',
    method: 'post',
    data: params
  })
}

// 详情
export function wafDataRetentionDetailApi(params) {
  return request({
    url: '/wafhost/dataretention/detail',
    method: 'get',
    params: params
  })
}

// 编辑
export function wafDataRetentionEditApi(params) {
  return request({
    url: '/wafhost/dataretention/edit',
    method: 'post',
    data: params
  })
}

// 获取统计库容量与告警状态
export function wafDataRetentionStatsStatusApi() {
  return request({
    url: '/wafhost/dataretention/stats_status',
    method: 'get'
  })
}

// 一键触发统计数据清理（table_name 为空则执行全部已启用策略）
export function wafDataRetentionRunCleanupApi(params) {
  return request({
    url: '/wafhost/dataretention/run_cleanup',
    method: 'post',
    data: params || {}
  })
}

// 一键压缩统计库回收磁盘空间
export function wafDataRetentionVacuumApi() {
  return request({
    url: '/wafhost/dataretention/vacuum',
    method: 'post'
  })
}
