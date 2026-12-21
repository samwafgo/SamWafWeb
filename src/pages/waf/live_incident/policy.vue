<template>
  <div class="policy-page">
    <t-card :bordered="false" style="margin-bottom: 16px;">
      <div class="policy-hd">
        <div class="policy-title">{{ $t('liveIncident.policy_title') }}</div>
        <div style="display: flex; gap: 8px;">
          <t-button variant="outline" @click="$router.push({ name: 'DashboardLiveIncident' })">
            {{ $t('liveIncident.menu_archive') }}
          </t-button>
          <t-button theme="primary" :loading="saving" @click="handleSave">{{ $t('common.save') }}</t-button>
        </div>
      </div>
    </t-card>

    <div class="policy-grid">
      <!-- 左侧：阈值与防噪 -->
      <t-card :bordered="false" :title="$t('liveIncident.policy_sec1')" :subtitle="$t('liveIncident.policy_sec1_sub')">
        <div class="preset-row">
          <div
            v-for="p in presets"
            :key="p.key"
            :class="['preset-card', { active: form.preset === p.key }]"
            @click="applyPreset(p.key)"
          >
            <h4>{{ p.title }}</h4>
            <p>{{ p.desc }}</p>
          </div>
        </div>

        <div class="cfg-row">
          <div>
            <div class="cfg-lbl">{{ $t('liveIncident.cfg_sustained') }}</div>
            <div class="cfg-desc">{{ $t('liveIncident.cfg_sustained_desc') }}</div>
            <div class="cfg-inputs">
              <t-input-number v-model="form.attack_min_hits" :min="1" size="small" theme="normal" style="width: 110px;" />
              <t-input-number v-model="form.attack_cooldown_min" :min="1" size="small" theme="normal" style="width: 110px;" />
            </div>
          </div>
          <t-switch :value="form.enable_sustained_attack === 1" @change="(v) => (form.enable_sustained_attack = v ? 1 : 0)" />
        </div>

        <div class="cfg-row">
          <div>
            <div class="cfg-lbl">{{ $t('liveIncident.cfg_high_risk') }}</div>
            <div class="cfg-desc">{{ $t('liveIncident.cfg_high_risk_desc') }}</div>
            <div class="cfg-inputs">
              <t-input-number v-model="form.high_risk_min_hits" :min="1" size="small" theme="normal" style="width: 110px;" />
            </div>
          </div>
          <t-switch :value="form.enable_high_risk_attack === 1" @change="(v) => (form.enable_high_risk_attack = v ? 1 : 0)" />
        </div>

        <div class="cfg-row">
          <div>
            <div class="cfg-lbl">{{ $t('liveIncident.cfg_qps') }}</div>
            <div class="cfg-desc">{{ $t('liveIncident.cfg_qps_desc') }}</div>
            <div class="cfg-inputs">
              <t-input-number v-model="form.qps_multiplier" :min="1.2" :step="0.5" size="small" theme="normal" style="width: 110px;" />
              <t-input-number v-model="form.qps_min_abs" :min="1" size="small" theme="normal" style="width: 110px;" />
            </div>
          </div>
          <t-switch :value="form.enable_qps_spike === 1" @change="(v) => (form.enable_qps_spike = v ? 1 : 0)" />
        </div>

        <div class="cfg-row">
          <div>
            <div class="cfg-lbl">{{ $t('liveIncident.cfg_bw') }}</div>
            <div class="cfg-desc">{{ $t('liveIncident.cfg_bw_desc') }}</div>
            <div class="cfg-inputs">
              <t-input-number v-model="form.bw_multiplier" :min="1.2" :step="0.5" size="small" theme="normal" style="width: 110px;" />
              <t-input-number v-model="form.bw_min_abs_mbps" :min="0.1" :step="0.5" size="small" theme="normal" style="width: 110px;" />
            </div>
          </div>
          <t-switch :value="form.enable_bw_spike === 1" @change="(v) => (form.enable_bw_spike = v ? 1 : 0)" />
        </div>

        <div class="cfg-row">
          <div>
            <div class="cfg-lbl">{{ $t('liveIncident.cfg_hysteresis') }}</div>
            <div class="cfg-desc">{{ $t('liveIncident.cfg_hysteresis_desc') }}</div>
            <div class="cfg-inputs">
              <t-input-number v-model="form.recover_multiplier" :min="1.0" :step="0.1" size="small" theme="normal" style="width: 100px;" />
              <t-input-number v-model="form.recover_hold_min" :min="1" size="small" theme="normal" style="width: 100px;" />
              <t-input-number v-model="form.baseline_window_min" :min="5" :max="60" size="small" theme="normal" style="width: 100px;" />
            </div>
          </div>
        </div>
      </t-card>

      <!-- 右侧：开始/恢复事件通知联动 -->
      <t-card :bordered="false" :title="$t('liveIncident.policy_sec2')" :subtitle="$t('liveIncident.policy_sec2_sub')">
        <div class="cfg-row">
          <div>
            <div class="cfg-lbl">{{ $t('liveIncident.cfg_notify_start') }}</div>
            <div class="cfg-desc">{{ $t('liveIncident.cfg_notify_start_desc') }}</div>
          </div>
          <t-switch :value="form.notify_on_start === 1" @change="(v) => (form.notify_on_start = v ? 1 : 0)" />
        </div>

        <div class="cfg-row">
          <div>
            <div class="cfg-lbl">{{ $t('liveIncident.cfg_notify_recover') }}</div>
            <div class="cfg-desc">{{ $t('liveIncident.cfg_notify_recover_desc') }}</div>
          </div>
          <t-switch :value="form.notify_on_recover === 1" @change="(v) => (form.notify_on_recover = v ? 1 : 0)" />
        </div>

        <div class="cfg-row" style="flex-direction: column; align-items: stretch;">
          <div class="cfg-lbl" style="margin-bottom: 8px;">{{ $t('liveIncident.cfg_channels') }}</div>
          <t-checkbox-group v-if="channels.length > 0" v-model="selectedChannels">
            <t-checkbox v-for="ch in channels" :key="ch.id" :value="ch.id">
              {{ ch.name }} ({{ ch.type }})
            </t-checkbox>
          </t-checkbox-group>
          <div v-else class="cfg-desc">{{ $t('liveIncident.cfg_channels_empty') }}</div>
        </div>

        <div style="margin-top: 14px;">
          <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 8px;">
            <b>{{ $t('liveIncident.preview_title') }}</b>
            <div style="display: flex; gap: 6px;">
              <t-button size="small" :theme="previewKind === 'start' ? 'primary' : 'default'" @click="previewKind = 'start'">
                {{ $t('liveIncident.preview_start') }}
              </t-button>
              <t-button size="small" :theme="previewKind === 'recover' ? 'primary' : 'default'" @click="previewKind = 'recover'">
                {{ $t('liveIncident.preview_recover') }}
              </t-button>
            </div>
          </div>
          <div :class="['msg-preview', previewKind]">
            <template v-if="previewKind === 'start'">
              <div style="font-weight: 700; color: var(--td-error-color); margin-bottom: 6px;">
                [SamWaf] api.xxxx.com · {{ $t('liveIncident.badge_spike') }}
              </div>
              <div>QPS: 342 req/s (Base 48, +612%) · Bandwidth: 18.6 MB/s (Base 2.4 MB/s)</div>
              <div>Mix: 91% Normal / 9% Blocked</div>
            </template>
            <template v-else>
              <div style="font-weight: 700; color: var(--td-success-color); margin-bottom: 6px;">
                [SamWaf] shop.xxxx.com · {{ $t('liveIncident.badge_recovered') }}
              </div>
              <div>19:12:05 → 19:23:13 (11m 08s)</div>
              <div>Peak: 410 QPS / 24.5 MB/s · Mix: 76% CC Blocked</div>
            </template>
          </div>
        </div>
      </t-card>
    </div>
  </div>
</template>

<script lang="ts">
import Vue from 'vue';
import { getLiveIncidentPolicyApi, saveLiveIncidentPolicyApi } from '@/apis/liveIncident';
import { getNotifyChannelList } from '@/apis/notify_channel';

export default Vue.extend({
  name: 'LiveIncidentPolicy',
  data() {
    return {
      saving: false,
      previewKind: 'start',
      channels: [] as any[],
      selectedChannels: [] as string[],
      form: {
        preset: 'standard',
        enable_sustained_attack: 1,
        enable_high_risk_attack: 1,
        enable_qps_spike: 1,
        enable_bw_spike: 1,
        attack_min_hits: 20,
        attack_cooldown_min: 3,
        high_risk_min_hits: 5,
        qps_multiplier: 3.0,
        qps_min_abs: 20,
        bw_multiplier: 3.0,
        bw_min_abs_mbps: 2.0,
        recover_multiplier: 1.5,
        recover_hold_min: 3,
        baseline_window_min: 60,
        notify_on_start: 1,
        notify_on_recover: 1,
        notify_channel_ids: '[]',
      },
    };
  },
  computed: {
    presets(): Array<{ key: string; title: string; desc: string }> {
      return [
        { key: 'sensitive', title: String(this.$t('liveIncident.preset_sensitive')), desc: String(this.$t('liveIncident.preset_sensitive_desc')) },
        { key: 'standard', title: String(this.$t('liveIncident.preset_standard')), desc: String(this.$t('liveIncident.preset_standard_desc')) },
        { key: 'relaxed', title: String(this.$t('liveIncident.preset_relaxed')), desc: String(this.$t('liveIncident.preset_relaxed_desc')) },
      ];
    },
  },
  mounted() {
    this.loadPolicy();
    this.loadChannels();
  },
  methods: {
    async loadPolicy() {
      const res: any = await getLiveIncidentPolicyApi();
      if (res && res.code === 0 && res.data) {
        this.form = { ...this.form, ...res.data };
        try {
          const parsed = JSON.parse(this.form.notify_channel_ids || '[]');
          this.selectedChannels = Array.isArray(parsed) ? parsed : [];
        } catch (e) {
          this.selectedChannels = [];
        }
      }
    },
    async loadChannels() {
      try {
        const res: any = await getNotifyChannelList({ pageIndex: 1, pageSize: 100 });
        if (res && res.code === 0 && res.data && Array.isArray(res.data.list)) {
          this.channels = res.data.list.filter((c: any) => c.status === 1);
        }
      } catch (e) {
        // ignore
      }
    },
    applyPreset(key: string) {
      this.form.preset = key;
      const map: Record<string, any> = {
        sensitive: { attack_min_hits: 10, attack_cooldown_min: 2, high_risk_min_hits: 3, qps_multiplier: 2.0, qps_min_abs: 10, bw_multiplier: 2.0, bw_min_abs_mbps: 1.0 },
        standard: { attack_min_hits: 20, attack_cooldown_min: 3, high_risk_min_hits: 5, qps_multiplier: 3.0, qps_min_abs: 20, bw_multiplier: 3.0, bw_min_abs_mbps: 2.0 },
        relaxed: { attack_min_hits: 50, attack_cooldown_min: 5, high_risk_min_hits: 10, qps_multiplier: 5.0, qps_min_abs: 50, bw_multiplier: 5.0, bw_min_abs_mbps: 5.0 },
      };
      if (map[key]) {
        this.form = { ...this.form, ...map[key] };
      }
    },
    async handleSave() {
      this.saving = true;
      try {
        const payload = {
          ...this.form,
          notify_channel_ids: JSON.stringify(this.selectedChannels),
        };
        const res: any = await saveLiveIncidentPolicyApi(payload);
        if (res && res.code === 0) {
          this.$message.success(String(this.$t('liveIncident.save_success')));
        } else {
          this.$message.error((res && res.msg) || 'Error');
        }
      } finally {
        this.saving = false;
      }
    },
  },
});
</script>

<style lang="less" scoped>
.policy-hd {
  display: flex;
  justify-content: space-between;
  align-items: center;
}
.policy-title {
  font-size: 16px;
  font-weight: 600;
}
.policy-grid {
  display: grid;
  grid-template-columns: 1.3fr 1fr;
  gap: 16px;
  align-items: start;
}
.preset-row {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 10px;
  margin-bottom: 14px;
}
.preset-card {
  border: 1px solid var(--td-component-border, #e7e7e7);
  border-radius: 6px;
  padding: 10px;
  cursor: pointer;
  h4 {
    margin: 0 0 4px;
    font-size: 13px;
  }
  p {
    margin: 0;
    font-size: 11.5px;
    color: var(--td-text-color-secondary);
  }
  &.active {
    border-color: var(--td-brand-color, #0052d9);
    background: var(--td-brand-color-1, #ecf2fe);
  }
}
.cfg-row {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 12px 0;
  border-bottom: 1px solid var(--td-component-border, #f0f0f0);
  gap: 12px;
  &:last-child {
    border-bottom: none;
  }
}
.cfg-lbl {
  font-weight: 500;
  font-size: 13px;
}
.cfg-desc {
  font-size: 12px;
  color: var(--td-text-color-secondary);
  margin-top: 2px;
}
.cfg-inputs {
  display: flex;
  gap: 8px;
  margin-top: 8px;
  flex-wrap: wrap;
}
.msg-preview {
  background: var(--td-bg-color-secondarycontainer, #f5f6f8);
  border: 1px solid var(--td-component-border, #e7e7e7);
  border-top: 3px solid var(--td-error-color, #d54941);
  border-radius: 6px;
  padding: 12px;
  font-size: 12.5px;
  line-height: 1.6;
  &.recover {
    border-top-color: var(--td-success-color, #2ba471);
  }
}
@media (max-width: 1100px) {
  .policy-grid {
    grid-template-columns: 1fr;
  }
}
</style>
