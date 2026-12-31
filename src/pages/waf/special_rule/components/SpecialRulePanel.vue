<template>
  <div>
    <div class="header-bar">
      <div>
        <span v-if="!embed" class="page-title">内置专项防护</span>
        <t-tag theme="primary" variant="light" size="small" :style="embed ? '' : 'margin-left: 10px'">
          规则库版本：{{ packVersion || 'builtin' }}
        </t-tag>
        <t-tag v-if="locked" theme="warning" variant="light" size="small" style="margin-left: 6px">
          已锁定 (lock.txt)
        </t-tag>
        <t-button
          theme="default"
          variant="outline"
          size="small"
          style="margin-left: 8px"
          :loading="checkingUpdate"
          @click="handleCheckUpdate"
        >
          检查更新
        </t-button>
        <t-button
          v-if="locked"
          theme="default"
          variant="text"
          size="small"
          style="margin-left: 4px"
          :loading="reloading"
          @click="handleReloadDisk"
        >
          重新加载
        </t-button>
      </div>
      <div class="header-actions">
        <t-button theme="default" size="small" @click="batchSetObserve">批量设为观察</t-button>
        <t-button theme="default" size="small" @click="handleReset">
          {{ isSite ? '全部恢复跟随全局' : '恢复官方推荐' }}
        </t-button>
        <t-button theme="primary" size="small" :loading="saving" @click="handleSave">
          保存并热生效
        </t-button>
      </div>
    </div>

    <t-alert
      theme="info"
      style="margin-bottom: 12px"
      message="专项防护覆盖 Fastjson 反序列化、JNDI/Log4Shell、PHP 上传进度注入、IIS 路径归一化及响应报错泄露等高危专项威胁。独立生效不受全局 Body 观察模式降级；命中日志自动归入「风险日志 → 专项防护」分组。"
    />

    <div class="toolbar">
      <div class="toolbar-left">
        <template v-if="!lockedSite">
          <span class="scope-label">配置范围：</span>
          <t-select
            v-model="selectedHostCode"
            style="width: 260px"
            filterable
            @change="onScopeChange"
          >
            <t-option value="" label="全局默认策略（全部未覆写站点生效）" />
            <t-option
              v-for="h in hostOptions"
              :key="h.value"
              :value="h.value"
              :label="'站点：' + h.label"
            />
          </t-select>
        </template>

        <t-select v-model="categoryFilter" style="width: 185px" @change="resetPage">
          <t-option value="all" label="全部分类" />
          <t-option value="10" label="10段 · 反序列化/组件RCE" />
          <t-option value="20" label="20段 · 路径/解析绕过" />
          <t-option value="30" label="30段 · 响应信息泄露" />
        </t-select>

        <t-input
          v-model="keyword"
          clearable
          placeholder="搜索 SAMWAF- 编号 / CVE / 名称..."
          style="width: 220px"
          @change="resetPage"
        />

        <t-select v-model="effectiveFilter" style="width: 135px" @change="resetPage">
          <t-option value="all" label="全部生效状态" />
          <t-option value="block" label="拦截 / 脱敏" />
          <t-option value="observe" label="观察模式" />
          <t-option value="off" label="关闭" />
        </t-select>

        <t-select v-model="actionSettingFilter" style="width: 145px" @change="resetPage">
          <t-option value="all" label="全部动作设置" />
          <t-option v-if="isSite" value="override" label="仅站点已覆写" />
          <t-option v-if="isSite" value="inherit" label="跟随全局" />
          <t-option value="block" label="设为拦截/脱敏" />
          <t-option value="observe" label="设为观察" />
          <t-option value="off" label="设为关闭" />
        </t-select>
      </div>

      <div v-if="!isSite" class="toolbar-right">
        <span class="scope-label">版本新增规则策略：</span>
        <t-select v-model="upgradePolicy" style="width: 185px">
          <t-option value="recommended" label="按官方推荐（推荐）" />
          <t-option value="observe" label="新增统一先观察" />
          <t-option value="off" label="新增默认关闭" />
        </t-select>
      </div>
    </div>

    <div class="stats-row">
      <div
        class="stat-box clickable"
        :class="{ 'is-active': effectiveFilter === 'block' }"
        @click="toggleEffectiveStat('block')"
      >
        <div class="stat-label">生效：拦截 / 脱敏</div>
        <div class="stat-val danger">{{ stats.block }}</div>
      </div>
      <div
        class="stat-box clickable"
        :class="{ 'is-active': effectiveFilter === 'observe' }"
        @click="toggleEffectiveStat('observe')"
      >
        <div class="stat-label">生效：观察模式</div>
        <div class="stat-val warn">{{ stats.observe }}</div>
      </div>
      <div
        class="stat-box clickable"
        :class="{ 'is-active': effectiveFilter === 'off' }"
        @click="toggleEffectiveStat('off')"
      >
        <div class="stat-label">生效：关闭（零开销）</div>
        <div class="stat-val muted">{{ stats.off }}</div>
      </div>
      <div
        class="stat-box"
        :class="{ clickable: isSite, 'is-active': isSite && actionSettingFilter === 'override' }"
        @click="isSite && toggleOverrideStat()"
      >
        <div class="stat-label">{{ isSite ? '本站点单独覆写' : '内置专项规则总数' }}</div>
        <div class="stat-val primary">{{ isSite ? stats.override : rules.length }}</div>
      </div>
    </div>

    <t-table
      row-key="id"
      :data="pagedRules"
      :columns="tableColumns"
      :loading="loading"
      :pagination="tablePagination"
      :filter-value="tableFilterValue"
      hover
      size="medium"
      @page-change="onPageChange"
      @filter-change="onTableFilterChange"
    >
      <template #id="{ row }">
        <div class="rule-id-text">{{ row.id }}</div>
        <t-tag size="small" variant="light" theme="default">{{ row.since }}</t-tag>
      </template>

      <template #name="{ row }">
        <div class="rule-name">{{ row.name }}</div>
        <div v-if="row.cves && row.cves.length" class="cve-row">
          <t-tag
            v-for="cve in row.cves"
            :key="cve"
            size="small"
            variant="outline"
            theme="default"
            style="margin-right: 4px; font-family: monospace"
          >
            {{ cve }}
          </t-tag>
        </div>
        <div class="rule-summary">{{ row.summary }}</div>
      </template>

      <template #phase_label="{ row }">
        <t-tag size="small" theme="primary" variant="light">{{ row.phase_label }}</t-tag>
      </template>

      <template #risk_level="{ row }">
        <t-tag
          size="small"
          variant="light"
          :theme="row.risk_level >= 3 ? 'danger' : 'warning'"
        >
          {{ row.risk_level >= 3 ? '严重' : '高/中危' }}
        </t-tag>
      </template>

      <template #effective="{ row }">
        <t-tag
          size="small"
          variant="light"
          :theme="effectiveTheme(calcEffective(row))"
        >
          {{ effectiveLabel(calcEffective(row), row.phase === 'response') }}
        </t-tag>
        <div v-if="isSite" class="inherit-hint">
          {{ editActions[row.id] === 'inherit' ? '跟随全局' : '站点已覆写' }}
        </div>
      </template>

      <template #action_ctrl="{ row }">
        <t-radio-group
          v-model="editActions[row.id]"
          variant="default-filled"
          size="small"
        >
          <t-radio-button v-if="isSite" value="inherit">跟随全局</t-radio-button>
          <t-radio-button value="off">关闭</t-radio-button>
          <t-radio-button value="observe">观察</t-radio-button>
          <t-radio-button value="block">
            {{ row.phase === 'response' ? '脱敏/拦' : '拦截' }}
          </t-radio-button>
        </t-radio-group>
      </template>

      <template #op="{ row }">
        <t-link theme="primary" hover="color" @click="openDetail(row)">详情</t-link>
      </template>
    </t-table>

    <t-drawer
      :visible.sync="drawerVisible"
      :header="currentRule ? currentRule.id + ' · ' + currentRule.name : '规则详情'"
      size="480px"
      :footer="false"
      :z-index="3000"
    >
      <div v-if="currentRule" class="drawer-content">
        <div class="kv-row">
          <span class="kv-key">规则编码：</span>
          <code>{{ currentRule.id }}</code>（永久唯一，废弃不复用）
        </div>
        <div class="kv-row">
          <span class="kv-key">关联 CVE：</span>
          <template v-if="currentRule.cves && currentRule.cves.length">
            <t-tag
              v-for="c in currentRule.cves"
              :key="c"
              size="small"
              variant="outline"
              style="margin-right: 4px"
            >
              {{ c }}
            </t-tag>
          </template>
          <span v-else class="muted-text">无（通用安全加固）</span>
        </div>
        <div class="kv-row">
          <span class="kv-key">所属分类：</span>
          <span>{{ currentRule.category }}段 · {{ currentRule.category_name }}</span>
        </div>
        <div class="kv-row">
          <span class="kv-key">检测阶段：</span>
          <t-tag size="small" theme="primary" variant="light">{{ currentRule.phase_label }}</t-tag>
        </div>
        <div class="kv-row">
          <span class="kv-key">日志归组标签：</span>
          <code>专项防护:{{ currentRule.id }} {{ currentRule.short_name }}</code>
        </div>
        <t-divider />
        <div class="detail-section-title">检测原理与性能说明</div>
        <p class="detail-text">{{ currentRule.detail }}</p>
        <div class="detail-section-title">误报评估与建议</div>
        <t-alert theme="info" :message="currentRule.fp_tip" />
      </div>
    </t-drawer>

    <t-dialog
      :visible.sync="upgradeDialogVisible"
      header="内置专项防护规则库升级"
      width="760px"
      :footer="false"
      :z-index="3000"
    >
      <div v-if="upgradeInfo" class="upgrade-box">
        <div class="upgrade-meta">
          <span>当前版本：<strong>{{ upgradeInfo.current_version }}</strong></span>
          <span style="margin-left: 18px">最新版本：<strong>{{ upgradeInfo.latest_version }}</strong></span>
          <t-tag theme="success" variant="light" size="small" style="margin-left: 12px">
            Ed25519 签名已校验 ({{ upgradeInfo.key_id }})
          </t-tag>
        </div>

        <t-alert
          v-if="upgradeInfo.locked"
          theme="warning"
          style="margin-bottom: 12px"
          message="检测到 data/samwafspecrule/lock.txt，本地规则已被锁定，在线升级已禁用。如需恢复自动/在线升级，请移除 lock.txt。"
        />
        <t-alert
          v-else-if="!upgradeInfo.need_update"
          theme="success"
          style="margin-bottom: 12px"
          message="当前规则库已是最新版本，无需升级。"
        />
        <t-alert
          v-else
          theme="info"
          style="margin-bottom: 12px"
          :message="upgradeInfo.changelog || '检测到新版专项防护规则库，升级仅更新规则定义并热生效，保留您已配置的全局与站点策略。'"
        />

        <div v-if="upgradeInfo.changes && upgradeInfo.changes.length" class="changes-section">
          <div class="changes-title">本次规则库覆盖/变更明细（共 {{ upgradeInfo.changes.length }} 项）：</div>
          <div class="changes-list">
            <div v-for="c in upgradeInfo.changes" :key="c.id + c.change_type" class="change-item">
              <div class="change-head">
                <t-tag
                  size="small"
                  variant="light"
                  :theme="c.change_type === 'added' ? 'success' : (c.change_type === 'deprecated' ? 'default' : 'primary')"
                >
                  {{ c.change_type === 'added' ? '新增' : (c.change_type === 'deprecated' ? '废弃' : '优化') }}
                </t-tag>
                <code class="change-id">{{ c.id }}</code>
                <strong>{{ c.name }}</strong>
                <t-tag
                  v-for="cve in (c.cves || [])"
                  :key="cve"
                  size="small"
                  variant="outline"
                  theme="default"
                  style="font-family: monospace"
                >
                  {{ cve }}
                </t-tag>
              </div>
              <div v-if="c.summary" class="change-summary">{{ c.summary }}</div>
            </div>
          </div>
        </div>

        <div class="upgrade-footer">
          <t-button theme="default" @click="upgradeDialogVisible = false">关闭</t-button>
          <t-button
            v-if="upgradeInfo.need_update && !upgradeInfo.locked"
            theme="primary"
            :loading="applyingUpdate"
            @click="handleApplyUpdate"
          >
            立即升级并热生效
          </t-button>
        </div>
      </div>
    </t-dialog>
  </div>
</template>

<script lang="ts">
import Vue from 'vue';
import { allhost } from '@/apis/host';
import { hostDisplayLabel } from '@/utils/wafLabels';
import {
  wafSpecialRuleListApi,
  wafSpecialRuleSaveApi,
  wafSpecialRuleResetApi,
  wafSpecialRuleUpdateCheckApi,
  wafSpecialRuleUpdateApplyApi,
  wafSpecialRuleReloadApi,
} from '@/apis/special_rule';

export default Vue.extend({
  name: 'SpecialRulePanel',
  props: {
    propHostCode: {
      type: String,
      default: '',
    },
    lockedSite: {
      type: Boolean,
      default: false,
    },
    embed: {
      type: Boolean,
      default: false,
    },
  },
  data() {
    return {
      loading: false,
      saving: false,
      checkingUpdate: false,
      applyingUpdate: false,
      reloading: false,
      locked: false,
      upgradeDialogVisible: false,
      upgradeInfo: null as any,
      packVersion: '',
      upgradePolicy: 'recommended',
      selectedHostCode: '',
      hostOptions: [] as Array<{ label: string; value: string }>,
      categoryFilter: 'all',
      effectiveFilter: 'all',
      actionSettingFilter: 'all',
      keyword: '',
      rules: [] as any[],
      editActions: {} as Record<string, string>,
      pageCurrent: 1,
      pageSize: 10,
      drawerVisible: false,
      currentRule: null as any,
    };
  },
  computed: {
    isSite(): boolean {
      return this.selectedHostCode !== '';
    },
    tableColumns(): any[] {
      const actionFilterList = this.isSite
        ? [
            { label: '仅站点已覆写', value: 'override' },
            { label: '跟随全局', value: 'inherit' },
            { label: '设为拦截/脱敏', value: 'block' },
            { label: '设为观察', value: 'observe' },
            { label: '设为关闭', value: 'off' },
          ]
        : [
            { label: '设为拦截/脱敏', value: 'block' },
            { label: '设为观察', value: 'observe' },
            { label: '设为关闭', value: 'off' },
          ];
      return [
        { colKey: 'id', title: '规则编码', width: 150 },
        { colKey: 'name', title: '专项规则名称与关联 CVE', minWidth: 230 },
        { colKey: 'phase_label', title: '检测阶段', width: 140 },
        { colKey: 'risk_level', title: '风险', width: 75 },
        {
          colKey: 'effective',
          title: '实际生效',
          width: 120,
          filter: {
            type: 'single',
            resetValue: 'all',
            list: [
              { label: '拦截 / 脱敏', value: 'block' },
              { label: '观察模式', value: 'observe' },
              { label: '关闭', value: 'off' },
            ],
          },
        },
        {
          colKey: 'action_ctrl',
          title: '动作设置',
          width: 255,
          filter: {
            type: 'single',
            resetValue: 'all',
            list: actionFilterList,
          },
        },
        { colKey: 'op', title: '操作', width: 65 },
      ];
    },
    tableFilterValue(): Record<string, any> {
      return {
        effective: this.effectiveFilter === 'all' ? undefined : this.effectiveFilter,
        action_ctrl: this.actionSettingFilter === 'all' ? undefined : this.actionSettingFilter,
      };
    },
    filteredRules(): any[] {
      const kw = this.keyword.trim().toLowerCase();
      return this.rules.filter((r) => {
        if (this.categoryFilter !== 'all' && r.category !== this.categoryFilter) {
          return false;
        }
        const eff = this.calcEffective(r);
        if (this.effectiveFilter !== 'all' && eff !== this.effectiveFilter) {
          return false;
        }
        const actSetting = this.editActions[r.id] || (this.isSite ? 'inherit' : r.global_action);
        if (this.actionSettingFilter !== 'all') {
          if (this.actionSettingFilter === 'override') {
            if (!this.isSite || actSetting === 'inherit') return false;
          } else if (actSetting !== this.actionSettingFilter) {
            return false;
          }
        }
        if (kw) {
          const cveText = (r.cves || []).join(' ').toLowerCase();
          const hit =
            (r.id || '').toLowerCase().includes(kw) ||
            (r.name || '').toLowerCase().includes(kw) ||
            (r.summary || '').toLowerCase().includes(kw) ||
            cveText.includes(kw);
          if (!hit) return false;
        }
        return true;
      });
    },
    tablePagination(): any {
      const total = this.filteredRules.length;
      const maxPage = Math.max(1, Math.ceil(total / this.pageSize));
      const safeCurrent = Math.min(this.pageCurrent, maxPage);
      return {
        current: safeCurrent,
        pageSize: this.pageSize,
        total,
        pageSizeOptions: [10, 20, 50, 100],
        showJumper: true,
      };
    },
    pagedRules(): any[] {
      const { current, pageSize } = this.tablePagination;
      const start = (current - 1) * pageSize;
      return this.filteredRules.slice(start, start + pageSize);
    },
    stats(): { block: number; observe: number; off: number; override: number } {
      let block = 0;
      let observe = 0;
      let off = 0;
      let override = 0;
      this.rules.forEach((r) => {
        const eff = this.calcEffective(r);
        if (eff === 'block') block++;
        else if (eff === 'observe') observe++;
        else off++;
        if (this.isSite && this.editActions[r.id] && this.editActions[r.id] !== 'inherit') {
          override++;
        }
      });
      return { block, observe, off, override };
    },
  },
  watch: {
    propHostCode: {
      immediate: true,
      handler(val: string) {
        const nextCode = val ? String(val) : '';
        if (nextCode !== this.selectedHostCode || this.rules.length === 0) {
          this.selectedHostCode = nextCode;
          this.pageCurrent = 1;
          this.loadRules();
        }
      },
    },
    '$i18n.locale': function onLocaleChange() {
      this.loadRules();
    },
  },
  created() {
    if (!this.lockedSite) {
      this.loadHosts();
    }
  },
  methods: {
    // Old backend labels the global site as 全局网站:0; new backend may send it localized.
    isGlobalHost(h: any): boolean {
      if (!h) return true;
      if (h.global_host === 1 || h.pre_host === '全局网站:0') return true;
      const lbl = String(h.label || '').trim();
      if (!lbl) return false;
      const globalLabel = hostDisplayLabel('全局网站:0');
      return (
        lbl === '全局网站:0' ||
        lbl.startsWith('全局网站') ||
        (!!globalLabel && (lbl === globalLabel || lbl.startsWith(globalLabel))) ||
        /^(Global site|All sites)/i.test(lbl)
      );
    },
    async loadHosts() {
      try {
        const res: any = await allhost({});
        if (res && res.code === 0 && Array.isArray(res.data)) {
          this.hostOptions = res.data
            .filter((h: any) => h && h.value && h.value !== '0' && !this.isGlobalHost(h))
            .map((h: any) => ({ value: h.value, label: hostDisplayLabel(h.label || '') }));
        }
      } catch (e) {
        // ignore
      }
    },
    onScopeChange() {
      this.pageCurrent = 1;
      this.effectiveFilter = 'all';
      this.actionSettingFilter = 'all';
      this.loadRules();
    },
    resetPage() {
      this.pageCurrent = 1;
    },
    toggleEffectiveStat(val: string) {
      this.effectiveFilter = this.effectiveFilter === val ? 'all' : val;
      this.pageCurrent = 1;
    },
    toggleOverrideStat() {
      this.actionSettingFilter = this.actionSettingFilter === 'override' ? 'all' : 'override';
      this.pageCurrent = 1;
    },
    onTableFilterChange(filters: Record<string, any>) {
      this.effectiveFilter = filters && filters.effective ? filters.effective : 'all';
      this.actionSettingFilter = filters && filters.action_ctrl ? filters.action_ctrl : 'all';
      this.pageCurrent = 1;
    },
    onPageChange(pageInfo: { current: number; pageSize: number }) {
      this.pageCurrent = pageInfo.current;
      this.pageSize = pageInfo.pageSize;
    },
    async loadRules() {
      this.loading = true;
      try {
        const res: any = await wafSpecialRuleListApi({ host_code: this.selectedHostCode });
        if (res && res.code === 0 && res.data) {
          this.packVersion = res.data.pack_version || '';
          this.locked = !!res.data.locked;
          this.upgradePolicy = res.data.upgrade_policy || 'recommended';
          this.rules = res.data.rules || [];
          const nextMap: Record<string, string> = {};
          this.rules.forEach((r: any) => {
            nextMap[r.id] = this.isSite ? r.site_action || 'inherit' : r.global_action || 'observe';
          });
          this.editActions = nextMap;
        } else {
          this.$message.error((res && res.msg) || '加载专项防护规则失败');
        }
      } catch (e) {
        this.$message.error('加载专项防护规则异常');
      } finally {
        this.loading = false;
      }
    },
    calcEffective(row: any): string {
      const val = this.editActions[row.id];
      if (!this.isSite) return val || row.global_action;
      if (!val || val === 'inherit') return row.global_action;
      return val;
    },
    effectiveTheme(act: string): string {
      if (act === 'block') return 'danger';
      if (act === 'observe') return 'warning';
      return 'default';
    },
    effectiveLabel(act: string, isResp: boolean): string {
      if (act === 'block') return isResp ? '脱敏/拦截' : '拦截';
      if (act === 'observe') return '观察';
      return '关闭';
    },
    batchSetObserve() {
      const next: Record<string, string> = { ...this.editActions };
      this.rules.forEach((r) => {
        next[r.id] = 'observe';
      });
      this.editActions = next;
      this.$message.info('已批量切换为「观察」，点击「保存并热生效」后生效');
    },
    async handleSave() {
      this.saving = true;
      try {
        const res: any = await wafSpecialRuleSaveApi({
          host_code: this.selectedHostCode,
          actions: this.editActions,
          upgrade_policy: this.isSite ? '' : this.upgradePolicy,
        });
        if (res && res.code === 0) {
          this.$message.success(res.msg || '保存成功并已热生效');
          await this.loadRules();
          this.$emit('saved');
        } else {
          this.$message.error((res && res.msg) || '保存失败');
        }
      } catch (e) {
        this.$message.error('保存异常');
      } finally {
        this.saving = false;
      }
    },
    async handleReset() {
      try {
        const res: any = await wafSpecialRuleResetApi({ host_code: this.selectedHostCode });
        if (res && res.code === 0) {
          this.$message.success(res.msg || '已恢复默认配置');
          await this.loadRules();
          this.$emit('saved');
        } else {
          this.$message.error((res && res.msg) || '重置失败');
        }
      } catch (e) {
        this.$message.error('重置异常');
      }
    },
    openDetail(row: any) {
      this.currentRule = row;
      this.drawerVisible = true;
    },
    async handleCheckUpdate() {
      this.checkingUpdate = true;
      try {
        const res: any = await wafSpecialRuleUpdateCheckApi();
        if (res && res.code === 0 && res.data) {
          this.upgradeInfo = res.data;
          this.locked = !!res.data.locked;
          this.upgradeDialogVisible = true;
        } else {
          this.$message.error((res && res.msg) || '检查更新失败');
        }
      } catch (e) {
        this.$message.error('检查更新请求异常');
      } finally {
        this.checkingUpdate = false;
      }
    },
    async handleApplyUpdate() {
      this.applyingUpdate = true;
      try {
        const res: any = await wafSpecialRuleUpdateApplyApi();
        if (res && res.code === 0) {
          this.$message.success(res.msg || '规则库升级成功并已热生效');
          this.upgradeDialogVisible = false;
          await this.loadRules();
          this.$emit('saved');
        } else {
          this.$message.error((res && res.msg) || '规则库升级失败');
        }
      } catch (e) {
        this.$message.error('规则库升级请求异常');
      } finally {
        this.applyingUpdate = false;
      }
    },
    async handleReloadDisk() {
      this.reloading = true;
      try {
        const res: any = await wafSpecialRuleReloadApi();
        if (res && res.code === 0) {
          this.$message.success(res.msg || '已从本地重新加载并热生效');
          await this.loadRules();
          this.$emit('saved');
        } else {
          this.$message.error((res && res.msg) || '重新加载失败');
        }
      } catch (e) {
        this.$message.error('重新加载异常');
      } finally {
        this.reloading = false;
      }
    },
  },
});
</script>

<style lang="less" scoped>
.header-bar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 12px;
  flex-wrap: wrap;
  gap: 10px;
}
.page-title {
  font-size: 16px;
  font-weight: 600;
}
.header-actions {
  display: flex;
  gap: 8px;
}
.toolbar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 10px;
  margin-bottom: 12px;
}
.toolbar-left,
.toolbar-right {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 8px;
}
.scope-label {
  font-weight: 500;
  color: var(--td-text-color-secondary);
}
.stats-row {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: 12px;
  margin-bottom: 12px;
}
.stat-box {
  background: var(--td-bg-color-secondarycontainer);
  border: 1px solid var(--td-component-border);
  border-radius: 3px;
  padding: 10px 14px;
  transition: border-color 0.15s, background-color 0.15s;
  &.clickable {
    cursor: pointer;
    &:hover {
      border-color: #0052d9;
    }
  }
  &.is-active {
    border-color: #0052d9;
    background: #ecf2fe;
  }
}
.stat-label {
  font-size: 12px;
  color: var(--td-text-color-secondary);
}
.stat-val {
  font-size: 20px;
  font-weight: 700;
  margin-top: 2px;
  &.danger { color: #d54941; }
  &.warn { color: #e37318; }
  &.muted { color: rgba(0, 0, 0, 0.5); }
  &.primary { color: #0052d9; }
}
.rule-id-text {
  font-family: Consolas, Monaco, monospace;
  font-weight: 600;
  color: #003cab;
  margin-bottom: 4px;
}
.rule-name {
  font-weight: 600;
}
.cve-row {
  margin-top: 4px;
}
.rule-summary {
  font-size: 12px;
  color: var(--td-text-color-secondary);
  margin-top: 3px;
}
.inherit-hint {
  font-size: 11px;
  color: var(--td-text-color-placeholder);
  margin-top: 2px;
}
.drawer-content {
  font-size: 13px;
  .kv-row {
    margin-bottom: 10px;
  }
  .kv-key {
    color: var(--td-text-color-secondary);
    display: inline-block;
    width: 100px;
  }
  .muted-text {
    color: var(--td-text-color-placeholder);
  }
  .detail-section-title {
    font-weight: 600;
    margin: 12px 0 6px;
  }
  .detail-text {
    color: var(--td-text-color-secondary);
    line-height: 1.6;
  }
}
.upgrade-box {
  font-size: 13px;
  .upgrade-meta {
    display: flex;
    align-items: center;
    flex-wrap: wrap;
    margin-bottom: 12px;
  }
  .changes-title {
    font-weight: 600;
    margin-bottom: 8px;
  }
  .changes-list {
    max-height: 300px;
    overflow-y: auto;
    border: 1px solid var(--td-component-border);
    border-radius: 3px;
    padding: 8px 12px;
    background: var(--td-bg-color-secondarycontainer);
  }
  .change-item {
    padding: 6px 0;
    border-bottom: 1px dashed var(--td-component-border);
    &:last-child {
      border-bottom: none;
    }
  }
  .change-head {
    display: flex;
    align-items: center;
    flex-wrap: wrap;
    gap: 6px;
  }
  .change-id {
    font-family: Consolas, Monaco, monospace;
    color: #003cab;
    font-weight: 600;
  }
  .change-summary {
    font-size: 12px;
    color: var(--td-text-color-secondary);
    margin-top: 3px;
  }
  .upgrade-footer {
    margin-top: 16px;
    display: flex;
    justify-content: flex-end;
    gap: 8px;
  }
}
</style>
