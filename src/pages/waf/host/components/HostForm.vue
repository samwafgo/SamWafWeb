<template>
  <div>

  <div class="host-form">
      <t-form :data="formData" ref="form" :rules="rules" @submit="onSubmit" :labelWidth="230">
        <div class="host-tabs-wrapper"
             :class="{ 'host-tabs-wrapper--left': tabPlacement === 'left', 'host-tabs-wrapper--fullscreen': isFullscreen }">
          <div class="tab-placement-bar">
            <t-tooltip :content="isFullscreen ? $t('page.host.exit_fullscreen') : $t('page.host.enter_fullscreen')"
                       placement="top" show-arrow>
              <t-button variant="text" shape="square" size="small" @click="toggleFullscreen">
                <t-icon :name="isFullscreen ? 'fullscreen-exit' : 'fullscreen'"/>
              </t-button>
            </t-tooltip>
            <t-tooltip :content="tabPlacement === 'left' ? $t('page.host.tab_layout_horizontal') : $t('page.host.tab_layout_vertical')"
                       placement="top" show-arrow>
              <t-button variant="text" shape="square" size="small" @click="toggleTabPlacement">
                <t-icon :name="tabPlacement === 'left' ? 'view-list' : 'view-column'"/>
              </t-button>
            </t-tooltip>
          </div>
          <t-tabs v-model="activeTab" :placement="tabPlacement">
          <t-tab-panel :value="1">
            <template #label>
              <t-icon name="home" style="margin-right: 4px;color:#0052d9"/>
              {{$t('page.host.tab_base')}}
            </template>
            
            <!-- 「基础内容」按主题分 6 个小节：站点 / 监听与协议 / HTTPS证书 / 回源 / 运行方式 / 备注信息。
                 分节前这些字段是按主题交叉排列的（证书被启动状态劈成两半），端口区那句"下方的加密证书"因此对不上。 -->
            <div class="hf-sect">
              <h4 class="hf-sect-title">{{ $t('page.host.sect.site') }}</h4>
              <t-form-item name="host" :label-width="baseLabelWidth">
                <template #label>
                  <span>{{ $t('page.host.website') }}</span>
                  <t-tooltip :content="$t('page.host.host_tips')" placement="top"
                             :overlay-style="{ width: '240px' }" :delay="200" show-arrow>
                    <t-icon name="help-circle" class="host-form-ip-mode-help-icon" />
                  </t-tooltip>
                </template>
                <t-input :style="{ width: '400px' }" v-model="formData.host" :placeholder="$t('common.placeholder')" :disabled="isEdit"></t-input>
              </t-form-item>
            </div>

            <div class="hf-sect" data-diagnostic-section="listen">
              <h4 class="hf-sect-title">
                {{ $t('page.host.sect.listen') }}
                <small>{{ $t('page.host.sect.listen_desc') }}</small>
              </h4>
            <t-form-item :label="$t('page.host.port')" name="port" :label-width="baseLabelWidth">
              <div class="port-listen-editor">
                <div class="port-listen-head">
                  <span class="port-listen-mainflag"></span>
                  <span class="port-listen-num">{{ $t('page.host.port_listen.col_port') }}</span>
                  <span class="port-listen-proto">{{ $t('page.host.port_listen.col_proto') }}</span>
                  <span class="port-listen-ipv" v-if="showPortIpv">
                    {{ $t('page.host.port_listen.col_ipv') }}
                    <t-tooltip :content="$t('page.host.port_listen.ipv_tips')" placement="top"
                               :overlay-style="{ width: '320px' }" :delay="200" show-arrow>
                      <t-icon name="help-circle" class="host-form-ip-mode-help-icon" />
                    </t-tooltip>
                  </span>
                </div>
                <div class="port-listen-row" v-for="(row, idx) in portRows" :key="'plrow' + idx">
                  <span class="port-listen-mainflag">
                    <t-tag v-if="idx === 0" theme="primary" variant="light" size="small">{{ $t('page.host.port_listen.main') }}</t-tag>
                  </span>
                  <t-input-number class="port-listen-num" theme="normal" :min="1" :max="65535"
                                  v-model="row.port" :placeholder="$t('page.host.port_listen.port_ph')"
                                  @change="onPortRowsChanged"></t-input-number>
                  <!-- 协议固定 outline 变体的分段按钮：
                       ① default-filled 的高亮滑块靠 JS 量元素宽度，弹窗首次渲染时元素还不可见，
                          算出的滑块会盖住未选中项（表现为"只剩一个按钮、点了没反应"）；
                       ② 不能用 :options，那条分支渲染的是圆形单选钮，比分段按钮宽一大截会把整行挤出容器 -->
                  <t-radio-group class="port-listen-proto" variant="outline"
                                 :value="row.proto" @change="(v) => onProtoChange(row, v)">
                    <t-radio-button value="http">HTTP</t-radio-button>
                    <t-radio-button value="https">HTTPS</t-radio-button>
                  </t-radio-group>
                  <t-select class="port-listen-ipv" v-if="showPortIpv" v-model="row.ipv" @change="onPortRowsChanged">
                    <t-option value="both" :label="$t('page.host.port_listen.ipv_both')"></t-option>
                    <t-option value="ipv4" :label="$t('page.host.port_listen.ipv_v4')"></t-option>
                    <t-option value="ipv6" :label="$t('page.host.port_listen.ipv_v6')"></t-option>
                  </t-select>
                  <t-button v-if="idx > 0" shape="square" variant="outline" theme="danger" size="small"
                            :title="$t('page.host.port_listen.remove')" @click="removePortRow(idx)">
                    <t-icon name="delete" />
                  </t-button>
                </div>
                <div class="port-listen-actions">
                  <t-button variant="dashed" size="small" @click="addPortRow">
                    + {{ $t('page.host.port_listen.add') }}
                  </t-button>
                  <!-- 原先开 SSL 会静默塞一行 80:HTTP，用户不知道为什么多出来。
                       改成显式勾选项（默认勾上，行为不变），并说明它只为证书的文件验证服务 -->
                  <span v-if="showAcmePort80" class="port-listen-acme80">
                    <t-checkbox :checked="acmePort80Checked" @change="onAcmePort80Change">
                      {{ $t('page.host.port_listen.acme80') }}
                    </t-checkbox>
                    <t-tooltip :content="$t('page.host.port_listen.acme80_tips')" placement="top"
                               :overlay-style="{ width: '340px' }" :delay="200" show-arrow>
                      <t-icon name="help-circle" class="host-form-ip-mode-help-icon" />
                    </t-tooltip>
                  </span>
                  <!-- IP版本绝大多数站点用默认(IPv4+IPv6)，默认收起这一列；
                       取消勾选时会把所有行重置回 both，避免留下"看不见却生效"的隐藏设置 -->
                  <t-checkbox :checked="showPortIpv" @change="onShowPortIpvChange">
                    {{ $t('page.host.port_listen.show_ipv') }}
                  </t-checkbox>
                </div>
                <div v-if="portHttpsNeedSsl" class="port-listen-hint port-listen-hint-err">
                  {{ $t('page.host.port_listen.https_need_ssl') }}
                </div>
                <div v-if="port80HttpsWarn" class="port-listen-hint port-listen-hint-warn">
                  {{ $t('page.host.port_listen.port80_https_acme') }}
                </div>
                <div v-if="portCheckMsg" class="port-listen-hint port-listen-hint-err">{{ portCheckMsg }}</div>
                <!-- 「强制80跳转HTTPS」会让引擎隐式占用 80，这一条在端口表里看不到，
                     不写出来用户会觉得"我没加 80，怎么 80 被占了" -->
                <div v-if="autoJump80Note" class="port-listen-hint port-listen-hint-warn">
                  {{ $t('page.host.port_listen.autojump80_note') }}
                </div>
                <div class="port-listen-hint">
                  {{ $t('page.host.port_listen.tips_short') }}
                  <t-tooltip :content="$t('page.host.port_listen.tips')" placement="top"
                             :overlay-style="{ width: '360px' }" :delay="200" show-arrow>
                    <t-icon name="help-circle" class="host-form-ip-mode-help-icon" />
                  </t-tooltip>
                </div>
              </div>
            </t-form-item>
            <t-form-item name="unrestricted_port" :label-width="baseLabelWidth">
              <template #label>
                <span>{{ $t('page.host.unrestricted_port.label_unrestricted_port_is_enable') }}</span>
                <t-tooltip :content="$t('page.host.unrestricted_port.unrestricted_port_tip')" placement="top"
                           :overlay-style="{ width: '240px' }" :delay="200" show-arrow>
                  <t-icon name="help-circle" class="host-form-ip-mode-help-icon" />
                </t-tooltip>
              </template>
              <t-radio-group v-model="formData.unrestricted_port">
                <t-radio value="0">{{ $t('page.host.unrestricted_port.label_unrestricted_port_is_enable_on') }}</t-radio>
                <t-radio value="1">{{ $t('page.host.unrestricted_port.label_unrestricted_port_is_enable_off') }}</t-radio>
              </t-radio-group>
            </t-form-item>
            </div>

            <div class="hf-sect">
              <h4 class="hf-sect-title">
                {{ $t('page.host.sect.cert') }}
                <span class="hf-sect-extra">
                  <t-tag v-if="formData.ssl=='1'" :theme="certSummaryTheme" variant="light" size="small">{{ certSummary }}</t-tag>
                  <t-tag v-else theme="default" variant="light" size="small">{{ $t('page.host.sect.cert_off') }}</t-tag>
                </span>
              </h4>
            <t-form-item name="ssl" :label-width="baseLabelWidth">
              <template #label>
                <span>{{ $t('page.host.ssl') }}</span>
                <t-tooltip :content="$t('page.host.ssl_tips')" placement="top"
                           :overlay-style="{ width: '240px' }" :delay="200" show-arrow>
                  <t-icon name="help-circle" class="host-form-ip-mode-help-icon" />
                </t-tooltip>
              </template>
              <t-radio-group v-model="formData.ssl">
                <t-radio value="0">{{ $t('page.host.ssl_option_no') }}</t-radio>
                <t-radio value="1">{{ $t('page.host.ssl_option_yes') }}</t-radio>
              </t-radio-group>
            </t-form-item>
            <!-- SSL配置模式选择 (仅在新增模式且选择SSL时显示) -->
            <t-form-item :label="$t('page.host.ssl_config_mode')" name="ssl_config_mode" :label-width="baseLabelWidth" v-if="formData.ssl=='1' && !isEdit">
              <t-radio-group v-model="formData.ssl_config_mode">
                <t-radio value="existing">{{ $t('page.host.ssl_config_existing') }}</t-radio>
                <t-radio value="auto_apply">{{ $t('page.host.ssl_config_auto_apply') }}</t-radio>
              </t-radio-group>
            </t-form-item>

            <!-- 已有证书选择 (仅在选择"已有证书"模式时显示) -->
            <t-form-item :label="$t('page.host.ssl_folder')" name="bind_ssl_id" :label-width="baseLabelWidth" v-if="formData.ssl=='1' && (isEdit || formData.ssl_config_mode === 'existing')">
              <div style="display: flex; align-items: center; width: 100%;">
                <t-select @change="handleSslChange" :filterable="selectCanFilter" v-model="formData.bind_ssl_id" :placeholder="$t('common.select_placeholder')+$t('page.host.ssl_folder')" style="flex-grow: 1;">
                  <t-option value="" :label="$t('common.select_placeholder')+$t('page.host.ssl_folder')" key=""></t-option>
                  <t-option v-for="item in sslOptions" :value="item.value" :label="item.label" :key="item.value"></t-option>
                </t-select>

                <t-button @click="handleAddNewSsl" style="margin-left: 10px;">{{$t('page.host.add_new_ssl')}}</t-button>
                <t-button @click="handleEditSsl" style="margin-left: 10px;">{{$t('page.host.edit_ssl')}}</t-button>
              </div>
            </t-form-item>

            <t-form-item :label="$t('page.host.auto_jump_https.label_autu_jump_https')" name="auto_jump_https" :label-width="baseLabelWidth" v-if="formData.ssl=='1'">
              <t-radio-group v-model="formData.auto_jump_https">
                <t-radio value="0">{{ $t('page.host.auto_jump_https.label_autu_jump_https_off') }}</t-radio>
                <t-radio value="1">{{ $t('page.host.auto_jump_https.label_autu_jump_https_on') }}</t-radio>
              </t-radio-group>
              
              <!-- 非标准443端口的HTTPS重定向服务器提示 -->
              <div v-if="shouldShowHttpsRedirectTip" style="margin-top: 10px;">
                <t-alert theme="warning" :close="false">
                  <div>
                    <div style="margin-bottom: 8px;">
                      {{ $t('page.host.auto_jump_https.non_standard_port_tip') }}
                    </div>
                    <div style="display: flex; align-items: center; gap: 10px;">
                      <span style="color: #555;">
                        {{ $t('page.host.auto_jump_https.redirect_server_status') }}: 
                        <strong>{{ httpsRedirectStatusText }}</strong>
                      </span>
                      <t-button 
                        size="small" 
                        theme="primary" 
                        @click="enableHttpsRedirect"
                        :loading="httpsRedirectConfig.loading"
                        :disabled="httpsRedirectConfig.enable_https_redirect === '1'"
                      >
                        {{ $t('page.host.auto_jump_https.enable_redirect_server') }}
                      </t-button>
                    </div>
                  </div>
                </t-alert>
              </div>
            </t-form-item>

            <t-form-item name="disable_http2" :label-width="baseLabelWidth" v-if="formData.ssl=='1'">
              <template #label>
                <span>{{ $t('page.host.disable_http2.label') }}</span>
                <t-tooltip :content="$t('page.host.disable_http2.tips')" placement="top"
                           :overlay-style="{ width: '300px' }" :delay="200" show-arrow>
                  <t-icon name="help-circle" class="host-form-ip-mode-help-icon" />
                </t-tooltip>
              </template>
              <t-radio-group v-model="formData.disable_http2">
                <t-radio value="0">{{ $t('page.host.disable_http2.enable') }}</t-radio>
                <t-radio value="1">{{ $t('page.host.disable_http2.disable') }}</t-radio>
              </t-radio-group>
            </t-form-item>
            <t-form-item name="enable_grpc" :label-width="baseLabelWidth">
              <template #label>
                <span>{{ $t('page.host.grpc.label') }}</span>
                <t-tooltip :content="$t('page.host.grpc.tips')" placement="top"
                           :overlay-style="{ width: '380px' }" :delay="200" show-arrow>
                  <t-icon name="help-circle" class="host-form-ip-mode-help-icon" />
                </t-tooltip>
              </template>
              <div style="width: 100%;">
                <t-radio-group v-model="transportConfigData.enable_grpc">
                  <t-radio value="0">{{ $t('page.host.grpc.disable') }}</t-radio>
                  <t-radio value="1">{{ $t('page.host.grpc.enable') }}</t-radio>
                </t-radio-group>
                <t-alert
                  v-if="transportConfigData.enable_grpc === '1' && formData.ssl == '1' && formData.disable_http2 == '1'"
                  theme="error"
                  style="margin-top: 8px;"
                >
                  <template #message>
                    <span>{{ $t('page.host.grpc.conflict_http2') }}</span>
                    <t-link theme="primary" size="small" style="margin-left: 8px;" @click="formData.disable_http2 = '0'">
                      {{ $t('page.host.grpc.fix_enable_http2') }}
                    </t-link>
                  </template>
                </t-alert>
                <t-alert
                  v-if="transportConfigData.enable_grpc === '1' && formData.ssl != '1'"
                  theme="warning"
                  :message="$t('page.host.grpc.warn_no_ssl')"
                  style="margin-top: 8px;"
                />
                <div v-if="transportConfigData.enable_grpc === '1'" style="margin-top: 8px;">
                  <div style="display: flex; align-items: center; gap: 8px; margin-bottom: 8px;">
                    <span style="font-size: 13px; color: var(--td-text-color-secondary);">{{ $t('page.host.grpc.backend_mode_label') }}</span>
                    <t-select v-model="transportConfigData.grpc_backend_mode" :style="{ width: '280px' }">
                      <t-option value="auto" :label="$t('page.host.grpc.backend_mode_auto')" />
                      <t-option value="h2c" :label="$t('page.host.grpc.backend_mode_h2c')" />
                      <t-option value="tls_h2" :label="$t('page.host.grpc.backend_mode_tls_h2')" />
                    </t-select>
                  </div>
                  <t-alert theme="info" :message="$t('page.host.grpc.waf_scope_notice')" />
                </div>
              </div>
            </t-form-item>
            <t-form-item name="certfile" :label-width="baseLabelWidth" v-if="formData.ssl=='1' && (isEdit || formData.ssl_config_mode === 'existing')">
              <template #label>
                <span>{{ $t('page.host.certfile') }}</span>
                <t-tooltip :content="$t('page.host.certfile_content')" placement="top"
                           :overlay-style="{ width: '260px' }" :delay="200" show-arrow>
                  <t-icon name="help-circle" class="host-form-ip-mode-help-icon" />
                </t-tooltip>
              </template>
              <t-textarea :style="{ width: '400px' }" v-model="formData.certfile" :placeholder="$t('common.placeholder')"
                          name="certfile">
              </t-textarea>
            </t-form-item>
            <t-form-item name="keyfile" :label-width="baseLabelWidth" v-if="formData.ssl=='1' && (isEdit || formData.ssl_config_mode === 'existing')">
              <template #label>
                <span>{{ $t('page.host.keyfile') }}</span>
                <t-tooltip :content="$t('page.host.keyfile_content')" placement="top"
                           :overlay-style="{ width: '260px' }" :delay="200" show-arrow>
                  <t-icon name="help-circle" class="host-form-ip-mode-help-icon" />
                </t-tooltip>
              </template>
              <t-textarea :style="{ width: '400px' }" v-model="formData.keyfile" :placeholder="$t('common.placeholder')" name="keyfile">
              </t-textarea>
            </t-form-item>
            </div>

            <div class="hf-sect" data-diagnostic-section="backend">
              <h4 class="hf-sect-title">
                {{ $t('page.host.sect.backend') }}
                <small>{{ $t('page.host.sect.backend_desc') }}</small>
                <span class="hf-sect-extra hf-backend-tls-links" v-if="isBackendHttps">
                  <t-link theme="primary" size="small" hover="color" @click="jumpToBackendTlsSection('sni')">
                    {{ $t('page.host.upstream_sni.shortcut_sni', { val: upstreamSniSummary }) }}
                  </t-link>
                  <span class="hf-backend-tls-sep">·</span>
                  <t-link theme="primary" size="small" hover="color" @click="jumpToBackendTlsSection('verify')">
                    {{ $t('page.host.upstream_sni.shortcut_skip_verify', { val: formData.insecure_skip_verify == '1' ? $t('common.on') : $t('common.off') }) }}
                  </t-link>
                </span>
              </h4>
            <t-form-item :label="$t('page.host.loadbalance.label_loadbalance_is_enable')" name="is_enable_load_balance" :label-width="baseLabelWidth">
              <t-radio-group v-model="formData.is_enable_load_balance">
                <t-radio value="0">{{ $t('page.host.loadbalance.label_is_enable_load_balance_off') }} </t-radio>
                <t-radio value="1">{{ $t('page.host.loadbalance.label_is_enable_load_balance_on') }}</t-radio>
              </t-radio-group>
            </t-form-item>

            <t-form-item :label="$t('page.host.loadbalance.label_loadbalance_type')" name="load_balance_stage" :label-width="baseLabelWidth" v-if="formData.is_enable_load_balance=='1'">
              <t-radio-group v-model="formData.load_balance_stage">
                <t-radio value="1">{{ $t('page.host.loadbalance.label_loadbalance_type_weight_round_robin') }} </t-radio>
                <t-radio value="2">{{ $t('page.host.loadbalance.label_loadbalance_type_ip_hash') }}</t-radio>
              </t-radio-group>
            </t-form-item>

            <t-form-item :label="$t('page.host.loadbalance.label_backend_list')" name="loadbalance" :label-width="baseLabelWidth" v-if="formData.is_enable_load_balance=='1'">
              <load-balance :propHostCode="formData.code"></load-balance>
            </t-form-item>

            <t-form-item name="remote_host" :label-width="baseLabelWidth">
              <template #label>
                <span>{{ $t('page.host.remote_host') }}</span>
                <t-tooltip :content="$t('page.host.remote_host_content')" placement="top"
                           :overlay-style="{ width: '260px' }" :delay="200" show-arrow>
                  <t-icon name="help-circle" class="host-form-ip-mode-help-icon" />
                </t-tooltip>
              </template>
              <t-input :style="{ width: '400px' }" v-model="formData.remote_host" :placeholder="$t('common.placeholder')+$t('page.host.remote_host')"></t-input>
            </t-form-item>

            <!-- 后端IP 与 后端端口 并成一行显示；两者各自保留 form-item 与 name，校验提示才能分别落到对应输入框 -->
            <div class="hf-inline-pair" v-if="formData.is_enable_load_balance!='1'">
              <t-form-item name="remote_ip" :label-width="baseLabelWidth">
                <template #label>
                  <span>{{ $t('page.host.remote_ip') }}</span>
                  <t-tooltip :content="$t('page.host.remote_ip_content')" placement="top"
                             :overlay-style="{ width: '260px' }" :delay="200" show-arrow>
                    <t-icon name="help-circle" class="host-form-ip-mode-help-icon" />
                  </t-tooltip>
                </template>
                <t-input :style="{ width: '250px' }" v-model="formData.remote_ip" :placeholder="$t('common.placeholder')+$t('page.host.remote_ip')"></t-input>
              </t-form-item>
              <t-form-item name="remote_port" :label-width="64">
                <template #label>
                  <span>{{ $t('page.host.port_listen.port_ph') }}</span>
                  <t-tooltip :content="$t('page.host.remote_port_content')" placement="top"
                             :overlay-style="{ width: '260px' }" :delay="200" show-arrow>
                    <t-icon name="help-circle" class="host-form-ip-mode-help-icon" />
                  </t-tooltip>
                </template>
                <t-input-number :style="{ width: '130px' }" theme="normal" v-model="formData.remote_port"
                                :placeholder="$t('page.host.port_listen.port_ph')">
                </t-input-number>
              </t-form-item>
            </div>

            <t-form-item name="is_trans_back_domain" :label-width="baseLabelWidth">
              <template #label>
                <span>{{ $t('page.host.is_trans_back_domain') }}</span>
                <t-tooltip trigger="click" placement="top" :overlay-style="{ maxWidth: 'min(460px, calc(100vw - 32px))' }" show-arrow>
                  <template #content>
                    <div class="backend-host-help-text">
                      <p>{{ $t('page.host.is_trans_back_domain_content') }}</p>
                      <p>{{ $t('page.host.is_trans_back_domain_example') }}</p>
                      <p>{{ $t('page.host.is_trans_back_domain_example_off') }}</p>
                      <p>{{ $t('page.host.is_trans_back_domain_example_on') }}</p>
                      <p>{{ $t('page.host.is_trans_back_domain_forwarded_hint') }}</p>
                    </div>
                  </template>
                  <t-button variant="text" size="small" shape="square" :aria-label="$t('page.host.is_trans_back_domain')">
                    <t-icon name="help-circle" />
                  </t-button>
                </t-tooltip>
              </template>
              <t-radio-group v-model="formData.is_trans_back_domain">
                <t-radio value="0">{{ $t('common.off') }}</t-radio>
                <t-radio value="1">{{ $t('common.on') }}</t-radio>
              </t-radio-group>
            </t-form-item>
            </div>

            <div class="hf-sect">
              <h4 class="hf-sect-title">{{ $t('page.host.sect.runtime') }}</h4>
            <t-form-item name="start_status" :label-width="baseLabelWidth">
              <template #label>
                <span>{{ $t('page.host.start_status') }}</span>
                <t-tooltip :content="$t('page.host.start_status_content')" placement="top"
                           :overlay-style="{ width: '240px' }" :delay="200" show-arrow>
                  <t-icon name="help-circle" class="host-form-ip-mode-help-icon" />
                </t-tooltip>
              </template>
              <t-radio-group v-model="formData.start_status">
                <t-radio value="0">{{ $t('page.host.auto_start_on') }}</t-radio>
                <t-radio value="1">{{ $t('page.host.auto_start_off') }}</t-radio>
              </t-radio-group>
            </t-form-item>
            <t-form-item name="log_only_mode" :label-width="baseLabelWidth">
              <template #label>
                <span>{{ $t('page.host.log_only_mode') }}</span>
                <t-tooltip :content="$t('page.host.log_only_mode_tips')" placement="top"
                           :overlay-style="{ width: '240px' }" :delay="200" show-arrow>
                  <t-icon name="help-circle" class="host-form-ip-mode-help-icon" />
                </t-tooltip>
              </template>
              <t-radio-group v-model="formData.log_only_mode">
                <t-radio value="0">{{ $t('page.host.log_only_mode_off') }}</t-radio>
                <t-radio value="1">{{ $t('page.host.log_only_mode_on') }}</t-radio>
              </t-radio-group>
            </t-form-item>
            </div>

            <div class="hf-sect hf-sect-last">
              <h4 class="hf-sect-title">
                {{ $t('page.host.sect.meta') }}
                <small>{{ $t('page.host.sect.meta_desc') }}</small>
              </h4>
            <t-form-item :label="$t('page.host.nickname')" name="nickname" :label-width="baseLabelWidth">
              <t-input :style="{ width: '400px' }" v-model="formData.nickname" :placeholder="$t('page.host.nickname_placeholder')"></t-input>
            </t-form-item>

            <t-form-item :label="$t('page.host.group.belong_group')" name="group_code" :label-width="baseLabelWidth">
              <t-select :style="{ width: '400px' }" v-model="formData.group_code" clearable
                        :placeholder="$t('page.host.group.belong_group_placeholder')">
                <t-option v-for="g in hostGroups" :key="g.group_code" :value="g.group_code" :label="g.group_name">
                  <i class="hg-form-dot" :style="{ background: g.color }"></i>{{ g.group_name }}
                </t-option>
              </t-select>
              <a class="hg-form-new" @click="openGroupQuickAdd()">＋ {{ $t('page.host.group.new_group') }}</a>
              <div class="hg-form-tip">{{ $t('page.host.group.belong_group_tip') }}</div>
            </t-form-item>

            <t-form-item :label="$t('common.remarks')" name="remarks" :label-width="baseLabelWidth">
              <t-textarea :style="{ width: '400px' }" v-model="formData.remarks" :placeholder="$t('common.placeholder_content')" name="remarks">
              </t-textarea>
            </t-form-item>
            </div>
          </t-tab-panel>

          <t-tab-panel :value="2">
            <template #label>
              <t-icon name="layers" style="margin-right: 4px;color:#0052d9"/>
              {{$t('page.host.tab_more_domain')}}
            </template>
            <t-form-item :label="$t('page.host.more_domain')" name="bind_more_host">
              <t-tooltip class="placement top center" :content="$t('page.host.more_domain_tips')" placement="top"
                       :overlay-style="{ width: '200px' }" show-arrow>
                <t-textarea :style="{ width: '480px' }" v-model="formData.bind_more_host" :placeholder="$t('common.placeholder')"
                          name="bind_more_host">
                </t-textarea>
              </t-tooltip>
            </t-form-item>
          </t-tab-panel>

          <t-tab-panel :value="3">
            <template #label>
              <file-safety-icon style="margin-right: 4px;color:red"/>
              {{$t('page.host.tab_engine')}}
            </template>

            <t-table
              :data="defenseRows"
              :columns="defenseColumns"
              row-key="key"
              size="small"
              :max-height="440"
              bordered
              hover
            >
              <template #detection="{ row }">
                <t-tooltip class="placement top center" :content="row.tips" placement="top"
                           :overlay-style="{ width: '300px' }" show-arrow>
                  <span>{{ row.label }}</span>
                </t-tooltip>
              </template>
              <template #status="{ row }">
                <template v-if="row.src === 'special'">
                  <t-popup placement="top" trigger="hover" :overlay-style="{ maxWidth: '380px' }">
                    <div style="display:inline-flex;align-items:center;gap:4px;flex-wrap:wrap;cursor:pointer">
                      <t-tag size="small" theme="danger" variant="light">拦截 {{ specialRuleSummary.block }}</t-tag>
                      <t-tag size="small" theme="warning" variant="light">观察 {{ specialRuleSummary.observe }}</t-tag>
                      <t-tag size="small" theme="default" variant="light">关闭 {{ specialRuleSummary.off }}</t-tag>
                      <span style="font-size:11px;color:var(--td-text-color-placeholder)">
                        {{ specialRuleSummary.override > 0 ? ('已覆写' + specialRuleSummary.override + '项') : '跟随全局' }}
                      </span>
                    </div>
                    <template #content>
                      <div style="font-size:12px;line-height:1.7;min-width:280px">
                        <div style="font-weight:600;margin-bottom:4px;display:flex;justify-content:space-between">
                          <span>当前站点专项防护明细</span>
                          <span style="font-weight:400;color:#888">共 {{ specialRuleList.length }} 条</span>
                        </div>
                        <div style="max-height:220px;overflow-y:auto;padding-right:4px">
                          <div v-for="sr in specialRulePreviewList" :key="sr.id" style="display:flex;justify-content:space-between;gap:12px">
                            <span>
                              <code>{{ sr.id }}</code> {{ sr.short_name }}
                              <span v-if="sr.site_action && sr.site_action !== 'inherit'" style="color:#0052d9;font-size:11px">[覆写]</span>
                            </span>
                            <span :style="{ color: sr.effective_action === 'block' ? '#d54941' : (sr.effective_action === 'observe' ? '#e37318' : '#888'), fontWeight: 600, flexShrink: 0 }">
                              {{ sr.effective_action === 'block' ? (sr.phase === 'response' ? '脱敏/拦截' : '拦截') : (sr.effective_action === 'observe' ? '观察' : '关闭') }}
                            </span>
                          </div>
                        </div>
                        <div v-if="specialRuleList.length > 8" style="margin-top:6px;padding-top:4px;border-top:1px solid #eee;color:#888;font-size:11px">
                          … 其余 {{ specialRuleList.length - 8 }} 条，点击右侧「规则管理」查看全部
                        </div>
                      </div>
                    </template>
                  </t-popup>
                </template>
                <t-radio-group v-else :value="getDefenseValue(row)" @change="val => setDefenseValue(row, val)"
                               style="white-space:nowrap;flex-wrap:nowrap">
                  <t-radio value="0">{{$t('common.off')}}</t-radio>
                  <t-radio value="1">{{$t('common.on')}}</t-radio>
                </t-radio-group>
              </template>
              <template #op="{ row }">
                <t-link v-if="row.action && row.action.type==='special_dialog'" theme="primary" size="small"
                        @click="openSpecialRuleDialog">
                  {{ row.action.text }} <t-icon name="setting" />
                </t-link>
                <t-link v-else-if="row.action && row.action.type==='route'" theme="primary" size="small"
                        @click="jumpDefenseRoute(row.action)">
                  {{ row.action.text }} <t-icon name="jump" />
                </t-link>
                <t-link v-else-if="row.action && row.action.type==='tab'" theme="primary" size="small"
                        @click="activeTab = row.action.tab">
                  {{ $t('page.host.config_detail') }} <t-icon name="jump" />
                </t-link>
              </template>
            </t-table>
          </t-tab-panel>

          <t-tab-panel :value="4">
            <template #label>
              <t-icon name="setting" style="margin-right: 4px;color:#0052d9"/>
              {{$t('page.host.tab_other')}}
            </template>
            <!-- IP提取模式：不要用 t-tooltip 包裹整组单选，否则会拦截点击导致无法切换 -->
            <t-form-item name="ip_mode">
              <template #label>
                <span>{{ $t('page.host.ip_mode') }}</span>
                <t-tooltip class="placement top center" :content="$t('page.host.ip_mode_tips')" placement="top"
                           :overlay-style="{ width: '300px' }" :delay="200" show-arrow>
                  <t-icon name="help-circle" class="host-form-ip-mode-help-icon" />
                </t-tooltip>
              </template>
              <t-radio-group v-model="formData.ip_mode">
                <t-radio value="nic">
                  <div>
                    <div>{{ $t('page.host.ip_mode_nic') }}</div>
                    <div class="limit-mode-desc">{{ $t('page.host.ip_mode_nic_desc') }}</div>
                  </div>
                </t-radio>
                <t-radio value="proxy">
                  <div>
                    <div>{{ $t('page.host.ip_mode_proxy') }}</div>
                    <div class="limit-mode-desc">{{ $t('page.host.ip_mode_proxy_desc') }}</div>
                  </div>
                </t-radio>
              </t-radio-group>
            </t-form-item>
            <!-- 真实IP来源加固：仅代理模式下有意义(网卡模式直接用网络层IP，此设置被忽略)。
                 默认(空)保持旧行为取 XFF 最左，向后兼容；选择加固模式后才改变取值。 -->
            <t-form-item v-if="formData.ip_mode === 'proxy'" name="ip_source_mode">
              <template #label>
                <span>{{ $t('page.host.ip_source_mode') }}</span>
                <t-tooltip class="placement top center" :content="$t('page.host.ip_source_mode_tips')" placement="top"
                           :overlay-style="{ width: '340px' }" :delay="200" show-arrow>
                  <t-icon name="help-circle" class="host-form-ip-mode-help-icon" />
                </t-tooltip>
              </template>
              <div class="ip-source-block">
                <t-select v-model="formData.ip_source_mode" :style="{ width: '320px' }" clearable>
                  <t-option value="" :label="$t('page.host.ip_source_compat')" />
                  <t-option value="header" :label="$t('page.host.ip_source_header')" />
                  <t-option value="xff_depth" :label="$t('page.host.ip_source_xff')" />
                  <t-option value="cdn_preset" :label="$t('page.host.ip_source_cdn')" />
                </t-select>
                <div class="limit-mode-desc">{{ ipSourceModeDesc }}</div>
                <!-- 全局(系统配置 gwaf_proxy_header) 与 站点设置 谁生效，必须写在用户眼前，否则改了全局发现某站点没变会懵 -->
                <div v-if="formData.ip_source_mode === ''" class="ip-source-scope">
                  <t-alert v-if="globalProxyHeader" theme="info">
                    <div>
                      {{ $t('page.host.ip_scope_inherit', { header: globalProxyHeader }) }}
                      <a class="t-button-link" @click="goSystemConfig">{{ $t('page.host.ip_scope_edit_global') }}</a>
                      <div class="limit-mode-desc">{{ $t('page.host.ip_scope_inherit_desc') }}</div>
                    </div>
                  </t-alert>
                  <t-alert v-else theme="error">
                    <div>
                      {{ $t('page.host.ip_scope_global_empty') }}
                      <a class="t-button-link" @click="goSystemConfig">{{ $t('page.host.ip_scope_goto_global') }}</a>
                    </div>
                  </t-alert>
                </div>
                <div v-else-if="formData.ip_source_mode !== 'nic'" class="ip-source-scope">
                  <t-alert theme="success" :message="$t('page.host.ip_scope_own')" />
                </div>
                <!-- 到底该配哪个头，只能看真实到达的请求头才知道；这里直接给个入口，免得跑去日志详情里翻(#956) -->
                <div v-if="isEdit && formData.code" class="ip-probe-entry">
                  <a class="t-button-link" @click="openIpProbe">{{ $t('page.host.ip_probe_entry') }}</a>
                </div>
              </div>
            </t-form-item>
            <t-form-item v-if="formData.ip_mode === 'proxy' && formData.ip_source_mode === 'cdn_preset'" :label="$t('page.host.cdn_provider')" name="cdn_provider">
              <t-select v-model="formData.cdn_provider" :style="{ width: '320px' }" @change="onCdnProviderChange">
                <t-option value="cloudflare" label="Cloudflare (CF-Connecting-IP)" />
                <t-option value="fastly" label="Fastly (Fastly-Client-IP)" />
                <t-option value="cloudfront" label="AWS CloudFront" />
                <t-option value="edgeone" label="腾讯云 EdgeOne (EO-Connecting-IP)" />
                <t-option value="aliyun" label="阿里云 CDN (Ali-Cdn-Real-Ip)" />
                <t-option value="akamai" label="Akamai (True-Client-IP)" />
              </t-select>
            </t-form-item>
            <!-- CDN 回源段由中心库统一管理：只读展示已下载条数/上次更新，不让用户手填 -->
            <t-form-item v-if="formData.ip_mode === 'proxy' && formData.ip_source_mode === 'cdn_preset' && formData.cdn_provider"
                         :label="$t('page.host.cdn_trusted_ips')">
              <div>
                <template v-if="cdnProviderInfo">
                  <span v-if="cdnProviderInfo.count > 0" style="color: var(--td-success-color);">
                    {{ $t('page.host.cdn_downloaded', { count: cdnProviderInfo.count }) }}
                    <span style="color: var(--td-text-color-placeholder);">（{{ $t('page.host.cdn_last_update') }}: {{ formatCdnTs(cdnProviderInfo.last_sync_at) }}）</span>
                  </span>
                  <span v-else style="color: var(--td-warning-color);">{{ $t('page.host.cdn_not_fetched') }}</span>
                  <a class="t-button-link" style="margin-left: 12px;" @click="goCdnPage">{{ $t('page.host.cdn_manage_link') }}</a>
                </template>
                <span v-else style="color: var(--td-text-color-placeholder);">-</span>
                <div class="limit-mode-desc">{{ $t('page.host.cdn_trusted_ips_tips') }}</div>
              </div>
            </t-form-item>
            <!-- 真实IP头名：指定头模式必填；CDN预设模式选填(留空用厂商默认头，填了可覆盖，
                 例如在 EdgeOne 控制台开了自定义「客户端IP头部」的场景) -->
            <t-form-item v-if="showIpRealHeader" :label="$t('page.host.ip_real_header')" name="ip_real_header">
              <div>
                <t-input :style="{ width: '320px' }" v-model="formData.ip_real_header"
                         :placeholder="cdnDefaultHeader || 'X-Real-IP / CF-Connecting-IP'"></t-input>
                <div v-if="formData.ip_source_mode === 'cdn_preset'" class="limit-mode-desc">
                  {{ $t('page.host.ip_real_header_cdn_desc', { header: cdnDefaultHeader || '-' }) }}
                </div>
              </div>
            </t-form-item>
            <t-form-item v-if="formData.ip_mode === 'proxy' && formData.ip_source_mode === 'xff_depth'" :label="$t('page.host.ip_trust_depth')" name="ip_trust_depth">
              <t-input-number :style="{ width: '150px' }" v-model="formData.ip_trust_depth" :min="1" theme="column" />
            </t-form-item>
            <!-- 可信代理网段：三种加固模式都用得上(header 校验来源、xff_depth 跳过可信 hop、
                 cdn_preset 在厂商无法自动拉取回源段时手填兜底) -->
            <t-form-item v-if="showIpTrustProxies"
                         :label="$t('page.host.ip_trust_proxies')" name="ip_trust_proxies">
              <div>
                <t-textarea :style="{ width: '320px' }" v-model="formData.ip_trust_proxies"
                            placeholder="172.16.0.0/12,10.0.0.0/8"></t-textarea>
                <!-- cdn_preset 且中心库没拉到回源段时，这里就是唯一的可信来源，必须填 -->
                <div v-if="cdnTrustProxiesRequired" style="color: var(--td-error-color);">
                  {{ $t('page.host.ip_trust_proxies_required') }}
                </div>
                <div class="limit-mode-desc">{{ ipTrustProxiesDesc }}</div>
              </div>
            </t-form-item>
            <t-form-item :label="$t('page.host.exclude_url_log')" name="exclude_url_log">
              <t-tooltip class="placement top center" :content="$t('page.host.exclude_url_log_tips')" placement="top"
                       :overlay-style="{ width: '200px' }" show-arrow>
                <t-textarea :style="{ width: '480px' }" v-model="formData.exclude_url_log" :placeholder="$t('page.host.exclude_url_log_tips')"
                          name="exclude_url_log">
                </t-textarea>
              </t-tooltip>
            </t-form-item>
            <t-form-item :label="$t('page.host.exclude_ip_log')" name="exclude_ip_log">
              <t-tooltip class="placement top center" :content="$t('page.host.exclude_ip_log_tips')" placement="top"
                       :overlay-style="{ width: '260px' }" show-arrow>
                <t-textarea :style="{ width: '480px' }" v-model="formData.exclude_ip_log" :placeholder="$t('page.host.exclude_ip_log_tips')"
                          name="exclude_ip_log">
                </t-textarea>
              </t-tooltip>
            </t-form-item>
            <t-form-item :label="$t('page.host.upstream_sni.label')" name="upstream_sni" data-diagnostic-section="tls" data-tls-anchor="sni">
              <div style="width: 100%;">
                <t-radio-group v-model="transportConfigData.sni_mode">
                  <t-radio value="auto">{{ $t('page.host.upstream_sni.mode_auto') }}</t-radio>
                  <t-radio value="passthrough">{{ $t('page.host.upstream_sni.mode_passthrough') }}</t-radio>
                  <t-radio value="site_host" :disabled="!isSiteHostValidForSNI">{{ $t('page.host.upstream_sni.mode_site_host') }}</t-radio>
                  <t-radio value="custom">{{ $t('page.host.upstream_sni.mode_custom') }}</t-radio>
                </t-radio-group>
                <div v-if="transportConfigData.sni_mode === 'custom'" style="margin-top: 8px;">
                  <t-input
                    v-model="transportConfigData.sni_host"
                    :style="{ width: '360px' }"
                    :placeholder="$t('page.host.upstream_sni.custom_placeholder')"
                    clearable
                  />
                </div>
                <div v-if="!isSiteHostValidForSNI && transportConfigData.sni_mode === 'site_host'" style="color: var(--td-error-color); margin-top: 4px; font-size: 12px;">
                  {{ $t('page.host.upstream_sni.site_host_disabled_tip') }}
                </div>
                <div v-if="isBackendHttpOnly" style="color: var(--td-text-color-secondary); margin-top: 4px; font-size: 12px;">
                  {{ $t('page.host.upstream_sni.http_note') }}
                </div>
              </div>
              <template #help>
                <div>{{ $t('page.host.upstream_sni.help_desc') }}</div>
                <div>{{ $t('page.host.upstream_sni.help_diff') }}</div>
              </template>
            </t-form-item>
            <t-form-item :label="$t('page.host.insecure_skip_verify')" name="insecure_skip_verify" data-diagnostic-section="tls" data-tls-anchor="verify">
              <t-tooltip class="placement top center"
                         :content="$t('page.host.insecure_skip_verify_tips')" placement="top"
                         :overlay-style="{ width: '200px' }" show-arrow>
                <t-radio-group v-model="formData.insecure_skip_verify">
                  <t-radio value="0">{{ $t('common.off') }}</t-radio>
                  <t-radio value="1">{{ $t('common.on') }}</t-radio>
                </t-radio-group>
              </t-tooltip>
            </t-form-item>
            <t-form-item :label="$t('page.host.response_time_out')" name="response_time_out">
              <t-tooltip class="placement top center"
                         :content="$t('page.host.response_time_out_tips')" placement="top"
                         :overlay-style="{ width: '200px' }" show-arrow>
                <t-input-number :style="{ width: '150px' }" v-model="formData.response_time_out" >
                </t-input-number>
              </t-tooltip>
            </t-form-item>
            <t-form-item :label="$t('page.host.response_buffering.label')" name="is_enable_response_buffering">
              <t-tooltip class="placement top center"
                         :content="$t('page.host.response_buffering.tips')" placement="top"
                         :overlay-style="{ width: '260px' }" show-arrow>
                <t-radio-group v-model="formData.is_enable_response_buffering">
                  <t-radio value="1">{{ $t('page.host.response_buffering.enable') }}</t-radio>
                  <t-radio value="0">{{ $t('page.host.response_buffering.disable') }}</t-radio>
                </t-radio-group>
              </t-tooltip>
            </t-form-item>
            <t-form-item :label="$t('page.host.default_encoding')" name="default_encoding">
              <t-select v-model="formData.default_encoding" :style="{ width: '150px' }">
                <t-option value="auto">{{$t('page.host.default_encoding_auto')}}</t-option>
                <t-option value="utf-8">utf-8</t-option>
                <t-option value="gbk">gbk</t-option>
              </t-select>
            </t-form-item>
          </t-tab-panel>

          <t-tab-panel :value="5">
            <template #label>
              <t-icon name="user-password" style="margin-right: 4px;color:#0052d9"/>
              {{$t('page.host.tab_password')}}
            </template>
            <t-form-item :label="$t('page.host.is_enable_http_auth_base')" name="is_enable_http_auth_base">
              <t-tooltip class="placement top center" :content="$t('page.host.is_enable_http_auth_base_tips')" placement="top"
                       :overlay-style="{ width: '200px' }" show-arrow>
                <t-radio-group v-model="formData.is_enable_http_auth_base">
                  <t-radio value="0">{{$t('common.off')}}</t-radio>
                  <t-radio value="1">{{$t('common.on')}}</t-radio>
                </t-radio-group>
              </t-tooltip>
            </t-form-item>
            <t-form-item v-if="formData.is_enable_http_auth_base === '1'" :label="$t('page.host.http_auth_base_type')" name="http_auth_base_type">
              <t-tooltip class="placement top center" :content="$t('page.host.http_auth_base_type_tips')" placement="top"
                       :overlay-style="{ width: '400px' }" show-arrow>
                <t-radio-group v-model="formData.http_auth_base_type">
                  <t-radio value="authorization">{{$t('page.host.http_auth_base_type_authorization')}}</t-radio>
                  <t-radio value="custom">{{$t('page.host.http_auth_base_type_custom')}}</t-radio>
                </t-radio-group>
              </t-tooltip>
            </t-form-item>
            <t-form-item v-if="formData.is_enable_http_auth_base === '1' && formData.http_auth_base_type === 'custom'">
              <t-alert theme="info" :close="false">
                <div>
                  <div style="margin-bottom: 8px;"><strong>{{$t('page.host.http_auth_custom_page_tips_title')}}</strong></div>
                  <div>1. {{$t('page.host.http_auth_custom_page_tips_path')}}</div>
                  <div>2. {{$t('page.host.http_auth_custom_page_tips_lock')}}</div>
                  <div>3. {{$t('page.host.http_auth_custom_page_tips_global')}}</div>
                  <div>4. {{$t('page.host.http_auth_custom_page_tips_validate')}}</div>
                </div>
              </t-alert>
            </t-form-item>
            <t-form-item v-if="formData.is_enable_http_auth_base === '1'" :label="$t('page.host.http_auth_path_prefix')" name="http_auth_path_prefix">
              <t-tooltip class="placement top center" :content="$t('page.host.http_auth_path_prefix_tips')" placement="top"
                       :overlay-style="{ width: '500px' }" show-arrow>
                <t-input v-model="formData.http_auth_path_prefix" :placeholder="$t('page.host.http_auth_path_prefix_placeholder')" :style="{ width: '300px' }">
                  <template #suffix>
                    <t-button size="small" theme="primary" @click="generateHttpAuthPath">
                      {{$t('page.host.generate_random_path')}}
                    </t-button>
                  </template>
                </t-input>
              </t-tooltip>
            </t-form-item>
            <t-form-item v-if="formData.is_enable_http_auth_base === '1'" :label="$t('page.host.http_auth_path_scope')">
              <t-tooltip class="placement top center" :content="$t('page.host.http_auth_path_scope_tips')" placement="top"
                       :overlay-style="{ width: '420px' }" show-arrow>
                <t-radio-group v-model="httpAuthConfigData.path_scope">
                  <t-radio value="all">{{$t('page.host.http_auth_path_scope_all')}}</t-radio>
                  <t-radio value="include">{{$t('page.host.http_auth_path_scope_include')}}</t-radio>
                  <t-radio value="exclude">{{$t('page.host.http_auth_path_scope_exclude')}}</t-radio>
                </t-radio-group>
              </t-tooltip>
            </t-form-item>
            <t-form-item v-if="formData.is_enable_http_auth_base === '1' && httpAuthConfigData.path_scope !== 'all'" :label="$t('page.host.http_auth_paths')">
              <t-tooltip class="placement top center" :content="$t('page.host.http_auth_paths_tips')" placement="top"
                       :overlay-style="{ width: '500px' }" show-arrow>
                <t-textarea v-model="httpAuthConfigData.paths" :placeholder="$t('page.host.http_auth_paths_ph')"
                            :autosize="{ minRows: 3, maxRows: 8 }" :style="{ width: '480px' }"/>
              </t-tooltip>
            </t-form-item>
            <t-form-item v-if="formData.is_enable_http_auth_base === '1'" :label="$t('page.host.http_auth_bypass_ip_group')">
              <t-tooltip class="placement top center" :content="$t('page.host.http_auth_bypass_ip_group_tips')" placement="top"
                       :overlay-style="{ width: '400px' }" show-arrow>
                <t-select v-model="httpAuthConfigData.bypass_ip_group" clearable filterable :style="{ width: '480px' }"
                          :placeholder="$t('common.select_placeholder')">
                  <t-option v-for="g in ipGroupOptions" :key="g.group_code" :value="g.group_code" :label="g.group_name"></t-option>
                </t-select>
              </t-tooltip>
            </t-form-item>
            <t-form-item v-if="formData.is_enable_http_auth_base === '1'" :label="$t('page.host.http_auth_session_ttl')">
              <t-tooltip class="placement top center" :content="$t('page.host.http_auth_session_ttl_tips')" placement="top"
                       :overlay-style="{ width: '400px' }" show-arrow>
                <t-input-number v-model="httpAuthConfigData.session_ttl" theme="column" :min="1" :max="525600"
                                :style="{ width: '180px' }"/>
              </t-tooltip>
              <span style="margin-left:8px;color:#888;">{{$t('page.host.unit_minute')}}</span>
            </t-form-item>
            <t-form-item v-if="formData.is_enable_http_auth_base === '1'" :label="$t('page.host.http_auth_idle_timeout')">
              <t-tooltip class="placement top center"
                       :content="formData.http_auth_base_type === 'custom' ? $t('page.host.http_auth_idle_timeout_tips') : $t('page.host.http_auth_idle_timeout_unsupported')"
                       placement="top" :overlay-style="{ width: '400px' }" show-arrow>
                <t-input-number v-model="httpAuthConfigData.idle_timeout" theme="column" :min="0" :max="525600"
                                :disabled="formData.http_auth_base_type !== 'custom'"
                                :style="{ width: '180px' }"/>
              </t-tooltip>
              <span style="margin-left:8px;color:#888;">{{$t('page.host.http_auth_idle_timeout_hint')}}</span>
            </t-form-item>
            <t-form-item v-if="formData.is_enable_http_auth_base === '1'" :label="$t('page.host.http_auth_bind_ip')">
              <t-tooltip class="placement top center" :content="$t('page.host.http_auth_bind_ip_tips')" placement="top"
                       :overlay-style="{ width: '450px' }" show-arrow>
                <t-radio-group v-model="httpAuthConfigData.bind_ip">
                  <t-radio value="0">{{$t('common.off')}}</t-radio>
                  <t-radio value="1">{{$t('common.on')}}</t-radio>
                </t-radio-group>
              </t-tooltip>
            </t-form-item>
            <t-form-item v-if="formData.is_enable_http_auth_base === '1'">
              <http-auth-base :propHostCode="formData.code"></http-auth-base>
            </t-form-item>
            <t-form-item v-if="formData.is_enable_http_auth_base === '1' && formData.code">
              <http-auth-session :propHostCode="formData.code"></http-auth-session>
            </t-form-item>
          </t-tab-panel>

          <t-tab-panel :value="6">
            <template #label>
              <t-icon name="activity" style="margin-right: 4px;color:#00a870"/>
              {{$t('page.host.tab_health_check')}}
            </template>
            <healthy-config :healthy-config="healthyConfigData" @update="val => healthyConfigData = val"
                            @test="testHealth" :test-loading="healthTestLoading" :test-results="healthTestResults"
                            :test-total="healthTestTotal" :test-stale="healthTestStale" :test-error="healthTestError"
                            :test-expected-codes="healthTestExpectedCodes"
                            :load-balance-enabled="formData.is_enable_load_balance == '1'"></healthy-config>
          </t-tab-panel>

          <t-tab-panel :value="7">
            <template #label>
              <t-icon name="lock-on" style="margin-right: 4px;color:#0052d9"/>
              {{$t('page.host.tab_captcha')}}
            </template>
            <t-alert theme="warning" v-if="captchaConfigData.is_enable_captcha == '1'">
              <template #message>{{ $t('page.host.captcha.alert') }} </template>
            </t-alert> 
            <captcha-config :captcha-config="captchaConfigData" @update="val => captchaConfigData = val"></captcha-config>
          </t-tab-panel>
          <t-tab-panel :value="8">
            <template #label>
              <t-icon name="link" style="margin-right: 4px;color:#0052d9"/>
              {{$t('page.host.tab_anti_leech')}}
            </template>
            <anti-leech-config :anti-leech-config="antiLeechConfigData" @update="val => antiLeechConfigData = val"></anti-leech-config>
          </t-tab-panel>
          <t-tab-panel :value="9">
            <template #label>
              <t-icon name="hard-disk-storage" style="margin-right: 4px;color:#0052d9"/>
              {{$t('page.host.tab_cache')}}
            </template>
            <cache-config :cache-config="cacheConfigData" :prop-host-code="formData.code" @update="val => cacheConfigData = val"></cache-config>
          </t-tab-panel>
          <t-tab-panel :value="10">
            <template #label>
              <t-icon name="folder" style="margin-right: 4px;color:#0052d9"/>
              {{$t('page.host.tab_static_site')}}
            </template>
            <static-site-config :static-site-config="staticSiteConfigData" @update="val => staticSiteConfigData = val"></static-site-config>
          </t-tab-panel>
          <t-tab-panel :value="11">
            <template #label>
              <t-icon name="internet" style="margin-right: 4px;color:#0052d9"/>
              {{$t('page.host.tab_transport')}}
            </template>
            <transport-config :transport-config="transportConfigData" @update="onTransportConfigUpdate"></transport-config>
          </t-tab-panel>
          <t-tab-panel :value="12">
            <template #label>
              <t-icon name="arrow-up-circle" style="margin-right: 4px;color:#0052d9"/>
              {{$t('page.host.tab_custom_headers')}}
            </template>
            <custom-headers-config :custom-headers-config="customHeadersConfigData" @update="val => customHeadersConfigData = val"></custom-headers-config>
          </t-tab-panel>
          <t-tab-panel :value="13">
            <template #label>
              <t-icon name="arrow-down-circle" style="margin-right: 4px;color:#0052d9"/>
              {{$t('page.host.tab_custom_response_headers')}}
            </template>
            <custom-response-headers-config :custom-response-headers-config="customResponseHeadersConfigData" @update="val => customResponseHeadersConfigData = val"></custom-response-headers-config>
          </t-tab-panel>
          <t-tab-panel :value="14">
            <template #label>
              <t-icon name="file-paste" style="margin-right: 4px;color:#0052d9"/>
              {{$t('page.host.tab_response_compress')}}
            </template>
            <response-compress-config :response-compress-config="responseCompressConfigData" @update="val => responseCompressConfigData = val"></response-compress-config>
          </t-tab-panel>
          <t-tab-panel :value="16">
            <template #label>
              <t-icon name="lock-on" style="margin-right: 4px;color:#0052d9"/>
              {{$t('page.host.tab_cookie_security')}}
            </template>
            <cookie-security-config :cookie-security-config="cookieSecurityConfigData" @update="val => cookieSecurityConfigData = val"></cookie-security-config>
          </t-tab-panel>
          <t-tab-panel :value="17">
            <template #label>
              <t-icon name="secured" style="margin-right: 4px;color:#0052d9"/>
              {{$t('page.host.tab_csrf')}}
            </template>
            <csrf-config :csrf-config="csrfConfigData" @update="val => csrfConfigData = val"></csrf-config>
          </t-tab-panel>
          <t-tab-panel :value="18">
            <template #label>
              <t-icon name="verify" style="margin-right: 4px;color:#0052d9"/>
              {{$t('page.host.tab_tamper')}}
            </template>
            <tamper-config :tamper-config="tamperConfigData" :prop-host-code="formData.code" :prop-host="formData.host" :prop-bind-more-host="formData.bind_more_host" @update="val => tamperConfigData = val"></tamper-config>
          </t-tab-panel>
          <t-tab-panel :value="19">
            <template #label>
              <t-icon name="file-safety" style="margin-right: 4px;color:#0052d9"/>
              {{$t('page.host.tab_upload_security')}}
            </template>
            <upload-security-config :upload-security-config="uploadSecurityConfigData" @update="val => uploadSecurityConfigData = val"></upload-security-config>
          </t-tab-panel>
          <t-tab-panel :value="20">
            <template #label>
              <t-icon name="user-safety" style="margin-right: 4px;color:#0052d9"/>
              {{$t('page.host.tab_access')}}
            </template>
            <access-config :access-config="accessConfigData"
                           :cache-enabled="cacheConfigData && String(cacheConfigData.is_enable_cache) === '1'"
                           @update="val => accessConfigData = val"></access-config>
          </t-tab-panel>
          <t-tab-panel :value="15">
            <template #label>
              <t-icon name="swap" style="margin-right: 4px;color:#0052d9"/>
              {{$t('page.host.tab_path_rule')}}
            </template>
            <path-rule-config :prop-host-code="formData.code"></path-rule-config>
          </t-tab-panel>
          </t-tabs>
        </div>

        <t-form-item style="float: right;margin-top:5px">
          <t-button variant="outline" @click="$emit('close')">{{ $t('common.close') }}</t-button>
          <t-button theme="primary" type="submit">{{ $t('common.confirm') }}</t-button>
        </t-form-item>
      </t-form>
    </div>

    <t-dialog :header="$t('common.new')" :visible.sync="addSSLFormVisible" :width="750" :footer="false">
      <div slot="body">
        <ssl-form
          :value="sslformData"
          @close="addSSLFormVisible = !addSSLFormVisible"
          @submit="onSSLSubmit"
        ></ssl-form>
      </div>
    </t-dialog>
    <t-dialog :header="$t('common.edit')" :visible.sync="editSSLFormVisible" :width="750" :footer="false">
      <div slot="body">
        <ssl-form
          :value="sslformEditData"
          :is-edit="true"
          @close="editSSLFormVisible = !editSSLFormVisible"
          @submit="onSSLSubmitEdit"
        ></ssl-form>
      </div>
    </t-dialog>
    <!-- 真实IP来源诊断(与访问日志页共用同一组件) -->
    <ip-source-probe-dialog :visible.sync="ipProbeVisible" :host-code="formData.code"
                            :host-name="formData.host" :can-use-header="true"
                            @use-header="useProbeHeader" />

    <!-- 内置专项防护弹窗（就地配置当前站点，无需跳转路由） -->
    <t-dialog
      :visible.sync="specialRuleDialogVisible"
      :header="isEdit && formData.host ? ('内置专项防护 — ' + formData.host + ':' + formData.port) : '内置专项防护（全局默认策略）'"
      width="1080px"
      top="4vh"
      :footer="false"
      destroy-on-close
    >
      <special-rule-panel
        v-if="specialRuleDialogVisible"
        :prop-host-code="isEdit && formData.code ? formData.code : ''"
        :locked-site="!!(isEdit && formData.code)"
        :embed="true"
        @saved="loadSpecialRuleSummary"
      />
    </t-dialog>

    <!-- 就地新建分组：省得先跳去列表页建好再回来 -->
    <t-dialog :visible.sync="groupQuickAddVisible" :header="$t('page.host.group.new_group')" :width="440"
              :confirm-btn="$t('common.confirm')" :cancel-btn="$t('common.cancel')" @confirm="saveGroupQuickAdd">
      <t-form :label-width="90" colon>
        <t-form-item :label="$t('page.host.group.name')">
          <t-input v-model="groupQuickAdd.group_name" :maxlength="50" :placeholder="$t('page.host.group.name_placeholder')" />
        </t-form-item>
        <t-form-item :label="$t('page.host.group.color')">
          <div class="hg-form-colors">
            <i v-for="c in groupColorOptions" :key="c" :class="{ on: groupQuickAdd.color === c }"
               :style="{ background: c }" @click="groupQuickAdd.color = c"></i>
          </div>
        </t-form-item>
      </t-form>
    </t-dialog>
  </div>
</template>

  <script lang="ts">
  import Vue from 'vue';
  import { FileSafetyIcon } from 'tdesign-icons-vue';
  import { checkHostPorts, testHostHealth } from '@/apis/host';
  import LoadBalance from "../../loadbalance/index.vue";
  import HttpAuthBase from "../../http_auth_base/index.vue";
  import HttpAuthSession from "../../http_auth_session/index.vue";
  import HealthyConfig from '../components/HealthyConfig.vue';
  import CaptchaConfig from '../components/CaptchaConfig.vue';
  import StaticSiteConfig from '../components/StaticSiteConfig.vue';
  import TransportConfig from '../components/TransportConfig.vue';

  import AntiLeechConfig from '../components/AntiLeechConfig.vue';
  import CacheConfig from '../components/CacheConfig.vue';
  import CustomHeadersConfig from '../components/CustomHeadersConfig.vue';
  import CustomResponseHeadersConfig from '../components/CustomResponseHeadersConfig.vue';
  import ResponseCompressConfig from '../components/ResponseCompressConfig.vue';
  import CookieSecurityConfig from '../components/CookieSecurityConfig.vue';
  import CsrfConfig from '../components/CsrfConfig.vue';
  import AccessConfig from '../components/AccessConfig.vue';
  import TamperConfig from '../components/TamperConfig.vue';
  import UploadSecurityConfig from '../components/UploadSecurityConfig.vue';
  import PathRuleConfig from '../components/PathRuleConfig.vue';
  import SslForm from '../components/SslForm.vue';
  import { INITIAL_HEALTHY, INITIAL_CAPTCHA, INITIAL_ANTILEECH,INITIAL_SSL_DATA,INITIAL_CACHE,INITIAL_STATIC_SITE,INITIAL_TRANSPORT,INITIAL_CUSTOM_HEADERS,INITIAL_CUSTOM_RESPONSE_HEADERS,INITIAL_RESPONSE_COMPRESS,INITIAL_COOKIE_SECURITY,INITIAL_CSRF,INITIAL_ACCESS,INITIAL_HTTP_AUTH,INITIAL_TAMPER,INITIAL_UPLOAD_SECURITY,DEFAULT_STATIC_SECURITY_HEADERS } from '../constants';
  import {sslConfigListApi,sslConfigAddApi,sslConfigEditApi,sslConfigDetailApi} from '@/apis/sslconfig';
  import {getOrDefault} from '@/utils/usuallytool';
  import {get_detail_by_item_api, edit_system_config_by_item_api} from '@/apis/systemconfig';
  import {wafCDNProviderInfoApi} from '@/apis/cdnip';
  import {addHostGroup} from '@/apis/hostgroup';
  import {wafIPGroupOptionsApi} from '@/apis/ipgroup';
  import {wafSpecialRuleListApi} from '@/apis/special_rule';
  import SpecialRulePanel from '@/pages/waf/special_rule/components/SpecialRulePanel.vue';
  import IpSourceProbeDialog from '../components/IpSourceProbeDialog.vue';
  export default Vue.extend({
    name: 'HostForm',
    components: {
      FileSafetyIcon,
      LoadBalance,
      HttpAuthBase,
      HttpAuthSession,
      HealthyConfig,
      CaptchaConfig,
      AntiLeechConfig,
      SslForm,
      CacheConfig,
      StaticSiteConfig,
      TransportConfig,
      CustomHeadersConfig,
      CustomResponseHeadersConfig,
      ResponseCompressConfig,
      CookieSecurityConfig,
      CsrfConfig,
      AccessConfig,
      TamperConfig,
      UploadSecurityConfig,
      PathRuleConfig,
      IpSourceProbeDialog,
      SpecialRulePanel,
    },
    props: {
      // 表单数据
      value: {
        type: Object,
        required: true
      },
      // 是否为编辑模式
      isEdit: {
        type: Boolean,
        default: false
      },
      // 下拉框是否可筛选
      selectCanFilter: {
        type: Boolean,
        default: true
      },
      // 表单验证规则
      formRules: {
        type: Object,
        default: () => ({})
      },
      // 在线文档链接
      hostAddUrl: {
        type: String,
        default: ''
      },
      // 所属分组下拉数据，由父页面统一维护并下发。
      // 走 prop 而不是本组件自己拉：弹窗只 created 一次，自己拉的话左栏新建的分组要刷新页面才看得到。
      hostGroups: {
        type: Array,
        default: () => []
      },
      // 打开时定位到哪个配置 Tab（1基础内容 4其他配置），供外部深链使用
      initTab: {
        type: Number,
        default: 0
      },
      initSection: {
        type: String,
        default: ''
      },
      // 所在弹窗是否可见。弹窗内容只 created 一次，不下发这个开关的话，
      // 在证书申请页新签发的证书，回到列表再打开编辑时下拉里仍然没有（只剩一串ID）
      dialogVisible: {
        type: Boolean,
        default: false
      }
    },
    data() {
      return {
        groupColorOptions: ['#0052D9', '#2BA471', '#E37318', '#D54941', '#834EC2', '#0594FA', '#8B8B8B', '#D4A017'],
        groupQuickAddVisible: false,
        groupQuickAdd: { group_name: '', color: '#0052D9' },
        cdnProviderInfo: null, // 所选 CDN 厂商中心库状态(只读展示)
        ipProbeVisible: false,   // 真实IP来源诊断弹窗
        globalProxyHeader: '',   // 全局「获取访客IP头信息」(兼容模式下本站实际沿用的值)
        // 端口监听行（issue #955）：第一行为主端口。编辑态未动过端口区则提交时不携带
        // port_listens_json，保持库里空值=按老规则派生
        portRows: [],
        portRowsDirty: false,
        portCheckMsg: '',
        portCheckTimer: null,
        // 是否显示端口行的「IP 版本」列。默认隐藏(等同 IPv4+IPv6)，
        // 载入时若已有行不是 both 则自动展开，保证既有配置不会被藏起来
        showPortIpv: false,
        // 用户是否手动取消了「添加 80 端口」。只影响开 SSL 时要不要自动补 80，
        // 勾选状态本身由端口表推导(acmePort80Checked)
        acme80OptOut: false,
        // 「基础内容」分节后标签统一 150px：最长的"后端IP(动态域名)""是否传递后端域名"
        // 加上后面的 ⓘ 图标正好一行放下(再窄图标会被右侧控件盖住)。其余 Tab 仍用 t-form 的 230。
        baseLabelWidth: 150,
        formData: {
          ...JSON.parse(JSON.stringify(this.value)),
          // SSL配置模式字段，默认为已有证书
          ssl_config_mode: 'existing'
        },
        // 主机防御细节
        hostDefenseData: {
          bot: "1",
          sqli: "1",
          xss: "1",
          scan: "1",
          rce: "1",
          sensitive: "1",
          traversal: "1",
          owaspset: "0",
          ai: "0",
        },
        // 健康度检测配置
        healthyConfigData: { ...INITIAL_HEALTHY },
        healthTestLoading: false,
        healthTestResults: [],
        healthTestTotal: 0,
        healthTestStale: false,
        healthTestError: '',
        healthTestExpectedCodes: '',
        healthTestGeneration: 0,
        specialRuleList: [] as any[],
        specialRuleDialogVisible: false,
        healthTestController: null as AbortController | null,
        healthTestSnapshot: '',
        // 验证码配置
        captchaConfigData: { ...INITIAL_ANTILEECH },
        // 防恶意链接配置
        antiLeechConfigData: {...INITIAL_CAPTCHA },
        cacheConfigData: { ...INITIAL_CACHE },
        httpAuthConfigData: { ...INITIAL_HTTP_AUTH },
        // 网站密码访问「免密IP组」下拉的选项，弹窗每次打开时重拉
        ipGroupOptions: [],
        staticSiteConfigData: {...INITIAL_STATIC_SITE},
        transportConfigData: {...INITIAL_TRANSPORT},
        customHeadersConfigData: {...INITIAL_CUSTOM_HEADERS},
        customResponseHeadersConfigData: {...INITIAL_CUSTOM_RESPONSE_HEADERS},
        responseCompressConfigData: { ...INITIAL_RESPONSE_COMPRESS },
        cookieSecurityConfigData: { ...INITIAL_COOKIE_SECURITY },
        csrfConfigData: { ...INITIAL_CSRF, protect_methods: [...INITIAL_CSRF.protect_methods] },
        accessConfigData: { ...INITIAL_ACCESS },
        tamperConfigData: { ...INITIAL_TAMPER },
        uploadSecurityConfigData: { ...INITIAL_UPLOAD_SECURITY },
        activeTab: 1, // 当前激活的配置 Tab（受控，供防御总览开关「配置详情」跳转/外部深链，见 initTab watch）
        diagnosticScrollTimer: null,
        // Tab 布局：left=竖向（默认），top=横向；用户偏好持久化到 localStorage
        tabPlacement: localStorage.getItem('samwaf_host_tab_placement') === 'top' ? 'top' : 'left',
        isFullscreen: localStorage.getItem('samwaf_host_form_fullscreen') === '1',
        rules: {
          host: [{required: true,message: this.$t('common.placeholder')+this.$t('page.host.host'), type: 'error'},
            {
              validator: (val) => {
                //debugger
                const hostRegex = /^(?!https?:\/\/)[^\s]+$/;
                const isValid = !!val && (hostRegex.test(val));

                return isValid;
              },
              message: this.$t('page.host.host_validation'),
              type: 'error',
            },
          ],
          port: [{
            required: true,
            message: this.$t('common.placeholder')+this.$t('page.host.port'),
            type: 'error'
          }],
          remote_host: [
            {required: true, message: this.$t('common.placeholder')+this.$t('page.host.remote_host'), type: 'error' },
            {
              validator: (val) => {
                const regex = /^(http:\/\/|https:\/\/)[^\s]+$/; // 验证域名
                return regex.test(val); // 返回是否有效
              },
              message: this.$t('page.host.remote_host_validation'),
              type: 'error',
            },
          ],
          remote_ip: [{
            required: true,
            message: this.$t('common.placeholder')+this.$t('page.host.remote_ip'),
            type: 'error'
          }],
          remote_port: [{
            required: true,
            message: this.$t('common.placeholder')+this.$t('page.host.remote_port'),
            type: 'error'
          }],
        },
        //ssl
        addSSLFormVisible:false,
        editSSLFormVisible:false,
        //ssl证书夹
        sslConfigList: [],
        sslformData: {
          ...INITIAL_SSL_DATA
        },
        sslformEditData: {
          ...INITIAL_SSL_DATA
        },
        sslrules: {
          cert_content: [
            {
              required: true,
              message: this.$t('common.select_placeholder') + this.$t('page.ssl.label_cert_content'),
              type: 'error'
            }
          ],
          key_content: [
            {
              required: true,
              message: this.$t('common.select_placeholder') + this.$t('page.ssl.label_key_content'),
              type: 'error'
            }
          ]
        },
        // HTTPS重定向服务器配置
        httpsRedirectConfig: {
          enable_https_redirect: '0',    // 启用状态: 0-关闭 1-开启
          loading: false                 // 加载状态
        }

      };
    },
    computed: {
      healthTestConfigKey() {
        const { code, host, remote_host, remote_ip, remote_port, is_enable_load_balance, is_trans_back_domain } = this.formData;
        return JSON.stringify({ code, host, remote_host, remote_ip, remote_port, is_enable_load_balance,
          is_trans_back_domain, healthy: this.healthyConfigData });
      },
      isSiteHostValidForSNI() {
        return this.isValidSNIHostname(this.formData.host);
      },
      isBackendHttpOnly() {
        const raw = (this.formData.remote_host || '').trim().toLowerCase();
        return raw.startsWith('http://');
      },
      isBackendHttps() {
        const raw = (this.formData.remote_host || '').trim().toLowerCase();
        return raw.startsWith('https://');
      },
      upstreamSniSummary() {
        const mode = (this.transportConfigData.sni_mode || 'auto').trim().toLowerCase();
        if (mode === 'passthrough') return this.$t('page.host.upstream_sni.mode_passthrough');
        if (mode === 'site_host') return this.$t('page.host.upstream_sni.mode_site_host');
        if (mode === 'custom') {
          return this.transportConfigData.sni_host
            ? this.transportConfigData.sni_host
            : this.$t('page.host.upstream_sni.mode_custom');
        }
        return this.$t('page.host.upstream_sni.mode_auto_short');
      },
      // 证书夹下拉项。绑定ID在证书夹里找不到时（条目已被删除等）补一条同值选项，
      // 否则 t-select 直接把原始ID显示出来，看着像是没加载
      sslOptions() {
        const list = this.sslConfigList.map(item => ({
          value: item.id,
          label: `${item.domains} (${item.valid_to})`
        }));
        const bindId = this.formData.bind_ssl_id;
        if (bindId && !list.some(item => item.value === bindId)) {
          list.unshift({ value: bindId, label: this.$t('page.host.ssl_folder_missing') });
        }
        return list;
      },
      // 证书小节标题右侧的一句话摘要：不展开也能看出绑的是哪张证书、什么时候到期
      certSummary() {
        const hit = this.sslConfigList.find(item => item.id === this.formData.bind_ssl_id);
        if (hit) {
          return `${hit.domains} (${hit.valid_to})`;
        }
        if (this.formData.bind_ssl_id) {
          return this.$t('page.host.sect.cert_missing');
        }
        return this.$t('page.host.sect.cert_unbound');
      },
      // 绑定的证书夹条目已不存在时用告警色，别拿绿色标签把这事盖过去
      certSummaryTheme() {
        const bindId = this.formData.bind_ssl_id;
        if (bindId && !this.sslConfigList.some(item => item.id === bindId)) {
          return 'warning';
        }
        return 'success';
      },
      // 只有存在 HTTPS 端口、且主端口本身不是 80 时才需要这个勾选项：
      // 主端口就是 80 的话 http01 直接用主端口即可，不用再补一行
      showAcmePort80() {
        const main = this.portRows[0];
        return this.portRows.some(r => r.proto === 'https') && Number(main && main.port) !== 80;
      },
      // 勾选状态直接由端口表推导，用户手工删掉 80 行时勾也会自动落下，不会两处打架
      acmePort80Checked() {
        return this.portRows.some(r => Number(r.port) === 80 && r.proto === 'http');
      },
      // 开了「强制80跳转HTTPS」但端口表里没有 80：引擎会隐式占用 80 做跳转，得说明白
      autoJump80Note() {
        return String(this.formData.ssl) === '1' && String(this.formData.auto_jump_https) === '1'
          && !this.portRows.some(r => Number(r.port) === 80);
      },
      // 有端口声明为 HTTPS 但 SSL 证书开关未开：保存会被后端拒绝，这里提前提示
      portHttpsNeedSsl() {
        return this.portRows.some(r => r.proto === 'https') && this.formData.ssl !== '1';
      },
      // 80 端口被声明为 HTTPS 时，ACME 的 http01 文件验证（申请/续期）必然失败：
      // Let's Encrypt 是明文 HTTP 打 80 端口。这里只提示不拦，用 DNS 验证的用户不受影响。
      port80HttpsWarn() {
        return this.portRows.some(r => Number(r.port) === 80 && r.proto === 'https');
      },
      // 真实IP来源：随所选模式返回对应解释文案(显示在下拉框下方)
      ipSourceModeDesc() {
        const map = {
          '': 'page.host.ip_source_compat_desc',
          header: 'page.host.ip_source_header_desc',
          xff_depth: 'page.host.ip_source_xff_desc',
          cdn_preset: 'page.host.ip_source_cdn_desc',
        };
        return this.$t(map[this.formData.ip_source_mode] || 'page.host.ip_source_compat_desc');
      },
      // 所选 CDN 厂商的默认真实IP头(与后端 wafenginecore/clientip/providers.go 保持一致)
      cdnDefaultHeader() {
        const map = {
          cloudflare: 'CF-Connecting-IP',
          fastly: 'Fastly-Client-IP',
          cloudfront: 'CloudFront-Viewer-Address',
          edgeone: 'EO-Connecting-IP',
          aliyun: 'Ali-Cdn-Real-Ip',
          akamai: 'True-Client-IP',
        };
        return map[this.formData.cdn_provider] || '';
      },
      // 真实IP头名输入框：指定头模式必填，CDN预设模式选填(覆盖厂商默认头)
      showIpRealHeader() {
        return this.formData.ip_mode === 'proxy' &&
          ['header', 'cdn_preset'].indexOf(this.formData.ip_source_mode) >= 0;
      },
      // 可信代理网段输入框：三种加固模式都需要
      showIpTrustProxies() {
        return this.formData.ip_mode === 'proxy' &&
          ['header', 'xff_depth', 'cdn_preset'].indexOf(this.formData.ip_source_mode) >= 0;
      },
      // cdn_preset 且中心库没拉到该厂商回源段时，可信代理网段是唯一可用的可信来源，
      // 两个都空后端会拒绝保存(否则所有请求都只能取到 CDN 回源节点IP)，提前标红提示
      cdnTrustProxiesRequired() {
        return this.formData.ip_source_mode === 'cdn_preset' &&
          this.cdnProviderInfo && !this.cdnProviderInfo.count &&
          !(this.formData.ip_trust_proxies || '').trim();
      },
      // 可信代理网段：不同模式下作用不同，分别给对应说明
      ipTrustProxiesDesc() {
        const map = {
          header: 'page.host.ip_trust_proxies_header_desc',
          xff_depth: 'page.host.ip_trust_proxies_xff_desc',
          cdn_preset: 'page.host.ip_trust_proxies_cdn_desc',
        };
        return this.$t(map[this.formData.ip_source_mode] || 'page.host.ip_trust_proxies_tips');
      },
      // 判断是否需要显示HTTPS重定向提示
      shouldShowHttpsRedirectTip() {
        // 1. 开启了SSL
        // 2. 端口不是443
        // 3. HTTPS重定向服务器未启用
        return this.formData.ssl === '1' && 
               this.formData.port !== 443 && 
               this.httpsRedirectConfig.enable_https_redirect === '0';
      },
      // 获取HTTPS重定向服务器状态文本
      httpsRedirectStatusText() {
        return this.httpsRedirectConfig.enable_https_redirect === '1'
          ? this.$t('page.host.auto_jump_https.https_redirect_server_on')
          : this.$t('page.host.auto_jump_https.https_redirect_server_off');
      },
      // 引擎自带防护表格列
      defenseColumns() {
        return [
          { colKey: 'detection', title: this.$t('page.host.defense_col_item'), width: 220 },
          { colKey: 'status', title: this.$t('page.host.defense_col_status'), width: 220 },
          { colKey: 'op', title: this.$t('page.host.defense_col_op'), width: 120, align: 'left' },
        ];
      },
      // 引擎自带防护行（src 决定开关绑定到 defense_json 还是各子配置的 is_enable）
      defenseRows() {
        return [
          { key: 'bot', src: 'defense', label: this.$t('page.host.bot_detection'), tips: this.$t('page.host.bot_detection_tips') },
          { key: 'sqli', src: 'defense', label: this.$t('page.host.sql_injection_detection'), tips: this.$t('page.host.sql_injection_detection_tips') },
          { key: 'xss', src: 'defense', label: this.$t('page.host.xss_detection'), tips: this.$t('page.host.xss_detection_tips') },
          { key: 'scan', src: 'defense', label: this.$t('page.host.scan_detection'), tips: this.$t('page.host.scan_detection_tips') },
          { key: 'rce', src: 'defense', label: this.$t('page.host.rce_detection'), tips: this.$t('page.host.rce_detection_tips') },
          { key: 'sensitive', src: 'defense', label: this.$t('page.host.sensitive_detection'), tips: this.$t('page.host.sensitive_detection_tips') },
          { key: 'traversal', src: 'defense', label: this.$t('page.host.dir_traversal_detection'), tips: this.$t('page.host.dir_traversal_detection_tips') },
          { key: 'owaspset', src: 'defense', label: this.$t('page.host.owaspset_detection'), tips: this.$t('page.host.owaspset_detection_tips'), action: { type: 'route', name: 'OwaspManage', text: this.$t('page.host.owasp_manage_link') } },
          { key: 'ai', src: 'defense', label: this.$t('page.host.ai_detection'), tips: this.$t('page.host.ai_detection_tips'), action: { type: 'route', name: 'AIModelManage', text: this.$t('page.host.ai_manage_link') } },
          { key: 'cookie', src: 'cookie', label: this.$t('page.host.tab_cookie_security'), tips: this.$t('page.host.cookie_security.intro'), action: { type: 'tab', tab: 16 } },
          { key: 'csrf', src: 'csrf', label: this.$t('page.host.tab_csrf'), tips: this.$t('page.host.csrf.intro'), action: { type: 'tab', tab: 17 } },
          { key: 'tamper', src: 'tamper', label: this.$t('page.host.tab_tamper'), tips: this.$t('page.host.tamper.intro'), action: { type: 'tab', tab: 18 } },
          { key: 'upload', src: 'upload', label: this.$t('page.host.tab_upload_security'), tips: this.$t('page.host.upload_security.intro'), action: { type: 'tab', tab: 19 } },
          { key: 'special_rules', src: 'special', label: '内置专项防护', tips: '覆盖 Fastjson、JNDI/Log4Shell、PHP 上传进度、IIS 路径归一化及响应报错泄露，支持全局默认与单站点三态覆写', action: { type: 'special_dialog', text: this.$t('page.host.owasp_manage_link') } },
        ];
      },
      specialRuleSummary() {
        let block = 0;
        let observe = 0;
        let off = 0;
        let override = 0;
        (this.specialRuleList || []).forEach((r: any) => {
          if (r.effective_action === 'block') block++;
          else if (r.effective_action === 'observe') observe++;
          else off++;
          if (r.site_action && r.site_action !== 'inherit') override++;
        });
        return { block, observe, off, override };
      },
      // 悬浮预览优先展示「站点覆写 > 拦截 > 观察 > 关闭」，最多 8 条防规则增多撑爆气泡
      specialRulePreviewList() {
        const rank = (r: any) => {
          const ov = r.site_action && r.site_action !== 'inherit' ? 0 : 10;
          const act = r.effective_action === 'block' ? 1 : (r.effective_action === 'observe' ? 2 : 3);
          return ov + act;
        };
        return [...(this.specialRuleList || [])].sort((a, b) => rank(a) - rank(b)).slice(0, 8);
      }
    },
    watch: {
      healthTestConfigKey() {
        if (this.healthTestSnapshot && this.healthTestSnapshot !== this.healthTestConfigKey) {
          this.cancelHealthTest();
          this.healthTestStale = true;
        }
      },
      // 外部深链(如访问日志"IP提取有问题?"跳过来)指定要定位的 Tab。
      // 组件实例在弹窗打开前就已创建，data() 里取一次是取不到的，必须 watch。
      initTab: {
        immediate: true,
        handler(val) {
          if (val > 0) this.activeTab = val;
        },
      },
      initSection() { this.scrollToDiagnosticSection(); },
      // 每次打开弹窗都重新拉一次证书夹：组件只 created 一次，
      // 期间在证书申请/证书夹页面新增的证书，不刷新的话这里永远看不到
      dialogVisible(val) {
        this.resetHealthTest();
        if (val) {
          this.getSslFolderList();
          this.getIpGroupOptions();
          this.$nextTick(() => this.loadSpecialRuleSummary());
          this.scrollToDiagnosticSection();
        }
      },
      'formData.code'() {
        if (this.dialogVisible) {
          this.loadSpecialRuleSummary();
        }
      },
      // 切换 Tab 后把内容区和弹窗滚动位置复位到顶部，避免左侧导航过长时右侧内容"看起来是空的"
      activeTab() {
        this.$nextTick(() => {
          const content = this.$el.querySelector('.t-tabs__content');
          if (content) content.scrollTop = 0;
          const dialogBody = this.$el.closest && this.$el.closest('.t-dialog__body');
          if (dialogBody) dialogBody.scrollTop = 0;
        });
      },
      value: {
        handler(newVal) {
          this.resetHealthTest();
          this.formData = {
            ...JSON.parse(JSON.stringify(newVal)),
            // 确保ssl_config_mode字段存在
            ssl_config_mode: newVal.ssl_config_mode || 'existing'
          };
          // 将数字类型转换为字符串类型，确保不为空时才转换
          this.formData.ssl = this.formData.ssl != null ? this.formData.ssl.toString() : "0"
          this.formData.start_status = this.formData.start_status != null ? this.formData.start_status.toString() : "0"
          this.formData.unrestricted_port = this.formData.unrestricted_port != null ? this.formData.unrestricted_port.toString() : "0"
          this.formData.is_enable_load_balance = this.formData.is_enable_load_balance != null ? this.formData.is_enable_load_balance.toString() : "0"
          this.formData.load_balance_stage = this.formData.load_balance_stage != null ? this.formData.load_balance_stage.toString() : "1"
          this.formData.auto_jump_https = this.formData.auto_jump_https != null ? this.formData.auto_jump_https.toString() : "0"
          this.formData.disable_http2 = this.formData.disable_http2 != null ? this.formData.disable_http2.toString() : "0"
          this.formData.is_trans_back_domain = this.formData.is_trans_back_domain != null ? this.formData.is_trans_back_domain.toString() : "0"
          this.formData.is_enable_http_auth_base = this.formData.is_enable_http_auth_base != null ? this.formData.is_enable_http_auth_base.toString() : "0"
          this.formData.http_auth_base_type = this.formData.http_auth_base_type != null ? this.formData.http_auth_base_type : "authorization"
          this.formData.response_time_out = this.formData.response_time_out != null ? this.formData.response_time_out.toString() : "60"
          this.formData.is_enable_response_buffering = this.formData.is_enable_response_buffering != null ? this.formData.is_enable_response_buffering.toString() : "1"
          this.formData.insecure_skip_verify = this.formData.insecure_skip_verify != null ? this.formData.insecure_skip_verify.toString() : "0"
          this.formData.log_only_mode = this.formData.log_only_mode != null ? this.formData.log_only_mode.toString() : "0"
          // 保证存在且为合法值，并用 $set 确保 Vue2 对新增字段的响应式
          const ipMode = this.formData.ip_mode === 'proxy' ? 'proxy' : 'nic'
          this.$set(this.formData, 'ip_mode', ipMode)

          // 端口监听行初始化（issue #955）
          this.initPortRows(newVal)

          // 解析防御配置
          if (this.formData.defense_json) {

            try {
              const defenseData = JSON.parse(this.formData.defense_json);

              console.log(this.formData.defense_json)

              let that = this;
              that.hostDefenseData.bot = getOrDefault(defenseData, "bot", "1");
              that.hostDefenseData.sqli = getOrDefault(defenseData, "sqli", "1");
              that.hostDefenseData.xss = getOrDefault(defenseData, "xss", "1");
              that.hostDefenseData.scan = getOrDefault(defenseData, "scan", "1");
              that.hostDefenseData.rce = getOrDefault(defenseData, "rce", "1");
              that.hostDefenseData.sensitive = getOrDefault(defenseData, "sensitive", "1");
              that.hostDefenseData.traversal = getOrDefault(defenseData, "traversal", "1");
              that.hostDefenseData.owaspset = getOrDefault(defenseData, "owaspset", "0");
              that.hostDefenseData.ai = getOrDefault(defenseData, "ai", "0");
            } catch (e) {
              console.error("Failed to parse defense_json", e);
            }
          }

          // 解析健康检测配置
          if (this.formData.healthy_json) {
            try {
              let that = this;
              if (that.formData.healthy_json != "") {
                that.healthyConfigData = JSON.parse(that.formData.healthy_json);
                that.healthyConfigData.is_enable_healthy = getOrDefault(that.healthyConfigData, "is_enable_healthy", "1");
                that.healthyConfigData.fail_count = getOrDefault(that.healthyConfigData, "fail_count", "3");
                that.healthyConfigData.success_count = getOrDefault(that.healthyConfigData, "success_count", "3");
                that.healthyConfigData.response_time = getOrDefault(that.healthyConfigData, "response_time", "5");
                that.healthyConfigData.check_method = getOrDefault(that.healthyConfigData, "check_method", "GET");
                that.healthyConfigData.check_path = getOrDefault(that.healthyConfigData, "check_path", "/");
                that.healthyConfigData.expected_codes = getOrDefault(that.healthyConfigData, "expected_codes", "200,");
              } else {
                that.healthyConfigData = { ...INITIAL_HEALTHY };
              }
            } catch (e) {
              console.error("Failed to parse healthy_json", e);
              this.healthyConfigData = { ...INITIAL_HEALTHY };
            }
          } else {
            // 如果没有健康检测配置，使用默认值
            this.healthyConfigData = { ...INITIAL_HEALTHY };
          }

          // 解析验证码配置
          if (this.formData.captcha_json) {
            try {
              let that = this;
              if (that.formData.captcha_json != "") {
                that.captchaConfigData = JSON.parse(that.formData.captcha_json);
                that.captchaConfigData.is_enable_captcha = getOrDefault(that.captchaConfigData, "is_enable_captcha", "0");
                that.captchaConfigData.path_prefix = getOrDefault(that.captchaConfigData, "path_prefix", "");
                that.captchaConfigData.expire_time = getOrDefault(that.captchaConfigData, "expire_time", 24);
                that.captchaConfigData.ip_mode = getOrDefault(that.captchaConfigData, "ip_mode", "nic");
                // 兜底值必须是引擎认得的取值。写 "default" 会存进 captcha_json，
                // 而引擎按验证方式分发挑战页时只认 traditional / capJs，取到别的值就发不出挑战。
                that.captchaConfigData.engine_type = getOrDefault(that.captchaConfigData, "engine_type", "traditional");
                if ( that.captchaConfigData.cap_js_config == null){
                  that.captchaConfigData.cap_js_config = {
                    challengeCount: 50,
                    challengeSize: 32,
                    challengeDifficulty: 4,
                    expiresMs: 600000,
                    infoTitle: {
                      zh: "验证码验证",
                      en: "Captcha Verification",
                      ru: "Проверка безопасности"
                    },
                    infoText: {
                      zh: "请完成以下验证以继续访问",
                      en: "Please complete the following verification to continue",
                      ru: "Пожалуйста, пройдите проверку, чтобы продолжить"
                    }
                  } 
                }else{
                  that.captchaConfigData.cap_js_config.challengeCount = getOrDefault(that.captchaConfigData.cap_js_config, "challengeCount", 50);
                  that.captchaConfigData.cap_js_config.challengeSize = getOrDefault(that.captchaConfigData.cap_js_config, "challengeSize", 32);
                  that.captchaConfigData.cap_js_config.challengeDifficulty = getOrDefault(that.captchaConfigData.cap_js_config, "challengeDifficulty", 4);
                  that.captchaConfigData.cap_js_config.expiresMs = getOrDefault(that.captchaConfigData.cap_js_config, "expiresMs", 600000);
                  
                  // 确保 infoTitle 和 infoText 有默认值
                  if (!that.captchaConfigData.cap_js_config.infoTitle) {
                    that.captchaConfigData.cap_js_config.infoTitle = {
                      zh: "验证码验证",
                      en: "Captcha Verification",
                      ru: "Проверка безопасности"
                    };
                  } else if (that.captchaConfigData.cap_js_config.infoTitle.ru === undefined || that.captchaConfigData.cap_js_config.infoTitle.ru === null) {
                    that.captchaConfigData.cap_js_config.infoTitle.ru = '';
                  }
                  if (!that.captchaConfigData.cap_js_config.infoText) {
                    that.captchaConfigData.cap_js_config.infoText = {
                      zh: "请完成以下验证以继续访问",
                      en: "Please complete the following verification to continue",
                      ru: "Пожалуйста, пройдите проверку, чтобы продолжить"
                    };
                  } else if (that.captchaConfigData.cap_js_config.infoText.ru === undefined || that.captchaConfigData.cap_js_config.infoText.ru === null) {
                    that.captchaConfigData.cap_js_config.infoText.ru = '';
                  }
                }
              } else {
                that.captchaConfigData = { ...INITIAL_ANTILEECH };
              }
            } catch (e) {
              console.error("Failed to parse captcha_json", e);
              this.captchaConfigData = { ...INITIAL_ANTILEECH };
            }
          } else {
            // 如果验证码配置，使用默认值
            this.captchaConfigData = { ...INITIAL_ANTILEECH };
          }

          // 解析transport配置
          if (this.formData.transport_json) {
            try {
              let that = this;
              if (that.formData.transport_json != "") {
                that.transportConfigData = JSON.parse(that.formData.transport_json);
                // 设置默认值为0
                that.transportConfigData.max_idle_conns = getOrDefault(that.transportConfigData, "max_idle_conns", INITIAL_TRANSPORT.max_idle_conns);
                that.transportConfigData.max_idle_conns_per_host = getOrDefault(that.transportConfigData, "max_idle_conns_per_host", INITIAL_TRANSPORT.max_idle_conns_per_host);
                that.transportConfigData.max_conns_per_host = getOrDefault(that.transportConfigData, "max_conns_per_host", INITIAL_TRANSPORT.max_conns_per_host);
                that.transportConfigData.idle_conn_timeout = getOrDefault(that.transportConfigData, "idle_conn_timeout", INITIAL_TRANSPORT.idle_conn_timeout);
                that.transportConfigData.tls_handshake_timeout = getOrDefault(that.transportConfigData, "tls_handshake_timeout", INITIAL_TRANSPORT.tls_handshake_timeout);
                that.transportConfigData.expect_continue_timeout = getOrDefault(that.transportConfigData, "expect_continue_timeout", INITIAL_TRANSPORT.expect_continue_timeout);
                that.transportConfigData.sni_mode = that.transportConfigData.sni_mode || INITIAL_TRANSPORT.sni_mode;
                that.transportConfigData.sni_host = that.transportConfigData.sni_host || INITIAL_TRANSPORT.sni_host;
                that.transportConfigData.enable_grpc = String(that.transportConfigData.enable_grpc !== undefined && that.transportConfigData.enable_grpc !== null ? that.transportConfigData.enable_grpc : INITIAL_TRANSPORT.enable_grpc);
                that.transportConfigData.grpc_backend_mode = that.transportConfigData.grpc_backend_mode || INITIAL_TRANSPORT.grpc_backend_mode;
              } else {
                that.transportConfigData = { ...INITIAL_TRANSPORT };
              }
            } catch (e) {
              console.error("Failed to parse transport_json", e);
              this.transportConfigData = { ...INITIAL_TRANSPORT };
            }
          } else {
            // 如果transport配置为空，使用默认值
            this.transportConfigData = { ...INITIAL_TRANSPORT };
          }

          // 解析自定义头信息配置
          if (this.formData.custom_headers_json) {
            try {
              let that = this;
              if (that.formData.custom_headers_json != "") {
                const parsedConfig = JSON.parse(that.formData.custom_headers_json);
                that.customHeadersConfigData = {
                  // 转换为字符串类型，因为 radio-group 使用字符串值
                  is_enable_custom_headers: String(parsedConfig.is_enable_custom_headers !== undefined ? parsedConfig.is_enable_custom_headers : 0),
                  // 直接获取数组，不使用 getOrDefault（它会调用 toString）
                  headers: Array.isArray(parsedConfig.headers) ? parsedConfig.headers : []
                };
                console.log("解析自定义头信息配置:", that.customHeadersConfigData);
                console.log("headers 数组:", that.customHeadersConfigData.headers);
              } else {
                that.customHeadersConfigData = { ...INITIAL_CUSTOM_HEADERS };
              }
            } catch (e) {
              console.error("Failed to parse custom_headers_json", e);
              this.customHeadersConfigData = { ...INITIAL_CUSTOM_HEADERS };
            }
          } else {
            // 如果没有自定义头信息配置，使用默认值
            this.customHeadersConfigData = { ...INITIAL_CUSTOM_HEADERS };
          }

          // 解析自定义响应头信息配置（兼容旧版扁平 headers 和新版 rules 格式）
          if (this.formData.custom_response_headers_json && this.formData.custom_response_headers_json !== "") {
            try {
              const parsedConfig = JSON.parse(this.formData.custom_response_headers_json);
              const isEnable = String(parsedConfig.is_enable_custom_headers !== undefined ? parsedConfig.is_enable_custom_headers : 0);
              // 旧版兼容：若只有 headers 没有 rules（或 rules 为空），转换为 global 规则
              const hasRules = Array.isArray(parsedConfig.rules) && parsedConfig.rules.length > 0;
              const hasHeaders = Array.isArray(parsedConfig.headers) && parsedConfig.headers.length > 0;
              if (hasRules) {
                this.customResponseHeadersConfigData = {
                  is_enable_custom_headers: isEnable,
                  rules: parsedConfig.rules
                };
              } else if (hasHeaders) {
                // 旧格式：有 headers 数组，包装成一条 global 规则
                this.customResponseHeadersConfigData = {
                  is_enable_custom_headers: isEnable,
                  rules: [{
                    rule_name: this.$t('fe.ui.custom_headers.default_rule_name'),
                    match_type: 'global',
                    match_value: '',
                    merge_mode: 'merge',
                    headers: parsedConfig.headers
                  }]
                };
              } else {
                // 无规则无 headers：保留开关状态，rules 为空
                this.customResponseHeadersConfigData = { is_enable_custom_headers: isEnable, rules: [] };
              }
            } catch (e) {
              console.error("Failed to parse custom_response_headers_json", e);
              this.customResponseHeadersConfigData = { ...INITIAL_CUSTOM_RESPONSE_HEADERS };
            }
          } else {
            this.customResponseHeadersConfigData = { ...INITIAL_CUSTOM_RESPONSE_HEADERS };
          }

          // 解析防盗链配置
          if (this.formData.anti_leech_json) {
            try {
              let that = this;
              if (that.formData.anti_leech_json != "") {
                that.antiLeechConfigData = JSON.parse(that.formData.anti_leech_json);
                that.antiLeechConfigData.is_enable_anti_leech = (that.antiLeechConfigData.is_enable_anti_leech || 0).toString();
              } else {
                that.antiLeechConfigData = { ...INITIAL_ANTILEECH };
              }
            } catch (e) {
              this.antiLeechConfigData = { ...INITIAL_ANTILEECH };
            }
          } else {
            this.antiLeechConfigData = { ...INITIAL_ANTILEECH };
          }

          // 解析网站密码访问的时效配置。
          // 空串是存量站点的常态，此时必须落到 INITIAL_HTTP_AUTH（等价现状），不能是空对象——
          // 空对象会让输入框显示空白，用户一保存就把 0 提交上去，等于所有人一登录就掉线。
          if (this.formData.http_auth_json) {
            try {
              let that = this;
              if (that.formData.http_auth_json != "") {
                let parsed = JSON.parse(that.formData.http_auth_json);
                that.httpAuthConfigData = {
                  session_ttl: (parsed.session_ttl || INITIAL_HTTP_AUTH.session_ttl).toString(),
                  idle_timeout: (parsed.idle_timeout || 0).toString(),
                  // bind_ip 是显式三态：给了 0 就是用户主动关掉，不能当缺省再拉回 1；
                  // 但整份 JSON 没这个键时（老配置）必须保持 1
                  bind_ip: (parsed.bind_ip === undefined || parsed.bind_ip === null
                    ? 1 : parsed.bind_ip).toString(),
                  // 保护范围同理：老配置没有这些键 → 整站(等价现状)；非法值也回落整站，与后端 Decode 口径一致
                  path_scope: (parsed.path_scope === 'include' || parsed.path_scope === 'exclude')
                    ? parsed.path_scope : 'all',
                  paths: (typeof parsed.paths === 'string' ? parsed.paths : ''),
                  bypass_ip_group: (typeof parsed.bypass_ip_group === 'string' ? parsed.bypass_ip_group : '')
                };
              } else {
                that.httpAuthConfigData = { ...INITIAL_HTTP_AUTH };
              }
            } catch (e) {
              this.httpAuthConfigData = { ...INITIAL_HTTP_AUTH };
            }
          } else {
            this.httpAuthConfigData = { ...INITIAL_HTTP_AUTH };
          }

          // 解析缓存配置
          if (this.formData.cache_json) {
            try {
              let that = this;
              if (that.formData.cache_json != "") {
                that.cacheConfigData = JSON.parse(that.formData.cache_json);
                that.cacheConfigData.is_enable_cache = (that.cacheConfigData.is_enable_cache || 0).toString();
                that.cacheConfigData.max_file_size_mb = (that.cacheConfigData.max_file_size_mb || 0).toString();
                that.cacheConfigData.max_memory_size_mb = (that.cacheConfigData.max_memory_size_mb || 0).toString();
              } else {
                that.cacheConfigData = { ...INITIAL_CACHE };
              }
            } catch (e) {
              this.cacheConfigData = { ...INITIAL_CACHE };
            }
          } else {
            this.cacheConfigData = { ...INITIAL_CACHE };
          }

          // 解析响应压缩配置
          if (this.formData.response_compress_json) {
            try {
              let that = this;
              if (that.formData.response_compress_json !== '') {
                const rc = JSON.parse(that.formData.response_compress_json);
                that.responseCompressConfigData = {
                  is_enable: String(rc.is_enable !== undefined ? rc.is_enable : 0),
                  prefer: rc.prefer || INITIAL_RESPONSE_COMPRESS.prefer,
                  min_length: String(rc.min_length !== undefined && rc.min_length !== '' ? rc.min_length : INITIAL_RESPONSE_COMPRESS.min_length),
                  include_types: rc.include_types != null ? rc.include_types : '',
                  include_extensions: rc.include_extensions != null ? rc.include_extensions : '',
                  exclude_extensions: rc.exclude_extensions != null ? rc.exclude_extensions : '',
                  exclude_paths: rc.exclude_paths != null ? rc.exclude_paths : '',
                  compress_when_static_assist: String(rc.compress_when_static_assist !== undefined ? rc.compress_when_static_assist : 0),
                };
              } else {
                that.responseCompressConfigData = { ...INITIAL_RESPONSE_COMPRESS };
              }
            } catch (e) {
              console.error('Failed to parse response_compress_json', e);
              this.responseCompressConfigData = { ...INITIAL_RESPONSE_COMPRESS };
            }
          } else {
            this.responseCompressConfigData = { ...INITIAL_RESPONSE_COMPRESS };
          }

          // 解析 Cookie 安全保护配置
          if (this.formData.cookie_security_json && this.formData.cookie_security_json !== '') {
            try {
              const cs = JSON.parse(this.formData.cookie_security_json);
              this.cookieSecurityConfigData = {
                is_enable: String(cs.is_enable !== undefined ? cs.is_enable : 0),
                http_only: String(cs.http_only !== undefined ? cs.http_only : 1),
                secure: String(cs.secure !== undefined ? cs.secure : 2),
                same_site: cs.same_site != null ? cs.same_site : 'Lax',
                exclude_cookies: cs.exclude_cookies != null ? cs.exclude_cookies : '',
              };
            } catch (e) {
              console.error('Failed to parse cookie_security_json', e);
              this.cookieSecurityConfigData = { ...INITIAL_COOKIE_SECURITY };
            }
          } else {
            this.cookieSecurityConfigData = { ...INITIAL_COOKIE_SECURITY };
          }

          // 解析 CSRF 防护配置
          if (this.formData.csrf_json && this.formData.csrf_json !== '') {
            try {
              const cf = JSON.parse(this.formData.csrf_json);
              this.csrfConfigData = {
                is_enable: String(cf.is_enable !== undefined ? cf.is_enable : 0),
                protect_methods: (cf.protect_methods != null && cf.protect_methods !== '')
                  ? String(cf.protect_methods).split(',').map(s => s.trim()).filter(s => s)
                  : ['POST', 'PUT', 'DELETE', 'PATCH'],
                allowed_origins: cf.allowed_origins != null ? cf.allowed_origins : '',
                allow_empty_ref: String(cf.allow_empty_ref !== undefined ? cf.allow_empty_ref : 1),
                exclude_paths: cf.exclude_paths != null ? cf.exclude_paths : '',
              };
            } catch (e) {
              console.error('Failed to parse csrf_json', e);
              this.csrfConfigData = { ...INITIAL_CSRF, protect_methods: [...INITIAL_CSRF.protect_methods] };
            }
          } else {
            this.csrfConfigData = { ...INITIAL_CSRF, protect_methods: [...INITIAL_CSRF.protect_methods] };
          }

          // 解析统一访问认证(Access 模式)配置
          // 空值必须落在 mode="0"(继承全局)：存量站点的 access_json 是空的，
          // 若误落成强制开启，用户升级后整站会立刻要求登录。
          if (this.formData.access_json && this.formData.access_json !== '') {
            try {
              const ac = JSON.parse(this.formData.access_json);
              this.accessConfigData = {
                mode: String(ac.mode !== undefined ? ac.mode : 0),
                exclude_paths: ac.exclude_paths != null ? ac.exclude_paths : '',
                require_otp: String(ac.require_otp !== undefined ? ac.require_otp : 0),
                unauth_action: ac.unauth_action != null ? ac.unauth_action : '',
                allow_ip_group_code: ac.allow_ip_group_code != null ? ac.allow_ip_group_code : '',
                cors_allow_origins: ac.cors_allow_origins != null ? ac.cors_allow_origins : '',
                cors_allow_methods: ac.cors_allow_methods != null ? ac.cors_allow_methods : '',
                cors_allow_headers: ac.cors_allow_headers != null ? ac.cors_allow_headers : '',
                cors_max_age: ac.cors_max_age != null ? ac.cors_max_age : 0,
              };
            } catch (e) {
              console.error('Failed to parse access_json', e);
              this.accessConfigData = { ...INITIAL_ACCESS };
            }
          } else {
            this.accessConfigData = { ...INITIAL_ACCESS };
          }

          // 解析网页防篡改配置
          if (this.formData.tamper_json && this.formData.tamper_json !== '') {
            try {
              const tp = JSON.parse(this.formData.tamper_json);
              this.tamperConfigData = {
                is_enable: String(tp.is_enable !== undefined ? tp.is_enable : 0),
                action: tp.action || 'replace',
                max_size_kb: tp.max_size_kb !== undefined ? tp.max_size_kb : 1024,
              };
            } catch (e) {
              console.error('Failed to parse tamper_json', e);
              this.tamperConfigData = { ...INITIAL_TAMPER };
            }
          } else {
            this.tamperConfigData = { ...INITIAL_TAMPER };
          }

          // 解析文件上传内容检测配置
          if (this.formData.upload_security_json && this.formData.upload_security_json !== '') {
            try {
              const up = JSON.parse(this.formData.upload_security_json);
              this.uploadSecurityConfigData = {
                is_enable: String(up.is_enable !== undefined ? up.is_enable : 0),
                check_ext: String(up.check_ext !== undefined ? up.check_ext : 0),
                ext_blacklist: up.ext_blacklist || '',
                check_content: String(up.check_content !== undefined ? up.check_content : 0),
                check_magic: String(up.check_magic !== undefined ? up.check_magic : 0),
                check_size: String(up.check_size !== undefined ? up.check_size : 0),
                max_size_kb: up.max_size_kb !== undefined ? up.max_size_kb : 10240,
                over_limit_action: up.over_limit_action || 'block',
                include_paths: up.include_paths || '',
                exclude_paths: up.exclude_paths || '',
              };
            } catch (e) {
              console.error('Failed to parse upload_security_json', e);
              this.uploadSecurityConfigData = { ...INITIAL_UPLOAD_SECURITY };
            }
          } else {
            this.uploadSecurityConfigData = { ...INITIAL_UPLOAD_SECURITY };
          }

          // 解析静态网站配置
          if (this.formData.static_site_json) {
            try {
              let that = this;
              if (that.formData.static_site_json != "") {
                that.staticSiteConfigData = JSON.parse(that.formData.static_site_json);
                that.staticSiteConfigData.is_enable_static_site = (that.staticSiteConfigData.is_enable_static_site || 0).toString();
                that.staticSiteConfigData.sensitive_paths = that.staticSiteConfigData.sensitive_paths || "";
                that.staticSiteConfigData.sensitive_extensions = that.staticSiteConfigData.sensitive_extensions || "";
                that.staticSiteConfigData.allowed_extensions = that.staticSiteConfigData.allowed_extensions || "";
                that.staticSiteConfigData.sensitive_patterns = that.staticSiteConfigData.sensitive_patterns || "";
                that.staticSiteConfigData.security_headers = (that.staticSiteConfigData.security_headers && that.staticSiteConfigData.security_headers.length > 0)
                  ? that.staticSiteConfigData.security_headers
                  : JSON.parse(JSON.stringify(DEFAULT_STATIC_SECURITY_HEADERS));
              } else {
                that.staticSiteConfigData = { ...INITIAL_STATIC_SITE };
              }
            } catch (e) {
              this.staticSiteConfigData = { ...INITIAL_STATIC_SITE };
            }
          } else {
            this.staticSiteConfigData = { ...INITIAL_STATIC_SITE };
          }

            
        
        },
        immediate: true,
        deep: true
      },
      'formData.host': function(val) {
          console.log("formData.host",val)
          const hostRegex = /^(?!https?:\/\/)[^\s]+$/;
          const isValid = !!val && (hostRegex.test(val));
          if ( isValid && !this.isEdit) {
            // 获取当前协议，如果已有remote_host则保留其协议，否则默认为http
            const currentProtocol = this.formData.remote_host && this.formData.remote_host.startsWith('https://') ? 'https://' : 'http://';

            if (val.includes(":") && !val.startsWith("[")) {
              this.formData.remote_host = `${currentProtocol}[${val}]`;
            } else {
              this.formData.remote_host = `${currentProtocol}${val}`;
            }
          }
        },
        // 监听SSL状态变化，自动设置端口和重置SSL配置模式
      'formData.ssl': {
        handler(newVal, oldVal) {
          // 只在非编辑模式下且SSL状态确实发生变化时才自动设置端口
          // 新增模式下切换 SSL 时按老 UX 联动端口行：开SSL默认 443:https + 80:http，关SSL退回 80:http
          if (!this.isEdit && oldVal !== undefined && newVal !== oldVal) {
            this.formData.ssl_config_mode = 'existing';
            const main = this.portRows[0];
            if (newVal === "1") {
              if (main && (!main.port || main.port === 80)) {
                main.port = 443;
              }
              // 主端口协议随 SSL 开关联动（复刻老版本"开 SSL 即整站 https"，非 80/443 主端口也生效）
              if (main) {
                main.proto = 'https';
              }
              // 默认补一行 80:HTTP 供证书文件验证(http01)用；用户取消过勾选就不再自动补
              this.syncAcmePort80();
            } else if (newVal === "0") {
              if (main && main.port === 443) {
                main.port = 80;
              }
              if (main) {
                main.proto = 'http';
              }
              const idx80 = this.portRows.findIndex((r, i) => i > 0 && Number(r.port) === 80 && r.proto === 'http');
              if (idx80 > 0) {
                this.portRows.splice(idx80, 1);
              }
            }
            this.onPortRowsChanged();
          }
        }
      },
      // 监听HTTP认证开关状态，自动生成路径
      'formData.is_enable_http_auth_base': function(newVal, oldVal) {
        // 从关闭切换到开启时，如果路径为空则自动生成
        if (newVal === '1' && oldVal === '0' && !this.formData.http_auth_path_prefix) {
          this.generateHttpAuthPath();
        }
      },
    },
    created() {
      this.getSslFolderList();
      this.loadGlobalProxyHeader();
      this.getHttpsRedirectConfig();
      // 编辑已有站点且为 cdn_preset 时，加载所选厂商中心库状态
      if (this.formData.ip_source_mode === 'cdn_preset' && this.formData.cdn_provider) {
        this.loadCdnProviderInfo(this.formData.cdn_provider);
      }
    },
    beforeDestroy() {
      this.cancelHealthTest();
      clearTimeout(this.diagnosticScrollTimer);
    },
    methods: {
      onTransportConfigUpdate(val) {
        this.transportConfigData = {
          ...this.transportConfigData,
          ...val,
          sni_mode: this.transportConfigData.sni_mode || INITIAL_TRANSPORT.sni_mode,
          sni_host: this.transportConfigData.sni_host || '',
        };
      },
      isValidSNIHostname(raw) {
        const s = (raw || '').trim().replace(/\.$/, '').toLowerCase();
        if (!s || s.length > 253) return false;
        if (/[:/\\*? \t\r\n[\]]/.test(s)) return false;
        if (/^\d{1,3}(\.\d{1,3}){3}$/.test(s)) return false;
        return /^[a-z0-9]([a-z0-9-]{0,61}[a-z0-9])?(\.[a-z0-9]([a-z0-9-]{0,61}[a-z0-9])?)*$/.test(s);
      },
      jumpToBackendTlsSection(anchor) {
        this.activeTab = 4;
        this.$nextTick(() => {
          setTimeout(() => {
            if (!this.$el) return;
            const selector = anchor ? `[data-tls-anchor="${anchor}"]` : '[data-diagnostic-section="tls"]';
            const target = this.$el.querySelector(selector) || this.$el.querySelector('[data-diagnostic-section="tls"]');
            if (target) target.scrollIntoView({ block: 'center', behavior: 'smooth' });
          }, 80);
        });
      },
      scrollToDiagnosticSection() {
        clearTimeout(this.diagnosticScrollTimer);
        if (!this.dialogVisible || !['listen', 'backend', 'tls'].includes(this.initSection)) return;
        this.$nextTick(() => {
          this.diagnosticScrollTimer = setTimeout(() => {
            if (!this.dialogVisible) return;
            const target = this.$el.querySelector(`[data-diagnostic-section="${this.initSection}"]`);
            if (target) target.scrollIntoView({ block: 'center', behavior: 'auto' });
          }, 250);
        });
      },
      cancelHealthTest() {
        this.healthTestGeneration += 1;
        if (this.healthTestController) this.healthTestController.abort();
        this.healthTestController = null;
        this.healthTestLoading = false;
      },
      resetHealthTest() {
        this.cancelHealthTest();
        this.healthTestResults = [];
        this.healthTestTotal = 0;
        this.healthTestStale = false;
        this.healthTestError = '';
        this.healthTestExpectedCodes = '';
        this.healthTestSnapshot = '';
      },
      async testHealth(config) {
        if (this.healthTestLoading || !this.dialogVisible) return;
        this.resetHealthTest();
        const initialGeneration = this.healthTestGeneration;
        this.healthyConfigData = JSON.parse(JSON.stringify(config));
        await this.$nextTick();
        if (initialGeneration !== this.healthTestGeneration || this.healthTestLoading || !this.dialogVisible) return;
        const healthy = {
          is_enable_healthy: parseInt(config.is_enable_healthy, 10),
          fail_count: parseInt(config.fail_count, 10),
          success_count: parseInt(config.success_count, 10),
          response_time: parseInt(config.response_time, 10),
          check_method: config.check_method,
          check_path: config.check_path,
          expected_codes: config.expected_codes
        };
        const integerInRange = (value, min, max) => /^\d+$/.test(String(value))
          && Number.isInteger(Number(value)) && Number(value) >= min && Number(value) <= max;
        if (!integerInRange(config.is_enable_healthy, 0, 1)
          || !integerInRange(config.fail_count, 1, 10) || !integerInRange(config.success_count, 1, 10)
          || !integerInRange(config.response_time, 1, 120) || !['GET', 'HEAD'].includes(healthy.check_method)) {
          this.healthTestError = String(this.$t('page.host.health_check.test_invalid_config'));
          return;
        }
        const origin = this.formData;
        const loadBalance = String(origin.is_enable_load_balance) === '1';
        if (loadBalance && !origin.code) {
          this.healthTestError = String(this.$t('page.host.health_check.test_save_loadbalance'));
          return;
        }
        if (!origin.host || !/^https?:\/\/[^\s]+$/.test(origin.remote_host || '')
          || (!loadBalance && !integerInRange(origin.remote_port, 1, 65535))) {
          this.healthTestError = String(this.$t('page.host.health_check.test_invalid_origin'));
          return;
        }
        const payload = {
          code: origin.code || '', host: origin.host, remote_host: origin.remote_host,
          remote_ip: origin.remote_ip || '', remote_port: parseInt(origin.remote_port, 10) || 0,
          is_enable_load_balance: parseInt(origin.is_enable_load_balance, 10),
          is_trans_back_domain: parseInt(origin.is_trans_back_domain, 10),
          healthy_json: JSON.stringify(healthy), limit: 5
        };
        this.resetHealthTest();
        const generation = this.healthTestGeneration;
        const snapshot = this.healthTestConfigKey;
        this.healthTestSnapshot = snapshot;
        this.healthTestExpectedCodes = healthy.expected_codes;
        this.healthTestLoading = true;
        const controller = typeof AbortController !== 'undefined' ? new AbortController() : null;
        this.healthTestController = controller;
        const isCurrent = () => generation === this.healthTestGeneration && this.dialogVisible
          && snapshot === this.healthTestConfigKey;
        try {
          let offset = 0;
          while (isCurrent()) {
            const response: any = await testHostHealth({ ...payload, offset },
              healthy.response_time * 1000 + 10000, controller ? controller.signal : undefined);
            if (!isCurrent()) return;
            if (response.code !== 0) {
              this.healthTestError = response.msg || String(this.$t('page.host.health_check.test_request_failed'));
              return;
            }
            const batch = response.data;
            if (!batch || !Array.isArray(batch.results) || !Number.isInteger(batch.total) || batch.total < 0
              || !Number.isInteger(batch.next_offset) || batch.results.length > 5
              || batch.results.some(row => !row || !['passed', 'failed', 'skipped'].includes(row.outcome))) {
              throw new Error(String(this.$t('page.host.health_check.test_invalid_response')));
            }
            this.healthTestResults = this.healthTestResults.concat(batch.results);
            this.healthTestTotal = batch.total;
            if (batch.next_offset === -1) break;
            if (!batch.results.length || batch.next_offset !== offset + batch.results.length
              || batch.next_offset >= batch.total) {
              throw new Error(String(this.$t('page.host.health_check.test_invalid_response')));
            }
            offset = batch.next_offset;
          }
        } catch (error) {
          if (isCurrent()) {
            this.healthTestError = error.message || String(this.$t('page.host.health_check.test_request_failed'));
          }
        } finally {
          if (isCurrent()) {
            this.healthTestLoading = false;
            this.healthTestController = null;
          }
        }
      },
      openGroupQuickAdd() {
        this.groupQuickAdd = { group_name: '', color: this.groupColorOptions[0] };
        this.groupQuickAddVisible = true;
      },
      saveGroupQuickAdd() {
        const name = (this.groupQuickAdd.group_name || '').trim();
        if (!name) {
          this.$message.warning(this.$t('page.host.group.name_required'));
          return;
        }
        addHostGroup({ group_name: name, color: this.groupQuickAdd.color, remarks: '' }).then((res) => {
          if (res.code === 0) {
            this.groupQuickAddVisible = false;
            // 让父页面重新拉一次分组（左栏与本下拉共用同一份数据），再回填到当前表单
            this.$emit('group-changed');
            if (res.data && res.data.group_code) {
              this.formData.group_code = res.data.group_code;
            }
          } else {
            this.$message.error(res.msg || this.$t('common.failed'));
          }
        }).catch((e) => {
          console.log(e);
        });
      },
      // CDN 厂商选择变化：加载中心库状态(只读展示)
      onCdnProviderChange(v) {
        this.cdnProviderInfo = null;
        if (v) this.loadCdnProviderInfo(v);
      },
      loadCdnProviderInfo(provider) {
        wafCDNProviderInfoApi({ provider })
          .then((res) => { if (res.code === 0) this.cdnProviderInfo = res.data; })
          .catch((e) => { console.log(e); });
      },
      formatCdnTs(ts) {
        if (!ts) return '-';
        return new Date(ts * 1000).toLocaleString();
      },
      goCdnPage() {
        const route = this.$router.resolve({ name: 'WafCDNIP' });
        window.open(route.href, '_blank');
      },
      // 打开"真实IP来源诊断"：看最近真实到达的请求头
      openIpProbe() {
        this.ipProbeVisible = true;
      },
      // 直接把看到的头填进"真实IP头名"，省得手打错
      useProbeHeader(name) {
        this.formData.ip_real_header = name;
        if (['header', 'cdn_preset'].indexOf(this.formData.ip_source_mode) < 0) {
          this.formData.ip_source_mode = 'header';
        }
        this.ipProbeVisible = false;
        this.$message.success(this.$t('page.host.ip_probe_used_header'));
      },
      // 读全局「获取访客IP头信息」，用于兼容模式下回显"本站实际沿用的是什么"
      loadGlobalProxyHeader() {
        get_detail_by_item_api({ item: 'gwaf_proxy_header' })
          .then((res) => {
            if (res.code === 0 && res.data) {
              this.globalProxyHeader = (res.data.value || '').trim();
            }
          })
          .catch((e) => { console.log(e); });
      },
      goSystemConfig() {
        const route = this.$router.resolve({ name: 'SystemConfig' });
        window.open(route.href, '_blank');
      },
      // 切换 Tab 横向/竖向布局，偏好持久化并通知父级调整弹窗宽度
      toggleTabPlacement() {
        this.tabPlacement = this.tabPlacement === 'left' ? 'top' : 'left';
        localStorage.setItem('samwaf_host_tab_placement', this.tabPlacement);
        this.$emit('tab-placement-change', this.tabPlacement);
      },
      // 全屏：弹窗本体宽高由父级控制，这里只持久化偏好并通知
      toggleFullscreen() {
        this.isFullscreen = !this.isFullscreen;
        localStorage.setItem('samwaf_host_form_fullscreen', this.isFullscreen ? '1' : '0');
        this.$emit('fullscreen-change', this.isFullscreen);
      },
      // 引擎自带防护表格：按 row.src 读开关值（defense_json 各项 或 各子配置的 is_enable）
      getDefenseValue(row) {
        switch (row.src) {
          case 'cookie': return this.cookieSecurityConfigData.is_enable;
          case 'csrf': return this.csrfConfigData.is_enable;
          case 'tamper': return this.tamperConfigData.is_enable;
          case 'upload': return this.uploadSecurityConfigData.is_enable;
          default: return this.hostDefenseData[row.key];
        }
      },
      // 引擎自带防护表格：按 row.src 写开关值
      setDefenseValue(row, val) {
        switch (row.src) {
          case 'cookie': this.cookieSecurityConfigData.is_enable = val; break;
          case 'csrf': this.csrfConfigData.is_enable = val; break;
          case 'tamper': this.tamperConfigData.is_enable = val; break;
          case 'upload':
            this.uploadSecurityConfigData.is_enable = val;
            // 一键开启时若四个检测维度全关，自动套用推荐策略（否则总开关开了也不检测）
            if (val === '1') {
              const u = this.uploadSecurityConfigData;
              const allOff = ['check_ext', 'check_content', 'check_magic', 'check_size']
                .every(k => String(u[k]) !== '1');
              if (allOff) {
                u.check_ext = '1';
                u.check_content = '1';
                u.check_magic = '1';
                u.check_size = '1';
                u.over_limit_action = u.over_limit_action || 'block';
                u.max_size_kb = u.max_size_kb || 10240;
              }
            }
            break;
          default: this.hostDefenseData[row.key] = val; break;
        }
      },
      openSpecialRuleDialog() {
        this.specialRuleDialogVisible = true;
      },
      // 引擎自带防护表格：路由跳转（支持携带当前站点 host_code）
      jumpDefenseRoute(action: any) {
        const query = action.withHostCode && this.formData && this.formData.code
          ? { host_code: this.formData.code }
          : undefined;
        this.$emit('update:visible', false);
        this.$router.push({ name: action.name, query });
      },
      async loadSpecialRuleSummary() {
        try {
          const hostCode = this.isEdit && this.formData && this.formData.code ? this.formData.code : '';
          const res: any = await wafSpecialRuleListApi({ host_code: hostCode });
          if (res && res.code === 0 && res.data && Array.isArray(res.data.rules)) {
            this.specialRuleList = res.data.rules;
          }
        } catch (e) {
          // ignore
        }
      },
      // 获取HTTPS重定向服务器配置
      async getHttpsRedirectConfig() {
        try {
          const res: any = await get_detail_by_item_api({ item: 'enable_https_redirect' });
          console.log("getHttpsRedirectConfig",res)
          if (res.code === 0 && res.data) {
            this.httpsRedirectConfig.enable_https_redirect = res.data.value || '0';
          }
        } catch (e) {
          console.log('Failed to load HTTPS redirect config:', e);
        }
      },
      // 启用HTTPS重定向服务器
      async enableHttpsRedirect() {
        this.httpsRedirectConfig.loading = true;
        try {
          const res: any = await edit_system_config_by_item_api({
            item: 'enable_https_redirect',
            value: '1'
          });
          
          if (res.code === 0) {
            this.httpsRedirectConfig.enable_https_redirect = '1';
            this.$message.success(this.$t('page.host.auto_jump_https.enable_success'));
          } else {
            this.$message.error(res.msg || this.$t('page.host.auto_jump_https.enable_failed'));
          }
        } catch (e) {
          console.log('Failed to enable HTTPS redirect server:', e);
          this.$message.error(this.$t('page.host.auto_jump_https.enable_failed'));
        } finally {
          this.httpsRedirectConfig.loading = false;
        }
      },
      getSslFolderList() {
        let that = this;
        sslConfigListApi({
          pageSize: 10000,
          remarks: "",
          code: ""
        })
          .then((res) => {
            let resdata = res;
            if (resdata.code === 0) {
              // 证书夹为空时后端返回 list:null，直接赋值会让 certSummary/sslOptions 在渲染中抛错，
              // 整个弹窗从此不再更新（表现为点哪都没反应）
              this.sslConfigList = resdata.data.list || [];
            }
          })
          .catch((e: Error) => {
            console.log(e);
          })
          .finally(() => {
            this.dataLoading = false;
          });
        this.dataLoading = true;
      },
      // 拉取IP组下拉选项（网站密码访问的免密IP组用）。
      // 失败静默：接口不可用不应影响弹窗里其它配置的编辑
      getIpGroupOptions() {
        wafIPGroupOptionsApi().then((res) => {
          if (res.code === 0) {
            this.ipGroupOptions = res.data ?? [];
          }
        }).catch(() => {});
      },
      // 处理SSL选择变更
      handleSslChange(value) {
        // 查找选中的SSL配置
        const selectedSsl = this.sslConfigList.find(item => item.id === value);
        // 如果找到了SSL配置，直接在本地更新证书内容
        if (selectedSsl) {
          this.formData.certfile = selectedSsl.cert_content;
          this.formData.keyfile = selectedSsl.key_content;
        }
      },
      handleAddNewSsl(){
      this.addSSLFormVisible = true
      this.sslformData ={...INITIAL_SSL_DATA}
      },
      handleEditSsl() {
        let sslConfigItem;

        if (!this.isEdit) {
          if (this.formData.bind_ssl_id === '') {
            this.$message.warning(this.$t('page.host.bind_empty_ssl_tips'));
            return;
          }
          sslConfigItem = this.sslConfigList.find(item => item.id === this.formData.bind_ssl_id);

          if (!sslConfigItem) {
            this.$message.warning(this.$t('page.host.ssl_not_found_tips')); // 提示未找到 SSL
            return;
          }

          this.sslformEditData = { ...sslConfigItem };
          this.editSSLFormVisible = true;

        } else if (this.isEdit) {
          if (this.formData.bind_ssl_id === '') {
            this.$message.warning(this.$t('page.host.bind_empty_ssl_tips'));
            return;
          }
          sslConfigItem = this.sslConfigList.find(item => item.id === this.formData.bind_ssl_id);

          if (!sslConfigItem) {
            this.$message.warning(this.$t('page.host.ssl_not_found_tips'));
            return;
          }

          this.sslformEditData = { ...sslConfigItem };
          this.editSSLFormVisible = true;
          console.log("edit ssl", this.sslformEditData);
        }
      },
      onSSLSubmit(data): void {
        let that = this;
        console.log("sslnew",data.result)
          sslConfigAddApi({
            ...data.result,
          })
            .then((res) => {
              if (res.code === 0) {
                that.getSslFolderList()
                that.$message.success('添加成功');
                that.addSSLFormVisible = false;
              }else{
                that.$message.warning(res.msg);
              }
            });
      },
      onSSLSubmitEdit(data): void {
        let that = this;
        console.log("ssledit",data.result)
        sslConfigEditApi({
          ...data.result,
        })
          .then((res) => {
            if (res.code === 0) {
              that.getSslFolderList()
              that.$message.success('编辑成功');
              that.editSSLFormVisible = false;
            }else{
              that.$message.warning(res.msg);
            }
          });
      },
      // 生成随机HTTP认证路径前缀
      generateHttpAuthPath() {
        // 生成格式: /_waf_{8位随机字符}
        const chars = 'abcdefghijklmnopqrstuvwxyz0123456789';
        let randomStr = '';
        for (let i = 0; i < 8; i++) {
          randomStr += chars.charAt(Math.floor(Math.random() * chars.length));
        }
        this.formData.http_auth_path_prefix = `/_waf_${randomStr}`;
        this.$message.success(this.$t('page.host.generate_path_success'));
      },
        // ── 端口监听行（issue #955）───────────────────────────
        // 初始化：优先用后端派生的 resolved_listens（当前真实生效值，含空表派生），
        // 缺失时按老规则在前端复刻派生。implied（AutoJumpHTTPS 隐式 80）不进编辑器，由后端自动管理。
        initPortRows(src) {
          let rows = [];
          const resolved = src && src.resolved_listens;
          if (Array.isArray(resolved) && resolved.length > 0) {
            rows = resolved.filter(l => !l.implied).map(l => ({
              port: l.port, proto: l.proto === 'https' ? 'https' : 'http', ipv: l.ipv || 'both'
            }));
          } else {
            const ssl = String(src && src.ssl != null ? src.ssl : '0') === '1';
            const mainPort = Number((src && src.port) || 80);
            rows.push({ port: mainPort, proto: ssl ? 'https' : 'http', ipv: 'both' });
            String((src && src.bind_more_port) || '').split(',').forEach(p => {
              const port = parseInt(String(p).trim(), 10);
              if (!port || rows.some(r => Number(r.port) === port)) return;
              rows.push({ port, proto: (port === 443 || (ssl && port !== 80)) ? 'https' : 'http', ipv: 'both' });
            });
          }
          this.portRows = rows;
          this.portRowsDirty = false;
          this.portCheckMsg = '';
          // 已经指定过 IP 版本的站点，打开就把这一列展开，否则用户看不到自己配过什么
          this.showPortIpv = rows.some(r => r.ipv && r.ipv !== 'both');
          this.acme80OptOut = false;
        },
        // 出现 HTTPS 端口且用户没取消过勾选时，补一行 80:HTTP（默认勾上的实际动作）。
        // 主端口本身是 80 的场景由 showAcmePort80 排除，不会在这里补出重复端口。
        syncAcmePort80() {
          if (this.acme80OptOut || !this.showAcmePort80) return;
          if (this.portRows.some(r => Number(r.port) === 80)) return;
          this.portRows.push({ port: 80, proto: 'http', ipv: 'both' });
        },
        // 「添加 80 端口（证书文件验证用）」：勾上补一行 80:HTTP，取消则移除该行
        onAcmePort80Change(val) {
          this.acme80OptOut = !val;
          if (val) {
            if (!this.portRows.some(r => Number(r.port) === 80)) {
              this.portRows.push({ port: 80, proto: 'http', ipv: 'both' });
              this.onPortRowsChanged();
            }
            return;
          }
          const idx80 = this.portRows.findIndex((r, i) => i > 0 && Number(r.port) === 80 && r.proto === 'http');
          if (idx80 > 0) {
            this.portRows.splice(idx80, 1);
            this.onPortRowsChanged();
          }
        },
        // 取消勾选时把所有行重置回 both：隐藏一个仍在生效的非默认值比多点一次更危险
        onShowPortIpvChange(val) {
          this.showPortIpv = val;
          if (!val && this.portRows.some(r => r.ipv !== 'both')) {
            this.portRows.forEach(r => this.$set(r, 'ipv', 'both'));
            this.onPortRowsChanged();
          }
        },
        // 协议切换：t-radio-group 用 :value + @change 受控（v-model 在 v-for 里配 options 渲染不稳）
        onProtoChange(row, val) {
          this.$set(row, 'proto', val);
          // 手工把某个端口切成 HTTPS 时也要立刻补 80，否则勾选框显示"未勾选"、
          // 但稍后打开 SSL 开关又会补上，用户看到的与最终保存的对不上
          this.syncAcmePort80();
          this.onPortRowsChanged();
        },
        addPortRow() {
          if (this.portRows.length >= 32) {
            this.$message.warning(this.$t('page.host.port_listen.too_many'));
            return;
          }
          this.portRows.push({ port: undefined, proto: 'http', ipv: 'both' });
          this.onPortRowsChanged();
        },
        removePortRow(idx) {
          this.portRows.splice(idx, 1);
          this.onPortRowsChanged();
        },
        // 任何端口行变化：标脏 + 双写 port/bind_more_port + 防抖调预检接口
        onPortRowsChanged() {
          this.portRowsDirty = true;
          if (this.portRows.length > 0 && this.portRows[0].port) {
            this.formData.port = Number(this.portRows[0].port);
          }
          this.formData.bind_more_port = this.portRows.slice(1)
            .filter(r => r.port).map(r => String(r.port)).join(',');
          if (this.portCheckTimer) clearTimeout(this.portCheckTimer);
          this.portCheckTimer = setTimeout(this.runPortCheck, 500);
        },
        buildPortListensJson() {
          return JSON.stringify(this.portRows.filter(r => r.port).map(r => ({
            port: Number(r.port), proto: r.proto, ipv: r.ipv || 'both'
          })));
        },
        runPortCheck() {
          this.portCheckMsg = '';
          const rows = this.portRows.filter(r => r.port);
          if (rows.length === 0) return;
          checkHostPorts({
            code: this.formData.code || '',
            port: Number(rows[0].port),
            ssl: Number(this.formData.ssl),
            auto_jump_https: Number(this.formData.auto_jump_https || 0),
            port_listens_json: this.buildPortListensJson(),
          }).then((res) => {
            // 响应拦截器返回整个报文 {code,msg,data}：冲突文案在 data.message，
            // 校验不通过时后端走 FailWithMessage(code!=0)，不会 reject，必须在这里分支
            if (!res) return;
            if (res.code === 0) {
              this.portCheckMsg = (res.data && res.data.message) ? res.data.message : '';
            } else {
              this.portCheckMsg = res.msg || '';
            }
          }).catch((e) => {
            this.portCheckMsg = (e && e.message) ? e.message : String(e);
          });
        },
        // 表单提交
        onSubmit({ validateResult, firstError }) {
          console.log(validateResult, firstError);
          if (validateResult === true) {
            let postdata = {
              ...this.formData
            };

            // 处理主机名
            postdata.host = postdata.host.toLowerCase();
            if (postdata.host.indexOf("http://") >= 0 || postdata.host.indexOf("https://") >= 0) {
              this.$message.warning(this.$t('page.host.host_rule_msg'));
              return;
            }
            console.log("处理前",postdata)
            // 处理远程主机名
            // 只有当remote_host为空时才自动设置
            if (!postdata.remote_host || postdata.remote_host === '') {
              postdata.remote_host = "http://" + postdata.host;
            }

            // 转换字符串为数字
            postdata['ssl'] = Number(postdata['ssl']);
            postdata['start_status'] = Number(postdata['start_status']);
            postdata['unrestricted_port'] = Number(postdata['unrestricted_port']);
            postdata['is_enable_load_balance'] = Number(postdata['is_enable_load_balance']);
            postdata['load_balance_stage'] = Number(postdata['load_balance_stage']);
            postdata['auto_jump_https'] = Number(postdata['auto_jump_https']);
            postdata['disable_http2'] = Number(postdata['disable_http2']);
            postdata['is_trans_back_domain'] = Number(postdata['is_trans_back_domain']);
            postdata['is_enable_http_auth_base'] = Number(postdata['is_enable_http_auth_base']);
            postdata['response_time_out'] = Number(postdata['response_time_out']);
            postdata['is_enable_response_buffering'] = Number(postdata['is_enable_response_buffering']);
            postdata['insecure_skip_verify'] = Number(postdata['insecure_skip_verify']);
            postdata['log_only_mode'] = Number(postdata['log_only_mode']);
            
            // 确保 ip_mode 字段存在，默认为 nic
            if (!postdata['ip_mode']) {
              postdata['ip_mode'] = 'nic';
            }

            if (postdata['ssl'] === 0) {
              postdata['bind_ssl_id'] = '';
              postdata['certfile'] = '';
              postdata['keyfile'] = '';
            }

            // ── 端口监听表（issue #955）──
            // 只有新增或用户动过端口区才校验并重写端口三字段；编辑未动一律原样保留
            // （port/bind_more_port 也不"归一化"改写——避免升级前的存量值被无声变动）
            if (!this.isEdit || this.portRowsDirty) {
              // 主端口(第一行)不允许为空：清空后提交会把第一个副端口静默提升为主端口
              if (!this.portRows.length || !this.portRows[0].port) {
                this.$message.warning(this.$t('page.host.port_listen.main_required'));
                return;
              }
              const portRows = this.portRows.filter(r => r.port);
              if (portRows.length > 32) {
                this.$message.warning(this.$t('page.host.port_listen.too_many'));
                return;
              }
              const seenPorts = {};
              for (const r of portRows) {
                const p = Number(r.port);
                if (seenPorts[p]) {
                  this.$message.warning(this.$t('page.host.port_listen.dup_port') + ': ' + p);
                  return;
                }
                seenPorts[p] = true;
              }
              if (portRows.some(r => r.proto === 'https') && postdata['ssl'] !== 1) {
                this.$message.warning(this.$t('page.host.port_listen.https_need_ssl'));
                return;
              }
              // 主端口=第一行；副端口双写回 bind_more_port（老路径与老版本回滚兼容）
              postdata.port = Number(portRows[0].port);
              postdata.bind_more_port = portRows.slice(1).map(r => String(r.port)).join(',');
              postdata.port_listens_json = this.buildPortListensJson();
            } else {
              delete postdata.port_listens_json;
            }
            delete postdata.resolved_listens;
            // 处理防御配置
            let defenseData = {
              bot: parseInt(this.hostDefenseData.bot),
              sqli: parseInt(this.hostDefenseData.sqli),
              xss: parseInt(this.hostDefenseData.xss),
              scan: parseInt(this.hostDefenseData.scan),
              rce: parseInt(this.hostDefenseData.rce),
              sensitive: parseInt(this.hostDefenseData.sensitive),
              traversal: parseInt(this.hostDefenseData.traversal),
              owaspset: parseInt(this.hostDefenseData.owaspset),
              ai: parseInt(this.hostDefenseData.ai)
            };
            postdata['defense_json'] = JSON.stringify(defenseData);

            // 处理健康检测配置
            let healthyData = {
              is_enable_healthy: parseInt(this.healthyConfigData.is_enable_healthy),
              fail_count: parseInt(this.healthyConfigData.fail_count),
              success_count: parseInt(this.healthyConfigData.success_count),
              response_time: parseInt(this.healthyConfigData.response_time),
              check_method: this.healthyConfigData.check_method,
              check_path: this.healthyConfigData.check_path,
              expected_codes: this.healthyConfigData.expected_codes,
            };
            postdata['healthy_json'] = JSON.stringify(healthyData);

            // 处理验证码配置
            // ⚠️ 这是一张白名单：验证码配置新增字段必须同时加进来，
            // 漏了的话界面上填得进去、保存也不报错，但值根本没进后端——静默丢弃。
            let captchaData = {
              is_enable_captcha: parseInt(this.captchaConfigData.is_enable_captcha),
              path_prefix: this.captchaConfigData.path_prefix || '',
              exclude_urls: this.captchaConfigData.exclude_urls,
              expire_time: this.captchaConfigData.expire_time,
              ip_mode: this.captchaConfigData.ip_mode,
              engine_type: this.captchaConfigData.engine_type,
              contact_info: this.captchaConfigData.contact_info || '',
              cap_js_config: this.captchaConfigData.cap_js_config 
            };
            postdata['captcha_json'] = JSON.stringify(captchaData);

            // 处理防盗链配置
            let antiLeechData = {
              is_enable_anti_leech: parseInt(this.antiLeechConfigData.is_enable_anti_leech),
              file_types: this.antiLeechConfigData.file_types,
              valid_referers: this.antiLeechConfigData.valid_referers,
              action: this.antiLeechConfigData.action,
              redirect_url: this.antiLeechConfigData.redirect_url
            };
            postdata['anti_leech_json'] = JSON.stringify(antiLeechData);

            // 处理缓存配置
            let cacheData = {
              is_enable_cache: parseInt(this.cacheConfigData.is_enable_cache),
              cache_location: this.cacheConfigData.cache_location,
              cache_dir: this.cacheConfigData.cache_dir,
              max_file_size_mb: parseFloat(this.cacheConfigData.max_file_size_mb),
              max_memory_size_mb: parseFloat(this.cacheConfigData.max_memory_size_mb)
            };
            postdata['cache_json'] = JSON.stringify(cacheData);

            // 处理网站密码访问的时效配置
            // ⚠️ 同样是一张白名单：新增字段必须同时加进来，漏了就是静默丢弃。
            // session_ttl 兜底 1440 而不是 0：0 会让后端按「非法值」回落，虽然结果一样，
            // 但页面上留个 0 让人以为设成了「永不过期」，实际是 24 小时。
            // 范围类字段同理兜底：非法值回落 all，交给后端按整站处理。
            let httpAuthPathScope = this.httpAuthConfigData.path_scope;
            if (httpAuthPathScope !== 'include' && httpAuthPathScope !== 'exclude') {
              httpAuthPathScope = 'all';
            }
            // 选了按路径开启却没填路径：拦在保存前。后端虽然会按整站 fail-closed，
            // 但那和用户在页面上看到的意图不一致，静默改语义不如明说
            if (httpAuthPathScope !== 'all' && !(this.httpAuthConfigData.paths || '').trim()) {
              this.$message.warning(this.$t('page.host.http_auth_paths_required'));
              return;
            }
            // 上限与后端 BuildPathPatterns 的截断一致（50 条、每条 256 字符），
            // 超限提示而不是静默截断，避免用户以为配了实际没生效
            let httpAuthPathLines = (this.httpAuthConfigData.paths || '')
              .split(/[\n,]/).map(s => s.trim()).filter(s => s !== '');
            if (httpAuthPathLines.length > 50) {
              this.$message.warning(this.$t('page.host.http_auth_paths_too_many'));
              return;
            }
            if (httpAuthPathLines.some(s => s.length > 256)) {
              this.$message.warning(this.$t('page.host.http_auth_paths_too_long'));
              return;
            }
            let httpAuthData = {
              session_ttl: parseInt(this.httpAuthConfigData.session_ttl, 10) || 1440,
              idle_timeout: parseInt(this.httpAuthConfigData.idle_timeout, 10) || 0,
              bind_ip: parseInt(this.httpAuthConfigData.bind_ip, 10) || 0,
              path_scope: httpAuthPathScope,
              paths: this.httpAuthConfigData.paths || '',
              bypass_ip_group: this.httpAuthConfigData.bypass_ip_group || ''
            };
            postdata['http_auth_json'] = JSON.stringify(httpAuthData);

            const rcData = {
              is_enable: parseInt(this.responseCompressConfigData.is_enable, 10) || 0,
              prefer: this.responseCompressConfigData.prefer || 'br_first',
              min_length: parseInt(this.responseCompressConfigData.min_length, 10) || 256,
              include_types: this.responseCompressConfigData.include_types || '',
              include_extensions: this.responseCompressConfigData.include_extensions || '',
              exclude_extensions: this.responseCompressConfigData.exclude_extensions || '',
              exclude_paths: this.responseCompressConfigData.exclude_paths || '',
              compress_when_static_assist: parseInt(this.responseCompressConfigData.compress_when_static_assist, 10) || 0,
            };
            postdata['response_compress_json'] = JSON.stringify(rcData);

            // 处理 Cookie 安全保护配置
            postdata['cookie_security_json'] = JSON.stringify({
              is_enable: parseInt(this.cookieSecurityConfigData.is_enable, 10) || 0,
              http_only: parseInt(this.cookieSecurityConfigData.http_only, 10) || 0,
              secure: parseInt(this.cookieSecurityConfigData.secure, 10) || 0,
              same_site: this.cookieSecurityConfigData.same_site || '',
              exclude_cookies: this.cookieSecurityConfigData.exclude_cookies || '',
            });

            // 处理 CSRF 防护配置
            postdata['csrf_json'] = JSON.stringify({
              is_enable: parseInt(this.csrfConfigData.is_enable, 10) || 0,
              protect_methods: Array.isArray(this.csrfConfigData.protect_methods)
                ? this.csrfConfigData.protect_methods.join(',')
                : (this.csrfConfigData.protect_methods || 'POST,PUT,DELETE,PATCH'),
              allowed_origins: this.csrfConfigData.allowed_origins || '',
              allow_empty_ref: parseInt(this.csrfConfigData.allow_empty_ref, 10) || 0,
              exclude_paths: this.csrfConfigData.exclude_paths || '',
            });

            // 处理统一访问认证(Access 模式)配置
            postdata['access_json'] = JSON.stringify({
              mode: parseInt(this.accessConfigData.mode, 10) || 0,
              exclude_paths: this.accessConfigData.exclude_paths || '',
              require_otp: parseInt(this.accessConfigData.require_otp, 10) || 0,
              unauth_action: this.accessConfigData.unauth_action || '',
              allow_ip_group_code: this.accessConfigData.allow_ip_group_code || '',
              // 新增字段务必同步加在这里：本对象是白名单式序列化，
              // 漏一个就等于每次保存站点都把它悄悄清掉
              cors_allow_origins: this.accessConfigData.cors_allow_origins || '',
              cors_allow_methods: this.accessConfigData.cors_allow_methods || '',
              cors_allow_headers: this.accessConfigData.cors_allow_headers || '',
              cors_max_age: parseInt(this.accessConfigData.cors_max_age, 10) || 0,
            });

            // 处理网页防篡改配置
            postdata['tamper_json'] = JSON.stringify({
              is_enable: parseInt(this.tamperConfigData.is_enable, 10) || 0,
              action: this.tamperConfigData.action || 'replace',
              max_size_kb: parseInt(this.tamperConfigData.max_size_kb, 10) || 1024,
            });

            // 处理文件上传内容检测配置
            postdata['upload_security_json'] = JSON.stringify({
              is_enable: parseInt(this.uploadSecurityConfigData.is_enable, 10) || 0,
              check_ext: parseInt(this.uploadSecurityConfigData.check_ext, 10) || 0,
              ext_blacklist: this.uploadSecurityConfigData.ext_blacklist || '',
              check_content: parseInt(this.uploadSecurityConfigData.check_content, 10) || 0,
              check_magic: parseInt(this.uploadSecurityConfigData.check_magic, 10) || 0,
              check_size: parseInt(this.uploadSecurityConfigData.check_size, 10) || 0,
              max_size_kb: parseInt(this.uploadSecurityConfigData.max_size_kb, 10) || 10240,
              over_limit_action: this.uploadSecurityConfigData.over_limit_action || 'block',
              include_paths: this.uploadSecurityConfigData.include_paths || '',
              exclude_paths: this.uploadSecurityConfigData.exclude_paths || '',
            });

            // 处理静态网站配置
            let staticSiteData = {
              is_enable_static_site: parseInt(this.staticSiteConfigData.is_enable_static_site),
              static_site_path: this.staticSiteConfigData.static_site_path,
              static_site_prefix: this.staticSiteConfigData.static_site_prefix,
              sensitive_paths: this.staticSiteConfigData.sensitive_paths,
              sensitive_extensions: this.staticSiteConfigData.sensitive_extensions,
              allowed_extensions: this.staticSiteConfigData.allowed_extensions,
              sensitive_patterns: this.staticSiteConfigData.sensitive_patterns,
              security_headers: this.staticSiteConfigData.security_headers
            };
            postdata['static_site_json'] = JSON.stringify(staticSiteData);

            // 处理transport配置
            const sniMode = (this.transportConfigData.sni_mode || INITIAL_TRANSPORT.sni_mode).trim().toLowerCase();
            const sniHost = (this.transportConfigData.sni_host || '').trim().toLowerCase();
            if (sniMode === 'site_host' && !this.isValidSNIHostname(postdata.host)) {
              this.$message.warning(this.$t('page.host.upstream_sni.err_site_host_invalid'));
              return;
            }
            if (sniMode === 'custom' && !this.isValidSNIHostname(sniHost)) {
              this.$message.warning(this.$t('page.host.upstream_sni.err_custom_invalid'));
              return;
            }
            const enableGrpc = parseInt(this.transportConfigData.enable_grpc || INITIAL_TRANSPORT.enable_grpc) === 1 ? 1 : 0;
            const grpcBackendMode = (this.transportConfigData.grpc_backend_mode || INITIAL_TRANSPORT.grpc_backend_mode).trim().toLowerCase();
            if (enableGrpc === 1 && postdata.ssl == 1 && postdata.disable_http2 == 1) {
              this.$message.warning(this.$t('page.host.grpc.conflict_http2'));
              return;
            }
            let transportData = {
              // 将传输配置数据转换为整数类型
              max_idle_conns: parseInt(this.transportConfigData.max_idle_conns || INITIAL_TRANSPORT.max_idle_conns),
              max_idle_conns_per_host: parseInt(this.transportConfigData.max_idle_conns_per_host || INITIAL_TRANSPORT.max_idle_conns_per_host), 
              idle_conn_timeout: parseInt(this.transportConfigData.idle_conn_timeout || INITIAL_TRANSPORT.idle_conn_timeout),
              tls_handshake_timeout: parseInt(this.transportConfigData.tls_handshake_timeout || INITIAL_TRANSPORT.tls_handshake_timeout),
              expect_continue_timeout: parseInt(this.transportConfigData.expect_continue_timeout || INITIAL_TRANSPORT.expect_continue_timeout),
              max_conns_per_host: parseInt(this.transportConfigData.max_conns_per_host || INITIAL_TRANSPORT.max_conns_per_host),
              sni_mode: sniMode,
              sni_host: sniMode === 'custom' ? sniHost : '',
              enable_grpc: enableGrpc,
              grpc_backend_mode: enableGrpc === 1 ? grpcBackendMode : '',
            };
            postdata['transport_json'] = JSON.stringify(transportData);

            // 自定义头信息配置
            const customHeadersData = {
              is_enable_custom_headers: parseInt(this.customHeadersConfigData.is_enable_custom_headers || INITIAL_CUSTOM_HEADERS.is_enable_custom_headers),
              headers: this.customHeadersConfigData.headers || []
            };
            console.log("提交自定义头信息配置:", customHeadersData);
            postdata['custom_headers_json'] = JSON.stringify(customHeadersData);

            // 自定义响应头信息配置（V2 rules 格式，兼容旧版 headers 字段）
            const crConfig = this.customResponseHeadersConfigData || {};
            let crRules = crConfig.rules || [];
            // 防御：若 rules 为空但旧版 headers 存在，自动转为 global 规则（避免数据丢失）
            if (crRules.length === 0 && Array.isArray(crConfig.headers) && crConfig.headers.length > 0) {
              crRules = [{
                rule_name: this.$t('fe.ui.custom_headers.default_rule_name'),
                match_type: 'global',
                match_value: '',
                merge_mode: 'merge',
                headers: crConfig.headers
              }];
            }
            const customResponseHeadersData = {
              is_enable_custom_headers: parseInt(crConfig.is_enable_custom_headers || INITIAL_CUSTOM_RESPONSE_HEADERS.is_enable_custom_headers),
              rules: crRules
            };
            postdata['custom_response_headers_json'] = JSON.stringify(customResponseHeadersData);

            // 提交表单
            this.$emit('submit', { result: postdata });
          } else {
            console.log('Errors: ', validateResult);
            this.$message.warning(firstError);
          }
        }
      }
  });
  </script>

<style scoped>
/* 切换 Tab 布局按钮独占一行、右对齐，避免遮挡标签或内容 */
.tab-placement-bar {
  display: flex;
  justify-content: flex-end;
  margin-bottom: 2px;
}
/* 竖向布局：限制整体高度，左侧导航与右侧内容各自独立滚动；
   否则导航过长会把弹窗撑高，切换靠下的 Tab 时内容在顶部，看起来像空的 */
.host-tabs-wrapper--left >>> .t-tabs__header,
.host-tabs-wrapper--left >>> .t-tabs__content {
  max-height: 65vh;
  overflow-y: auto;
  /* 滚动条平时隐藏、悬停才显示，避免左右两根粗滚动条并排刺眼 */
  scrollbar-width: thin;
  scrollbar-color: transparent transparent;
}
.host-tabs-wrapper--left >>> .t-tabs__header:hover,
.host-tabs-wrapper--left >>> .t-tabs__content:hover {
  scrollbar-color: rgba(0, 0, 0, 0.25) transparent;
}
/* 全屏时弹窗 body(96vh-92px) 与 Tab 内容(65vh) 是两个高度不同的滚动容器，
   滚到内层尽头会接力滚外层，视觉上就是画面上下抖动。全屏下把 Tab 撑到与 body 同高，
   让 body 不再产生溢出，全局只留一个滚动容器。 */
.host-tabs-wrapper--left.host-tabs-wrapper--fullscreen >>> .t-tabs__header,
.host-tabs-wrapper--left.host-tabs-wrapper--fullscreen >>> .t-tabs__content {
  max-height: calc(96vh - 200px);
}
.host-tabs-wrapper--left >>> .t-tabs__header::-webkit-scrollbar,
.host-tabs-wrapper--left >>> .t-tabs__content::-webkit-scrollbar {
  width: 6px;
  height: 6px;
}
.host-tabs-wrapper--left >>> .t-tabs__header::-webkit-scrollbar-thumb,
.host-tabs-wrapper--left >>> .t-tabs__content::-webkit-scrollbar-thumb {
  background: transparent;
  border-radius: 3px;
}
.host-tabs-wrapper--left >>> .t-tabs__header:hover::-webkit-scrollbar-thumb,
.host-tabs-wrapper--left >>> .t-tabs__content:hover::-webkit-scrollbar-thumb {
  background: rgba(0, 0, 0, 0.25);
}
.host-tabs-wrapper--left >>> .t-tabs__header::-webkit-scrollbar-track,
.host-tabs-wrapper--left >>> .t-tabs__content::-webkit-scrollbar-track,
.host-tabs-wrapper--left >>> .t-tabs__header::-webkit-scrollbar-button,
.host-tabs-wrapper--left >>> .t-tabs__content::-webkit-scrollbar-button {
  display: none;
}
.ip-probe-entry {
  margin-top: 4px;
}
.ip-source-block {
  /* t-form-item 内容区是 flex 行，这里独占一整行并让内部元素纵向排布，
     否则下拉框/说明/提示条会被挤成一列一列的窄条 */
  flex: 1 1 100%;
  min-width: 0;
  width: 100%;
}
.ip-source-scope {
  margin-top: 8px;
  max-width: 620px;
}
.backend-host-help-text {
  line-height: 1.6;
  overflow-wrap: anywhere;
}
.backend-host-help-text p {
  margin: 0 0 4px;
}
.host-form-ip-mode-help-icon {
  margin-left: 6px;
  vertical-align: middle;
  cursor: help;
  color: var(--td-text-color-secondary, rgba(0, 0, 0, 0.55));
}
.hg-form-dot {
  width: 8px;
  height: 8px;
  border-radius: 50%;
  display: inline-block;
  margin-right: 6px;
}
.hg-form-new {
  margin-left: 10px;
  font-size: 12px;
  color: var(--td-brand-color, #0052d9);
  cursor: pointer;
}
.hg-form-colors {
  display: flex;
  gap: 8px;
  flex-wrap: wrap;
  align-items: center;
  height: 32px;
}
.hg-form-colors i {
  width: 22px;
  height: 22px;
  border-radius: 50%;
  cursor: pointer;
  border: 2px solid transparent;
  display: inline-block;
}
.hg-form-colors i.on {
  border-color: var(--td-text-color-primary, rgba(0, 0, 0, 0.9));
}
.hg-form-tip {
  margin-top: 4px;
  font-size: 12px;
  color: var(--td-text-color-placeholder, rgba(0, 0, 0, 0.35));
}
.port-listen-editor {
  display: flex;
  flex-direction: column;
  gap: 8px;
  max-width: 100%;
}
.port-listen-row {
  display: flex;
  align-items: center;
  gap: 8px;
  flex-wrap: nowrap;
  max-width: 100%;
}
/* 行内每个控件都必须 flex:none：否则 radio-group 被压缩到放不下两个选项，
   看上去就成了"只有一个按钮、切换没反应" */
.port-listen-row > * {
  flex: none;
}
/* 表头：列名替代原先压在下方的长段说明，宽度必须与下面数据行逐列对齐 */
.port-listen-head {
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 12px;
  line-height: 1.6;
  color: var(--td-text-color-placeholder, rgba(0, 0, 0, 0.35));
  margin-bottom: 2px;
}
.port-listen-head > * {
  flex: none;
}
.port-listen-mainflag {
  width: 28px;
  display: inline-flex;
}
/* 标签收到 130px 后内容区约 590px，整行(端口+协议+IP版本+删除)合计约 470px 仍留有余量；
   若以后再加列，仍要以"内容区宽度"为上限校核，否则最右的删除按钮会被挤出可视区 */
.port-listen-num {
  width: 116px;
}
.port-listen-ipv {
  width: 130px;
}
/* 「添加端口」与两个勾选项同一行 */
.port-listen-actions {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 8px 16px;
  margin-top: 2px;
}
.port-listen-acme80 {
  display: inline-flex;
  align-items: center;
}
/* 协议列定宽并让两个分段按钮均分，表头列名才能和它对齐 */
.port-listen-proto {
  width: 136px;
  display: flex;
}
.port-listen-proto ::v-deep .t-radio-button {
  flex: 1;
  justify-content: center;
  padding: 0;
}
.port-listen-hint {
  font-size: 12px;
  line-height: 1.7;
  color: var(--td-text-color-placeholder, rgba(0, 0, 0, 0.35));
}
.port-listen-hint-err {
  color: var(--td-error-color, #d54941);
}
.port-listen-hint-warn {
  color: var(--td-warning-color, #e37318);
}
/* ===== 「基础内容」分节 ===== */
.hf-sect {
  margin-bottom: 18px;
}
.hf-sect-last {
  margin-bottom: 0;
}
.hf-sect-title {
  display: flex;
  align-items: center;
  gap: 7px;
  margin: 0 0 14px;
  padding-bottom: 7px;
  font-size: 13px;
  font-weight: 500;
  color: var(--td-text-color-secondary, rgba(0, 0, 0, 0.6));
  border-bottom: 1px solid var(--td-component-stroke, #e7e7e7);
}
.hf-sect-title::before {
  content: '';
  flex: none;
  width: 3px;
  height: 12px;
  border-radius: 2px;
  background: var(--td-brand-color, #0052d9);
}
.hf-sect-title small {
  font-weight: 400;
  font-size: 12px;
  color: var(--td-text-color-placeholder, rgba(0, 0, 0, 0.35));
}
.hf-sect-title .hf-sect-extra {
  margin-left: auto;
  font-weight: 400;
}
.hf-backend-tls-links {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  font-size: 12px;
}
.hf-backend-tls-sep {
  color: var(--td-text-color-placeholder, rgba(0, 0, 0, 0.35));
}
/* 后端IP + 后端端口 并排：两者仍是各自独立的 form-item，校验红字才能各归各位 */
.hf-inline-pair {
  display: flex;
  flex-wrap: wrap;
  align-items: flex-start;
}
</style>
