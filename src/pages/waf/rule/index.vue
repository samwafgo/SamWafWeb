<template>
  <div>
    <t-card class="list-card-container">
      <!-- 操作区：左侧增删操作 + 右侧编排模式(配置入口) -->
      <div class="rule-toolbar-actions">
        <div class="left-operation-container">
          <t-button @click="handleAddRule"> {{ $t('page.rule.button_add_rule') }} </t-button>
          <t-button
            theme="danger"
            variant="outline"
            @click="handleBatchDelete"
            :disabled="selectedRowKeys.length === 0"
          >
            {{ $t('page.rule.button_batch_delete') }}
          </t-button>
          <t-button
            theme="danger"
            :disabled="data.length === 0"
            @click="handleClearAll"
          >
            {{ $t('page.rule.button_clear_all') }}
          </t-button>
          <t-button
            theme="success"
            variant="outline"
            :disabled="selectedRowKeys.length === 0"
            :loading="batchSafeBotLoading"
            @click="handleBatchEnableSafeBot"
          >
            {{ $t('page.rule.safe_bot.btn_batch_enable') }}
          </t-button>
        </div>
        <div class="right-operation-container" style="display: flex; gap: 8px; align-items: center;">
          <t-button theme="default" variant="outline" @click="goToBotPack">
            {{ $t('page.rule.safe_bot.btn_bot_pack') }} ↗
          </t-button>
          <t-button theme="primary" variant="outline" class="chain-mode-btn" @click="openChainMode">
            <template #icon><swap-icon /></template>
            {{ $t('page.rule.chain_mode.entry') }}
          </t-button>
        </div>
      </div>

      <!-- 筛选区：单独一行 -->
      <div class="rule-toolbar-search">
        <t-form ref="form" :data="searchformData" :label-width="70" layout="inline" colon>
          <t-form-item :label="$t('page.rule.label_website')" name="host_code">
            <t-select v-model="searchformData.host_code" clearable filterable :style="{ width: '150px' }">
              <t-option v-for="(item, index) in host_dic" :value="index" :label="item" :key="index">
                {{ item }}
              </t-option>
            </t-select>
          </t-form-item>
          <t-form-item :label="$t('page.rule.label_rule_name')" name="rule_name">
            <t-input v-model="searchformData.rule_name" class="search-input" clearable>
            </t-input>
          </t-form-item>
          <t-form-item :label="$t('page.rule.label_rule_code')" name="rule_code">
            <t-input v-model="searchformData.rule_code" class="search-input" clearable>
            </t-input>
          </t-form-item>
          <t-form-item>
            <t-button theme="primary" @click="getList('all')">
              {{ $t('common.search') }}
            </t-button>
          </t-form-item>
        </t-form>
      </div>

      <help-block :summary="$t('page.rule.alert_message')" doc="guide/Rule" />
      <t-alert
        v-if="unprotectedGeoCount > 0"
        theme="info"
        close
        style="margin-bottom: 12px;"
      >
        <template #message>
          <div style="display: flex; align-items: center; justify-content: space-between; flex-wrap: wrap; gap: 8px; width: 100%;">
            <span>
              {{ $t('page.rule.safe_bot.banner_msg_prefix') }}
              <strong>{{ unprotectedGeoCount }}</strong>
              {{ $t('page.rule.safe_bot.banner_msg_suffix') }}
              <t-link theme="primary" hover="color" style="margin-left: 8px;" @click="goToBotPack">
                {{ $t('page.rule.safe_bot.banner_link_bot_pack') }} ↗
              </t-link>
            </span>
            <t-button
              size="small"
              theme="primary"
              variant="outline"
              :loading="enableAllGeoLoading"
              @click="enableAllGeoVisible = true"
            >
              {{ $t('page.rule.safe_bot.banner_btn_enable_all') }}
            </t-button>
          </div>
        </template>
      </t-alert>
      <div class="table-container">
        <t-table
          :columns="columns"
             size="small"
          :data="data"
          :rowKey="rowKey"
          :verticalAlign="verticalAlign"
          :hover="hover"
          :pagination="pagination"
          :selected-row-keys="selectedRowKeys"
          :loading="dataLoading"
          @page-change="rehandlePageChange"
          @change="rehandleChange"
          @select-change="rehandleSelectChange"
          :headerAffixedTop="true"
          :headerAffixProps="{ offsetTop: offsetTop, container: getContainer }"
        ><template #host_code="{ row }">
            <span>{{ host_dic[row.host_code] }}</span>
          </template>
          <template #rule_name="{ row }">
            <div class="rule-name-cell">
              <div class="rule-name-main">
                <t-tag
                  :theme="ruleActionTagTheme(row)"
                  variant="light"
                  size="small"
                  class="rule-action-tag"
                >
                  {{ ruleActionTagLabel(row) }}
                </t-tag>
                <span class="rule-name-text" :title="row.rule_name">{{ row.rule_name }}</span>
                <t-tag v-if="row.is_geo_rule === 1" theme="primary" variant="light" size="small" class="rule-geo-tag">
                  {{ $t('page.rule.safe_bot.tag_geo_badge') }}
                </t-tag>
              </div>
              <div class="rule-name-sub">
                <t-tooltip :content="$t('page.rule.safe_bot.copy_code_tip') + ': ' + row.rule_code">
                  <span class="rule-code-chip" @click.stop="copyRuleCode(row.rule_code)">
                    {{ shortRuleCode(row.rule_code) }}
                  </span>
                </t-tooltip>
                <span class="rule-ver-chip">· v{{ row.rule_version || 1 }}</span>
              </div>
            </div>
          </template>
          <template #exempt_safe_bot="{ row }">
            <div v-if="isBlockActionRow(row)" style="display: inline-flex; align-items: center; gap: 6px;">
              <t-switch
                size="small"
                :value="row.exempt_safe_bot === 1"
                @change="toggleRowExemptSafeBot($event, row)"
              />
              <t-tag v-if="row.exempt_safe_bot === 1" theme="success" variant="light" size="small">
                {{ $t('page.rule.safe_bot.tag_on') }}
              </t-tag>
              <t-tag v-else theme="default" variant="light" size="small">
                {{ $t('page.rule.safe_bot.tag_off') }}
              </t-tag>
            </div>
            <span v-else style="color: #999;">{{ $t('page.rule.safe_bot.non_block_na') }}</span>
          </template>
          <template #rule_status="{ row }">
            <t-switch size="small" v-model="row.rule_status === 1" :label="[$t('page.rule.rule_on'), $t('page.rule.rule_off')]"
                      @change="changeRuleStatus($event, row)">
            </t-switch>
          </template>
          <template #update_time="{ row }">
            <t-tooltip :content="$t('common.create_time') + ': ' + (row.create_time || '-') + ' | ' + $t('common.update_time') + ': ' + (row.update_time || '-')">
              <span>{{ row.update_time || row.create_time }}</span>
            </t-tooltip>
          </template>

          <template #op="slotProps">
            <a class="t-button-link" @click="handleClickEdit(slotProps)">{{ $t('common.edit') }}</a>
            <a class="t-button-link" @click="handleClickDelete(slotProps)">{{ $t('common.delete') }}</a>
          </template>
        </t-table>
      </div>
    </t-card>



    <t-dialog
      :header="$t('common.confirm_delete')"
      :body="confirmBody"
      :visible.sync="confirmVisible"
      @confirm="onConfirmDelete"
      :onCancel="onCancel"
    >
    </t-dialog>
    <t-dialog 
      :header="$t('page.rule.confirm_batch_delete')" 
      :visible.sync="batchDeleteVisible" 
      @confirm="onConfirmBatchDelete"
      @cancel="onCancelBatchDelete"
    >
      <div slot="body">
        {{ $t('page.rule.confirm_batch_delete') }}
      </div>
    </t-dialog>

    <t-dialog 
      :header="$t('page.rule.confirm_clear_all')" 
      :visible.sync="clearAllVisible" 
      @confirm="onConfirmClearAll"
      @cancel="onCancelClearAll"
    >
      <div slot="body">
        {{ $t('page.rule.confirm_clear_all') }}
      </div>
    </t-dialog>

    <t-dialog
      :header="$t('page.rule.safe_bot.confirm_enable_all_title')"
      :visible.sync="enableAllGeoVisible"
      :confirm-btn="{ loading: enableAllGeoLoading }"
      @confirm="onConfirmEnableAllGeoSafeBot"
      @cancel="enableAllGeoVisible = false"
    >
      <div slot="body">
        {{ $t('page.rule.safe_bot.confirm_enable_all_body') }}
      </div>
    </t-dialog>

    <!-- 规则编排模式设置(rule_chain_mode) -->
    <t-dialog
      :header="$t('page.rule.chain_mode.title')"
      :visible.sync="chainModeVisible"
      width="640px"
      :footer="false"
    >
      <t-alert theme="info" :message="$t('page.rule.chain_mode.intro')" style="margin-bottom: 12px;" />
      <t-radio-group v-model="chainMode" class="chain-mode-group">
        <div class="chain-mode-item" v-for="opt in chainModeOptions" :key="opt.value" @click="chainMode = opt.value">
          <t-radio :value="opt.value">
            <span class="chain-mode-label">{{ opt.label }}</span>
            <t-tag v-if="opt.recommend" theme="success" variant="light" size="small" class="chain-mode-tag">
              {{ $t('page.rule.chain_mode.recommend') }}
            </t-tag>
          </t-radio>
          <div class="chain-mode-desc">{{ opt.desc }}</div>
        </div>
      </t-radio-group>
      <div class="ai-prompt-ops" style="margin-top: 16px; display: flex; gap: 8px; justify-content: flex-end;">
        <t-button theme="primary" :loading="chainModeSaving" @click="saveChainMode">{{ $t('common.save') }}</t-button>
        <t-button variant="outline" @click="chainModeVisible = false">{{ $t('common.close') }}</t-button>
      </div>
    </t-dialog>
  </div>
</template>
<script lang="ts">
import Vue from 'vue';
import { SearchIcon, SwapIcon } from 'tdesign-icons-vue';
import Trend from '@/components/trend/index.vue';
import { prefix } from '@/config/global';
import { wafRuleListApi, wafRuleDelApi, wafRuleBatchDelApi, wafRuleDelAllApi, changeRuleStatus, wafRuleBatchExemptSafeBotApi, wafRuleEnableAllGeoExemptSafeBotApi, wafRuleUnprotectedGeoCountApi } from '@/apis/rules';
import { get_detail_by_item_api, edit_system_config_by_item_api } from '@/apis/systemconfig';
import { allhost } from '@/apis/host';
import { RULE_STATUS,CONTRACT_STATUS, CONTRACT_STATUS_OPTIONS, CONTRACT_TYPES, CONTRACT_PAYMENT_TYPES } from '@/constants';

const INITIAL_DATA = {
  host: 'baidu.com',
  port: 80,
  remote_host: 'baidu2.com',
  remote_port: 80,
  ssl:'0',
  remote_system:"默认",
  remote_app:"API业务系统",
  guard_status: '',
  remarks: '',
};
export default Vue.extend({
  name: 'ListBase',
  components: {
    SearchIcon,
    SwapIcon,
    Trend,
  },
  data() {
    return {
      addFormVisible:false,
      editFormVisible:false,
      batchDeleteVisible: false,
      clearAllVisible: false,
      // 规则编排模式(rule_chain_mode)：0 默认(CC之后)，1 规则优先(推荐/最新)
      chainModeVisible: false,
      chainModeSaving: false,
      chainMode: '0',
      formData: { ...INITIAL_DATA },
      formEditData: { ...INITIAL_DATA },
      rules: {
        host: [{ required: true, message: this.$t('common.select_placeholder')+this.$t('page.rule.label_website'), type: 'error' }],
      },
      textareaValue: '',
      RULE_STATUS,
      prefix,
      dataLoading: false,
      data: [], //列表数据信息
      detail_data:[],//加载详情信息用于编辑
      selectedRowKeys: [],
      value: 'first',
      columns: [
        { colKey: 'row-select', type: 'multiple', width: 48, fixed: 'left' },
        {
          title: this.$t('page.rule.label_website'),
          align: 'left',
          width: 155,
          ellipsis: true,
          colKey: 'host_code',
        },
        {
          title: this.$t('page.rule.safe_bot.col_rule_name_code'),
          align: 'left',
          minWidth: 260,
          colKey: 'rule_name',
        },
        {
          title: this.$t('page.rule.label_rule_salience'),
          align: 'left',
          width: 72,
          colKey: 'salience',
        },
        {
          title: this.$t('page.rule.safe_bot.col_title'),
          align: 'left',
          width: 126,
          colKey: 'exempt_safe_bot',
        },
        { title: this.$t('page.rule.label_rule_status'), colKey: 'rule_status', width: 76, cell: { col: 'rule_status' } },
        {
          title: this.$t('common.update_time'),
          width: 152,
          ellipsis: true,
          colKey: 'update_time',
        },
        {
          align: 'left',
          width: 100,
          fixed: 'right',
          colKey: 'op',
          title: this.$t('common.op'),
        },
      ],
      rowKey: 'rule_code',
      tableLayout: 'auto',
      verticalAlign: 'top',
      hover: true,
      rowClassName: (rowKey: string) => `${rowKey}-class`,
      pagination: {
        total: 0,
        current: 1,
        pageSize:10
      },
      //顶部搜索
      searchformData: {
        rule_name:"",
        host_code:"",
        rule_code:""
      },
      confirmVisible: false,
      deleteIdx: -1,
      //主机字典
      host_dic:{},
      // 存量未保护地区拦截规则数量与一键/批量操作状态
      unprotectedGeoCount: 0,
      enableAllGeoVisible: false,
      enableAllGeoLoading: false,
      batchSafeBotLoading: false,
    };
  },
  computed: {
    confirmBody() {
      if (this.deleteIdx > -1) {
        const { host } = this.data?.[this.deleteIdx];
        return this.$t('common.data_delete_warning');
      }
      return '';
    },
    offsetTop() {
      return this.$store.state.setting.isUseTabsRouter ? 48 : 0;
    },
    chainModeOptions() {
      return [
        {
          value: '0',
          label: this.$t('page.rule.chain_mode.mode0_label'),
          desc: this.$t('page.rule.chain_mode.mode0_desc'),
          recommend: false,
        },
        {
          value: '1',
          label: this.$t('page.rule.chain_mode.mode1_label'),
          desc: this.$t('page.rule.chain_mode.mode1_desc'),
          recommend: true,
        },
      ];
    },
  },
  mounted() {
    this.loadHostList().then(() => {
      this.getList("");
    });
  },

  methods: {
    // 打开"规则编排模式"设置并读取当前值
    openChainMode() {
      this.chainModeVisible = true;
      get_detail_by_item_api({ item: 'rule_chain_mode' })
        .then((res) => {
          if (res.code === 0 && res.data) {
            this.chainMode = res.data.value === '1' ? '1' : '0';
          }
        })
        .catch((e) => { console.log(e); });
    },
    // 保存"规则编排模式"（走系统配置 editByItem，后端会热同步到 global）
    saveChainMode() {
      this.chainModeSaving = true;
      edit_system_config_by_item_api({ item: 'rule_chain_mode', value: this.chainMode })
        .then((res) => {
          if (res.code === 0) {
            this.$message.success(this.$t('page.rule.chain_mode.saved'));
            this.chainModeVisible = false;
          } else {
            this.$message.warning(res.msg || this.$t('page.rule.chain_mode.save_fail'));
          }
        })
        .catch((e) => {
          console.log(e);
          this.$message.error(this.$t('page.rule.chain_mode.save_fail'));
        })
        .finally(() => { this.chainModeSaving = false; });
    },
    loadHostList() {
      return new Promise((resolve, reject) => {
        allhost()
          .then((res) => {
            let resdata = res;
            console.log(resdata);
            if (resdata.code === 0) {
              let host_options = resdata.data;
              for (let i = 0; i < host_options.length; i++) {
                this.host_dic[host_options[i].value] = host_options[i].label;
              }
            }
            resolve(); // 调用 resolve 表示加载完成
          })
          .catch((e: Error) => {
            console.log(e);
            reject(e); // 调用 reject 表示加载失败
          });
      });
    },
    getList(keyword){
      let that = this
      wafRuleListApi(
              {
                 pageSize: that.pagination.pageSize,
                 pageIndex: that.pagination.current,
                ...that.searchformData
             }
        )
        .then((res) => {
          let resdata = res
          console.log(resdata)
          if (resdata.code === 0) {
            this.data = resdata.data.list??[];
            this.pagination = {
              ...this.pagination,
              total: resdata.data.total,
            };
          }
        })
        .catch((e: Error) => {
          console.log(e);
        })
        .finally(() => {
          this.dataLoading = false;
        });
      this.dataLoading = true;
      this.loadUnprotectedGeoCount();
    },
    isBlockActionRow(row) {
      const act = (row && row.rule_action) || 'deny';
      return act === 'deny' || act === 'ban' || act === 'drop';
    },
    ruleActionTagTheme(row) {
      const act = (row && row.rule_action) || 'deny';
      if (act === 'allow') return 'success';
      if (act === 'log') return 'default';
      return 'danger';
    },
    ruleActionTagLabel(row) {
      const act = (row && row.rule_action) || 'deny';
      const map = {
        deny: this.$t('page.rule.safe_bot.act_deny'),
        ban: this.$t('page.rule.safe_bot.act_ban'),
        drop: this.$t('page.rule.safe_bot.act_drop'),
        allow: this.$t('page.rule.safe_bot.act_allow'),
        log: this.$t('page.rule.safe_bot.act_log'),
      };
      return map[act] || map.deny;
    },
    shortRuleCode(code) {
      if (!code) return '-';
      const s = String(code);
      return s.length > 10 ? `${s.slice(0, 8)}…` : s;
    },
    copyRuleCode(code) {
      if (!code) return;
      const done = () => this.$message.success(this.$t('page.rule.safe_bot.copy_code_ok'));
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(code).then(done).catch(() => this.fallbackCopyText(code, done));
      } else {
        this.fallbackCopyText(code, done);
      }
    },
    fallbackCopyText(text, onDone) {
      try {
        const ta = document.createElement('textarea');
        ta.value = text;
        ta.style.position = 'fixed';
        ta.style.opacity = '0';
        document.body.appendChild(ta);
        ta.select();
        document.execCommand('copy');
        document.body.removeChild(ta);
        onDone();
      } catch (e) {
        console.log(e);
      }
    },
    goToBotPack() {
      this.$router.push({ name: 'WafBotPack' });
    },
    loadUnprotectedGeoCount() {
      wafRuleUnprotectedGeoCountApi({ host_code: this.searchformData.host_code || '' })
        .then((res) => {
          if (res && res.code === 0 && res.data) {
            this.unprotectedGeoCount = Number(res.data.count || 0);
          }
        })
        .catch((e) => { console.log(e); });
    },
    toggleRowExemptSafeBot(val, row) {
      const prev = row.exempt_safe_bot === 1 ? 1 : 0;
      const next = val ? 1 : 0;
      this.$set(row, 'exempt_safe_bot', next);
      wafRuleBatchExemptSafeBotApi({
        codes: [row.rule_code],
        exempt_safe_bot: next,
      })
        .then((res) => {
          if (res && res.code === 0) {
            this.$message.success(this.$t('page.rule.safe_bot.toggle_success'));
            this.loadUnprotectedGeoCount();
          } else {
            this.$set(row, 'exempt_safe_bot', prev);
            this.$message.warning((res && res.msg) || this.$t('common.operation_failed'));
          }
        })
        .catch((e) => {
          console.log(e);
          this.$set(row, 'exempt_safe_bot', prev);
          this.$message.error(this.$t('common.operation_failed'));
        });
    },
    handleBatchEnableSafeBot() {
      if (!this.selectedRowKeys || this.selectedRowKeys.length === 0) return;
      this.batchSafeBotLoading = true;
      wafRuleBatchExemptSafeBotApi({
        codes: this.selectedRowKeys,
        exempt_safe_bot: 1,
      })
        .then((res) => {
          if (res && res.code === 0) {
            this.$message.success(res.msg || this.$t('page.rule.safe_bot.batch_success'));
            this.selectedRowKeys = [];
            this.getList('');
          } else {
            this.$message.warning((res && res.msg) || this.$t('common.operation_failed'));
          }
        })
        .catch((e) => {
          console.log(e);
          this.$message.error(this.$t('common.operation_failed'));
        })
        .finally(() => {
          this.batchSafeBotLoading = false;
        });
    },
    onConfirmEnableAllGeoSafeBot() {
      this.enableAllGeoLoading = true;
      wafRuleEnableAllGeoExemptSafeBotApi({ host_code: this.searchformData.host_code || '' })
        .then((res) => {
          if (res && res.code === 0) {
            this.$message.success(res.msg || this.$t('page.rule.safe_bot.enable_all_success'));
            this.enableAllGeoVisible = false;
            this.getList('');
          } else {
            this.$message.warning((res && res.msg) || this.$t('common.operation_failed'));
          }
        })
        .catch((e) => {
          console.log(e);
          this.$message.error(this.$t('common.operation_failed'));
        })
        .finally(() => {
          this.enableAllGeoLoading = false;
        });
    },
    getContainer() {
      return document.querySelector('.tdesign-starter-layout');
    },
    rehandlePageChange(curr, pageInfo) {
      this.pagination.current = curr.current
      if(this.pagination.pageSize != curr.pageSize){
          this.pagination.current = 1
          this.pagination.pageSize = curr.pageSize
      }
      this.getList("")
    },
    rehandleSelectChange(selectedRowKeys: number[]) {
      this.selectedRowKeys = selectedRowKeys;
    },
    rehandleChange(changeParams, triggerAndData) {
    },

    handleClickEdit(e) {
      console.log(e)
      const { rule_code } = e.row
      console.log(rule_code)
      this.$router.push(
              {
                path:'/waf-host/wafruleedit',
                query: {
                  type: "edit",
                  code: rule_code
                },
              },
       );
    },
    handleAddRule() {
      this.$router.push(
              {
                path:'/waf-host/wafruleedit',
                query: {
                  type: "add",
                },
              },
       );
    },
    onClickCloseBtn(): void {
      this.formVisible = false;
      this.formData = {};
    },
    onClickCloseEditBtn(): void {
      this.editFormVisible = false;
      this.formEditData = {};
    },
    handleClickDelete(row) {
      console.log(row)
      this.deleteIdx = row.rowIndex;
      this.confirmVisible = true;
    },
    onConfirmDelete() {
      this.confirmVisible = false;
      let {rule_code} =  this.data[this.deleteIdx]
      let that = this
      wafRuleDelApi({ code: rule_code })
        .then((res) => {
          let resdata = res
          console.log(resdata)
          if (resdata.code === 0) {

            that.pagination.current = 1
            that.getList("")
            that.$message.success(resdata.msg);
          }else{
            that.$message.warning(resdata.msg);
          }
        })
        .catch((e: Error) => {
          console.log(e);
        })
        .finally(() => {});


      this.resetIdx();
    },
    onCancel() {
      this.resetIdx();
    },
    resetIdx() {
      this.deleteIdx = -1;
    },
    // 批量删除处理
    handleBatchDelete() {
      if (this.selectedRowKeys.length === 0) {
        this.$message.warning(this.$t('page.rule.no_data_selected'));
        return;
      }
      this.batchDeleteVisible = true;
    },

    // 清空所有处理
    handleClearAll() { 
      this.clearAllVisible = true;
    },

    // 确认批量删除
    onConfirmBatchDelete() {
      this.batchDeleteVisible = false;
      const that = this;
      const codes = this.selectedRowKeys.map(key => {
        const item = this.data.find(d => d.rule_code === key);
        return item ? item.rule_code : null;
      }).filter(rule_code => rule_code !== null);
      
      wafRuleBatchDelApi({ codes: codes })
        .then((res) => {
          const resdata = res;
          console.log(resdata);
          if (resdata.code === 0) {
            that.getList("");
            that.selectedRowKeys = [];
            that.$message.success(that.$t('page.rule.batch_delete_success'));
          } else {
            that.$message.warning(resdata.msg);
          }
        })
        .catch((e: Error) => {
          console.log(e);
          that.$message.error('批量删除失败');
        })
        .finally(() => {});
    },
    
    // 确认清空所有
    onConfirmClearAll() {
      this.clearAllVisible = false;
      const that = this;
      
      wafRuleDelAllApi({ host_code: this.searchformData.host_code })
        .then((res) => {
          const resdata = res;
          console.log(resdata);
          if (resdata.code === 0) {
            that.getList("");
            that.selectedRowKeys = [];
            that.$message.success(that.$t('page.rule.clear_all_success'));
          } else {
            that.$message.warning(resdata.msg);
          }
        })
        .catch((e: Error) => {
          console.log(e);
          that.$message.error('清空失败');
        })
        .finally(() => {});
    },
    
    // 取消批量删除
    onCancelBatchDelete() {
      this.batchDeleteVisible = false;
    },
    
    // 取消清空所有
    onCancelClearAll() {
      this.clearAllVisible = false;
    },
    //跳转界面
    // 修改规则状态
    changeRuleStatus(value, row) {
      // value 当前状态 true/1 启动, false/0 关闭，点击时应该切换为相反的状态
      const that = this;
      const currentStatus = row.rule_status === 1 ? 1 : 0;
      const newStatus = currentStatus === 1 ? 0 : 1; // 切换为相反的状态

      let postData = {
        code: row.rule_code,
        rule_status: newStatus
      }
      console.log("rule PostData",postData);
      changeRuleStatus(postData)
        .then((res) => {
          const resdata = res;
          console.log(resdata);
          if (resdata.code === 0) {
            row.rule_status = newStatus;
            that.$message.success(resdata.msg);
          } else {
            // 如果失败，则恢复原来状态
            row.rule_status = currentStatus;
            that.$message.warning(resdata.msg);
          }
        })
        .catch((e: Error) => {
          console.log(e);
          // 操作失败，恢复原来状态
          row.rule_status = currentStatus;
          that.$message.error(that.$t('common.operation_failed'));
        });
    },
  },
});
</script>

<style lang="less" scoped>
@import '@/style/variables';


/* 操作区：增删操作(左) + 编排模式(右) 一行分列 */
.rule-toolbar-actions {
  display: flex;
  justify-content: space-between;
  align-items: center;
  flex-wrap: wrap;
  gap: 8px;
  margin-bottom: 12px;
}

/* 筛选区：单独一行，与操作区用分隔线区隔 */
.rule-toolbar-search {
  padding-top: 12px;
  border-top: 1px solid var(--td-component-stroke, #e7e7e7);
  margin-bottom: 8px;

  .t-form {
    margin-bottom: 0;
  }

  .t-form__item {
    margin-bottom: 8px;
  }
}

/* 编排模式：图标 + 强调描边，突出这是个配置入口 */
.chain-mode-btn {
  .t-icon {
    margin-right: 4px;
  }
}

.left-operation-container {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  align-items: center;

  .selected-count {
    display: inline-block;
    margin-left: 8px;
    color: var(--td-text-color-secondary);
  }
}

.search-input {
  width: 220px;
}

.t-button + .t-button {
    margin-left: @spacer;
 }

/* 操作区用 flex gap 控制间距，避免与上面的相邻按钮 margin 叠加 */
.rule-toolbar-actions .t-button + .t-button,
.left-operation-container .t-button + .t-button {
  margin-left: 0;
}

.chain-mode-group {
  display: block;
  width: 100%;
}
.chain-mode-item {
  border: 1px solid var(--td-component-border, #e7e7e7);
  border-radius: 6px;
  padding: 10px 12px;
  margin-bottom: 10px;
  cursor: pointer;
}
.chain-mode-item:hover {
  border-color: var(--td-brand-color, #0052d9);
}
.chain-mode-label {
  font-weight: 500;
}
.chain-mode-tag {
  margin-left: 8px;
}
.chain-mode-desc {
  color: var(--td-text-color-secondary, #666);
  font-size: 12px;
  margin-top: 6px;
  padding-left: 24px;
  line-height: 1.6;
}

.rule-name-cell {
  display: flex;
  flex-direction: column;
  gap: 3px;
  min-width: 0;
}
.rule-name-main {
  display: flex;
  align-items: center;
  gap: 6px;
  min-width: 0;
}
.rule-action-tag,
.rule-geo-tag {
  flex-shrink: 0;
}
.rule-name-text {
  font-weight: 500;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.rule-name-sub {
  display: flex;
  align-items: center;
  gap: 6px;
  font-size: 12px;
  color: var(--td-text-color-secondary, rgba(0, 0, 0, 0.5));
  font-family: Consolas, Menlo, monospace;
}
.rule-code-chip {
  cursor: pointer;
  padding: 0 3px;
  border-radius: 2px;
}
.rule-code-chip:hover {
  background: var(--td-brand-color-1, #f2f3ff);
  color: var(--td-brand-color, #0052d9);
}
</style>
