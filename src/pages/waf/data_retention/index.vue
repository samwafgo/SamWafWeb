<template>
  <div>
    <t-card class="list-card-container">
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
          :headerAffixedTop="true"
          :headerAffixProps="{ offsetTop: offsetTop, container: getContainer }"
        >
          <template #clean_enabled="{ row }">
            <t-tag :theme="row.clean_enabled === 1 ? 'success' : 'default'" variant="light">
              {{ row.clean_enabled === 1 ? $t('page.data_retention.enabled') : $t('page.data_retention.disabled') }}
            </t-tag>
          </template>

          <template #op="slotProps">
            <a class="t-button-link" @click="handleClickEdit(slotProps)">{{ $t('common.edit') }}</a>
            <a
              class="t-button-link"
              style="margin-left: 8px"
              @click="handleCleanTableNow(slotProps.row)"
            >{{ $t('page.data_retention.btn_clean_table_now') }}</a>
          </template>
        </t-table>
      </div>
    </t-card>

    <!-- 编辑对话框 -->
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

          <!-- 只读信息 -->
          <t-form-item :label="$t('page.data_retention.last_clean_time')">
            <span style="color:var(--td-text-color-secondary)">
              {{ formEditData.last_clean_time || $t('page.data_retention.never_cleaned') }}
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
} from '@/apis/data_retention.ts';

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
          width: 90,
        },
        {
          title: this.$t('page.data_retention.retain_days'),
          colKey: 'retain_days',
          width: 110,
        },
        {
          title: this.$t('page.data_retention.retain_rows'),
          colKey: 'retain_rows',
          width: 120,
        },
        {
          title: this.$t('page.data_retention.day_field'),
          colKey: 'day_field',
          width: 130,
          ellipsis: true,
        },
        {
          title: this.$t('page.data_retention.clean_enabled'),
          colKey: 'clean_enabled',
          width: 100,
        },
        {
          title: this.$t('page.data_retention.last_clean_time'),
          colKey: 'last_clean_time',
          width: 180,
          ellipsis: true,
        },
        {
          title: this.$t('page.data_retention.last_clean_rows'),
          colKey: 'last_clean_rows',
          width: 120,
        },
        {
          title: this.$t('page.data_retention.remarks'),
          colKey: 'remarks',
          ellipsis: true,
        },
        {
          align: 'left',
          fixed: 'right',
          width: 140,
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
  },
  mounted() {
    this.getList();
    this.loadStatsStatus();
  },
  beforeDestroy() {
    this.stopPolling();
  },
  methods: {
    formatSizeMB(mb: number) {
      if (!mb || mb <= 0) return '0 MB';
      if (mb >= 1024) return `${(mb / 1024).toFixed(2)} GB`;
      return `${Number(mb).toFixed(2)} MB`;
    },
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

.stats-last-err {
  font-size: 12px;
  color: var(--td-error-color);
}
</style>
