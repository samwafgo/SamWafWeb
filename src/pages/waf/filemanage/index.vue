<template>
  <div>
    <t-card class="list-card-container">
      <t-row justify="space-between" align="middle">
        <div class="left-operation-container">
          <t-button
            theme="danger"
            variant="outline"
            :disabled="selectedRowKeys.length === 0"
            @click="handleClickBatchDelete"
          >
            {{ $t('page.filemanage.button_batch_delete') }}<span v-if="selectedRowKeys.length > 0"> ({{ selectedRowKeys.length }})</span>
          </t-button>
          <t-button
            theme="default"
            variant="outline"
            :style="{ marginLeft: '8px' }"
            :disabled="selectableFilteredFiles.length === 0"
            @click="handleSelectAllDeletable"
          >
            {{ $t('page.filemanage.button_select_all_deletable') }}
          </t-button>
          <t-button
            v-if="selectedRowKeys.length > 0"
            theme="default"
            variant="text"
            :style="{ marginLeft: '4px' }"
            @click="handleClearSelection"
          >
            {{ $t('page.filemanage.button_clear_selection') }}
          </t-button>
          <span v-if="selectedRowKeys.length > 0" class="selected-summary">
            {{ $t('page.filemanage.selected_summary', { count: selectedFiles.length, size: selectedTotalSizeText }) }}
          </span>
        </div>
        <div class="right-operation-container">
          <t-form ref="form" :data="searchformData" :label-width="300" layout="inline" colon :style="{ marginBottom: '8px' }">
         
            <t-form-item>
              <t-button @click="getList('refresh')" theme="primary"> {{ $t('common.refresh') }} </t-button>
              <t-button theme="default" :style="{ marginLeft: '8px' }" @click="handleReset">
                {{ $t('common.reset') }}
              </t-button>
            </t-form-item>
          </t-form>
        </div>
      </t-row>
      
      <help-block :summary="$t('page.filemanage.alert_message')" doc="guide/FileManage" />
      
      <div class="table-container">
        <t-table 
          :columns="columns" 
          :data="pagedData" 
          :rowKey="rowKey" 
          :verticalAlign="verticalAlign" 
          :hover="hover"
          :selected-row-keys="selectedRowKeys"
          :reserve-selected-row-on-paginate="true"
          :loading="dataLoading"
          @select-change="handleSelectChange"
          @page-change="rehandlePageChange"
          @sort-change="handleSortChange"
          @filter-change="handleFilterChange"
          :filter-value="filterValue"
          :sort="sortInfo" 
          :pagination="tablePagination">

          <template #name="{ row }">
            <t-icon v-if="row.is_dir" name="folder" style="margin-right: 8px;"></t-icon>
            <t-icon v-else name="file" style="margin-right: 8px;"></t-icon>
            <span>{{ row.name }}</span>
          </template>

          <template #size="{ row }">
            <span v-if="!row.is_dir">{{ row.size }}</span>
            <span v-else>-</span>
          </template>

          <template #can_delete="{ row }">
            <t-tag v-if="row.can_delete" theme="success">{{ $t('page.filemanage.can_delete') }}</t-tag>
            <t-tag v-else theme="danger">{{ $t('page.filemanage.cannot_delete') }}</t-tag>
          </template>

          <template #op="slotProps">
            <a v-if="slotProps.row.can_delete" class="t-button-link" @click="handleClickDelete(slotProps)">{{ $t('common.delete') }}</a>
            <span v-else class="t-button-link disabled">{{ $t('common.delete') }}</span>
          </template>
        </t-table>
      </div>
    </t-card>

    <t-dialog :header="$t('common.confirm_delete')" :body="confirmBody" :visible.sync="confirmVisible" @confirm="onConfirmDelete"
              :onCancel="onCancel">
    </t-dialog>

    <t-dialog
      :header="$t('page.filemanage.batch_delete_confirm_header')"
      :visible.sync="batchConfirmVisible"
      :confirm-btn="{ content: $t('common.confirm'), theme: 'danger', loading: batchDeleting }"
      :cancel-btn="{ content: $t('common.cancel'), disabled: batchDeleting }"
      :close-on-overlay-click="!batchDeleting"
      :close-btn="!batchDeleting"
      width="560px"
      @confirm="onConfirmBatchDelete"
      @cancel="onCancelBatchDelete"
    >
      <div class="batch-confirm-body">
        <p class="batch-confirm-summary">
          {{ $t('page.filemanage.batch_delete_confirm_summary', { count: selectedFiles.length, size: selectedTotalSizeText }) }}
        </p>
        <t-alert
          v-if="hasMainLogSelected"
          theme="warning"
          :message="$t('page.filemanage.batch_delete_main_log_warning')"
          style="margin-bottom: 12px;"
        />
        <div class="batch-file-list">
          <div v-for="item in selectedFiles" :key="item.id" class="batch-file-item">
            <span class="batch-file-path" :title="item.path">{{ item.path }}</span>
            <span class="batch-file-size">{{ item.size }}</span>
          </div>
        </div>
      </div>
    </t-dialog>
  </div>
</template>

<script lang="ts">
import Vue from 'vue';
import {
  SearchIcon
} from 'tdesign-icons-vue';
import {
  prefix
} from '@/config/global';
import {
  fileManageListApi, fileManageDelApi, fileManageBatchDelApi
} from '@/apis/filemanage';

export default Vue.extend({
  name: 'FileManageList',
  components: {
    SearchIcon,
  },
  data() {
    return {
      confirmVisible: false,
      batchConfirmVisible: false,
      batchDeleting: false,
      dataLoading: false,
      data: [], // 原始列表数据
      originalData: [], // 备份原始数据用于搜索和排序
      selectedRowKeys: [],
      searchformData: {
        name: '',
      },
      // 排序状态 - 默认按文件大小倒序
      sortInfo: {
        sortBy: 'size_bytes',
        descending: true
      },
      // 过滤状态
      filterValue: {},
      columns: [
        {
          colKey: 'row-select',
          type: 'multiple',
          width: 50,
          fixed: 'left',
          checkProps: ({ row }) => ({
            disabled: !row.can_delete
          })
        },
        {
          align: 'left',
          width: 100,
          colKey: 'op',
          title: this.$t('common.op'),
        },
        {
          title: this.$t('page.filemanage.label_name'),
          align: 'left',
          width: 300,
          ellipsis: true,
          colKey: 'name',
          sorter: true,
          filter: {
            type: 'input',
            resetValue: '',
            props: {
              placeholder: this.$t('page.filemanage.filter_name_placeholder')
            }
          }
        },
        {
          title: this.$t('page.filemanage.label_path'),
          align: 'left',
          width: 400,
          ellipsis: true,
          colKey: 'path',
          sorter: true,
          filter: {
            type: 'input',
            resetValue: '',
            props: {
              placeholder: this.$t('page.filemanage.filter_path_placeholder')
            }
          }
        },
        {
          title: this.$t('page.filemanage.label_size'),
          width: 120,
          ellipsis: true,
          colKey: 'size',
          sorter: true,
        },
        {
          title: this.$t('page.filemanage.label_size_bytes'),
          width: 150,
          ellipsis: true,
          colKey: 'size_bytes',
          sorter: true,
        },
        {
          title: this.$t('page.filemanage.label_description'),
          align: 'left',
          width: 300,
          ellipsis: true,
          colKey: 'description',
          sorter: true,
          filter: {
            type: 'input',
            resetValue: '',
            props: {
              placeholder: this.$t('page.filemanage.filter_description_placeholder')
            }
          }
        },
        {
          title: this.$t('page.filemanage.label_can_delete'),
          width: 120,
          ellipsis: true,
          colKey: 'can_delete',
          filter: {
            type: 'single',
            list: [
              { label: this.$t('page.filemanage.can_delete'), value: true },
              { label: this.$t('page.filemanage.cannot_delete'), value: false }
            ],
            resetValue: ''
          }
        },
        {
          title: this.$t('page.filemanage.label_mod_time'),
          width: 180,
          ellipsis: true,
          colKey: 'mod_time',
          sorter: true,
        },
       
      ],
      rowKey: 'id',
      verticalAlign: 'top',
      hover: true,
      pagination: {
        total: 0,
        current: 1,
        pageSize: 20
      },
      deleteId: '', // 改为存储ID字符串而不是索引
    };
  },
  computed: {
    confirmBody() {
      if (this.deleteId) {
        // 根据ID查找对应的文件信息
        const fileItem = this.originalData.find(item => item.id === this.deleteId);
        if (fileItem) {
          return '【'+fileItem.path +'】';
        }
      }
      return '';
    },
    // 计算过滤和排序后的全量数据（纯计算，无副作用）
    filteredAndSortedAll() {
      let result = [...this.originalData];

      // 应用表头过滤
      const activeFilters = this.filterValue || {};
      Object.keys(activeFilters).forEach(key => {
        const filterVal = activeFilters[key];
        if (filterVal !== undefined && filterVal !== '' && filterVal !== null) {
          if (key === 'can_delete') {
            result = result.filter(item => item[key] === filterVal);
          } else if (typeof filterVal === 'string') {
            const filterTerm = filterVal.toLowerCase();
            result = result.filter(item =>
              item[key] && item[key].toString().toLowerCase().includes(filterTerm)
            );
          }
        }
      });

      // 应用排序
      if (this.sortInfo && this.sortInfo.sortBy) {
        const sortBy = this.sortInfo.sortBy;
        const descending = Boolean(this.sortInfo.descending);
        result.sort((a, b) => {
          // 文件大小与字节大小统一按数值排序
          if (sortBy === 'size_bytes' || sortBy === 'size') {
            const aNum = parseInt(a.size_bytes, 10) || 0;
            const bNum = parseInt(b.size_bytes, 10) || 0;
            return descending ? bNum - aNum : aNum - bNum;
          }

          const aVal = a[sortBy];
          const bVal = b[sortBy];

          // 处理日期类型排序
          if (sortBy === 'mod_time') {
            const aDate = new Date(aVal).getTime() || 0;
            const bDate = new Date(bVal).getTime() || 0;
            return descending ? bDate - aDate : aDate - bDate;
          }

          // 处理字符串类型排序
          if (typeof aVal === 'string' && typeof bVal === 'string') {
            const comparison = aVal.localeCompare(bVal);
            return descending ? -comparison : comparison;
          }

          // 处理其他类型
          if (aVal < bVal) return descending ? 1 : -1;
          if (aVal > bVal) return descending ? -1 : 1;
          return 0;
        });
      }

      return result;
    },
    // 派生分页配置：总数随过滤结果同步，当前页自动钳位避免越界空白
    tablePagination() {
      const total = this.filteredAndSortedAll.length;
      const pageSize = this.pagination.pageSize || 20;
      const maxPage = Math.max(1, Math.ceil(total / pageSize));
      const current = Math.min(Math.max(1, this.pagination.current || 1), maxPage);
      return {
        ...this.pagination,
        pageSize,
        current,
        total,
      };
    },
    // 当前页展示数据
    pagedData() {
      const start = (this.tablePagination.current - 1) * this.tablePagination.pageSize;
      const end = start + this.tablePagination.pageSize;
      return this.filteredAndSortedAll.slice(start, end);
    },
    // 当前筛选结果中所有可删除的文件
    selectableFilteredFiles() {
      return this.filteredAndSortedAll.filter(item => item.can_delete);
    },
    // 当前已勾选的文件对象列表（仅保留可删除文件）
    selectedFiles() {
      if (!this.selectedRowKeys.length) {
        return [];
      }
      const selectedSet = new Set(this.selectedRowKeys);
      return this.originalData.filter(item => item.can_delete && selectedSet.has(item.id));
    },
    // 已选文件总字节数格式化展示
    selectedTotalSizeText() {
      const totalBytes = this.selectedFiles.reduce((sum, item) => sum + (parseInt(item.size_bytes, 10) || 0), 0);
      return this.formatFileSize(totalBytes);
    },
    // 已选文件中是否包含主日志数据库 local_log.db
    hasMainLogSelected() {
      return this.selectedFiles.some(item => item.name === 'local_log.db');
    }
  },
  watch: {
    'filteredAndSortedAll.length'(newTotal) {
      const pageSize = this.pagination.pageSize || 20;
      const maxPage = Math.max(1, Math.ceil(newTotal / pageSize));
      if (this.pagination.current > maxPage) {
        this.pagination.current = maxPage;
      }
    }
  },
  mounted() {
    this.getList('all');
  },
  methods: {
    async getList(type) {
      this.dataLoading = true;
      try {
        const params = {
          is_force:false 
        };
        
        // 如果是刷新操作，添加 is_force 参数
        if (type === 'refresh') {
          params.is_force = true;
        }
        
        const { data } = await fileManageListApi(params);
        console.log("getList", data);
        this.originalData = data.files || [];
        this.pagination.total = data.total;
        this.data = [...this.originalData];
        this.selectedRowKeys = [];
      } catch (e) {
        console.log(e);
      } finally {
        this.dataLoading = false;
      }
    },
    // 处理搜索
    handleSearch() {
      this.pagination.current = 1; // 重置到第一页
    },
    // 重置搜索
    handleReset() {
      this.searchformData.name = '';
      this.filterValue = {};
      this.sortInfo = {
        sortBy: 'size_bytes',
        descending: true
      };
      this.pagination.current = 1;
      this.selectedRowKeys = [];
    },
    // 处理排序变化
    handleSortChange(sortInfo) {
      this.sortInfo = {
        sortBy: sortInfo && sortInfo.sortBy ? sortInfo.sortBy : '',
        descending: Boolean(sortInfo && sortInfo.descending)
      };
      this.pagination.current = 1; // 重置到第一页
    },
    // 处理过滤变化（自动裁剪已隐藏在筛选结果外的勾选项，防止静默误删）
    handleFilterChange(filterValue) {
      this.filterValue = filterValue || {};
      this.pagination.current = 1; // 重置到第一页
      this.$nextTick(() => {
        const visibleDeletableIds = new Set(this.selectableFilteredFiles.map(item => item.id));
        this.selectedRowKeys = this.selectedRowKeys.filter(id => visibleDeletableIds.has(id));
      });
    },
    // 表格多选变化（防御性过滤，仅允许保留 can_delete=true 的文件 ID）
    handleSelectChange(value) {
      const deletableIds = new Set(
        this.originalData.filter(item => item.can_delete).map(item => item.id)
      );
      this.selectedRowKeys = (value || []).filter(id => deletableIds.has(id));
    },
    // 一键选中当前筛选结果中全部可删除文件（跨页）
    handleSelectAllDeletable() {
      this.selectedRowKeys = this.selectableFilteredFiles.map(item => item.id);
    },
    // 清空已选
    handleClearSelection() {
      this.selectedRowKeys = [];
    },
    // 打开批量删除确认弹窗
    handleClickBatchDelete() {
      if (!this.selectedFiles.length) {
        return;
      }
      this.batchConfirmVisible = true;
    },
    async onConfirmBatchDelete() {
      const ids = this.selectedFiles.map(item => item.id);
      if (!ids.length || this.batchDeleting) {
        return;
      }
      this.batchDeleting = true;
      try {
        const res = await fileManageBatchDelApi({ ids });
        const result = (res && res.data) || {};
        const deletedCount = result.deleted_count || 0;
        const failedCount = result.failed_count || 0;
        const failedItems = result.failed_items || [];
        if (failedCount > 0) {
          const details = failedItems
            .slice(0, 3)
            .map(item => `${item.path || item.name || item.id}(${item.reason})`)
            .join('；');
          this.$message.warning(
            this.$t('page.filemanage.batch_delete_partial', {
              deleted: deletedCount,
              failed: failedCount,
              details: failedItems.length > 3 ? `${details}...` : details
            })
          );
        } else {
          this.$message.success(
            this.$t('page.filemanage.batch_delete_success', { count: deletedCount || ids.length })
          );
        }
        this.batchConfirmVisible = false;
        this.selectedRowKeys = [];
        await this.getList('all');
      } catch (e) {
        console.log(e);
        this.$message.error(this.$t('page.filemanage.batch_delete_failed'));
      } finally {
        this.batchDeleting = false;
      }
    },
    onCancelBatchDelete() {
      if (this.batchDeleting) {
        return;
      }
      this.batchConfirmVisible = false;
    },
    formatFileSize(size) {
      const num = Number(size) || 0;
      const unit = 1024;
      if (num < unit) {
        return `${num} B`;
      }
      let div = unit;
      let exp = 0;
      for (let n = Math.floor(num / unit); n >= unit && exp < 5; n = Math.floor(n / unit)) {
        div *= unit;
        exp += 1;
      }
      return `${(num / div).toFixed(1)} ${'KMGTPE'[exp]}B`;
    },
    rehandlePageChange(curr) {
      if (curr.pageSize !== this.pagination.pageSize) {
        this.pagination.pageSize = curr.pageSize;
        this.pagination.current = 1;
      } else {
        this.pagination.current = curr.current;
      }
    },
    handleClickDelete({ row }) {
      // 直接存储ID字符串
      this.deleteId = row.id;
      this.confirmVisible = true;
      console.log("deleteId", this.deleteId, row);
    },
    onConfirmDelete() {
      if (this.deleteId) {
        console.log("id delete", this.deleteId);
        this.deleteFile(this.deleteId);
        this.confirmVisible = false;
      }
    },
    async deleteFile(id) {
      try {
        await fileManageDelApi({ id });
        this.$message.success(this.$t('page.filemanage.delete_success'));
        this.getList('all');
      } catch (e) {
        console.log(e);
        this.$message.error(this.$t('page.filemanage.delete_failed'));
      }
    },
    onCancel() {
      this.confirmVisible = false;
      this.deleteId = ''; // 清空ID
    },
  },
});
</script>

<style scoped>
.list-card-container {
  padding: 20px;
}

.table-container {
  margin-top: 20px;
}

.search-input {
  width: 200px;
}

.disabled {
  color: #ccc;
  cursor: not-allowed;
}

.left-operation-container {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  margin-bottom: 8px;
}

.selected-summary {
  margin-left: 12px;
  font-size: 13px;
  color: var(--td-text-color-secondary, #666);
}

.batch-confirm-summary {
  margin: 0 0 12px 0;
  line-height: 1.6;
}

.batch-file-list {
  max-height: 240px;
  overflow-y: auto;
  border: 1px solid var(--td-component-border, #e7e7e7);
  border-radius: 4px;
  padding: 6px 10px;
  background: var(--td-bg-color-secondarycontainer, #f9f9f9);
}

.batch-file-item {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 4px 0;
  font-size: 12px;
  border-bottom: 1px dashed var(--td-component-border, #eee);
}

.batch-file-item:last-child {
  border-bottom: none;
}

.batch-file-path {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  margin-right: 12px;
}

.batch-file-size {
  flex-shrink: 0;
  color: var(--td-text-color-secondary, #888);
}
</style>