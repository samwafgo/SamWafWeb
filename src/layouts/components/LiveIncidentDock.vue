<template>
  <div class="live-incident-root">
    <!-- 全站右边缘常驻入口（不与右下角 AI 助手冲突；可在系统参数 live_incident_dock_enable 关闭） -->
    <div v-if="dockEnabled" class="edge-dock">
      <div class="edge-hover-card">
        <template v-if="activeList.length > 0">
          <div class="edge-hover-title">
            <span>{{ $t('liveIncident.dock_hover_active', { count: activeList.length }) }}</span>
            <span class="edge-hover-link" @click="openDrawer">{{ $t('liveIncident.dock_hover_expand') }} ›</span>
          </div>
          <div
            v-for="item in activeList.slice(0, 3)"
            :key="item.id"
            :class="['edge-hover-item', { warn: item.severity === 'warn' }]"
            @click="openDrawer"
          >
            <div class="edge-hover-site">{{ item.host }} · {{ eventBadgeText(item) }}</div>
            <div class="edge-hover-meta">
              <template v-if="item.category === 'attack'">
                {{ formatIPWithGeo(item) }} · {{ $t('liveIncident.lbl_hits', { count: item.hit_count }) }} · {{ fmtDuration(calcElapsed(item)) }}
              </template>
              <template v-else>
                QPS {{ item.qps_current }} · {{ item.bw_current_mbps }} MB/s · {{ fmtDuration(calcElapsed(item)) }}
              </template>
            </div>
          </div>
        </template>
        <template v-else>
          <div class="edge-hover-title">
            <span>{{ $t('liveIncident.dock_calm_title') }}</span>
            <span style="color: var(--td-success-color);">● OK</span>
          </div>
          <div class="edge-hover-calm-desc">{{ $t('liveIncident.dock_calm_desc') }}</div>
        </template>
      </div>

      <button
        type="button"
        :class="['edge-dock-btn', { calm: activeList.length === 0, warn: activeList.length > 0 && !hasDanger }]"
        @click="openDrawer"
      >
        <span :class="['pulse-dot', activeList.length === 0 ? 'ok' : hasDanger ? 'danger' : 'warn']" />
        <span class="edge-dock-count">
          {{ activeList.length > 0 ? activeList.length : $t('liveIncident.dock_calm') }}
        </span>
        <span class="edge-dock-label">{{ $t('liveIncident.dock_label') }}</span>
      </button>
    </div>

    <!-- 右侧滑出抽屉 -->
    <t-drawer
      :visible.sync="drawerVisible"
      size="480px"
      :footer="false"
      :header="false"
      class="live-incident-drawer"
    >
      <div class="drawer-shell">
        <div class="drawer-hd">
          <div class="drawer-title-wrap">
            <span class="drawer-title">{{ $t('liveIncident.drawer_title') }}</span>
            <span class="ws-pill">● {{ $t('liveIncident.ws_live') }}</span>
          </div>
          <div class="drawer-hd-actions">
            <t-button size="small" variant="outline" @click="goPolicy">
              {{ $t('liveIncident.btn_policy') }}
            </t-button>
            <t-button size="small" variant="text" shape="square" @click="drawerVisible = false">✕</t-button>
          </div>
        </div>

        <div class="drawer-filters">
          <div class="filter-tabs">
            <button
              v-for="tab in filterTabs"
              :key="tab.value"
              type="button"
              :class="['filter-tab', { active: activeFilter === tab.value }]"
              @click="activeFilter = tab.value"
            >
              {{ tab.label }}
            </button>
          </div>
          <div class="filter-row-2">
            <t-select
              v-model="selectedHostCode"
              size="small"
              filterable
              clearable
              :placeholder="$t('liveIncident.filter_site_all')"
              style="flex: 1;"
            >
              <t-option v-for="h in hostOptions" :key="h.value" :value="h.value" :label="h.label" />
            </t-select>
            <span class="dedup-hint">{{ $t('liveIncident.dedup_hint') }}</span>
          </div>
        </div>

        <div class="drawer-body">
          <template v-if="filteredActive.length > 0">
            <div class="section-label">
              <span>{{ $t('liveIncident.sec_active') }}</span>
              <span>{{ filteredActive.length }}</span>
            </div>
            <div
              v-for="item in filteredActive"
              :key="item.id"
              :class="['event-card', item.severity === 'warn' ? 'warn' : 'danger']"
            >
              <div class="ev-head">
                <div class="ev-tags">
                  <t-tag size="small" :theme="item.severity === 'warn' ? 'warning' : 'danger'" variant="light">
                    ● {{ eventBadgeText(item) }}
                  </t-tag>
                  <t-tag v-if="item.rule_summary" size="small" theme="default" variant="light">
                    {{ item.rule_summary }}
                  </t-tag>
                  <t-tag
                    v-if="item.category === 'attack' && item.event_type !== 'distributed_attack' && getIPBlockState(item.host_code, item.client_ip)"
                    size="small"
                    theme="success"
                    variant="light"
                  >
                    ✓ {{ ipBlockStateLabel(getIPBlockState(item.host_code, item.client_ip)) }}
                  </t-tag>
                </div>
                <span class="ev-timer">
                  {{ $t('liveIncident.duration_ongoing', { time: fmtDuration(calcElapsed(item)) }) }}
                </span>
              </div>

              <template v-if="item.category === 'attack'">
                <div class="ev-title">
                  <span class="ev-site">{{ item.host }}</span> · <code>{{ item.client_ip }}</code>
                  <span v-if="item.geo && item.event_type !== 'distributed_attack'" class="ev-geo">({{ item.geo }})</span>
                </div>
                <div class="ev-meta">
                  <div>
                    <template v-if="item.event_type !== 'distributed_attack'">
                      {{ $t('liveIncident.lbl_source') }}: {{ item.geo || '-' }} ·
                    </template>
                    {{ $t('liveIncident.lbl_started') }} {{ fmtTime(item.started_at) }}
                  </div>
                  <div>
                    <b style="color: var(--td-error-color);">{{ $t('liveIncident.lbl_hits', { count: item.hit_count }) }}</b> ·
                    {{ $t('liveIncident.lbl_rate', { cur: item.current_rate, peak: item.peak_rate }) }}
                  </div>
                </div>
              </template>

              <template v-else>
                <div class="ev-title">
                  <span class="ev-site">{{ item.host }}</span> · {{ item.rule_summary || $t('liveIncident.badge_spike') }}
                </div>
                <div class="dual-metric">
                  <div class="metric-box">
                    <div class="metric-box-lbl">{{ $t('liveIncident.lbl_qps_cur') }}</div>
                    <div class="metric-box-val">{{ item.qps_current }} <small>req/s</small></div>
                    <div class="metric-box-sub">
                      {{ $t('liveIncident.lbl_base_peak', { base: item.qps_baseline, peak: item.qps_peak }) }}
                    </div>
                  </div>
                  <div class="metric-box">
                    <div class="metric-box-lbl">{{ $t('liveIncident.lbl_bw_cur') }}</div>
                    <div class="metric-box-val">{{ item.bw_current_mbps }} <small>MB/s</small></div>
                    <div class="metric-box-sub">
                      {{ $t('liveIncident.lbl_base_peak', { base: item.bw_baseline_mbps, peak: item.bw_peak_mbps }) }}
                    </div>
                  </div>
                </div>
                <div class="attr-bar-wrap">
                  <div class="attr-bar-head">
                    <span>{{ $t('liveIncident.lbl_attr', { normal: item.normal_pct }) }}</span>
                    <span style="color: var(--td-error-color);">
                      {{ $t('liveIncident.lbl_attr_attack', { attack: item.attack_pct }) }}
                    </span>
                  </div>
                  <div class="attr-bar">
                    <div class="attr-normal" :style="{ width: `${item.normal_pct}%` }" />
                    <div class="attr-attack" :style="{ width: `${item.attack_pct}%` }" />
                  </div>
                </div>
              </template>

              <div class="ev-actions">
                <div class="ev-actions-left">
                  <t-button
                    v-if="item.category === 'attack' && item.event_type !== 'distributed_attack' && item.client_ip"
                    size="small"
                    theme="danger"
                    variant="outline"
                    :disabled="bannedIds[item.id]"
                    @click="openBanDialog(item)"
                  >
                    {{ bannedIds[item.id] ? $t('liveIncident.btn_banned') : $t('liveIncident.btn_ban_ip') }}
                  </t-button>
                  <t-button
                    v-if="item.event_type === 'distributed_attack'"
                    size="small"
                    theme="danger"
                    variant="outline"
                    @click="openDistDialog(item)"
                  >
                    {{ $t('liveIncident.btn_dist_top_ips') }}
                  </t-button>
                  <t-button
                    v-if="item.event_type === 'distributed_attack'"
                    size="small"
                    theme="warning"
                    variant="outline"
                    @click="jumpToCC(item)"
                  >
                    {{ $t('liveIncident.btn_dist_cc') }}
                  </t-button>
                  <t-button size="small" variant="outline" @click="jumpToLogs(item)">
                    {{ $t('liveIncident.btn_view_logs') }}
                  </t-button>
                  <t-button size="small" variant="text" @click="handleMute(item)">
                    {{ $t('liveIncident.btn_mute') }}
                  </t-button>
                </div>
                <span class="notify-status" @click="openDetail(item)">
                  {{ notifySummaryText(item) }} ›
                </span>
              </div>
            </div>
          </template>
          <div v-else-if="activeFilter === 'all' || activeFilter === 'active'" class="empty-calm-box">
            <div class="empty-calm-title">{{ $t('liveIncident.empty_active_title') }}</div>
            <div class="empty-calm-desc">{{ $t('liveIncident.empty_active_desc') }}</div>
          </div>

          <div class="section-label mt">
            <span>{{ $t('liveIncident.sec_recovered') }}</span>
            <span>{{ filteredRecent.length }}</span>
          </div>
          <template v-if="filteredRecent.length > 0">
            <div v-for="item in filteredRecent" :key="item.id" class="event-card recovered">
              <div class="ev-head">
                <div class="ev-tags">
                  <t-tag size="small" theme="success" variant="light">✓ {{ eventBadgeText(item) }}</t-tag>
                  <t-tag v-if="item.rule_summary" size="small" theme="default" variant="light">
                    {{ item.rule_summary }}
                  </t-tag>
                  <t-tag
                    v-if="item.category === 'attack' && item.event_type !== 'distributed_attack' && getIPBlockState(item.host_code, item.client_ip)"
                    size="small"
                    theme="success"
                    variant="light"
                  >
                    ✓ {{ ipBlockStateLabel(getIPBlockState(item.host_code, item.client_ip)) }}
                  </t-tag>
                </div>
                <span class="ev-timer">
                  {{ $t('liveIncident.duration_total', { time: fmtDuration(item.duration_sec) }) }}
                </span>
              </div>
              <div class="ev-title">
                <span class="ev-site">{{ item.host }}</span>
                <span v-if="item.client_ip">
                  · <code>{{ item.client_ip }}</code>
                  <span v-if="item.geo && item.event_type !== 'distributed_attack'" class="ev-geo">({{ item.geo }})</span>
                </span>
              </div>
              <div class="recover-timeline">
                <span>{{ fmtTime(item.started_at) }} → {{ fmtTime(item.recovered_at || item.last_seen_at) }}</span>
                <b>{{ $t('liveIncident.duration_total', { time: fmtDuration(item.duration_sec) }) }}</b>
              </div>
              <div class="ev-meta">{{ item.summary }}</div>
              <div class="ev-actions">
                <div class="ev-actions-left">
                  <t-button
                    v-if="item.category === 'attack' && item.event_type !== 'distributed_attack' && item.client_ip"
                    size="small"
                    theme="danger"
                    variant="outline"
                    :disabled="bannedIds[item.id]"
                    @click="openBanDialog(item)"
                  >
                    {{ bannedIds[item.id] ? $t('liveIncident.btn_banned') : $t('liveIncident.btn_ban_ip_after') }}
                  </t-button>
                  <t-button
                    v-if="item.event_type === 'distributed_attack'"
                    size="small"
                    variant="outline"
                    @click="openDistDialog(item)"
                  >
                    {{ $t('liveIncident.btn_dist_top_ips') }}
                  </t-button>
                  <t-button size="small" variant="outline" @click="jumpToLogs(item)">
                    {{ $t('liveIncident.btn_view_logs') }}
                  </t-button>
                </div>
                <span class="notify-status" @click="openDetail(item)">
                  {{ notifySummaryText(item) }} ›
                </span>
              </div>
            </div>
          </template>
          <div v-else class="empty-recent-text">{{ $t('liveIncident.empty_recent') }}</div>
        </div>

        <div class="drawer-ft">
          <span>{{ $t('liveIncident.filter_active') }}: {{ activeList.length }}</span>
          <t-button variant="text" theme="primary" size="small" @click="goArchive">
            {{ $t('liveIncident.btn_archive') }} →
          </t-button>
        </div>
      </div>
    </t-drawer>

    <!-- 一键封禁 IP 弹窗（支持 WAF 应用层 vs 系统层防火墙 + 区别与风险提示） -->
    <t-dialog
      :visible.sync="banDialogVisible"
      :header="$t('liveIncident.ban_dialog_title')"
      :confirm-btn="$t('liveIncident.ban_confirm')"
      width="560px"
      @confirm="confirmBanIP"
    >
      <div v-if="banTarget" class="ban-form">
        <div class="ban-info-box">
          <div class="ban-info-row">
            <span>{{ $t('liveIncident.ban_ip_label') }}:</span>
            <b style="color: var(--td-error-color);">{{ formatIPWithGeo(banTarget) }}</b>
          </div>
          <div class="ban-info-row">
            <span>{{ $t('liveIncident.ban_site_label') }}:</span>
            <b>{{ banTarget.host }}</b>
          </div>
        </div>

        <div style="margin-top: 12px;">
          <div class="ban-field-lbl">{{ $t('liveIncident.ban_layer_label') }}</div>
          <div class="layer-cards">
            <div
              :class="['layer-card', { active: banLayer === 'waf' }]"
              @click="banLayer = 'waf'"
            >
              <div class="layer-card-hd">
                <span class="layer-radio">{{ banLayer === 'waf' ? '●' : '○' }}</span>
                <b>{{ $t('liveIncident.ban_layer_waf') }}</b>
              </div>
              <div class="layer-card-desc">{{ $t('liveIncident.ban_layer_waf_desc') }}</div>
            </div>
            <div
              :class="['layer-card', 'fw', { active: banLayer === 'firewall', disabled: !fwSupported }]"
              @click="fwSupported && (banLayer = 'firewall')"
            >
              <div class="layer-card-hd">
                <span class="layer-radio">{{ banLayer === 'firewall' ? '●' : '○' }}</span>
                <b>{{ $t('liveIncident.ban_layer_fw') }}</b>
              </div>
              <div class="layer-card-desc">
                {{ fwSupported ? $t('liveIncident.ban_layer_fw_desc') : (fwReason || $t('liveIncident.ban_layer_fw_unsupported')) }}
              </div>
            </div>
          </div>
          <t-alert
            v-if="banLayer === 'firewall'"
            theme="warning"
            :message="$t('liveIncident.ban_layer_fw_warn')"
            style="margin-top: 10px;"
          />
        </div>

        <div v-if="banLayer === 'firewall'" style="margin-top: 12px;">
          <div class="ban-field-lbl">{{ $t('liveIncident.ban_expire_label') }}</div>
          <t-radio-group v-model="banExpireSec" variant="default-filled" size="small">
            <t-radio-button :value="3600">{{ $t('liveIncident.ban_expire_1h') }}</t-radio-button>
            <t-radio-button :value="86400">{{ $t('liveIncident.ban_expire_24h') }}</t-radio-button>
            <t-radio-button :value="604800">{{ $t('liveIncident.ban_expire_7d') }}</t-radio-button>
            <t-radio-button :value="0">{{ $t('liveIncident.ban_expire_forever') }}</t-radio-button>
          </t-radio-group>
        </div>

        <div style="margin-top: 12px;">
          <div class="ban-field-lbl">{{ $t('liveIncident.ban_reason_label') }}</div>
          <t-input v-model="banRemarks" />
        </div>
      </div>
    </t-dialog>

    <!-- 多 IP 分布式攻击：Top 10 来源 IP 排行与批量处置弹窗 -->
    <t-dialog
      :visible.sync="distDialogVisible"
      :header="$t('liveIncident.dist_dialog_title')"
      :footer="false"
      width="640px"
    >
      <div v-if="distTarget">
        <t-alert theme="info" :message="$t('liveIncident.dist_dialog_tip')" style="margin-bottom: 12px;" />
        <div v-if="distTopIPs.length > 0">
          <div class="dist-toolbar">
            <div style="display: flex; align-items: center; gap: 8px; flex-wrap: wrap;">
              <t-radio-group v-model="distBatchLayer" variant="default-filled" size="small">
                <t-radio-button value="waf">{{ $t('liveIncident.dist_batch_layer_waf') }}</t-radio-button>
                <t-radio-button value="firewall" :disabled="!fwSupported">{{ $t('liveIncident.dist_batch_layer_fw') }}</t-radio-button>
              </t-radio-group>
              <t-button
                size="small"
                theme="danger"
                :variant="distBatchLayer === 'firewall' ? 'base' : 'outline'"
                :disabled="selectedDistIPs.length === 0 || (distBatchLayer === 'firewall' && !fwSupported)"
                @click="batchBanDist(distBatchLayer)"
              >
                {{
                  distBatchLayer === 'firewall'
                    ? $t('liveIncident.dist_batch_fw', { count: selectedDistIPs.length })
                    : $t('liveIncident.dist_batch_waf', { count: selectedDistIPs.length })
                }}
              </t-button>
            </div>
            <t-button size="small" theme="warning" variant="outline" @click="jumpToCC(distTarget)">
              {{ $t('liveIncident.btn_dist_cc') }} →
            </t-button>
          </div>
          <t-table
            row-key="ip"
            size="small"
            :data="distTopIPs"
            :columns="distColumns"
            :selected-row-keys="selectedDistIPs"
            @select-change="(keys) => (selectedDistIPs = keys)"
          >
            <template #block_state="{ row }">
              <t-tag
                v-if="getIPBlockState(distTarget.host_code, row.ip)"
                size="small"
                theme="success"
                variant="light"
              >
                ✓ {{ ipBlockStateLabel(getIPBlockState(distTarget.host_code, row.ip)) }}
              </t-tag>
              <span v-else style="color: var(--td-text-color-placeholder); font-size: 12px;">
                {{ $t('liveIncident.status_unbanned') }}
              </span>
            </template>
          </t-table>
          <t-alert
            v-if="distBatchLayer === 'firewall'"
            theme="warning"
            :message="$t('liveIncident.ban_layer_fw_warn')"
            style="margin-top: 10px;"
          />
        </div>
        <div v-else class="empty-recent-text" style="padding: 18px 0;">
          {{ $t('liveIncident.dist_empty_ips') }}
        </div>
      </div>
    </t-dialog>

    <!-- 生命周期与通知回执弹窗 -->
    <t-dialog
      :visible.sync="detailDialogVisible"
      :header="$t('liveIncident.detail_title')"
      :cancel-btn="null"
      :confirm-btn="$t('common.close')"
      @confirm="detailDialogVisible = false"
    >
      <div v-if="detailTarget" class="detail-box">
        <div style="margin-bottom: 10px;">
          <b>{{ detailTarget.host }}</b>
          <span v-if="detailTarget.client_ip"> · <code>{{ formatIPWithGeo(detailTarget) }}</code></span>
        </div>
        <div style="color: var(--td-text-color-secondary); margin-bottom: 14px;">{{ detailTarget.summary }}</div>
        <div class="timeline-list">
          <div class="tl-item">
            <b>{{ fmtTime(detailTarget.started_at) }} · {{ $t('liveIncident.detail_start_step') }}</b>
            <p>{{ $t('liveIncident.detail_start_desc') }}</p>
          </div>
          <div class="tl-item">
            <b>{{ $t('liveIncident.detail_notify_start') }}</b>
            <p>{{ detailTarget.notify_start_status || $t('liveIncident.notify_none') }}</p>
          </div>
          <div v-if="detailTarget.status !== 'active'" class="tl-item">
            <b>
              {{ fmtTime(detailTarget.recovered_at || detailTarget.last_seen_at) }} ·
              {{ $t('liveIncident.detail_recover_step', { time: fmtDuration(detailTarget.duration_sec) }) }}
            </b>
            <p>{{ $t('liveIncident.detail_recover_desc') }}</p>
          </div>
          <div v-if="detailTarget.status !== 'active'" class="tl-item">
            <b>{{ $t('liveIncident.detail_notify_recover') }}</b>
            <p>{{ detailTarget.notify_recover_status || $t('liveIncident.notify_none') }}</p>
          </div>
          <div v-else class="tl-item">
            <b style="color: var(--td-error-color);">
              {{ $t('liveIncident.duration_ongoing', { time: fmtDuration(calcElapsed(detailTarget)) }) }}
            </b>
            <p>{{ $t('liveIncident.detail_ongoing_desc') }}</p>
          </div>
        </div>
      </div>
    </t-dialog>
  </div>
</template>

<script lang="ts">
import Vue from 'vue';
import { getLiveIncidentActiveApi, muteLiveIncidentApi } from '@/apis/liveIncident';
import { wafIPBlockAddApi, wafIPBlockListApi } from '@/apis/ipblock';
import {
  wafFirewallIPBlockAddApi,
  wafFirewallIPBlockBatchAddApi,
  wafFirewallIPBlockCapabilityApi,
  wafFirewallIPBlockListApi,
} from '@/apis/firewall_ipblock';
import { allhost } from '@/apis/host';

export default Vue.extend({
  name: 'LiveIncidentDock',
  data() {
    return {
      dockEnabled: true,
      drawerVisible: false,
      activeList: [] as any[],
      recentList: [] as any[],
      activeFilter: 'all',
      selectedHostCode: '',
      hostOptions: [] as Array<{ value: string; label: string }>,
      nowSec: Math.floor(Date.now() / 1000),
      tickTimer: null as any,
      pollTimer: null as any,
      bannedIds: {} as Record<string, boolean>,
      wafBlockedMap: {} as Record<string, boolean>, // key: host_code + '|' + ip
      fwBlockedMap: {} as Record<string, boolean>, // key: ip
      banDialogVisible: false,
      banTarget: null as any,
      banRemarks: '',
      banLayer: 'waf' as 'waf' | 'firewall',
      banExpireSec: 86400,
      fwSupported: true,
      fwReason: '',
      distDialogVisible: false,
      distTarget: null as any,
      distBatchLayer: 'waf' as 'waf' | 'firewall',
      distTopIPs: [] as Array<{ ip: string; geo: string; hits: number }>,
      selectedDistIPs: [] as string[],
      detailDialogVisible: false,
      detailTarget: null as any,
    };
  },
  computed: {
    hasDanger(): boolean {
      return this.activeList.some((e) => e.severity === 'danger');
    },
    filterTabs(): Array<{ value: string; label: string }> {
      return [
        { value: 'all', label: `${this.$t('liveIncident.filter_all')} (${this.activeList.length + this.recentList.length})` },
        { value: 'active', label: `${this.$t('liveIncident.filter_active')} (${this.activeList.length})` },
        { value: 'attack', label: String(this.$t('liveIncident.filter_attack')) },
        { value: 'traffic', label: String(this.$t('liveIncident.filter_traffic')) },
      ];
    },
    filteredActive(): any[] {
      return this.activeList.filter((e) => this.matchFilter(e, true));
    },
    filteredRecent(): any[] {
      if (this.activeFilter === 'active') return [];
      return this.recentList.filter((e) => this.matchFilter(e, false));
    },
    distColumns(): any[] {
      return [
        { colKey: 'row-select', type: 'multiple', width: 46 },
        { colKey: 'ip', title: this.$t('liveIncident.dist_col_ip') },
        { colKey: 'geo', title: this.$t('liveIncident.dist_col_geo'), width: 110 },
        { colKey: 'hits', title: this.$t('liveIncident.dist_col_hits'), width: 88 },
        { colKey: 'block_state', title: this.$t('liveIncident.dist_col_status'), width: 140 },
      ];
    },
  },
  mounted() {
    this.fetchActive();
    this.$bus.$on('live-incident-update', this.onWsUpdate);
    this.tickTimer = setInterval(() => {
      this.nowSec = Math.floor(Date.now() / 1000);
    }, 1000);
    this.pollTimer = setInterval(() => {
      this.fetchActive();
    }, 30000);
  },
  beforeDestroy() {
    this.$bus.$off('live-incident-update', this.onWsUpdate);
    if (this.tickTimer) clearInterval(this.tickTimer);
    if (this.pollTimer) clearInterval(this.pollTimer);
  },
  methods: {
    matchFilter(item: any, isActive: boolean): boolean {
      if (this.selectedHostCode && item.host_code !== this.selectedHostCode) return false;
      if (this.activeFilter === 'active' && !isActive) return false;
      if (this.activeFilter === 'attack' && item.category !== 'attack') return false;
      if (this.activeFilter === 'traffic' && item.category !== 'traffic') return false;
      return true;
    },
    async fetchActive() {
      try {
        const res: any = await getLiveIncidentActiveApi({ hours: 24 });
        if (res && res.code === 0 && res.data) {
          this.activeList = Array.isArray(res.data.active) ? res.data.active : [];
          this.recentList = Array.isArray(res.data.recent) ? res.data.recent : [];
          if (typeof res.data.dock_enabled === 'boolean') {
            this.dockEnabled = res.data.dock_enabled;
            if (!this.dockEnabled) this.drawerVisible = false;
          }
        }
      } catch (e) {
        // 静默忽略未登录或网络抖动
      }
    },
    async loadHosts() {
      try {
        const res: any = await allhost({});
        if (res && res.code === 0 && Array.isArray(res.data)) {
          this.hostOptions = res.data.map((h: any) => ({ value: h.value, label: h.label }));
        }
      } catch (e) {
        // ignore
      }
    },
    openDrawer() {
      this.drawerVisible = true;
      this.loadHosts();
      this.fetchActive().then(() => {
        this.refreshAllBlockStates();
      });
    },
    async refreshAllBlockStates(extraHostCode?: string) {
      const hostSet = new Set<string>();
      if (extraHostCode) hostSet.add(extraHostCode);
      [...this.activeList, ...this.recentList].forEach((it: any) => {
        if (it && it.category === 'attack' && it.host_code) hostSet.add(it.host_code);
      });
      await Promise.all([
        this.loadFirewallBlockedSet(),
        ...Array.from(hostSet).map((hc) => this.loadWafBlockedSet(hc)),
      ]);
    },
    async loadWafBlockedSet(hostCode: string) {
      if (!hostCode) return;
      try {
        const res: any = await wafIPBlockListApi({ host_code: hostCode, pageIndex: 1, pageSize: 500 });
        if (res && res.code === 0 && res.data && Array.isArray(res.data.list)) {
          res.data.list.forEach((row: any) => {
            if (row && row.ip && row.is_enable !== 0) {
              this.$set(this.wafBlockedMap, `${hostCode}|${row.ip}`, true);
            }
          });
        }
      } catch (e) {
        // ignore
      }
    },
    async loadFirewallBlockedSet() {
      try {
        const res: any = await wafFirewallIPBlockListApi({ pageIndex: 1, pageSize: 500 });
        if (res && res.code === 0 && res.data && Array.isArray(res.data.list)) {
          res.data.list.forEach((row: any) => {
            if (row && row.ip && row.status !== 'disabled' && row.status !== 'expired') {
              this.$set(this.fwBlockedMap, row.ip, true);
            }
          });
        }
      } catch (e) {
        // ignore
      }
    },
    getIPBlockState(hostCode: string, ip: string): '' | 'waf' | 'fw' | 'both' {
      if (!ip) return '';
      const inWaf = Boolean(hostCode && this.wafBlockedMap[`${hostCode}|${ip}`]);
      const inFw = Boolean(this.fwBlockedMap[ip]);
      if (inWaf && inFw) return 'both';
      if (inFw) return 'fw';
      if (inWaf) return 'waf';
      return '';
    },
    ipBlockStateLabel(state: '' | 'waf' | 'fw' | 'both'): string {
      if (state === 'both') return String(this.$t('liveIncident.status_in_both'));
      if (state === 'fw') return String(this.$t('liveIncident.status_in_fw'));
      if (state === 'waf') return String(this.$t('liveIncident.status_in_waf'));
      return String(this.$t('liveIncident.status_unbanned'));
    },
    onWsUpdate(payload: any) {
      if (!payload) {
        this.fetchActive();
        return;
      }
      if (payload.action === 'dock_toggle' && typeof payload.dock_enabled === 'boolean') {
        this.dockEnabled = payload.dock_enabled;
        if (!this.dockEnabled) this.drawerVisible = false;
        return;
      }
      if (!payload.incident) {
        this.fetchActive();
        return;
      }
      const inc = payload.incident;
      const action = payload.action;
      if (action === 'start' || action === 'update') {
        const idx = this.activeList.findIndex((x) => x.id === inc.id || x.event_key === inc.event_key);
        if (idx >= 0) {
          this.$set(this.activeList, idx, inc);
        } else {
          this.activeList.unshift(inc);
        }
      } else if (action === 'recover' || action === 'mute') {
        this.activeList = this.activeList.filter((x) => x.id !== inc.id && x.event_key !== inc.event_key);
        this.recentList = [inc, ...this.recentList.filter((x) => x.id !== inc.id)].slice(0, 50);
      }
    },
    calcElapsed(item: any): number {
      if (!item || !item.started_at) return 0;
      return Math.max(0, this.nowSec - Number(item.started_at));
    },
    fmtDuration(sec: number): string {
      const s = Math.max(0, Math.floor(sec || 0));
      const h = Math.floor(s / 3600);
      const m = Math.floor((s % 3600) / 60);
      const r = s % 60;
      if (h > 0) return `${h}h ${String(m).padStart(2, '0')}m`;
      return `${String(m).padStart(2, '0')}:${String(r).padStart(2, '0')}`;
    },
    fmtTime(unixSec: number): string {
      if (!unixSec) return '-';
      const d = new Date(unixSec * 1000);
      return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}:${String(d.getSeconds()).padStart(2, '0')}`;
    },
    eventBadgeText(item: any): string {
      if (item.status === 'muted') return String(this.$t('liveIncident.badge_muted'));
      if (item.status === 'recovered') {
        return item.category === 'attack'
          ? String(this.$t('liveIncident.badge_calmed'))
          : String(this.$t('liveIncident.badge_recovered'));
      }
      if (item.event_type === 'distributed_attack') return String(this.$t('liveIncident.badge_distributed'));
      if (item.event_type === 'high_risk_attack') return String(this.$t('liveIncident.badge_high_risk'));
      if (item.event_type === 'traffic_spike') return String(this.$t('liveIncident.badge_spike'));
      return String(this.$t('liveIncident.badge_sustained'));
    },
    notifySummaryText(item: any): string {
      if (item.notify_recover_status) return String(this.$t('liveIncident.notify_both'));
      if (item.notify_start_status) return String(this.$t('liveIncident.notify_start'));
      return String(this.$t('liveIncident.notify_none'));
    },
    formatIPWithGeo(item: any): string {
      if (!item || !item.client_ip) return '-';
      if (item.event_type === 'distributed_attack') return item.client_ip;
      return item.geo ? `${item.client_ip} (${item.geo})` : item.client_ip;
    },
    async checkFirewallCapability() {
      try {
        const res: any = await wafFirewallIPBlockCapabilityApi({});
        if (res && res.code === 0 && res.data) {
          this.fwSupported = Boolean(res.data.supported ?? res.data.available ?? true);
          this.fwReason = res.data.reason || res.data.message || '';
        }
      } catch (e) {
        this.fwSupported = false;
      }
    },
    openBanDialog(item: any) {
      this.banTarget = item;
      this.banLayer = 'waf';
      this.banExpireSec = 86400;
      this.banRemarks = `LiveIncident: ${item.rule_summary || item.event_type}`;
      this.checkFirewallCapability();
      this.banDialogVisible = true;
    },
    async confirmBanIP() {
      if (!this.banTarget) return;
      try {
        let res: any;
        if (this.banLayer === 'firewall') {
          const expireTime = this.banExpireSec > 0 ? Math.floor(Date.now() / 1000) + this.banExpireSec : 0;
          res = await wafFirewallIPBlockAddApi({
            ip: this.banTarget.client_ip,
            reason: this.banRemarks,
            block_type: expireTime > 0 ? 'temp' : 'manual',
            expire_time: expireTime,
            remarks: this.banRemarks,
          });
        } else {
          res = await wafIPBlockAddApi({
            host_code: this.banTarget.host_code,
            ip: this.banTarget.client_ip,
            remarks: this.banRemarks,
            is_enable: 1,
          });
        }
        if (res && res.code === 0) {
          this.$set(this.bannedIds, this.banTarget.id, true);
          if (this.banLayer === 'firewall') {
            this.$set(this.fwBlockedMap, this.banTarget.client_ip, true);
          } else {
            this.$set(this.wafBlockedMap, `${this.banTarget.host_code}|${this.banTarget.client_ip}`, true);
          }
          const key = this.banLayer === 'firewall' ? 'liveIncident.ban_fw_success' : 'liveIncident.ban_success';
          this.$message.success(String(this.$t(key, { ip: this.banTarget.client_ip })));
          this.banDialogVisible = false;
        } else {
          this.$message.error((res && res.msg) || 'Error');
        }
      } catch (e: any) {
        this.$message.error(e?.message || 'Error');
      }
    },
    openDistDialog(item: any) {
      this.distTarget = item;
      this.distBatchLayer = 'waf';
      this.selectedDistIPs = [];
      let parsed: Array<{ ip: string; geo: string; hits: number }> = [];
      try {
        const raw = JSON.parse(item.top_ips_json || '[]');
        if (Array.isArray(raw)) {
          parsed = raw.map((x: any) => ({
            ip: String(x.ip || ''),
            geo: String(x.geo || '-'),
            hits: Number(x.hits || 0),
          }));
        }
      } catch (e) {
        parsed = [];
      }
      this.distTopIPs = parsed;
      this.checkFirewallCapability();
      this.refreshAllBlockStates(item.host_code);
      this.distDialogVisible = true;
    },
    async batchBanDist(layer: 'waf' | 'firewall') {
      if (!this.distTarget || this.selectedDistIPs.length === 0) return;
      const reason = `LiveIncident Distributed: ${this.distTarget.rule_summary || this.distTarget.host}`;
      try {
        if (layer === 'firewall') {
          const res: any = await wafFirewallIPBlockBatchAddApi({
            ips: this.selectedDistIPs,
            reason,
            block_type: 'manual',
            remarks: reason,
          });
          if (res && res.code === 0) {
            this.selectedDistIPs.forEach((ip) => this.$set(this.fwBlockedMap, ip, true));
            this.$message.success(String(this.$t('liveIncident.dist_batch_success', { ok: this.selectedDistIPs.length })));
            this.selectedDistIPs = [];
          } else {
            this.$message.error((res && res.msg) || 'Error');
          }
        } else {
          let okCount = 0;
          let existCount = 0;
          let lastErr = '';
          for (const ip of this.selectedDistIPs) {
            const r: any = await wafIPBlockAddApi({
              host_code: this.distTarget.host_code,
              ip,
              remarks: reason,
              is_enable: 1,
            });
            if (r && r.code === 0) {
              okCount++;
              this.$set(this.wafBlockedMap, `${this.distTarget.host_code}|${ip}`, true);
            } else if (r && typeof r.msg === 'string' && (r.msg.includes('已经存在') || r.msg.includes('已存在') || r.msg.toLowerCase().includes('exist'))) {
              existCount++;
              this.$set(this.wafBlockedMap, `${this.distTarget.host_code}|${ip}`, true);
            } else {
              lastErr = (r && r.msg) || 'Error';
            }
          }
          if (okCount > 0 && existCount > 0) {
            this.$message.success(String(this.$t('liveIncident.dist_batch_partial', { ok: okCount, exist: existCount })));
          } else if (okCount > 0) {
            this.$message.success(String(this.$t('liveIncident.dist_batch_success', { ok: okCount })));
          } else if (existCount > 0) {
            this.$message.info(String(this.$t('liveIncident.dist_batch_all_exist', { exist: existCount })));
          } else {
            this.$message.error(String(this.$t('liveIncident.dist_batch_fail', { msg: lastErr || 'Unknown error' })));
          }
          this.selectedDistIPs = [];
        }
      } catch (e: any) {
        this.$message.error(e?.message || 'Error');
      }
    },
    jumpToCC(item: any) {
      this.distDialogVisible = false;
      this.drawerVisible = false;
      this.$router.push({ name: 'WafAntiCCList', query: { host_code: item.host_code || '' } });
    },
    async handleMute(item: any) {
      const res: any = await muteLiveIncidentApi(item.id);
      if (res && res.code === 0) {
        this.$message.success(String(this.$t('liveIncident.mute_success')));
        this.fetchActive();
      }
    },
    openDetail(item: any) {
      this.detailTarget = item;
      this.detailDialogVisible = true;
    },
    jumpToLogs(item: any) {
      this.drawerVisible = false;
      if (item.category === 'attack') {
        const query: Record<string, string> = { host_code: item.host_code || '' };
        if (item.event_type !== 'distributed_attack' && item.client_ip) {
          query.src_ip = item.client_ip;
        }
        this.$router.push({
          name: 'WafAttackLog',
          query,
        });
      } else {
        this.$router.push({
          name: 'WafvisitLog',
          query: { host_code: item.host_code || '' },
        });
      }
    },
    goArchive() {
      this.drawerVisible = false;
      this.$router.push({ name: 'DashboardLiveIncident' });
    },
    goPolicy() {
      this.drawerVisible = false;
      this.$router.push({ name: 'DashboardLiveIncidentPolicy' });
    },
  },
});
</script>

<style lang="less" scoped>
.edge-dock {
  position: fixed;
  right: 0;
  top: 34%;
  z-index: 950;
  display: flex;
  align-items: center;
}
.edge-dock-btn {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 6px;
  padding: 12px 9px;
  border-radius: 10px 0 0 10px;
  cursor: pointer;
  border: 1px solid #ffd8d2;
  border-right: none;
  background: var(--td-bg-color-container, #fff);
  box-shadow: -4px 4px 18px rgba(213, 73, 65, 0.18);
  transition: all 0.2s;
  &:hover {
    padding-right: 13px;
  }
  &.warn {
    border-color: #ffd9c2;
    box-shadow: -4px 4px 18px rgba(227, 115, 24, 0.18);
  }
  &.calm {
    border-color: var(--td-component-border, #e7e7e7);
    box-shadow: -3px 3px 12px rgba(0, 0, 0, 0.08);
  }
}
.edge-dock-label {
  writing-mode: vertical-rl;
  letter-spacing: 2px;
  font-size: 12px;
  font-weight: 600;
  color: var(--td-text-color-primary);
}
.edge-dock-count {
  min-width: 20px;
  height: 20px;
  border-radius: 10px;
  background: var(--td-error-color, #d54941);
  color: #fff;
  font-size: 11px;
  font-weight: 700;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 0 5px;
}
.edge-dock-btn.warn .edge-dock-count {
  background: var(--td-warning-color, #e37318);
}
.edge-dock-btn.calm .edge-dock-count {
  background: var(--td-success-color-1, #e3f9e9);
  color: var(--td-success-color, #2ba471);
  font-size: 10px;
}
.pulse-dot {
  width: 9px;
  height: 9px;
  border-radius: 50%;
  position: relative;
  &.danger {
    background: var(--td-error-color, #d54941);
  }
  &.warn {
    background: var(--td-warning-color, #e37318);
  }
  &.ok {
    background: var(--td-success-color, #2ba471);
  }
}
.edge-hover-card {
  position: absolute;
  right: 46px;
  top: 0;
  width: 280px;
  background: var(--td-bg-color-container, #fff);
  border: 1px solid var(--td-component-border, #e7e7e7);
  border-radius: 8px;
  box-shadow: 0 10px 30px rgba(0, 0, 0, 0.14);
  padding: 12px;
  opacity: 0;
  pointer-events: none;
  transform: translateX(8px);
  transition: all 0.18s ease;
}
.edge-dock:hover .edge-hover-card {
  opacity: 1;
  pointer-events: auto;
  transform: translateX(0);
}
.edge-hover-title {
  display: flex;
  justify-content: space-between;
  font-size: 12px;
  font-weight: 600;
  margin-bottom: 8px;
}
.edge-hover-link {
  color: var(--td-brand-color);
  cursor: pointer;
}
.edge-hover-item {
  font-size: 11.5px;
  padding: 6px 8px;
  border-radius: 4px;
  background: var(--td-bg-color-secondarycontainer, #f7f8fa);
  border-left: 3px solid var(--td-error-color, #d54941);
  margin-bottom: 6px;
  cursor: pointer;
  &.warn {
    border-left-color: var(--td-warning-color, #e37318);
  }
}
.edge-hover-site {
  font-weight: 600;
}
.edge-hover-meta,
.edge-hover-calm-desc {
  color: var(--td-text-color-secondary);
  margin-top: 2px;
  line-height: 1.45;
  font-size: 11.5px;
}

.drawer-shell {
  display: flex;
  flex-direction: column;
  height: 100%;
  background: var(--td-bg-color-page, #f5f6fa);
}
.drawer-hd {
  background: var(--td-bg-color-container, #fff);
  padding: 14px 16px;
  border-bottom: 1px solid var(--td-component-border, #e7e7e7);
  display: flex;
  align-items: center;
  justify-content: space-between;
}
.drawer-title-wrap {
  display: flex;
  align-items: center;
  gap: 8px;
}
.drawer-title {
  font-size: 15px;
  font-weight: 700;
}
.ws-pill {
  font-size: 11px;
  color: var(--td-success-color, #2ba471);
  background: var(--td-success-color-1, #e3f9e9);
  padding: 2px 7px;
  border-radius: 10px;
}
.drawer-hd-actions {
  display: flex;
  gap: 6px;
}
.drawer-filters {
  background: var(--td-bg-color-container, #fff);
  padding: 10px 16px;
  border-bottom: 1px solid var(--td-component-border, #e7e7e7);
  display: flex;
  flex-direction: column;
  gap: 8px;
}
.filter-tabs {
  display: flex;
  gap: 6px;
  flex-wrap: wrap;
}
.filter-tab {
  padding: 3px 10px;
  border-radius: 14px;
  font-size: 12px;
  cursor: pointer;
  border: 1px solid var(--td-component-border, #e7e7e7);
  background: transparent;
  color: var(--td-text-color-secondary);
  &.active {
    background: var(--td-brand-color, #0052d9);
    border-color: var(--td-brand-color, #0052d9);
    color: #fff;
  }
}
.filter-row-2 {
  display: flex;
  align-items: center;
  gap: 8px;
}
.dedup-hint {
  font-size: 11px;
  color: var(--td-text-color-placeholder);
  white-space: nowrap;
}
.drawer-body {
  flex: 1;
  overflow-y: auto;
  padding: 14px 16px;
}
.section-label {
  display: flex;
  justify-content: space-between;
  font-size: 12px;
  font-weight: 600;
  color: var(--td-text-color-secondary);
  margin: 4px 0 10px;
  &.mt {
    margin-top: 16px;
  }
}
.event-card {
  background: var(--td-bg-color-container, #fff);
  border-radius: 8px;
  border: 1px solid var(--td-component-border, #e7e7e7);
  border-left: 4px solid var(--td-error-color, #d54941);
  padding: 12px 14px;
  margin-bottom: 10px;
  &.warn {
    border-left-color: var(--td-warning-color, #e37318);
  }
  &.recovered {
    border-left-color: var(--td-success-color, #2ba471);
  }
}
.ev-head {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  gap: 8px;
  margin-bottom: 6px;
}
.ev-tags {
  display: flex;
  gap: 4px;
  flex-wrap: wrap;
}
.ev-timer {
  font-size: 11.5px;
  font-weight: 600;
  color: var(--td-text-color-secondary);
  white-space: nowrap;
}
.ev-title {
  font-size: 13.5px;
  font-weight: 600;
  margin-bottom: 6px;
}
.ev-site {
  color: var(--td-brand-color, #0052d9);
}
.ev-meta {
  font-size: 12px;
  color: var(--td-text-color-secondary);
  line-height: 1.6;
  margin-bottom: 8px;
}
.dual-metric {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 8px;
  margin: 8px 0;
}
.metric-box {
  background: var(--td-bg-color-secondarycontainer, #f7f8fa);
  border-radius: 5px;
  padding: 7px 9px;
}
.metric-box-lbl {
  font-size: 11px;
  color: var(--td-text-color-placeholder);
}
.metric-box-val {
  font-size: 15px;
  font-weight: 700;
  margin-top: 2px;
}
.metric-box-sub {
  font-size: 11px;
  color: var(--td-text-color-secondary);
}
.attr-bar-wrap {
  margin: 6px 0 8px;
}
.attr-bar-head {
  display: flex;
  justify-content: space-between;
  font-size: 11px;
  margin-bottom: 4px;
}
.attr-bar {
  height: 6px;
  border-radius: 3px;
  background: #eee;
  overflow: hidden;
  display: flex;
}
.attr-normal {
  background: var(--td-success-color, #2ba471);
}
.attr-attack {
  background: var(--td-error-color, #d54941);
}
.recover-timeline {
  background: var(--td-success-color-1, #f4fbf7);
  border-radius: 4px;
  padding: 5px 8px;
  font-size: 11.5px;
  color: var(--td-success-color, #2ba471);
  display: flex;
  justify-content: space-between;
  margin-bottom: 6px;
}
.ev-actions {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding-top: 8px;
  border-top: 1px dashed var(--td-component-border, #eee);
}
.ev-actions-left {
  display: flex;
  gap: 6px;
  flex-wrap: wrap;
}
.notify-status {
  font-size: 11px;
  color: var(--td-text-color-placeholder);
  cursor: pointer;
  &:hover {
    color: var(--td-brand-color);
  }
}
.empty-calm-box {
  background: var(--td-bg-color-container, #fff);
  border-radius: 8px;
  padding: 16px;
  text-align: center;
}
.empty-calm-title {
  font-weight: 600;
  color: var(--td-success-color, #2ba471);
}
.empty-calm-desc,
.empty-recent-text {
  font-size: 12px;
  color: var(--td-text-color-placeholder);
  margin-top: 4px;
  text-align: center;
}
.drawer-ft {
  background: var(--td-bg-color-container, #fff);
  border-top: 1px solid var(--td-component-border, #e7e7e7);
  padding: 10px 16px;
  display: flex;
  justify-content: space-between;
  align-items: center;
  font-size: 12px;
}
.ban-info-box {
  background: var(--td-bg-color-secondarycontainer, #f7f8fa);
  border-radius: 6px;
  padding: 10px 12px;
}
.ban-info-row {
  display: flex;
  gap: 8px;
  margin-bottom: 4px;
  &:last-child {
    margin-bottom: 0;
  }
}
.ban-field-lbl {
  margin-bottom: 6px;
  font-weight: 600;
  font-size: 12.5px;
}
.layer-cards {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 10px;
}
.layer-card {
  border: 1px solid var(--td-component-border, #e7e7e7);
  border-radius: 6px;
  padding: 10px;
  cursor: pointer;
  transition: all 0.15s;
  &.active {
    border-color: var(--td-brand-color, #0052d9);
    background: var(--td-brand-color-1, #ecf2fe);
  }
  &.fw.active {
    border-color: var(--td-error-color, #d54941);
    background: var(--td-error-color-1, #fff0ed);
  }
  &.disabled {
    opacity: 0.55;
    cursor: not-allowed;
  }
}
.layer-card-hd {
  display: flex;
  align-items: center;
  gap: 6px;
  font-size: 12.5px;
  margin-bottom: 4px;
}
.layer-card-desc {
  font-size: 11.5px;
  color: var(--td-text-color-secondary);
  line-height: 1.5;
}
.dist-toolbar {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 10px;
  gap: 8px;
  flex-wrap: wrap;
}
.ev-geo {
  font-size: 11.5px;
  font-weight: 400;
  color: var(--td-text-color-secondary);
  margin-left: 4px;
}
.timeline-list {
  border-left: 2px solid var(--td-brand-color-3, #b5c7ff);
  padding-left: 12px;
  display: flex;
  flex-direction: column;
  gap: 10px;
}
.tl-item p {
  margin: 2px 0 0;
  font-size: 12px;
  color: var(--td-text-color-secondary);
}
</style>
