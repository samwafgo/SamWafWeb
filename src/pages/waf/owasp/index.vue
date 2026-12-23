<template>
  <div>
    <t-card class="list-card-container">
      <help-block :summary="$t('page.owasp.alert_message')" doc="guide/Owasp" />
      <t-tabs v-model="activeTab" theme="card">
        <t-tab-panel value="rules" :label="$t('page.owasp.tab_rules')">
          <rules-tab v-if="activeTab === 'rules'" :init-keyword="rulesInitKeyword" @ready="rulesInitKeyword = ''" @go-tuning="onGoTuning" @go-custom-ext="onGoCustomExt" />
        </t-tab-panel>
        <t-tab-panel value="custom_ext" :label="$t('page.owasp.tab_custom_ext')">
          <custom-ext-tab v-if="activeTab === 'custom_ext'" :init-file="customExtInitFile" />
        </t-tab-panel>
        <t-tab-panel value="tuning" :label="$t('page.owasp.tab_tuning')">
          <tuning-tab v-if="activeTab === 'tuning'" />
        </t-tab-panel>
        <t-tab-panel value="hit_stats" :label="$t('page.owasp.tab_hit_stats')">
          <hit-stats-tab v-if="activeTab === 'hit_stats'" @go-rule="onGoRule" />
        </t-tab-panel>
        <t-tab-panel value="upgrade" :label="$t('page.owasp.tab_upgrade')">
          <upgrade-tab v-if="activeTab === 'upgrade'" />
        </t-tab-panel>
        <t-tab-panel value="sandbox" :label="$t('page.owasp.tab_sandbox')">
          <sandbox-tab v-if="activeTab === 'sandbox'" @switch-tab="activeTab = $event" />
        </t-tab-panel>
        <t-tab-panel value="changelog" :label="$t('page.owasp.tab_changelog')">
          <change-log-tab v-if="activeTab === 'changelog'" @go-rule="onGoRule" />
        </t-tab-panel>
        <t-tab-panel value="usage" :label="$t('page.owasp.tab_usage')">
          <usage-tab v-if="activeTab === 'usage'" />
        </t-tab-panel>
      </t-tabs>
    </t-card>
  </div>
</template>

<script lang="ts">
import Vue from 'vue';
import RulesTab from './components/RulesTab.vue';
import CustomExtTab from './components/CustomExtTab.vue';
import TuningTab from './components/TuningTab.vue';
import UpgradeTab from './components/UpgradeTab.vue';
import SandboxTab from './components/SandboxTab.vue';
import ChangeLogTab from './components/ChangeLogTab.vue';
import UsageTab from './components/UsageTab.vue';
import HitStatsTab from './components/HitStatsTab.vue';

export default Vue.extend({
  name: 'OwaspManage',
  components: { RulesTab, CustomExtTab, TuningTab, UpgradeTab, SandboxTab, ChangeLogTab, UsageTab, HitStatsTab },
  data() {
    return {
      activeTab: 'rules',
      rulesInitKeyword: '',
      customExtInitFile: '',
    };
  },
  mounted() {
    const tab = this.$route.query.tab as string;
    if (tab) {
      this.activeTab = tab;
    }
  },
  methods: {
    onGoRule(ruleId: number) {
      this.rulesInitKeyword = String(ruleId);
      this.activeTab = 'rules';
    },
    onGoTuning(_varName: string) {
      this.activeTab = 'tuning';
    },
    onGoCustomExt(file: string) {
      this.customExtInitFile = file || '';
      this.activeTab = 'custom_ext';
    },
  },
});
</script>

<style lang="less" scoped>
.list-card-container {
  padding-bottom: 16px;
}
</style>
