<template>
  <div>
    <t-card class="list-card-container">
      <t-tabs v-model="activeTab" @change="handleTabChange">
        <!-- ==================== TAB 1: 日志库（samwaf_log） ==================== -->
        <t-tab-panel value="log" :label="logTabLabel">
          <div v-if="activeTab === 'log'" style="margin-top: 12px">
            <help-block :summary="$t('page.data_retention.log_alert_message')" doc="guide/VisitLog" />

            <!-- 日志库顶部状态条 -->
            <div v-if="logStatus" class="stats-status-bar">
              <div class="stats-status-metrics">
                <t-tag theme="primary" variant="light">
                  {{ $t('page.data_retention.db_engine') }}: {{ logStatus.db_engine }}
                </t-tag>
                <t-tag v-if="logStatus.file_size_mb > 0" theme="default" variant="light">
                  {{ $t('page.data_retention.current_size') }}: {{ formatSizeMB(logStatus.file_size_mb) }}
                </t-tag>
                <t-tag v-if="logStatus.is_file_based && logStatus.wal_size_mb > 0" theme="default" variant="light">
                  {{ $t('page.data_retention.wal_size') }}: {{ formatSizeMB(logStatus.wal_size_mb) }}
                </t-tag>
                <t-tag v-if="logStatus.is_file_based && logStatus.free_disk_mb > 0" theme="default" variant="light">
                  {{ $t('page.data_retention.free_disk') }}: {{ formatSizeMB(logStatus.free_disk_mb) }}
                </t-tag>
                <t-tag theme="default" variant="light">
                  {{ $t('page.data_retention.log_archive_count') }}: {{ archiveShards.length }}
                </t-tag>
                <t-tag :theme="expiredShardSummary.shards > 0 ? 'warning' : 'success'" variant="light">
                  {{ $t('page.data_retention.log_expired_count') }}: {{ expiredShardSummary.shards }}
                </t-tag>

                <span v-if="logStatus.last_op_error" class="stats-last-err">
                  {{ $t('page.data_retention.last_maint_failed', { err: logStatus.last_op_error }) }}
                </span>
                <span v-else-if="logStatus.last_skipped_reason" class="stats-last-warn">
                  {{ $t('page.data_retention.log_last_skipped', { reason: logStatus.last_skipped_reason }) }}
                </span>
                <span v-else-if="logStatus.last_op_time" class="stats-last-info">
                  {{ $t('page.data_retention.last_maint_done', { op: logStatus.last_op, time: logStatus.last_op_time }) }}
                  <template v-if="logStatus.last_op === 'cleanup'">
                    · {{
                      $t('page.data_retention.log_last_cleanup_detail', {
                        shards: logStatus.last_dropped_shards || 0,
                        tables: logStatus.last_dropped_tables || 0,
                      })
                    }}
                  </template>
                  <template v-if="logStatus.last_reclaimed_mb > 0">
                    · {{ $t('page.data_retention.last_maint_vacuum_detail', { mb: logStatus.last_reclaimed_mb }) }}
                  </template>
                </span>
              </div>

              <div class="stats-status-actions">
                <t-button
                  theme="warning"
                  variant="outline"
                  :loading="logStatus.maint_running && logStatus.maint_mode === 'cleanup'"
                  :disabled="logStatus.maint_running"
                  @click="handleRunLogCleanup"
                >
                  {{
                    logStatus.maint_running && logStatus.maint_mode === 'cleanup'
                      ? $t('page.data_retention.running_cleanup')
                      : $t('page.data_retention.log_btn_run_cleanup')
                  }}
                </t-button>
                <t-tooltip :content="logStatus.vacuum_note || ''">
                  <t-button
                    theme="primary"
                    variant="outline"
                    :loading="logStatus.maint_running && logStatus.maint_mode === 'vacuum'"
                    :disabled="logStatus.maint_running || !logStatus.supports_vacuum"
                    @click="handleVacuumLog"
                  >
                    {{
                      logStatus.maint_running && logStatus.maint_mode === 'vacuum'
                        ? $t('page.data_retention.running_vacuum')
                        : $t('page.data_retention.btn_vacuum')
                    }}
                  </t-button>
                </t-tooltip>
              </div>
            </div>

            <!-- 保存后存在到期分片时的引导条 -->
            <t-alert
              v-if="logSavedExpiredHint"
              theme="success"
              style="margin-bottom: 12px"
            >
              <template #message>
                <div style="display: flex; align-items: center; justify-content: space-between; gap: 12px; flex-wrap: wrap;">
                  <span>{{ logSavedExpiredHint }}</span>
                  <t-button size="small" theme="primary" @click="handleRunLogCleanup">
                    {{ $t('page.data_retention.log_btn_run_cleanup') }}
                  </t-button>
                </div>
              </template>
            </t-alert>

            <!-- 保留策略配置（单一数据源：system_configs） -->
            <div class="log-policy-box">
              <div class="log-policy-head">
                <div>
                  <span class="log-policy-title">{{ $t('page.data_retention.log_policy_title') }}</span>
                  <span v-if="logStatus" class="log-policy-sub">
                    {{
                      $t('page.data_retention.log_shard_threshold', {
                        rows: logStatus.share_db_size || 1000000,
                        mb: logStatus.share_db_file_size || 1024,
                      })
                    }}
                  </span>
                </div>
                <t-button theme="primary" size="small" :loading="logPolicySaving" @click="saveLogRetentionPolicy">
                  {{ $t('page.data_retention.log_btn_save_policy') }}
                </t-button>
              </div>

              <t-row :gutter="24">
                <t-col :span="6">
                  <div class="policy-field">
                    <div class="policy-field-label">
                      {{ $t('page.data_retention.log_event_days_label') }}
                      <t-tag size="small" variant="light">delete_history_log_day</t-tag>
                    </div>
                    <t-input-number v-model="logPolicyForm.delete_history_log_day" :min="1" :max="3650" style="width: 180px" />
                    <div class="policy-field-help">{{ $t('page.data_retention.log_event_days_help') }}</div>
                  </div>
                </t-col>
                <t-col :span="6">
                  <div class="policy-field">
                    <div class="policy-field-label">
                      {{ $t('page.data_retention.log_access_days_label') }}
                      <t-tag size="small" theme="primary" variant="light">access_log_retention_days</t-tag>
                    </div>
                    <t-input-number v-model="logPolicyForm.access_log_retention_days" :min="1" :max="3650" style="width: 180px" />
                    <div class="policy-field-help">{{ $t('page.data_retention.log_access_days_help') }}</div>
                  </div>
                </t-col>
              </t-row>

              <t-alert
                v-for="(w, idx) in logPolicyWarnings"
                :key="idx"
                theme="warning"
                :message="w"
                style="margin-top: 10px"
              />
            </div>

            <!-- 孤儿分区提示（仅 MySQL/PG 检出时展示） -->
            <t-alert
              v-if="logStatus && logStatus.orphan_tables && logStatus.orphan_tables.length > 0"
              theme="warning"
              style="margin-bottom: 12px"
            >
              <template #message>
                <div>
                  {{ $t('page.data_retention.log_orphan_title', { count: logStatus.orphan_tables.length }) }}
                </div>
                <div style="margin-top: 6px; display: flex; flex-wrap: wrap; gap: 6px;">
                  <t-tag
                    v-for="o in logStatus.orphan_tables"
                    :key="o.table_name"
                    size="small"
                    :theme="o.expired ? 'danger' : 'warning'"
                    variant="light"
                  >
                    {{ o.table_name }} ({{ o.period_end }})
                  </t-tag>
                </div>
              </template>
            </t-alert>

            <!-- 归档分片生命周期表 -->
            <div class="shard-table-head">
              <div>
                <span class="log-policy-title">{{ $t('page.data_retention.log_shard_list_title') }}</span>
                <span class="log-policy-sub">{{ $t('page.data_retention.log_shard_seq_tip') }}</span>
              </div>
              <t-button size="small" variant="outline" @click="refreshLogTab">
                {{ $t('common.search') }}
              </t-button>
            </div>

            <t-table
              :columns="logShardColumns"
              :data="pagedLogShards"
              rowKey="file_name"
              :verticalAlign="verticalAlign"
              :hover="hover"
              :loading="logShardsLoading"
              :pagination="logShardPagination"
              size="small"
              @page-change="onLogShardPageChange"
            >
              <template #row_index="{ rowIndex }">
                {{ (logShardPage.current - 1) * logShardPage.pageSize + rowIndex + 1 }}
              </template>

              <template #shard_ident="{ row }">
                <div>
                  <strong>{{ row._title }}</strong>
                  <div class="shard-sub-code">{{ row.file_name }}</div>
                </div>
              </template>

              <template #time_range="{ row }">
                <span v-if="row.is_current" class="muted-text">{{ $t('page.data_retention.log_status_live') }}</span>
                <div v-else-if="row.start_time || row.end_time" class="shard-range">
                  <div>{{ formatTimeText(row.start_time) }}</div>
                  <div class="shard-sub-code">~ {{ formatTimeText(row.end_time) }}</div>
                </div>
                <span v-else class="muted-text">—</span>
              </template>

              <template #tiers="{ row }">
                <span v-if="row.is_current" class="muted-text">—</span>
                <t-tag v-else-if="row.missing" size="small" theme="danger" variant="light">
                  {{ $t('page.visit_log.shard_missing') }}
                </t-tag>
                <span v-else-if="logStatus && logStatus.is_file_based" class="muted-text">
                  SQLite (.db)
                </span>
                <span v-else-if="!row.tiers || row.tiers.length === 0" class="muted-text">—</span>
                <template v-else>
                  <t-tag
                    v-for="t in row.tiers"
                    :key="t"
                    size="small"
                    variant="light"
                    :theme="row._expiredTierMap[t] ? 'danger' : (t === 'access_log' ? 'primary' : 'default')"
                    style="margin-right: 4px; margin-bottom: 2px"
                  >
                    {{ tierLabel(t) }}{{ row._expiredTierMap[t] ? $t('page.data_retention.log_tier_will_drop') : '' }}
                  </t-tag>
                </template>
              </template>

              <template #expire_status="{ row }">
                <span v-if="row.is_current" class="muted-text">{{ $t('page.data_retention.log_status_live') }}</span>
                <template v-else>
                  <t-tag size="small" :theme="row._state.theme" variant="light">
                    {{ row._state.label }}
                  </t-tag>
                  <div v-if="row._state.sub" class="shard-sub-code">
                    {{ row._state.sub }}
                  </div>
                </template>
              </template>

              <template #op="{ row }">
                <span v-if="row.is_current" class="muted-text">{{ $t('page.data_retention.log_status_live') }}</span>
                <a v-else class="t-button-link" style="color: #d54941" @click="confirmDeleteLogShard(row)">
                  {{ $t('common.delete') }}
                </a>
              </template>
            </t-table>
          </div>
        </t-tab-panel>

        <!-- ==================== TAB 2: 统计库（samwaf_stats） ==================== -->
        <t-tab-panel value="stats" :label="$t('page.data_retention.tab_stats')">
          <div v-if="activeTab === 'stats'" style="margin-top: 12px">
            <t-row justify="space-between">
              <div class="left-operation-container">
                <t-tag theme="warning" variant="light">{{ $t('page.data_retention.tip_readonly') }}</t-tag>
              </div>
              <div class="right-operation-container">
                <t-form ref="form" :data="searchformData" layout="inline" :style="{ marginBottom: '8px' }">
                  <t-form-item>
                    <t-button theme="primary" @click="getList">{{ $t('common.search') }}</t-button>
                  </t-form-item>
                </t-form>
              </div>
            </t-row>

            <help-block :summary="$t('page.data_retention.alert_message')" doc="guide/DataRetention" />

            <!-- 统计库容量状态与大库告警 -->
            <t-alert
              v-if="statsStatus && statsStatus.large_db_warning"
              theme="warning"
              :title="$t('page.data_retention.large_db_alert_title')"
              :message="statsStatus.warning_reason"
              style="margin-bottom: 12px"
            />

            <div v-if="statsStatus" class="stats-status-bar">
              <div class="stats-status-metrics">
                <t-tag theme="primary" variant="light">
                  {{ $t('page.data_retention.db_engine') }}: {{ statsStatus.db_engine }}
                </t-tag>
                <t-tag :theme="statsStatus.large_db_warning ? 'warning' : 'default'" variant="light">
                  {{ $t('page.data_retention.current_size') }}: {{ formatSizeMB(statsStatus.file_size_mb) }}
                </t-tag>
                <t-tag v-if="statsStatus.db_engine === 'sqlite'" theme="default" variant="light">
                  {{ $t('page.data_retention.reclaimable_size') }}: {{ formatSizeMB(statsStatus.reclaimable_mb) }}
                  <span v-if="statsStatus.reclaimable_ratio > 0">({{ Math.round(statsStatus.reclaimable_ratio * 100) }}%)</span>
                </t-tag>
                <t-tag v-if="statsStatus.db_engine === 'sqlite' && statsStatus.wal_size_mb > 0" theme="default" variant="light">
                  {{ $t('page.data_retention.wal_size') }}: {{ formatSizeMB(statsStatus.wal_size_mb) }}
                </t-tag>
                <t-tag v-if="statsStatus.db_engine === 'sqlite' && statsStatus.free_disk_mb > 0" theme="default" variant="light">
                  {{ $t('page.data_retention.free_disk') }}: {{ formatSizeMB(statsStatus.free_disk_mb) }}
                </t-tag>
                <span v-if="statsStatus.last_op_error" class="stats-last-err">
                  {{ $t('page.data_retention.last_maint_failed', { err: statsStatus.last_op_error }) }}
                </span>
                <span v-else-if="statsStatus.last_op_time" class="stats-last-info">
                  {{ $t('page.data_retention.last_maint_done', { op: statsStatus.last_op, time: statsStatus.last_op_time }) }}
                  <template v-if="statsStatus.last_op === 'cleanup'">
                    · {{ $t('page.data_retention.last_maint_cleanup_detail', { rows: statsStatus.last_deleted_rows }) }}
                  </template>
                  <template v-if="statsStatus.last_reclaimed_mb > 0">
                    · {{ $t('page.data_retention.last_maint_vacuum_detail', { mb: statsStatus.last_reclaimed_mb }) }}
                  </template>
                </span>
              </div>
              <div class="stats-status-actions">
                <t-button
                  theme="warning"
                  variant="outline"
                  :loading="statsStatus.maint_running && statsStatus.maint_mode === 'cleanup'"
                  :disabled="statsStatus.maint_running"
                  @click="handleRunAllCleanup"
                >
                  {{ statsStatus.maint_running && statsStatus.maint_mode === 'cleanup' ? $t('page.data_retention.running_cleanup') : $t('page.data_retention.btn_run_cleanup') }}
                </t-button>
                <t-tooltip :content="statsStatus.vacuum_note || ''">
                  <t-button
                    theme="primary"
                    variant="outline"
                    :loading="statsStatus.maint_running && statsStatus.maint_mode === 'vacuum'"
                    :disabled="statsStatus.maint_running || !statsStatus.supports_vacuum"
                    @click="handleVacuumStats"
                  >
                    {{ statsStatus.maint_running && statsStatus.maint_mode === 'vacuum' ? $t('page.data_retention.running_vacuum') : $t('page.data_retention.btn_vacuum') }}
                  </t-button>
                </t-tooltip>
              </div>
            </div>

            <div class="table-container">
              <t-table
                :columns="columns"
                :data="data"
                rowKey="id"
                :verticalAlign="verticalAlign"
                :hover="hover"
                :loading="dataLoading"
              >
                <template #clean_enabled="{ row }">
                  <t-tag :theme="row.clean_enabled === 1 ? 'success' : 'default'" variant="light">
                    {{ row.clean_enabled === 1 ? $t('page.data_retention.enabled') : $t('page.data_retention.disabled') }}
                  </t-tag>
                </template>

                <template #last_clean_time="{ row }">
                  <span v-if="isZeroTime(row.last_clean_time)" class="muted-text">
                    {{ $t('page.data_retention.never_cleaned') }}
                  </span>
                  <span v-else>{{ row.last_clean_time }}</span>
                </template>

                <template #op="slotProps">
                  <span style="white-space: nowrap">
                    <a class="t-button-link" @click="handleClickEdit(slotProps)">{{ $t('common.edit') }}</a>
                    <a
                      class="t-button-link"
                      style="margin-left: 10px"
                      @click="handleCleanTableNow(slotProps.row)"
                    >{{ $t('page.data_retention.btn_clean_table_now') }}</a>
                  </span>
                </template>
              </t-table>
            </div>
          </div>
        </t-tab-panel>
      </t-tabs>
    </t-card>

    <!-- 统计库策略编辑对话框 -->
    <t-dialog
      :header="$t('common.edit')"
      :visible.sync="editFormVisible"
      :width="580"
      :footer="false"
    >
      <div slot="body">
        <t-form :data="formEditData" ref="editForm" :rules="rules" @submit="onSubmitEdit" :labelWidth="120">
          <t-form-item :label="$t('page.data_retention.table_name')" name="table_name">
            <t-input :style="{ width: '380px' }" v-model="formEditData.table_name" disabled />
          </t-form-item>

          <t-form-item :label="$t('page.data_retention.db_type')" name="db_type">
            <t-tag theme="primary" variant="light">{{ formEditData.db_type || 'stats' }}</t-tag>
          </t-form-item>

          <t-form-item :label="$t('page.data_retention.retain_days')" name="retain_days">
            <t-input-number
              :style="{ width: '200px' }"
              v-model="formEditData.retain_days"
              :min="0"
              :step="1"
            />
            <span style="margin-left:8px;color:var(--td-text-color-secondary)">{{ $t('page.data_retention.days_unit') }}</span>
          </t-form-item>

          <t-form-item :label="$t('page.data_retention.retain_rows')" name="retain_rows">
            <t-input-number
              :style="{ width: '200px' }"
              v-model="formEditData.retain_rows"
              :min="0"
              :step="10000"
            />
            <span style="margin-left:8px;color:var(--td-text-color-secondary)">{{ $t('page.data_retention.rows_unit') }}</span>
          </t-form-item>

          <t-form-item :label="$t('page.data_retention.clean_enabled')" name="clean_enabled">
            <t-switch
              v-model="cleanEnabledBool"
              :label="[$t('page.data_retention.enabled'), $t('page.data_retention.disabled')]"
              @change="onCleanEnabledChange"
            />
          </t-form-item>

          <t-form-item :label="$t('page.data_retention.remarks')" name="remarks">
            <t-input :style="{ width: '380px' }" v-model="formEditData.remarks" />
          </t-form-item>

          <t-form-item :label="$t('page.data_retention.last_clean_time')">
            <span style="color:var(--td-text-color-secondary)">
              {{ isZeroTime(formEditData.last_clean_time) ? $t('page.data_retention.never_cleaned') : formEditData.last_clean_time }}
            </span>
          </t-form-item>

          <t-form-item :label="$t('page.data_retention.last_clean_rows')">
            <span style="color:var(--td-text-color-secondary)">{{ formEditData.last_clean_rows }}</span>
          </t-form-item>

          <t-form-item style="float: right">
            <t-button variant="outline" @click="onClickCloseEditBtn">{{ $t('common.close') }}</t-button>
            <t-button theme="primary" type="submit">{{ $t('common.confirm') }}</t-button>
          </t-form-item>
        </t-form>
      </div>
    </t-dialog>
  </div>
</template>

<script lang="ts">
import Vue from 'vue';
import { prefix } from '@/config/global';
import {
  wafDataRetentionListApi,
  wafDataRetentionDetailApi,
  wafDataRetentionEditApi,
  wafDataRetentionStatsStatusApi,
  wafDataRetentionRunCleanupApi,
  wafDataRetentionVacuumApi,
  wafDataRetentionLogStatusApi,
  wafDataRetentionLogRunCleanupApi,
  wafDataRetentionLogVacuumApi,
} from '@/apis/data_retention.ts';
import { allsharedblist, delsharedb } from '@/apis/waflog/attacklog';
import { get_detail_by_item_api, edit_system_config_api } from '@/apis/systemconfig';

const INITIAL_EDIT_DATA = {
  id: '',
  table_name: '',
  retain_days: 90,
  retain_rows: 100000,
  day_field: '',
  day_field_type: '',
  row_order_field: '',
  row_order_dir: '',
  clean_enabled: 1,
  last_clean_time: '',
  last_clean_rows: 0,
  remarks: '',
};

export default Vue.extend({
  name: 'DataRetentionBase',
  data() {
    return {
      activeTab: 'log',
      // ---- 日志库 Tab 状态 ----
      logStatus: null as any,
      logPollTimer: null as any,
      wasLogMaintRunning: false,
      logShards: [] as any[],
      logShardsLoading: false,
      logPolicySaving: false,
      logSavedExpiredHint: '',
      logPolicyItems: {} as Record<string, any>,
      logPolicyForm: {
        delete_history_log_day: 180,
        access_log_retention_days: 30,
      },
      logShardPage: {
        current: 1,
        pageSize: 10,
      },
      logShardColumns: [
        { title: this.$t('page.data_retention.log_col_index'), colKey: 'row_index', width: 64, align: 'center' },
        { title: this.$t('page.data_retention.log_col_shard'), colKey: 'shard_ident', width: 220 },
        { title: this.$t('page.data_retention.log_col_range'), colKey: 'time_range', width: 195 },
        { title: this.$t('page.data_retention.log_col_cnt'), colKey: 'cnt', width: 100 },
        { title: this.$t('page.data_retention.log_col_tiers'), colKey: 'tiers', width: 220 },
        { title: this.$t('page.data_retention.log_col_expire_status'), colKey: 'expire_status', width: 195 },
        { title: this.$t('common.op'), colKey: 'op', width: 90 },
      ],
      // ---- 统计库 Tab 状态 ----
      editFormVisible: false,
      formEditData: { ...INITIAL_EDIT_DATA },
      cleanEnabledBool: true,
      rules: {
        retain_days: [{ required: true, type: 'error', message: this.$t('common.placeholder') + this.$t('page.data_retention.retain_days') }],
        retain_rows: [{ required: true, type: 'error', message: this.$t('common.placeholder') + this.$t('page.data_retention.retain_rows') }],
      },
      prefix,
      dataLoading: false,
      data: [],
      statsStatus: null as any,
      pollTimer: null as any,
      wasMaintRunning: false,
      searchformData: {},
      verticalAlign: 'top',
      hover: true,
      columns: [
        {
          title: this.$t('page.data_retention.table_name'),
          colKey: 'table_name',
          width: 180,
          ellipsis: true,
        },
        {
          title: this.$t('page.data_retention.db_type'),
          colKey: 'db_type',
          width: 85,
        },
        {
          title: this.$t('page.data_retention.retain_days'),
          colKey: 'retain_days',
          width: 100,
        },
        {
          title: this.$t('page.data_retention.retain_rows'),
          colKey: 'retain_rows',
          width: 110,
        },
        {
          title: this.$t('page.data_retention.day_field'),
          colKey: 'day_field',
          width: 120,
          ellipsis: true,
        },
        {
          title: this.$t('page.data_retention.clean_enabled'),
          colKey: 'clean_enabled',
          width: 95,
        },
        {
          title: this.$t('page.data_retention.last_clean_time'),
          colKey: 'last_clean_time',
          width: 175,
          ellipsis: true,
        },
        {
          title: this.$t('page.data_retention.last_clean_rows'),
          colKey: 'last_clean_rows',
          width: 115,
        },
        {
          title: this.$t('page.data_retention.remarks'),
          colKey: 'remarks',
          ellipsis: true,
        },
        {
          align: 'left',
          fixed: 'right',
          width: 165,
          colKey: 'op',
          title: this.$t('common.op'),
        },
      ],
    };
  },
  computed: {
    offsetTop() {
      return this.$store.state.setting.isUseTabsRouter ? 48 : 0;
    },
    logTabLabel(): string {
      const base = this.$t('page.data_retention.tab_log') as string;
      const cnt = this.expiredShardSummary.shards;
      return cnt > 0 ? `${base} (${cnt})` : base;
    },
    enrichedLogShards(): any[] {
      const live: any[] = [];
      const archives: any[] = [];
      for (const row of this.logShards || []) {
        const tiers: string[] = Array.isArray(row.tiers) ? row.tiers : [];
        const expiredTierMap: Record<string, boolean> = {};
        for (const t of tiers) {
          expiredTierMap[t] = !row.is_current && this.isTierExpired(row, t);
        }
        const enriched = {
          ...row,
          _title: this.formatShardTitle(row),
          _state: row.is_current ? { expired: false, theme: 'default', label: '', sub: '' } : this.evalShardState(row),
          _expiredTierMap: expiredTierMap,
        };
        if (row.is_current) {
          live.push(enriched);
        } else {
          archives.push(enriched);
        }
      }
      return live.concat(archives);
    },
    logShardPagination(): any {
      return {
        current: this.logShardPage.current,
        pageSize: this.logShardPage.pageSize,
        total: this.enrichedLogShards.length,
        pageSizeOptions: [10, 20, 50, 100],
        showJumper: true,
      };
    },
    pagedLogShards(): any[] {
      const total = this.enrichedLogShards.length;
      const maxPage = Math.max(1, Math.ceil(total / this.logShardPage.pageSize));
      const cur = Math.min(this.logShardPage.current, maxPage);
      const start = (cur - 1) * this.logShardPage.pageSize;
      return this.enrichedLogShards.slice(start, start + this.logShardPage.pageSize);
    },
    archiveShards(): any[] {
      return (this.logShards || []).filter((s: any) => !s.is_current);
    },
    logPolicyWarnings(): string[] {
      const warns: string[] = [];
      const evDays = Number(this.logPolicyForm.delete_history_log_day) || 0;
      const acDays = Number(this.logPolicyForm.access_log_retention_days) || 0;
      if (acDays > 0 && evDays > 0 && acDays > evDays) {
        warns.push(
          this.$t('page.data_retention.log_warn_access_gt_event', {
            access: acDays,
            event: evDays,
          }) as string,
        );
      }
      if (this.logStatus && this.logStatus.is_file_based && evDays > 0 && acDays > 0 && evDays !== acDays) {
        warns.push(
          this.$t('page.data_retention.log_warn_sqlite_diff', {
            days: Math.max(evDays, acDays),
          }) as string,
        );
      }
      return warns;
    },
    expiredShardSummary(): { shards: number } {
      let shards = 0;
      for (const s of this.archiveShards) {
        const st = this.evalShardState(s);
        if (st.expired) shards++;
      }
      return { shards };
    },
  },
  watch: {
    '$route.query.tab'(val: string) {
      if (val === 'log' || val === 'stats') {
        this.activeTab = val;
      }
    },
  },
  mounted() {
    const qTab = this.$route && this.$route.query ? String(this.$route.query.tab || '') : '';
    if (qTab === 'stats' || qTab === 'log') {
      this.activeTab = qTab;
    }
    if (this.activeTab === 'stats') {
      this.getList();
      this.loadStatsStatus();
    } else {
      this.refreshLogTab();
      this.loadLogRetentionConfig();
    }
  },
  beforeDestroy() {
    this.stopPolling();
    this.stopLogPolling();
  },
  methods: {
    isZeroTime(val: any): boolean {
      if (!val) return true;
      const s = String(val).trim();
      return s === '' || s.startsWith('0001-01-01') || s.startsWith('0000-00-00');
    },
    formatTimeText(val: any): string {
      if (this.isZeroTime(val)) return '—';
      return String(val).replace('T', ' ').slice(0, 19);
    },
    formatSizeMB(mb: number) {
      if (!mb || mb <= 0) return '0 MB';
      if (mb >= 1024) return `${(mb / 1024).toFixed(2)} GB`;
      return `${Number(mb).toFixed(2)} MB`;
    },
    handleTabChange(val: string) {
      if (val === 'log') {
        this.refreshLogTab();
        if (!this.logPolicyItems.delete_history_log_day) {
          this.loadLogRetentionConfig();
        }
      } else {
        this.getList();
        this.loadStatsStatus();
      }
    },
    // ================= 日志库 Tab 逻辑 =================
    onLogShardPageChange(pageInfo: { current: number; pageSize: number }) {
      this.logShardPage.current = pageInfo.current;
      this.logShardPage.pageSize = pageInfo.pageSize;
    },
    refreshLogTab() {
      this.loadLogStatus();
      this.loadLogShards();
    },
    loadLogStatus() {
      wafDataRetentionLogStatusApi()
        .then((res) => {
          if (res && res.code === 0 && res.data) {
            const running = Boolean(res.data.maint_running);
            this.logStatus = res.data;
            if (running) {
              this.wasLogMaintRunning = true;
              this.startLogPolling();
            } else {
              this.stopLogPolling();
              if (this.wasLogMaintRunning) {
                this.wasLogMaintRunning = false;
                this.logSavedExpiredHint = '';
                this.loadLogShards();
                if (res.data.last_op_error) {
                  this.$message.warning(res.data.last_op_error);
                } else if (res.data.last_skipped_reason) {
                  this.$message.warning(res.data.last_skipped_reason);
                } else {
                  this.$message.success(
                    this.$t('page.data_retention.last_maint_done', {
                      op: res.data.last_op,
                      time: res.data.last_op_time,
                    }) as string,
                  );
                }
              }
            }
          }
        })
        .catch(() => {});
    },
    startLogPolling() {
      if (this.logPollTimer) return;
      this.logPollTimer = setInterval(() => {
        this.loadLogStatus();
      }, 2000);
    },
    stopLogPolling() {
      if (this.logPollTimer) {
        clearInterval(this.logPollTimer);
        this.logPollTimer = null;
      }
    },
    loadLogShards() {
      this.logShardsLoading = true;
      allsharedblist('')
        .then((res) => {
          if (res && res.code === 0) {
            this.logShards = res.data || [];
          }
        })
        .catch(() => {})
        .finally(() => {
          this.logShardsLoading = false;
        });
    },
    loadLogRetentionConfig() {
      const keys = ['delete_history_log_day', 'access_log_retention_days'];
      keys.forEach((key) => {
        get_detail_by_item_api({ item: key })
          .then((res) => {
            if (res && res.code === 0 && res.data) {
              this.$set(this.logPolicyItems, key, res.data);
              const num = parseInt(String(res.data.value || '0'), 10);
              if (num > 0) {
                this.$set(this.logPolicyForm, key, num);
              }
            }
          })
          .catch(() => {});
      });
    },
    saveLogRetentionPolicy() {
      const keys = ['delete_history_log_day', 'access_log_retention_days'];
      this.logPolicySaving = true;
      const promises = keys.map((key) => {
        const item = this.logPolicyItems[key];
        if (!item) return Promise.resolve();
        return edit_system_config_api({
          id: item.id,
          category: item.category,
          item: item.item,
          value: String(this.logPolicyForm[key]),
          type: item.type,
          title: item.title,
          options: item.options || '',
        });
      });
      Promise.all(promises)
        .then(() => {
          this.$message.success(this.$t('common.save_success') as string || '保存成功');
          this.loadLogStatus();
          const expCnt = this.expiredShardSummary.shards;
          if (expCnt > 0) {
            this.logSavedExpiredHint = this.$t('page.data_retention.log_saved_expired_banner', {
              event: this.logPolicyForm.delete_history_log_day,
              access: this.logPolicyForm.access_log_retention_days,
              count: expCnt,
            }) as string;
          } else {
            this.logSavedExpiredHint = '';
          }
        })
        .catch(() => {
          this.$message.error('保存失败');
        })
        .finally(() => {
          this.logPolicySaving = false;
        });
    },
    formatShardTitle(row: any): string {
      if (row.is_current) {
        return this.$t('page.data_retention.log_status_live') as string;
      }
      const pk = String(row.period_key || '');
      const name = String(row.file_name || '').replace(/\.db$/i, '');
      if (pk.length === 6) {
        const ym = `${pk.slice(0, 4)}-${pk.slice(4, 6)}`;
        const m = name.match(new RegExp(`_${pk}_(\\d+)$`));
        const seq = m ? parseInt(m[1], 10) : 1;
        return `${ym} (#${seq})`;
      }
      return name;
    },
    tierLabel(t: string): string {
      const m: Record<string, string> = {
        access_log: this.$t('page.data_retention.log_tier_access') as string,
        security_event: this.$t('page.data_retention.log_tier_event') as string,
        event_payload: this.$t('page.data_retention.log_tier_payload') as string,
        web_logs: this.$t('page.data_retention.log_tier_legacy') as string,
      };
      return m[t] || t;
    },
    parseShardEnd(row: any): Date | null {
      if (row.end_time && !this.isZeroTime(row.end_time)) {
        const d = new Date(String(row.end_time).replace(' ', 'T'));
        if (!isNaN(d.getTime())) return d;
      }
      const pk = String(row.period_key || '');
      if (/^\d{6}$/.test(pk)) {
        const y = parseInt(pk.slice(0, 4), 10);
        const m = parseInt(pk.slice(4, 6), 10);
        return new Date(y, m, 1, 0, 0, 0);
      }
      return null;
    },
    isTierExpired(row: any, tier: string): boolean {
      const end = this.parseShardEnd(row);
      if (!end) return false;
      const evDays = Number(this.logPolicyForm.delete_history_log_day) || 0;
      const acDays = Number(this.logPolicyForm.access_log_retention_days) || evDays;
      const days = tier === 'access_log' ? acDays : evDays;
      if (days <= 0) return false;
      const cutoff = new Date();
      cutoff.setDate(cutoff.getDate() - days);
      return end.getTime() < cutoff.getTime();
    },
    evalShardState(row: any): { expired: boolean; theme: string; label: string; sub: string } {
      const end = this.parseShardEnd(row);
      if (!end) {
        return { expired: false, theme: 'default', label: this.$t('page.data_retention.log_status_unknown') as string, sub: '' };
      }
      const evDays = Number(this.logPolicyForm.delete_history_log_day) || 0;
      const acDays = Number(this.logPolicyForm.access_log_retention_days) || evDays;
      const isFile = Boolean(this.logStatus && this.logStatus.is_file_based);
      const now = new Date();

      if (isFile) {
        const effDays = Math.max(evDays, 1);
        const expireAt = new Date(end.getTime() + effDays * 86400000);
        if (expireAt.getTime() <= now.getTime()) {
          return {
            expired: true,
            theme: 'danger',
            label: this.$t('page.data_retention.log_status_expired_all') as string,
            sub: this.$t('page.data_retention.log_status_expired_all_sub') as string,
          };
        }
        const leftDays = Math.max(1, Math.ceil((expireAt.getTime() - now.getTime()) / 86400000));
        return {
          expired: false,
          theme: 'success',
          label: this.$t('page.data_retention.log_status_active') as string,
          sub: this.$t('page.data_retention.log_status_active_sub', {
            date: expireAt.toISOString().slice(0, 10),
            days: leftDays,
          }) as string,
        };
      }

      const tiers: string[] = Array.isArray(row.tiers) && row.tiers.length > 0
        ? row.tiers
        : ['access_log', 'security_event', 'event_payload'];
      const expiredTiers = tiers.filter((t) => this.isTierExpired(row, t));
      if (expiredTiers.length === tiers.length && tiers.length > 0) {
        return {
          expired: true,
          theme: 'danger',
          label: this.$t('page.data_retention.log_status_expired_all') as string,
          sub: this.$t('page.data_retention.log_status_expired_all_sub') as string,
        };
      }
      if (expiredTiers.length > 0) {
        return {
          expired: true,
          theme: 'warning',
          label: this.$t('page.data_retention.log_status_expired_part') as string,
          sub: this.$t('page.data_retention.log_status_expired_part_sub', {
            tiers: expiredTiers.map((t) => this.tierLabel(t)).join(' / '),
          }) as string,
        };
      }
      const minDays = Math.max(1, Math.min(evDays || acDays, acDays || evDays));
      const expireAt = new Date(end.getTime() + minDays * 86400000);
      const leftDays = Math.max(1, Math.ceil((expireAt.getTime() - now.getTime()) / 86400000));
      return {
        expired: false,
        theme: 'success',
        label: this.$t('page.data_retention.log_status_active') as string,
        sub: this.$t('page.data_retention.log_status_active_sub', {
          date: expireAt.toISOString().slice(0, 10),
          days: leftDays,
        }) as string,
      };
    },
    handleRunLogCleanup() {
      const dialog = this.$dialog.confirm({
        header: this.$t('page.data_retention.log_confirm_cleanup_title') as string,
        body: this.$t('page.data_retention.log_confirm_cleanup_desc') as string,
        theme: 'warning',
        onConfirm: () => {
          dialog.hide();
          wafDataRetentionLogRunCleanupApi().then((res) => {
            if (res && res.code === 0) {
              this.$message.success(res.msg);
              this.wasLogMaintRunning = true;
              this.loadLogStatus();
              this.startLogPolling();
            } else {
              this.$message.warning((res && res.msg) || '操作失败');
            }
          });
        },
      });
    },
    handleVacuumLog() {
      const dialog = this.$dialog.confirm({
        header: this.$t('page.data_retention.confirm_vacuum_title') as string,
        body: this.$t('page.data_retention.log_confirm_vacuum_desc') as string,
        theme: 'warning',
        onConfirm: () => {
          dialog.hide();
          wafDataRetentionLogVacuumApi().then((res) => {
            if (res && res.code === 0) {
              this.$message.success(res.msg);
              this.wasLogMaintRunning = true;
              this.loadLogStatus();
              this.startLogPolling();
            } else {
              this.$message.warning((res && res.msg) || '操作失败');
            }
          });
        },
      });
    },
    confirmDeleteLogShard(row: any) {
      const dialog = this.$dialog.confirm({
        header: this.$t('page.visit_log.shard_del_title') as string,
        body: this.$t('page.visit_log.shard_del_body', {
          name: this.formatShardTitle(row),
          raw: row.file_name,
        }) as string,
        theme: 'warning',
        confirmBtn: { content: this.$t('common.delete') as string, theme: 'danger' },
        onConfirm: () => {
          delsharedb({ file_name: row.file_name })
            .then((res) => {
              if (res && res.code === 0) {
                dialog.destroy();
                this.$message.success(res.msg || (this.$t('page.visit_log.shard_del_done') as string));
                this.refreshLogTab();
              } else {
                dialog.hide();
                this.$message.error((res && res.msg) || (this.$t('page.visit_log.shard_del_fail') as string));
              }
            })
            .catch(() => {
              dialog.hide();
              this.$message.error(this.$t('page.visit_log.shard_del_fail') as string);
            });
        },
      });
    },
    // ================= 统计库 Tab 逻辑 =================
    loadStatsStatus() {
      wafDataRetentionStatsStatusApi()
        .then((res) => {
          if (res && res.code === 0 && res.data) {
            const running = Boolean(res.data.maint_running);
            this.statsStatus = res.data;
            if (running) {
              this.wasMaintRunning = true;
              this.startPolling();
            } else {
              this.stopPolling();
              if (this.wasMaintRunning) {
                this.wasMaintRunning = false;
                this.getList();
                if (res.data.last_op_error) {
                  this.$message.warning(res.data.last_op_error);
                } else {
                  this.$message.success(
                    this.$t('page.data_retention.last_maint_done', {
                      op: res.data.last_op,
                      time: res.data.last_op_time,
                    }) as string,
                  );
                }
              }
            }
          }
        })
        .catch(() => {});
    },
    startPolling() {
      if (this.pollTimer) return;
      this.pollTimer = setInterval(() => {
        this.loadStatsStatus();
      }, 2000);
    },
    stopPolling() {
      if (this.pollTimer) {
        clearInterval(this.pollTimer);
        this.pollTimer = null;
      }
    },
    handleRunAllCleanup() {
      const dialog = this.$dialog.confirm({
        header: this.$t('page.data_retention.confirm_run_cleanup_title') as string,
        body: this.$t('page.data_retention.confirm_run_cleanup_desc') as string,
        theme: 'warning',
        onConfirm: () => {
          dialog.hide();
          wafDataRetentionRunCleanupApi({ table_name: '' }).then((res) => {
            if (res && res.code === 0) {
              this.$message.success(res.msg);
              this.wasMaintRunning = true;
              this.loadStatsStatus();
              this.startPolling();
            } else {
              this.$message.warning((res && res.msg) || '操作失败');
            }
          });
        },
      });
    },
    handleCleanTableNow(row: any) {
      if (this.statsStatus && this.statsStatus.maint_running) {
        this.$message.warning(this.$t('page.data_retention.running_cleanup') as string);
        return;
      }
      const dialog = this.$dialog.confirm({
        header: this.$t('page.data_retention.confirm_clean_table_title') as string,
        body: this.$t('page.data_retention.confirm_clean_table_desc', {
          table: row.table_name,
          days: row.retain_days,
          rows: row.retain_rows,
        }) as string,
        theme: 'warning',
        onConfirm: () => {
          dialog.hide();
          wafDataRetentionRunCleanupApi({ table_name: row.table_name }).then((res) => {
            if (res && res.code === 0) {
              this.$message.success(res.msg);
              this.wasMaintRunning = true;
              this.loadStatsStatus();
              this.startPolling();
            } else {
              this.$message.warning((res && res.msg) || '操作失败');
            }
          });
        },
      });
    },
    handleVacuumStats() {
      const isPG = this.statsStatus && this.statsStatus.db_engine === 'postgres';
      const dialog = this.$dialog.confirm({
        header: this.$t('page.data_retention.confirm_vacuum_title') as string,
        body: (isPG
          ? this.$t('page.data_retention.confirm_vacuum_pg_desc')
          : this.$t('page.data_retention.confirm_vacuum_desc')) as string,
        theme: 'warning',
        onConfirm: () => {
          dialog.hide();
          wafDataRetentionVacuumApi().then((res) => {
            if (res && res.code === 0) {
              this.$message.success(res.msg);
              this.wasMaintRunning = true;
              this.loadStatsStatus();
              this.startPolling();
            } else {
              this.$message.warning((res && res.msg) || '操作失败');
            }
          });
        },
      });
    },
    getList() {
      this.dataLoading = true;
      wafDataRetentionListApi({ pageSize: 20, pageIndex: 1 })
        .then((res) => {
          const resdata = res;
          if (resdata.code === 0) {
            this.data = resdata.data.list ?? [];
          }
        })
        .catch((e: Error) => {
          console.log(e);
        })
        .finally(() => {
          this.dataLoading = false;
        });
    },
    getContainer() {
      return document.querySelector('.tdesign-starter-layout');
    },
    handleClickEdit(e) {
      const { id } = e.row;
      this.editFormVisible = true;
      this.getDetail(id);
    },
    getDetail(id) {
      wafDataRetentionDetailApi({ id })
        .then((res) => {
          const resdata = res;
          if (resdata.code === 0) {
            this.formEditData = { ...resdata.data };
            this.cleanEnabledBool = this.formEditData.clean_enabled === 1;
          }
        })
        .catch((e: Error) => {
          console.log(e);
        });
    },
    onCleanEnabledChange(val: boolean) {
      this.formEditData.clean_enabled = val ? 1 : 0;
    },
    onSubmitEdit({ firstError }) {
      const that = this;
      if (!firstError) {
        wafDataRetentionEditApi({ ...that.formEditData })
          .then((res) => {
            const resdata = res;
            if (resdata.code === 0) {
              that.$message.success(resdata.msg);
              that.editFormVisible = false;
              that.getList();
            } else {
              that.$message.warning(resdata.msg);
            }
          })
          .catch((e: Error) => {
            console.log(e);
          });
      } else {
        that.$message.warning(firstError);
      }
    },
    onClickCloseEditBtn() {
      this.editFormVisible = false;
      this.formEditData = { ...INITIAL_EDIT_DATA };
    },
  },
});
</script>

<style lang="less" scoped>
@import '@/style/variables';

.left-operation-container {
  padding: 0 0 6px 0;
  margin-bottom: 16px;
}

.t-button + .t-button {
  margin-left: @spacer;
}

.stats-status-bar {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  padding: 10px 12px;
  margin-bottom: 12px;
  border-radius: 6px;
  background: var(--td-bg-color-secondarycontainer);
  border: 1px solid var(--td-component-border);
}

.stats-status-metrics {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px;
}

.stats-status-actions {
  display: flex;
  align-items: center;
  gap: 8px;
}

.stats-last-info {
  font-size: 12px;
  color: var(--td-text-color-secondary);
}

.stats-last-warn {
  font-size: 12px;
  color: var(--td-warning-color);
}

.stats-last-err {
  font-size: 12px;
  color: var(--td-error-color);
}

.log-policy-box {
  padding: 12px 14px;
  margin-bottom: 14px;
  border-radius: 6px;
  background: var(--td-bg-color-secondarycontainer);
  border: 1px solid var(--td-component-border);
}

.log-policy-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 8px;
  margin-bottom: 12px;
}

.log-policy-title {
  font-size: 13px;
  font-weight: 600;
  color: var(--td-text-color-primary);
}

.log-policy-sub {
  font-size: 12px;
  color: var(--td-text-color-secondary);
  margin-left: 10px;
}

.policy-field {
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.policy-field-label {
  font-size: 13px;
  font-weight: 500;
  display: flex;
  align-items: center;
  gap: 6px;
}

.policy-field-help {
  font-size: 12px;
  color: var(--td-text-color-secondary);
  line-height: 1.5;
}

.shard-table-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 8px;
  margin-bottom: 8px;
}

.shard-sub-code {
  font-size: 12px;
  color: var(--td-text-color-secondary);
  font-family: Consolas, Menlo, monospace;
}

.muted-text {
  color: var(--td-text-color-placeholder);
  font-size: 12px;
}
</style>
