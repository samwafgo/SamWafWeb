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

// 获取日志库引擎、容量、保留期配置、孤儿表及最近清理状态
export function wafDataRetentionLogStatusApi() {
  return request({
    url: '/wafhost/dataretention/log_status',
    method: 'get'
  })
}

// 一键触发日志库过期清理（实时表按行删 + 归档分区回收）
export function wafDataRetentionLogRunCleanupApi() {
  return request({
    url: '/wafhost/dataretention/log_run_cleanup',
    method: 'post'
  })
}

// 压缩 SQLite 日志实时库并回收磁盘空间
export function wafDataRetentionLogVacuumApi() {
  return request({
    url: '/wafhost/dataretention/log_vacuum',
    method: 'post'
  })
}
