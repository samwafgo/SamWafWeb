<template>
  <div>
    <help-block :summary="$t('page.owasp.tuning.alert_message')" doc="guide/Owasp" />
    <t-alert theme="success" style="margin-top: 8px">
      <template #message>
        {{ $t('page.owasp.tuning.whitelist_tip') }}
        <t-button variant="text" theme="success" size="small" style="padding: 0 4px" @click="gotoUrlWhitelist">{{ $t('page.owasp.tuning.goto_url_whitelist') }}</t-button>
        <span style="color: var(--td-text-color-secondary)">|</span>
        <t-button variant="text" theme="success" size="small" style="padding: 0 4px" @click="gotoIpWhitelist">{{ $t('page.owasp.tuning.goto_ip_whitelist') }}</t-button>
      </template>
    </t-alert>

    <!-- 概念说明区：帮助用户理解 Paranoia / Anomaly 等核心术语 -->
    <t-collapse :default-value="['concepts']" expandMutex expand-icon-placement="right" class="concept-panel">
      <t-collapse-panel :header="$t('page.owasp.tuning.concepts_title')" value="concepts">
        <div class="concept-block">
          <div class="concept-title">① Paranoia Level (PL) · {{ $t('page.owasp.tuning.concept_paranoia_label') }}</div>
          <div class="concept-body">
            <p>{{ $t('page.owasp.tuning.concept_paranoia_desc') }}</p>
            <ul>
              <li><b>PL 1</b> {{ $t('page.owasp.tuning.concept_paranoia_pl1') }}</li>
              <li><b>PL 2</b> {{ $t('page.owasp.tuning.concept_paranoia_pl2') }}</li>
              <li><b>PL 3</b> {{ $t('page.owasp.tuning.concept_paranoia_pl3') }}</li>
              <li><b>PL 4</b> {{ $t('page.owasp.tuning.concept_paranoia_pl4') }}</li>
            </ul>
            <p class="hint">{{ $t('page.owasp.tuning.concept_paranoia_split') }}</p>
          </div>
        </div>

        <div class="concept-block">
          <div class="concept-title">② Anomaly Score · {{ $t('page.owasp.tuning.concept_anomaly_label') }}</div>
          <div class="concept-body">
            <p>{{ $t('page.owasp.tuning.concept_anomaly_desc') }}</p>
            <ul>
              <li><t-tag theme="danger" variant="light">CRITICAL</t-tag> +5</li>
              <li><t-tag theme="warning" variant="light">ERROR</t-tag> +4</li>
              <li><t-tag theme="primary" variant="light">WARNING</t-tag> +3</li>
              <li><t-tag theme="default" variant="light">NOTICE</t-tag> +2</li>
            </ul>
            <p>{{ $t('page.owasp.tuning.concept_anomaly_threshold') }}</p>
          </div>
        </div>

        <div class="concept-block">
          <div class="concept-title">③ {{ $t('page.owasp.tuning.concept_engine_label') }}</div>
          <div class="concept-body">
            <ul>
              <li><b>On</b> {{ $t('page.owasp.tuning.concept_engine_on') }}</li>
              <li><b>DetectionOnly</b> {{ $t('page.owasp.tuning.concept_engine_detection') }}</li>
              <li><b>Off</b> {{ $t('page.owasp.tuning.concept_engine_off') }}</li>
            </ul>
          </div>
        </div>

        <div class="concept-block">
          <div class="concept-title">④ {{ $t('page.owasp.tuning.concept_early_label') }}</div>
          <div class="concept-body">
            <p>{{ $t('page.owasp.tuning.concept_early_desc') }}</p>
          </div>
        </div>
      </t-collapse-panel>
    </t-collapse>

    <t-form :data="form" :rules="rules" :labelWidth="220" @submit="onSubmit">
      <t-form-item name="rule_engine">
        <template #label>
          <span>{{ $t('page.owasp.tuning.rule_engine') }}</span>
          <t-tooltip :content="$t('page.owasp.tuning.concept_engine_tooltip')" placement="top-left">
            <t-icon name="help-circle" class="label-icon" />
          </t-tooltip>
        </template>
        <t-radio-group v-model="form.rule_engine">
          <t-radio value="On">{{ $t('page.owasp.tuning.engine_on') }}</t-radio>
          <t-radio value="DetectionOnly">{{ $t('page.owasp.tuning.engine_detection') }}</t-radio>
          <t-radio value="Off">{{ $t('page.owasp.tuning.engine_off') }}</t-radio>
        </t-radio-group>
      </t-form-item>
      <t-form-item name="blocking_paranoia">
        <template #label>
          <span>{{ $t('page.owasp.tuning.blocking_paranoia') }}</span>
          <t-tooltip :content="$t('page.owasp.tuning.concept_blocking_pl_tooltip')" placement="top-left">
            <t-icon name="help-circle" class="label-icon" />
          </t-tooltip>
        </template>
        <t-input-number v-model="form.blocking_paranoia" :min="1" :max="4" />
        <span class="tip">{{ $t('page.owasp.tuning.blocking_paranoia_tip') }}</span>
      </t-form-item>
      <t-form-item name="detection_paranoia">
        <template #label>
          <span>{{ $t('page.owasp.tuning.detection_paranoia') }}</span>
          <t-tooltip :content="$t('page.owasp.tuning.concept_detection_pl_tooltip')" placement="top-left">
            <t-icon name="help-circle" class="label-icon" />
          </t-tooltip>
        </template>
        <t-input-number v-model="form.detection_paranoia" :min="1" :max="4" />
        <span class="tip">{{ $t('page.owasp.tuning.detection_paranoia_tip') }}</span>
      </t-form-item>
      <t-form-item name="inbound_threshold">
        <template #label>
          <span>{{ $t('page.owasp.tuning.inbound_threshold') }}</span>
          <t-tooltip :content="$t('page.owasp.tuning.concept_inbound_threshold_tooltip')" placement="top-left">
            <t-icon name="help-circle" class="label-icon" />
          </t-tooltip>
        </template>
        <t-input-number v-model="form.inbound_threshold" :min="1" :max="100" />
        <span class="tip">{{ $t('page.owasp.tuning.inbound_threshold_tip') }}</span>
      </t-form-item>
      <t-form-item name="outbound_threshold">
        <template #label>
          <span>{{ $t('page.owasp.tuning.outbound_threshold') }}</span>
          <t-tooltip :content="$t('page.owasp.tuning.concept_outbound_threshold_tooltip')" placement="top-left">
            <t-icon name="help-circle" class="label-icon" />
          </t-tooltip>
        </template>
        <t-input-number v-model="form.outbound_threshold" :min="1" :max="100" />
        <span class="tip">{{ $t('page.owasp.tuning.outbound_threshold_tip') }}</span>
      </t-form-item>
      <t-form-item>
        <template #label>
          <span>{{ $t('page.owasp.tuning.early_blocking') }}</span>
          <t-tooltip :content="$t('page.owasp.tuning.concept_early_tooltip')" placement="top-left">
            <t-icon name="help-circle" class="label-icon" />
          </t-tooltip>
        </template>
        <t-switch v-model="earlyBool" @change="(v) => (form.early_blocking = v ? 1 : 0)" />
        <span class="tip">{{ $t('page.owasp.tuning.early_blocking_tip') }}</span>
      </t-form-item>
      <t-form-item>
        <t-alert theme="warning" :message="$t('page.owasp.tuning.request_body_warn')" style="margin: 4px 0 2px" />
      </t-form-item>
      <t-form-item name="request_body_limit">
        <template #label>
          <span>{{ $t('page.owasp.tuning.request_body_limit') }}</span>
          <t-tooltip :content="$t('page.owasp.tuning.concept_request_body_limit_tooltip')" placement="top-left">
            <t-icon name="help-circle" class="label-icon" />
          </t-tooltip>
        </template>
        <div class="body-limit-field">
          <t-input-number v-model="form.request_body_limit" :min="0" :step="1048576" />
          <div class="quick-presets">
            <t-tag
              v-for="p in bodyLimitPresets"
              :key="p.value"
              :theme="form.request_body_limit === p.value ? 'primary' : 'default'"
              :variant="form.request_body_limit === p.value ? 'light' : 'outline'"
              class="preset-tag"
              @click="form.request_body_limit = p.value"
            >{{ p.label }}</t-tag>
          </div>
        </div>
        <template #help>
          <span>{{ $t('page.owasp.tuning.request_body_limit_tip') }}</span>
        </template>
      </t-form-item>
      <t-form-item name="request_body_in_memory_limit">
        <template #label>
          <span>{{ $t('page.owasp.tuning.request_body_in_memory_limit') }}</span>
          <t-tooltip :content="$t('page.owasp.tuning.concept_request_body_in_memory_limit_tooltip')" placement="top-left">
            <t-icon name="help-circle" class="label-icon" />
          </t-tooltip>
        </template>
        <div class="body-limit-field">
          <t-input-number v-model="form.request_body_in_memory_limit" :min="0" :step="131072" />
          <div class="quick-presets">
            <t-tag
              v-for="p in bodyInMemoryLimitPresets"
              :key="p.value"
              :theme="form.request_body_in_memory_limit === p.value ? 'primary' : 'default'"
              :variant="form.request_body_in_memory_limit === p.value ? 'light' : 'outline'"
              class="preset-tag"
              @click="form.request_body_in_memory_limit = p.value"
            >{{ p.label }}</t-tag>
          </div>
        </div>
        <template #help>
          <span>{{ $t('page.owasp.tuning.request_body_in_memory_limit_tip') }}</span>
        </template>
      </t-form-item>
      <t-form-item name="body_inspect_limit" ref="bodyInspectLimitItem" :class="{ 'highlight-focus': focusField === 'body_inspect_limit' }">
        <template #label>
          <span>{{ $t('page.owasp.tuning.body_inspect_limit') }}</span>
          <t-tooltip :content="$t('page.owasp.tuning.concept_body_inspect_limit_tooltip')" placement="top-left">
            <t-icon name="help-circle" class="label-icon" />
          </t-tooltip>
        </template>
        <div class="body-limit-field">
          <t-input-number v-model="form.body_inspect_limit" :min="-1" :step="131072" />
          <div class="quick-presets">
            <t-tag
              v-for="p in bodyInspectLimitPresets"
              :key="p.value"
              :theme="form.body_inspect_limit === p.value ? 'primary' : 'default'"
              :variant="form.body_inspect_limit === p.value ? 'light' : 'outline'"
              class="preset-tag"
              @click="form.body_inspect_limit = p.value"
            >{{ p.label }}</t-tag>
          </div>
          <t-alert
            v-if="bodyInspectConflictMsg"
            theme="warning"
            :message="bodyInspectConflictMsg"
            style="margin-top: 8px; max-width: 680px;"
          />
        </div>
        <template #help>
          <span>{{ $t('page.owasp.tuning.body_inspect_limit_tip') }}</span>
        </template>
      </t-form-item>
      <t-form-item>
        <t-button theme="primary" type="submit">{{ $t('common.confirm') }}</t-button>
        <t-button variant="outline" @click="getTuning">{{ $t('common.refresh') }}</t-button>
      </t-form-item>
    </t-form>

    <!-- CRS 事务变量参数区块 -->
    <t-divider />
    <div class="crs-vars-section">
      <div class="crs-vars-header">
        <span class="crs-vars-title">{{ $t('page.owasp.tuning.crs_vars_title') }}</span>
        <t-tooltip :content="$t('page.owasp.tuning.crs_vars_tip')" placement="top">
          <t-icon name="help-circle" class="label-icon" />
        </t-tooltip>
        <t-button size="small" variant="outline" style="margin-left:auto" @click="onAddVar">
          + {{ $t('page.owasp.tuning.crs_vars_add') }}
        </t-button>
      </div>

      <t-alert theme="info" style="margin:8px 0 12px">
        <template #message>
          <span>{{ $t('page.owasp.tuning.crs_vars_hint') }}</span>
          <span style="margin-left:8px;font-size:12px;color:var(--td-text-color-secondary)">
            💡 验证方法：在「沙盒测试」中构造一个请求（如 PATCH 方法），若相关规则不再触发，则变量已生效。
          </span>
        </template>
      </t-alert>

      <!-- 常用变量说明表 -->
      <t-collapse :default-value="[]" expand-icon-placement="right" style="margin-bottom:12px">
        <t-collapse-panel :header="$t('page.owasp.tuning.crs_vars_known_title')" value="known">
          <t-table
            :columns="knownVarColumns"
            :data="knownVars"
            rowKey="key"
            size="small"
          >
            <template #action="{ row }">
              <t-button size="small" variant="outline" @click="onSetKnown(row)">
                {{ $t('page.owasp.tuning.crs_vars_configure') }}
              </t-button>
            </template>
          </t-table>
        </t-collapse-panel>
      </t-collapse>

      <!-- 已设置的自定义变量 -->
      <t-loading :loading="crsVarsLoading">
        <t-table
          :columns="crsVarColumns"
          :data="crsVarRows"
          rowKey="key"
          size="small"
          :empty="$t('page.owasp.tuning.crs_vars_empty')"
        >
          <template #value="{ row }">
            <code style="word-break:break-all">{{ row.value }}</code>
          </template>
          <template #op="{ row }">
            <t-button size="small" variant="outline" @click="onEditVar(row)">{{ $t('common.edit') }}</t-button>
            <t-popconfirm :content="$t('page.owasp.tuning.crs_vars_delete_confirm')" @confirm="onDeleteVar(row.key)">
              <t-button size="small" variant="outline" theme="danger" style="margin-left:6px">{{ $t('common.delete') }}</t-button>
            </t-popconfirm>
          </template>
        </t-table>
      </t-loading>
    </div>

    <!-- 新增/编辑变量弹窗 -->
    <t-dialog
      :header="editVarDialog.isNew ? $t('page.owasp.tuning.crs_vars_add') : $t('page.owasp.tuning.crs_vars_edit')"
      :visible.sync="editVarDialog.visible"
      width="560px"
      :confirm-btn="{ content: $t('common.confirm'), loading: editVarDialog.saving }"
      :onConfirm="onSaveVar"
      :onClose="() => { editVarDialog.visible = false }"
    >
      <t-form :data="editVarDialog" label-align="right" :label-width="120">
        <t-form-item :label="$t('page.owasp.tuning.crs_var_key')">
          <t-input
            v-model="editVarDialog.key"
            :disabled="!editVarDialog.isNew"
            placeholder="allowed_methods"
            style="width:280px"
            prefix="tx."
          />
          <t-tooltip v-if="editVarDialog.knownDesc" :content="editVarDialog.knownDesc" placement="top">
            <t-icon name="help-circle" class="label-icon" />
          </t-tooltip>
        </t-form-item>
        <t-form-item :label="$t('page.owasp.tuning.crs_var_value')">
          <t-textarea
            v-model="editVarDialog.value"
            :placeholder="editVarDialog.placeholder || ''"
            :autosize="{ minRows: 2, maxRows: 6 }"
            style="width:320px"
          />
        </t-form-item>
        <t-form-item v-if="editVarDialog.knownDesc" :label="$t('page.owasp.tuning.crs_var_desc')">
          <span style="font-size:12px;color:var(--td-text-color-secondary)">{{ editVarDialog.knownDesc }}</span>
        </t-form-item>
      </t-form>
    </t-dialog>
  </div>
</template>

<script lang="ts">
import Vue from 'vue';
import { owaspTuningGetApi, owaspTuningSetApi, owaspCRSVarsGetApi, owaspCRSVarSetApi, owaspCRSVarDeleteApi } from '@/apis/owasp';

// 内置常用 CRS 事务变量说明（key 不含 tx. 前缀）
//
// 格式说明：
//   - 规则通过 @within 做子串匹配。若规则先将 input 用管道符包裹（如 |utf-8|），
//     则允许列表里每个值也必须用管道符包裹（|val| 空格 |val2|），否则首尾项将被误判。
//   - 规则不包裹 input（如 allowed_methods / allowed_http_versions）时，
//     允许列表用空格分隔即可。
const KNOWN_CRS_VARS = [
  // input 不包裹，空格分隔即可
  { key: 'allowed_methods', default: 'GET HEAD POST OPTIONS PATCH PUT DELETE', desc: '允许的 HTTP 方法（空格分隔）', rules: '911100' },
  // input 被包裹为 |mime-type|，列表每项也必须用 |...| 包裹，项间空格分隔
  { key: 'allowed_request_content_type', default: '|application/x-www-form-urlencoded| |multipart/form-data| |multipart/related| |text/xml| |application/xml| |application/soap+xml| |application/json| |application/ld+json| |application/x-json| |text/plain| |application/octet-stream|', desc: '允许的请求 Content-Type（每项用 | 包裹，项间空格分隔）', rules: '920420' },
  // input 被包裹为 |charset|，列表每项也必须用 |...| 包裹
  { key: 'allowed_request_content_type_charset', default: '|utf-8| |utf-16| |iso-8859-1| |iso-8859-15| |windows-1252| |us-ascii| |gbk| |gb2312| |big5|', desc: '允许的 Content-Type 字符集（每项用 | 包裹，项间空格分隔）', rules: '920480' },
  // input 不包裹，空格分隔即可
  { key: 'allowed_http_versions', default: 'HTTP/1.0 HTTP/1.1 HTTP/2 HTTP/2.0 HTTP/3 HTTP/3.0', desc: '允许的 HTTP 协议版本（空格分隔）', rules: '920430' },
  { key: 'max_num_args', default: '255', desc: '请求参数最大数量', rules: '920380' },
  { key: 'arg_name_length', default: '100', desc: '单个参数名最大长度（字节）', rules: '920370' },
  { key: 'arg_length', default: '400', desc: '单个参数值最大长度（字节）', rules: '920370' },
  { key: 'total_arg_length', default: '64000', desc: '全部参数总长度上限（字节）', rules: '920370' },
  { key: 'max_file_size', default: '1048576', desc: '单文件上传最大字节数（1 MB）', rules: '920200' },
  { key: 'max_combined_file_sizes', default: '1048576', desc: '所有文件上传总字节数（1 MB）', rules: '920210' },
];

export default Vue.extend({
  name: 'OwaspTuningTab',
  data() {
    return {
      form: {
        rule_engine: 'On',
        blocking_paranoia: 1,
        detection_paranoia: 2,
        inbound_threshold: 7,
        outbound_threshold: 4,
        early_blocking: 0,
        request_body_limit: 0,
        request_body_in_memory_limit: 0,
        body_inspect_limit: 0,
      },
      earlyBool: false,
      bodyLimitPresets: [
        { label: '默认', value: 0 },
        { label: '1 MB', value: 1048576 },
        { label: '5 MB', value: 5242880 },
        { label: '10 MB', value: 10485760 },
        { label: '50 MB', value: 52428800 },
        { label: '100 MB', value: 104857600 },
      ],
      bodyInMemoryLimitPresets: [
        { label: '默认', value: 0 },
        { label: '128 KB', value: 131072 },
        { label: '512 KB', value: 524288 },
        { label: '1 MB', value: 1048576 },
        { label: '5 MB', value: 5242880 },
      ],
      bodyInspectLimitPresets: [
        { label: '默认 1 MB（推荐）', value: 0 },
        { label: '512 KB', value: 524288 },
        { label: '1 MB', value: 1048576 },
        { label: '4 MB', value: 4194304 },
        { label: '不限制（全量送检）', value: -1 },
      ],
      focusField: '',
      rules: {},
      // CRS 变量
      crsVarsLoading: false,
      crsVars: {} as Record<string, string>,
      editVarDialog: {
        visible: false,
        isNew: true,
        saving: false,
        key: '',
        value: '',
        placeholder: '',
        knownDesc: '',
      },
      knownVarColumns: [
        { title: '变量（tx.）', colKey: 'key', width: 260 },
        { title: '默认值', colKey: 'default', ellipsis: true },
        { title: '作用', colKey: 'desc', ellipsis: true },
        { title: '关联规则', colKey: 'rules', width: 100 },
        { title: '操作', colKey: 'action', width: 90 },
      ],
      crsVarColumns: [
        { title: '变量（tx.）', colKey: 'key', width: 260 },
        { title: '当前值', colKey: 'value', ellipsis: true },
        { title: '操作', colKey: 'op', width: 150, fixed: 'right' },
      ],
      knownVars: KNOWN_CRS_VARS,
    };
  },
  computed: {
    crsVarRows(): any[] {
      return Object.entries(this.crsVars).map(([key, value]) => ({ key, value }));
    },
    bodyInspectConflictMsg(): string {
      const inspect = Number(this.form.body_inspect_limit);
      const reqLimit = Number(this.form.request_body_limit) > 0 ? Number(this.form.request_body_limit) : 13107200;
      if (inspect === -1) {
        return String(this.$t('page.owasp.tuning.body_inspect_unlimited_warn'));
      }
      if (inspect > reqLimit) {
        return String(this.$t('page.owasp.tuning.body_inspect_gt_limit_warn'));
      }
      return '';
    },
  },
  mounted() {
    this.getTuning();
    this.getCRSVars();
    const focus = this.$route && this.$route.query ? String(this.$route.query.focus || '') : '';
    if (focus === 'body_inspect_limit') {
      this.focusField = focus;
      this.$nextTick(() => {
        const refEl: any = this.$refs.bodyInspectLimitItem;
        const dom = refEl && refEl.$el ? refEl.$el : refEl;
        if (dom && typeof dom.scrollIntoView === 'function') {
          dom.scrollIntoView({ behavior: 'smooth', block: 'center' });
        }
        setTimeout(() => {
          this.focusField = '';
        }, 3000);
      });
    }
  },
  methods: {
    gotoUrlWhitelist() {
      this.$router.push({ name: 'WafUrlWhiteList' });
    },
    gotoIpWhitelist() {
      this.$router.push({ name: 'WafIpWhiteList' });
    },
    getTuning() {
      owaspTuningGetApi().then((res) => {
        if (res.code === 0 && res.data) {
          const d = res.data as any;
          this.form = {
            rule_engine: d.rule_engine || 'On',
            blocking_paranoia: d.blocking_paranoia_level || 1,
            detection_paranoia: d.detection_paranoia_level || 2,
            inbound_threshold: d.inbound_anomaly_score_threshold || 7,
            outbound_threshold: d.outbound_anomaly_score_threshold || 4,
            early_blocking: d.early_blocking || 0,
            request_body_limit: d.request_body_limit || 0,
            request_body_in_memory_limit: d.request_body_in_memory_limit || 0,
            body_inspect_limit: typeof d.body_inspect_limit === 'number' ? d.body_inspect_limit : 0,
          };
          this.earlyBool = this.form.early_blocking === 1;
        }
      });
    },
    onSubmit() {
      const payload = {
        rule_engine: this.form.rule_engine,
        blocking_paranoia_level: this.form.blocking_paranoia,
        detection_paranoia_level: this.form.detection_paranoia,
        inbound_anomaly_score_threshold: this.form.inbound_threshold,
        outbound_anomaly_score_threshold: this.form.outbound_threshold,
        early_blocking: this.form.early_blocking,
        request_body_limit: this.form.request_body_limit,
        request_body_in_memory_limit: this.form.request_body_in_memory_limit,
        body_inspect_limit: this.form.body_inspect_limit,
      };
      owaspTuningSetApi(payload).then((res) => {
        if (res.code === 0) {
          this.$message.success(res.msg);
          this.getTuning();
        } else {
          this.$message.warning(res.msg);
        }
      });
    },
    getCRSVars() {
      this.crsVarsLoading = true;
      owaspCRSVarsGetApi()
        .then((res: any) => {
          if (res.code === 0 && res.data) {
            this.crsVars = res.data.vars || {};
          }
        })
        .finally(() => { this.crsVarsLoading = false; });
    },
    onAddVar() {
      this.editVarDialog = { visible: true, isNew: true, saving: false, key: '', value: '', placeholder: '', knownDesc: '' };
    },
    onSetKnown(row: any) {
      const existing = this.crsVars[row.key] || '';
      this.editVarDialog = {
        visible: true,
        isNew: !existing,
        saving: false,
        key: row.key,
        value: existing || row.default,
        placeholder: row.default,
        knownDesc: `${row.desc}（默认：${row.default}，关联规则：${row.rules}）`,
      };
    },
    onEditVar(row: any) {
      const known = KNOWN_CRS_VARS.find((k) => k.key === row.key);
      this.editVarDialog = {
        visible: true,
        isNew: false,
        saving: false,
        key: row.key,
        value: row.value,
        placeholder: known ? known.default : '',
        knownDesc: known ? `${known.desc}（默认：${known.default}）` : '',
      };
    },
    onSaveVar() {
      const key = (this.editVarDialog.key || '').trim().replace(/^tx\./, '');
      const value = this.editVarDialog.value;
      if (!key) {
        this.$message.warning('变量名不能为空');
        return;
      }
      this.editVarDialog.saving = true;
      owaspCRSVarSetApi({ key, value })
        .then((res: any) => {
          if (res.code === 0) {
            this.$message.success(res.msg || '已设置并热重载');
            this.editVarDialog.visible = false;
            this.getCRSVars();
          } else {
            this.$message.error(res.msg || '设置失败');
          }
        })
        .catch(() => { this.$message.error('请求失败'); })
        .finally(() => { this.editVarDialog.saving = false; });
    },
    onDeleteVar(key: string) {
      owaspCRSVarDeleteApi(key)
        .then((res: any) => {
          if (res.code === 0) {
            this.$message.success('已删除并热重载');
            this.getCRSVars();
          } else {
            this.$message.error(res.msg || '删除失败');
          }
        })
        .catch(() => { this.$message.error('请求失败'); });
    },
  },
});
</script>

<style lang="less" scoped>
.tip {
  margin-left: 12px;
  color: var(--td-text-color-secondary);
  font-size: 12px;
}
.body-limit-field {
  display: flex;
  flex-direction: column;
  gap: 6px;
}
.quick-presets {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
}
.preset-tag {
  cursor: pointer;
  user-select: none;
}
.label-icon {
  margin-left: 4px;
  color: var(--td-text-color-placeholder);
  cursor: help;
  vertical-align: -2px;
}
.concept-panel {
  margin: 8px 0 16px;
}
.concept-block {
  padding: 6px 0 10px;
  border-bottom: 1px dashed var(--td-component-border);
}
.concept-block:last-child {
  border-bottom: none;
}
.concept-title {
  font-weight: 600;
  margin-bottom: 4px;
  color: var(--td-text-color-primary);
}
.concept-body {
  color: var(--td-text-color-secondary);
  font-size: 13px;
}
.concept-body p {
  margin: 4px 0;
}
.concept-body ul {
  margin: 4px 0 4px 18px;
  padding: 0;
}
.concept-body li {
  margin: 2px 0;
}
.concept-body .hint {
  color: var(--td-warning-color);
}
.crs-vars-section {
  margin-top: 4px;
}
.highlight-focus {
  background: var(--td-brand-color-light);
  border-radius: 3px;
  padding: 8px 6px;
  transition: background 0.3s ease;
}
.crs-vars-header {
  display: flex;
  align-items: center;
  margin-bottom: 4px;
}
.crs-vars-title {
  font-size: 15px;
  font-weight: 600;
  color: var(--td-text-color-primary);
}
</style>
