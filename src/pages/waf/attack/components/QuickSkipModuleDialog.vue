<template>
  <t-dialog
    :visible.sync="dialogVisible"
    :header="$t('page.visit_log.detail.quick_skip.dialog_title')"
    width="660px"
    :confirm-btn="null"
    :cancel-btn="null"
    @close="handleClose"
  >
    <div class="qsm-wrap">
      <t-alert
        theme="info"
        :message="$t('page.visit_log.detail.quick_skip.banner_info')"
        class="qsm-alert"
      />
      <t-alert
        v-if="missingContentTypeHint"
        theme="warning"
        :message="$t('page.visit_log.detail.quick_skip.no_ct_binary_hint')"
        class="qsm-alert"
      />

      <t-form label-width="110px" :data="form">
        <t-form-item :label="$t('page.visit_log.detail.match_detail.label_host')">
          <span class="qsm-host">{{ hostDisplayLabel(hostName) || hostCode }}</span>
        </t-form-item>

        <t-form-item :label="$t('page.visit_log.detail.quick_skip.label_method')">
          <t-radio-group v-model="form.method">
            <t-radio v-if="defaultMethod" :value="defaultMethod">{{ defaultMethod }}</t-radio>
            <t-radio value="ANY">{{ $t('page.visit_log.detail.quick_skip.method_any') }}</t-radio>
          </t-radio-group>
        </t-form-item>

        <t-form-item :label="$t('page.visit_log.detail.match_detail.label_match_mode')">
          <t-radio-group v-model="form.match_mode" @change="onMatchModeChange">
            <t-radio value="prefix">{{ $t('page.visit_log.detail.match_detail.mode_prefix') }}</t-radio>
            <t-radio value="exact">{{ $t('page.visit_log.detail.match_detail.mode_exact') }}</t-radio>
          </t-radio-group>
        </t-form-item>

        <t-form-item :label="$t('page.visit_log.detail.match_detail.label_path')">
          <div class="qsm-col">
            <t-input v-model="form.url_path" />
            <div class="qsm-help">{{ $t('page.visit_log.detail.quick_skip.path_help') }}</div>
            <div v-if="pathError" class="qsm-err">{{ pathError }}</div>
          </div>
        </t-form-item>

        <t-form-item :label="$t('page.visit_log.detail.quick_skip.label_modules')">
          <div class="qsm-col">
            <t-checkbox-group v-model="form.modules" class="qsm-mods">
              <t-checkbox v-for="m in moduleOptions" :key="m.value" :value="m.value">
                {{ m.label }}
              </t-checkbox>
            </t-checkbox-group>
            <div class="qsm-help">{{ $t('page.visit_log.detail.quick_skip.modules_help') }}</div>
          </div>
        </t-form-item>

        <t-form-item :label="$t('page.visit_log.detail.match_detail.label_rule_name')">
          <div class="qsm-col">
            <t-input v-model="form.rule_name" :maxlength="100" />
            <div class="qsm-help">{{ $t('page.visit_log.detail.quick_skip.rule_chain_tip') }}</div>
          </div>
        </t-form-item>
      </t-form>

      <t-collapse v-model="collapseVal" borderless class="qsm-collapse">
        <t-collapse-panel value="grl" :header="$t('page.visit_log.detail.match_detail.grl_preview_title')">
          <pre class="qsm-grl">{{ grlPreview }}</pre>
        </t-collapse-panel>
      </t-collapse>

      <div class="qsm-footer">
        <t-button variant="text" theme="default" @click="goUrlWhiteList">
          {{ $t('page.visit_log.detail.quick_skip.fallback_url_white') }}
        </t-button>
        <div class="qsm-footer-right">
          <t-button variant="outline" theme="default" @click="handleClose">{{ $t('common.cancel') }}</t-button>
          <t-button
            theme="primary"
            :loading="submitting"
            :disabled="!!pathError || form.modules.length === 0"
            @click="handleConfirm"
          >
            {{ $t('page.visit_log.detail.quick_skip.confirm_btn') }}
          </t-button>
        </div>
      </div>
    </div>
  </t-dialog>
</template>

<script lang="ts">
import Vue from 'vue';
import { wafRuleAddApi } from '@/apis/rules';
import { hostDisplayLabel, ruleDisplayLabel } from '@/utils/wafLabels';

function escapeGrl(s: string): string {
  return String(s || '')
    .replace(/\\/g, '\\\\')
    .replace(/"/g, '\\"')
    .replace(/\r/g, '')
    .replace(/\n/g, '');
}

function genRuleIdent(): string {
  const hex = 'xxxxxxxxxxxx4xxxyxxxxxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    const v = c === 'x' ? r : (r & 0x3) | 0x8;
    return v.toString(16);
  });
  return 'R' + hex;
}

function inferPrefixPath(rawPath: string): string {
  const clean = (rawPath || '/').split('?')[0] || '/';
  const parts = clean.split('/').filter(Boolean);
  if (parts.length >= 2) {
    return '/' + parts[0] + '/';
  }
  return clean;
}

export default Vue.extend({
  name: 'QuickSkipModuleDialog',
  props: {
    visible: { type: Boolean, default: false },
    hostCode: { type: String, default: '' },
    hostName: { type: String, default: '' },
    rawUrl: { type: String, default: '' },
    rawMethod: { type: String, default: '' },
    rawHeader: { type: String, default: '' },
    ruleTitle: { type: String, default: '' },
    matchModule: { type: String, default: '' },
  },
  data() {
    return {
      submitting: false,
      collapseVal: ['grl'],
      ruleIdent: genRuleIdent(),
      form: {
        method: 'POST',
        match_mode: 'prefix',
        url_path: '/',
        modules: [] as string[],
        rule_name: '',
      },
    };
  },
  computed: {
    dialogVisible: {
      get(): boolean {
        return this.visible;
      },
      set(val: boolean) {
        this.$emit('update:visible', val);
      },
    },
    defaultMethod(): string {
      const m = String(this.rawMethod || '').trim().toUpperCase();
      return ['GET', 'POST', 'PUT', 'PATCH', 'DELETE'].includes(m) ? m : '';
    },
    missingContentTypeHint(): boolean {
      const m = this.defaultMethod;
      if (!['POST', 'PUT', 'PATCH'].includes(m)) return false;
      const hdr = String(this.rawHeader || '').toLowerCase();
      return !hdr.includes('content-type:');
    },
    moduleOptions() {
      return [
        { value: 'RCE', label: 'RCE (命令注入)' },
        { value: 'SQLI', label: 'SQLI (SQL注入)' },
        { value: 'OWASP', label: 'OWASP (CRS规则集)' },
        { value: 'XSS', label: 'XSS (跨站脚本)' },
        { value: 'DIR', label: 'DIR (目录穿越)' },
        { value: 'SCAN', label: 'SCAN (扫描工具)' },
        { value: 'SENSITIVE', label: 'SENSITIVE (敏感词)' },
        { value: 'UPLOAD', label: 'UPLOAD (上传检测)' },
      ];
    },
    pathError(): string {
      const p = (this.form.url_path || '').trim();
      if (!p || !p.startsWith('/')) {
        return String(this.$t('page.visit_log.detail.quick_skip.err_path_slash'));
      }
      if (p === '/') {
        return String(this.$t('page.visit_log.detail.quick_skip.err_path_root'));
      }
      if (/[?#\r\n]/.test(p)) {
        return String(this.$t('page.visit_log.detail.quick_skip.err_path_chars'));
      }
      return '';
    },
    grlPreview(): string {
      const p = escapeGrl((this.form.url_path || '').trim());
      const pathCond =
        this.form.match_mode === 'prefix'
          ? `MF.URL.HasPrefix("${p}")`
          : `(MF.URL == "${p}" || MF.URL.HasPrefix("${p}?"))`;
      const methodCond =
        this.form.method && this.form.method !== 'ANY'
          ? ` && MF.METHOD == "${escapeGrl(this.form.method)}"`
          : '';
      const mods = this.form.modules.map((m) => `"${m}"`).join(', ');
      const ruleName = escapeGrl(this.form.rule_name || `定向放行-${this.form.url_path}`);
      return `rule ${this.ruleIdent} "${ruleName}" salience 10 {\n    when\n        ${pathCond}${methodCond}\n    then\n        RF.Allow(${mods});\n}`;
    },
  },
  watch: {
    visible(val: boolean) {
      if (val) {
        this.initForm();
      }
    },
  },
  methods: {
    hostDisplayLabel(raw) {
      return hostDisplayLabel(raw, String(this.$i18n.locale || ''));
    },
    initForm() {
      this.ruleIdent = genRuleIdent();
      const cleanPath = (this.rawUrl || '/').split('?')[0] || '/';
      const prefix = inferPrefixPath(cleanPath);
      this.form.method = this.defaultMethod || 'ANY';
      this.form.match_mode = prefix !== cleanPath ? 'prefix' : 'exact';
      this.form.url_path = this.form.match_mode === 'prefix' ? prefix : cleanPath;

      const mods: string[] = [];
      const mm = String(this.matchModule || '').toUpperCase();
      const rt = String(this.ruleTitle || '');
      if (mm && ['RCE', 'SQLI', 'OWASP', 'XSS', 'DIR', 'SCAN', 'SENSITIVE', 'UPLOAD'].includes(mm)) {
        mods.push(mm);
      } else if (rt.startsWith('OWASP:')) {
        mods.push('OWASP');
      } else if (rt.startsWith('RCE:')) {
        mods.push('RCE');
      } else if (rt.includes('SQL')) {
        mods.push('SQLI');
      } else if (rt.includes('XSS')) {
        mods.push('XSS');
      } else if (/(scanner|сканер|сканирован)/.test(ruleDisplayLabel(rt, undefined, 'en_US').toLowerCase())) {
        mods.push('SCAN');
      }
      if (this.missingContentTypeHint) {
        ['RCE', 'SQLI', 'OWASP'].forEach((k) => {
          if (!mods.includes(k)) mods.push(k);
        });
      }
      if (mods.length === 0) {
        mods.push('RCE', 'SQLI');
      }
      this.form.modules = mods;
      this.form.rule_name = `定向放行-${mods.join('+')}-${this.form.url_path}`.slice(0, 100);
    },
    onMatchModeChange() {
      const cleanPath = (this.rawUrl || '/').split('?')[0] || '/';
      this.form.url_path = this.form.match_mode === 'prefix' ? inferPrefixPath(cleanPath) : cleanPath;
    },
    handleClose() {
      this.$emit('update:visible', false);
    },
    goUrlWhiteList() {
      this.handleClose();
      this.$router.push({ path: '/waf-host/wafurlallow' });
    },
    handleConfirm() {
      if (this.pathError || this.form.modules.length === 0 || !this.hostCode) return;
      this.submitting = true;
      const ruleName = (this.form.rule_name || `定向放行-${this.form.url_path}`).trim().slice(0, 100);
      const grl = this.grlPreview;
      const ruleJsonObj = {
        is_manual_rule: '1',
        rule_content: grl,
        rule_base: {
          salience: 10,
          rule_name: ruleName,
          rule_domain_code: this.hostCode,
        },
      };
      wafRuleAddApi({
        rule_code: '',
        rule_json: JSON.stringify(ruleJsonObj),
        is_manual_rule: 1,
        rule_content: grl,
        rule_status: 1,
      })
        .then((res: any) => {
          if (res.code === 0) {
            this.$message.success(String(this.$t('page.visit_log.detail.quick_skip.success_msg')));
            this.$emit('success');
            this.handleClose();
          } else {
            this.$message.warning(res.msg || String(this.$t('common.tips.save_fail')));
          }
        })
        .catch((err: any) => {
          this.$message.error(err?.message || String(this.$t('common.tips.save_fail')));
        })
        .finally(() => {
          this.submitting = false;
        });
    },
  },
});
</script>

<style lang="less" scoped>
.qsm-wrap {
  display: flex;
  flex-direction: column;
  gap: 10px;
}
.qsm-alert {
  margin-bottom: 2px;
}
.qsm-host {
  font-weight: 600;
}
.qsm-col {
  width: 100%;
}
.qsm-mods {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 8px 12px;
}
.qsm-help {
  font-size: 12px;
  color: var(--td-text-color-secondary);
  margin-top: 4px;
}
.qsm-err {
  font-size: 12px;
  color: var(--td-error-color);
  margin-top: 4px;
}
.qsm-collapse {
  margin-top: 4px;
}
.qsm-grl {
  margin: 0;
  padding: 10px 12px;
  background: var(--td-bg-color-secondarycontainer);
  border-radius: 3px;
  font-size: 12px;
  line-height: 1.5;
  white-space: pre-wrap;
  word-break: break-all;
}
.qsm-footer {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-top: 8px;
}
.qsm-footer-right {
  display: flex;
  gap: 8px;
}
</style>
