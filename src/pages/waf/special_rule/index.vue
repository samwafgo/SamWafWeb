<template>
  <div>
    <t-card :bordered="false" class="list-card-container">
      <special-rule-panel :prop-host-code="routeHostCode" />
    </t-card>
  </div>
</template>

<script lang="ts">
import Vue from 'vue';
import SpecialRulePanel from './components/SpecialRulePanel.vue';

export default Vue.extend({
  name: 'WafSpecialRule',
  components: { SpecialRulePanel },
  data() {
    return {
      routeHostCode: '',
    };
  },
  watch: {
    '$route.query.host_code': {
      immediate: true,
      handler(val: any) {
        this.routeHostCode = val ? String(val) : '';
      },
    },
  },
  activated() {
    this.routeHostCode =
      this.$route.query && this.$route.query.host_code ? String(this.$route.query.host_code) : '';
  },
});
</script>
