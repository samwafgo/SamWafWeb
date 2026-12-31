<template>
  <div>
    <t-card class="list-card-container">
      <t-row justify="space-between">
        <div class="left-operation-container">
          <t-button @click="handleAdd" theme="success"> {{ $t('common.new') }} </t-button> 
          <t-button theme="primary" @click="handleCaServerMaintenance" style="margin-left: 15px;">
            {{ $t('page.ca_server_info.title') }}
          </t-button>
          <span v-if="srcHostCode != ''"> {{ hostDisplayLabel(host_dic[srcHostCode] || '') }} </span>
        </div>
        <div class="right-operation-container">
          <t-form ref="form" :data="searchformData" :label-width="300" layout="inline" colon
            :style="{ marginBottom: '8px' }">
            <t-form-item :label="$t('page.sslorder.label_apply_domain')" name="apply_domain">
              <t-input v-model="searchformData.apply_domain" class="search-input" clearable></t-input>
            </t-form-item>
            <t-form-item>
              <t-button theme="primary" :style="{ marginLeft: '8px' }" @click="getList('all')">
                {{ $t('common.search') }}
              </t-button>
            </t-form-item>
          </t-form>
        </div>
      </t-row>
      <help-block :summary="$t('page.sslorder.alert_message')" doc="guide/SSL">
        <template #actions>
          <span @click="handleSslHttpCheck" class="highlight-link">{{ $t('page.sslorder.ssl_http_check_setting') }}</span>
        </template>
      </help-block>
      <div class="table-container">
        <t-table :columns="columns" :data="data" :rowKey="rowKey" :verticalAlign="verticalAlign" :hover="hover"
          :pagination="pagination" :selected-row-keys="selectedRowKeys" :loading="dataLoading"
          @page-change="rehandlePageChange" :headerAffixedTop="true">

          <template #host_code="{ row }">
            <span> {{ hostDisplayLabel(host_dic[row.host_code] || '') }}</span>
          </template>
          <template #apply_status="{ row }">
            <p>
              {{
                sslorder_status_type.find(option => option.value === row.apply_status)?.label || row.apply_status
              }}
            </p>
          </template>
          <template #apply_method="{ row }">
            <p>
              {{
                sslorder_apply_method_type.find(option => option.value === row.apply_method)?.label || row.apply_method
              }}
            </p>
          </template>
          <template #op="slotProps">
            <a class="t-button-link" @click="handleClickEdit(slotProps)">{{ $t('common.renew') }}</a>
            <a class="t-button-link" @click="handleClickDelete(slotProps)">{{ $t('common.delete') }}</a>
          </template>
        </t-table>
      </div>
      <div>
        <router-view></router-view>
      </div>
    </t-card>

    <t-dialog :header="$t('common.new')" :visible.sync="addFormVisible" :width="770" :footer="false">
      <div slot="body">
        <t-form :data="formData" ref="form" :rules="rules" @submit="onSubmit" :labelWidth="240">
          <t-form-item :label="$t('page.sslorder.label_website')" name="host_code">
            <t-select v-model="formData.host_code" clearable :style="{ width: '480px' }" @change="changeHostCode">
              <t-option v-for="(item, index) in host_dic" :value="index" :label="hostDisplayLabel(item)" :key="index">
                {{ hostDisplayLabel(item) }}
              </t-option>
            </t-select>
          </t-form-item>
          <t-form-item :label="$t('page.sslorder.label_apply_platform')" name="apply_platform">
            <div style="display: flex; align-items: center;">
              <t-select v-model="formData.apply_platform" clearable :style="{ width: '250px' }">
                <t-option v-for="item in sslorder_platform_type" :value="item.value" :label="`${item.label}`">
                </t-option>
              </t-select>
              <t-button theme="primary" variant="text" style="margin-left: 10px;"
                @click="handleCaServerMaintenance">
                {{ $t('page.sslorder.maintenance_platform') }}
              </t-button>
            </div>
          </t-form-item>
          <t-form-item :label="$t('page.sslorder.label_apply_method')" name="apply_method">
            <t-select v-model="formData.apply_method" clearable :style="{ width: '480px' }" @change="handleApplyMethodChange">
              <t-option v-for="item in sslorder_apply_method_type" :value="item.value" :label="`${item.label}`">
              </t-option>
            </t-select>
            <div v-if="formData.apply_method === 'http01' && formData.host_code && !addHost80Ok"
              class="form-item-tips" style="color: #e34d59;">
              {{ $t('page.sslorder.http01_no_80_tips') }}
            </div>
          </t-form-item>
          <t-form-item v-if="formData.apply_method === 'dns01'" :label="$t('page.sslorder.label_apply_dns')"
            name="apply_dns">
            <t-select v-model="formData.apply_dns" clearable :style="{ width: '480px' }" @change="(val) => handleDnsChange(val, 'add')">
              <t-option v-for="item in sslorder_apply_dns_type" :value="item.value" :label="`${item.label}`">
              </t-option>
            </t-select>
          </t-form-item>
          <t-form-item v-if="formData.apply_method === 'dns01'" :label="$t('page.sslorder.label_skip_dns_verify')"
            name="skip_dns_verify">
            <t-radio-group v-model="formData.skip_dns_verify">
              <t-radio :value="0">{{ $t('page.sslorder.skip_dns_verify_off') }}</t-radio>
              <t-radio :value="1">{{ $t('page.sslorder.skip_dns_verify_on') }}</t-radio>
            </t-radio-group>
            <div class="form-item-tips">{{ $t('page.sslorder.skip_dns_verify_tips') }}</div>
          </t-form-item>

          <!-- 密钥分组选择 -->
          <t-form-item v-if="formData.apply_method === 'dns01' && formData.apply_dns"
            :label="$t('page.sslorder.label_private_group')" name="private_group_name">
            <div style="display: flex; align-items: center;">
              <t-select v-model="formData.private_group_name" :style="{ width: '200px' }">
                <t-option v-for="item in privateGroupList" :value="item.private_group_name"
                  :label="`${item.private_group_name}`">
                </t-option>
              </t-select>
              <t-button theme="primary" variant="text" style="margin-left: 10px;"
                @click="handleAddPrivateGroup(formData.apply_dns, 'add')">
                {{ $t('page.sslorder.label_private_group_add') }}
              </t-button>
            </div>
          </t-form-item>

          <!-- DNS服务商密钥配置信息 -->
          <template v-if="formData.apply_method === 'dns01' && formData.apply_dns">
            <t-form-item v-for="(item, index) in dns_env[formData.apply_dns]" :key="index" :label="item.label">
              <div style="display: flex; align-items: center;">
                <t-tag theme="success" v-if="hasPrivateKey(item.value, formData.apply_dns, formData.private_group_name)">
                  {{ $t('page.sslorder.key_configured') }}
                </t-tag>
                <t-tag theme="warning" v-else>
                  {{ $t('page.sslorder.key_not_configured') }}
                </t-tag>
                <t-button theme="primary" variant="text" style="margin-left: 10px;"
                  @click="handlePrivateInfo(item.value, formData.apply_dns, formData.private_group_name, hasPrivateKey(item.value, formData.apply_dns, formData.private_group_name) ? 'edit' : 'add')">
                  {{ hasPrivateKey(item.value, formData.apply_dns, formData.private_group_name) ? $t('common.edit') : $t('common.add') }}
                </t-button>
                <t-button v-if="hasPrivateKey(item.value, formData.apply_dns, formData.private_group_name)"
                  theme="danger" variant="text" style="margin-left: 4px;"
                  @click="handleDeletePrivateInfo(item.value, formData.apply_dns, formData.private_group_name)">
                  {{ $t('common.delete') }}
                </t-button>
              </div>
            </t-form-item>
          </template>
          <t-form-item :label="$t('page.sslorder.label_apply_email')" name="apply_email">
            <t-input :style="{ width: '480px' }" v-model="formData.apply_email"></t-input>
          </t-form-item>
          <t-form-item :label="$t('page.sslorder.label_apply_domain')" name="apply_domain">
            <t-textarea v-model="formData.apply_domain" :style="{ width: '480px' }" rows="4"></t-textarea>
          </t-form-item>
          <t-form-item style="float: right">
            <t-button variant="outline" @click="onClickCloseBtn">{{ $t('common.close') }}</t-button>
            <t-button theme="primary" type="submit">{{ $t('common.confirm') }}</t-button>
          </t-form-item>
        </t-form>
      </div>
    </t-dialog>
    <t-dialog :header="$t('common.renew')" :visible.sync="editFormVisible" :width="770" :footer="false">
      <div slot="body">
        <t-form :data="formEditData" ref="form" :rules="rules" @submit="onSubmitEdit" :labelWidth="240">
          <t-form-item :label="$t('page.sslorder.label_website')" name="host_code">
            <t-select v-model="formEditData.host_code" clearable :style="{ width: '480px' }" @change="changeHostCodeEdit">
              <t-option v-for="(item, index) in host_dic" :value="index" :label="hostDisplayLabel(item)" :key="index">
                {{ hostDisplayLabel(item) }}
              </t-option>
            </t-select>
          </t-form-item>
          <t-form-item :label="$t('page.sslorder.label_apply_platform')" name="apply_platform">
            <div style="display: flex; align-items: center;">
              <t-select v-model="formEditData.apply_platform" clearable :style="{ width: '250px' }">
                <t-option v-for="item in sslorder_platform_type" :value="item.value" :label="`${item.label}`">
                </t-option>
              </t-select>
              <t-button theme="primary" variant="text" style="margin-left: 10px;"
                @click="handleCaServerMaintenance">
                {{ $t('page.sslorder.maintenance_platform') }}
              </t-button>
            </div>
          </t-form-item>
          <t-form-item :label="$t('page.sslorder.label_apply_method')" name="apply_method">
            <t-select v-model="formEditData.apply_method" clearable :style="{ width: '480px' }" @change="handleApplyMethodChangeEdit">
              <t-option v-for="item in sslorder_apply_method_type" :value="item.value" :label="`${item.label}`">
              </t-option>
            </t-select>
            <div v-if="formEditData.apply_method === 'http01' && formEditData.host_code && !editHost80Ok"
              class="form-item-tips" style="color: #e34d59;">
              {{ $t('page.sslorder.http01_no_80_tips') }}
            </div>
          </t-form-item>
          <t-form-item v-if="formEditData.apply_method === 'dns01'" :label="$t('page.sslorder.label_apply_dns')"
            name="apply_dns">
            <t-select v-model="formEditData.apply_dns" clearable :style="{ width: '480px' }" @change="(val) => handleDnsChange(val, 'edit')">
              <t-option v-for="item in sslorder_apply_dns_type" :value="item.value" :label="`${item.label}`">
              </t-option>
            </t-select>
          </t-form-item>
          <t-form-item v-if="formEditData.apply_method === 'dns01'" :label="$t('page.sslorder.label_skip_dns_verify')"
            name="skip_dns_verify">
            <t-radio-group v-model="formEditData.skip_dns_verify">
              <t-radio :value="0">{{ $t('page.sslorder.skip_dns_verify_off') }}</t-radio>
              <t-radio :value="1">{{ $t('page.sslorder.skip_dns_verify_on') }}</t-radio>
            </t-radio-group>
            <div class="form-item-tips">{{ $t('page.sslorder.skip_dns_verify_tips') }}</div>
          </t-form-item>

          <!-- 密钥分组选择 -->
          <t-form-item v-if="formEditData.apply_method === 'dns01' && formEditData.apply_dns"
            :label="$t('page.sslorder.label_private_group')" name="private_group_name">
            <div style="display: flex; align-items: center;">
              <t-select v-model="formEditData.private_group_name" :style="{ width: '200px' }">
                <t-option v-for="item in privateGroupList" :value="item.private_group_name"
                  :label="`${item.private_group_name}`">
                </t-option>
              </t-select>
              <t-button theme="primary" variant="text" style="margin-left: 10px;"
                @click="handleAddPrivateGroup(formEditData.apply_dns, 'edit')">
                {{ $t('page.sslorder.label_private_group_add') }}
              </t-button>
            </div>
          </t-form-item>
          <!-- DNS服务商密钥配置信息 -->
          <template v-if="formEditData.apply_method === 'dns01' && formEditData.apply_dns">
            <t-form-item v-for="(item, index) in dns_env[formEditData.apply_dns]" :key="index" :label="item.label">
              <div style="display: flex; align-items: center;">
                <t-tag theme="success" v-if="hasPrivateKey(item.value, formEditData.apply_dns, formEditData.private_group_name)">
                  {{ $t('page.sslorder.key_configured') }}
                </t-tag>
                <t-tag theme="warning" v-else>
                  {{ $t('page.sslorder.key_not_configured') }}
                </t-tag>
                <t-button theme="primary" variant="text" style="margin-left: 10px;"
                  @click="handlePrivateInfo(item.value, formEditData.apply_dns, formEditData.private_group_name, hasPrivateKey(item.value, formEditData.apply_dns, formEditData.private_group_name) ? 'edit' : 'add')">
                  {{ hasPrivateKey(item.value, formEditData.apply_dns, formEditData.private_group_name) ? $t('common.edit') : $t('common.add') }}
                </t-button>
                <t-button v-if="hasPrivateKey(item.value, formEditData.apply_dns, formEditData.private_group_name)"
                  theme="danger" variant="text" style="margin-left: 4px;"
                  @click="handleDeletePrivateInfo(item.value, formEditData.apply_dns, formEditData.private_group_name)">
                  {{ $t('common.delete') }}
                </t-button>
              </div>
            </t-form-item>
          </template>
          <t-form-item :label="$t('page.sslorder.label_apply_email')" name="apply_email">
            <t-input :style="{ width: '480px' }" v-model="formEditData.apply_email"></t-input>
          </t-form-item>
          <t-form-item :label="$t('page.sslorder.label_apply_domain')" name="apply_domain">
            <t-textarea v-model="formEditData.apply_domain" :style="{ width: '480px' }" rows="4"></t-textarea>
          </t-form-item>
          <t-form-item style="float: right">
            <t-button variant="outline" @click="onClickCloseEditBtn">{{ $t('common.close') }}</t-button>
            <t-button theme="primary" type="submit">{{ $t('common.confirm') }}</t-button>
          </t-form-item>
        </t-form>
      </div>
    </t-dialog>


    <t-dialog :header="$t('common.confirm_delete')" :body="confirmBody" :visible.sync="confirmVisible"
      @confirm="onConfirmDelete" :onCancel="onCancel">
    </t-dialog>

    <!-- 添加/编辑私钥信息对话框 -->
    <t-dialog :header="privateFormMode === 'add' ? $t('common.add') : $t('common.edit')"
      :visible.sync="privateFormVisible" :width="680" :footer="false">
      <div slot="body">
        <t-form :data="privateFormData" ref="privateForm" :rules="privateRules" @submit="onPrivateSubmit"
          :labelWidth="120">
          <t-form-item :label="$t('page.private_info.private_group_name')" name="private_group_name">
            <t-input v-model="privateFormData.private_group_name" :style="{ width: '100%' }"
              disabled></t-input>
          </t-form-item>
          <t-form-item :label="$t('page.private_info.private_group_belong_cloud')" name="private_group_belong_cloud">
            <t-input v-model="privateFormData.private_group_belong_cloud" :style="{ width: '100%' }"
              disabled></t-input>
          </t-form-item>
          <t-form-item :label="$t('page.private_info.private_key')" name="private_key">
            <t-input v-model="privateFormData.private_key" :style="{ width: '100%' }"
              disabled></t-input>
          </t-form-item>
          <t-form-item :label="$t('page.private_info.private_value')" name="private_value">
            <div style="width: 100%;">
              <t-input v-model="privateFormData.private_value" :style="{ width: '100%' }"></t-input>
              <div v-if="getPrivateKeyTip(privateFormData.private_key)" style="color: var(--td-text-color-secondary); font-size: 12px; line-height: 1.5; margin-top: 6px; word-break: break-word;">
                {{ getPrivateKeyTip(privateFormData.private_key) }}
              </div>
            </div>
          </t-form-item>
          <t-form-item :label="$t('page.private_info.remarks')" name="remarks">
            <t-input v-model="privateFormData.remarks" :style="{ width: '100%' }"></t-input>
          </t-form-item>
          <t-form-item style="float: right">
            <t-button variant="outline" @click="privateFormVisible = false">{{ $t('common.close') }}</t-button>
            <t-button theme="primary" type="submit">{{ $t('common.confirm') }}</t-button>
          </t-form-item>
        </t-form>
      </div>
    </t-dialog>

    <!-- 证书文件验证方式设置对话框 -->
    <t-dialog :header="$t('page.sslorder.ssl_http_check_setting')" :visible.sync="sslHttpCheckDialogVisible"
      :width="680" :footer="false">
      <div slot="body">
        <p>{{ $t('page.sslorder.ssl_http_check_desc') }}</p>
        <t-form :data="sslHttpCheckFormData" ref="sslHttpCheckForm" :rules="sslHttpCheckRules"
          @submit="onSubmitSslHttpCheck" :labelWidth="150">
          <t-form-item :label="$t('page.systemconfig.label_configuration_item')" name="item">
            <t-input :style="{ width: '480px' }" v-model="sslHttpCheckFormData.item" disabled></t-input>
          </t-form-item>
          <t-form-item :label="$t('page.systemconfig.label_configuration_value')" name="value">
            <t-select v-model="sslHttpCheckFormData.value" :style="{ width: '480px' }">
              <t-option value="1" :label="$t('page.sslorder.ssl_http_check_strict')"></t-option>
              <t-option value="0" :label="$t('page.sslorder.ssl_http_check_loose')"></t-option>
            </t-select>
            <div class="form-item-tips">{{ $t('page.sslorder.ssl_http_check_tips') }}</div>
          </t-form-item>
          <t-form-item style="float: right">
            <t-button variant="outline" @click="sslHttpCheckDialogVisible = false">{{ $t('common.close') }}</t-button>
            <t-button theme="primary" type="submit">{{ $t('common.confirm') }}</t-button>
          </t-form-item>
        </t-form>
      </div>
    </t-dialog>


    <!-- 添加密钥分组对话框 -->
    <t-dialog :header="$t('page.private_group.button_add_private_group')" :visible.sync="privateGroupFormVisible"
      :width="680" :footer="false">
      <div slot="body">
        <t-form :data="privateGroupFormData" ref="privateGroupForm" :rules="privateGroupRules"
          @submit="onPrivateGroupSubmit" :labelWidth="200">
          <t-form-item :label="$t('page.private_group.private_group_name')" name="private_group_name">
            <t-input v-model="privateGroupFormData.private_group_name" :style="{ width: '480px' }"></t-input>
          </t-form-item>
          <t-form-item :label="$t('page.private_group.private_group_belong_cloud')" name="private_group_belong_cloud">
            <t-input v-model="privateGroupFormData.private_group_belong_cloud" :style="{ width: '480px' }"
              disabled></t-input>
          </t-form-item>
          <t-form-item style="float: right">
            <t-button variant="outline" @click="privateGroupFormVisible = false">{{ $t('common.close') }}</t-button>
            <t-button theme="primary" type="submit">{{ $t('common.confirm') }}</t-button>
          </t-form-item>
        </t-form>
      </div>
    </t-dialog>

    <!-- CA服务器维护对话框 -->
    <t-dialog :header="$t('page.ca_server_info.title')" :visible.sync="caServerMaintenanceVisible" 
      :width="900" :footer="false">
      <div slot="body">
        <div style="margin-bottom: 16px;">
          <t-button @click="handleAddCaServer" theme="success">{{ $t('common.new') }}</t-button>
        </div>
        
        <!-- CA服务器列表表格 -->
        <t-table :columns="caServerColumns" :data="caServerList" :rowKey="'id'" 
          :loading="caServerLoading">
          <template #op="{ row }">
            <a class="t-button-link" @click="handleEditCaServer(row)">{{ $t('common.edit') }}</a>
            <a class="t-button-link" @click="handleDeleteCaServer(row)">{{ $t('common.delete') }}</a>
          </template>
        </t-table>
        
        <div style="text-align: right; margin-top: 16px;">
          <t-button variant="outline" @click="caServerMaintenanceVisible = false">{{ $t('common.close') }}</t-button>
        </div>
      </div>
    </t-dialog>
    <!-- 添加/编辑CA服务器对话框 -->
    <t-dialog :header="caServerFormMode === 'add' ? $t('common.add') : $t('common.edit')"
      :visible.sync="caServerFormVisible" :width="680" :footer="false">
      <div slot="body">
        <t-form :data="caServerFormData" ref="caServerForm" :rules="caServerRules" 
          @submit="onCaServerSubmit" :labelWidth="200">
          <t-form-item :label="$t('page.ca_server_info.ca_server_name')" name="ca_server_name">
            <t-input v-model="caServerFormData.ca_server_name" :style="{ width: '480px' }"
              :disabled="caServerFormMode === 'edit'"></t-input>
          </t-form-item>
          <t-form-item :label="$t('page.ca_server_info.ca_server_address')" name="ca_server_address">
            <t-input v-model="caServerFormData.ca_server_address" :style="{ width: '480px' }"></t-input>
          </t-form-item>
          <t-form-item :label="$t('page.ca_server_info.ca_server_remarks')" name="remarks">
            <t-input v-model="caServerFormData.remarks" :style="{ width: '480px' }"></t-input>
          </t-form-item>
          <t-form-item style="float: right">
            <t-button variant="outline" @click="caServerFormVisible = false">{{ $t('common.close') }}</t-button>
            <t-button theme="primary" type="submit">{{ $t('common.confirm') }}</t-button>
          </t-form-item>
        </t-form>
      </div>
    </t-dialog>
  </div>
</template>

<script lang="ts">
import Vue from 'vue';
import {
  SearchIcon
} from 'tdesign-icons-vue';
import Trend from '@/components/trend/index.vue';
import {
  prefix
} from '@/config/global';
import {
  sslOrderDetailApi, sslOrderAddApi, sslOrderDelApi, sslOrderEditApi, sslOrderListApi
} from '@/apis/sslorder';

import {
  wafPrivateInfoListApi, wafPrivateInfoDelApi, wafPrivateInfoEditApi, wafPrivateInfoAddApi, wafPrivateInfoDetailApi
} from '@/apis/private_info.ts';
import {
  allhost, alldomainbyhostcode, getHostDetail
} from '@/apis/host';
import { get_detail_by_item_api, edit_system_config_api } from '@/apis/systemconfig';
import { hostDisplayLabel as hostLabel } from '@/utils/wafLabels';
import {
  wafPrivateGroupListByBelongCloudApi, wafPrivateGroupAddApi
} from '@/apis/private_group.ts';
import {
   wafCaServerInfoListApi, wafCaServerInfoDelApi, wafCaServerInfoEditApi, wafCaServerInfoAddApi, wafCaServerInfoDetailApi
} from '@/apis/ca_server_info.ts';

const INITIAL_DATA = {
  host_code: "",
  apply_platform: "letsencrypt",
  apply_method: "http01",
  skip_dns_verify: 0,
  apply_dns: "",
  apply_email: "",
  apply_domain: "",
  apply_status: "submitted",
  private_group_name: "default",
  private_group_belong_cloud: "",
};

export default Vue.extend({
  name: 'SslOrderList',
  components: {
    SearchIcon,
    Trend,
  },
  props: {
    //原主机码
    srcHostCode: {
      type: String,
      default: ''
    }
  },
  data() {
    return {
      addFormVisible: false,
      editFormVisible: false,
      confirmVisible: false,
      formData: {
        ...INITIAL_DATA
      },
      formEditData: {
        ...INITIAL_DATA
      },
      rules: {
        host_code: [{
          required: true,
          message: this.$t('common.placeholder') + this.$t('page.sslorder.label_website'),
          type: 'error'
        }],
        apply_email: [
          {
            required: true,
            message: this.$t('common.select_placeholder') + this.$t('page.sslorder.label_apply_email'),
            type: 'error'
          }
        ],
        apply_domain: [
          {
            required: true,
            message: this.$t('common.select_placeholder') + this.$t('page.sslorder.label_apply_domain'),
            type: 'error'
          }
        ]
      },
      dataLoading: false,
      data: [], // 列表数据信息
      private_data: [],// 私有信息
      privateGroupList: [], // 密钥分组列表
      // 私钥信息表单
      privateFormVisible: false,
      privateFormMode: 'add', // 'add' 或 'edit'
      privateFormData: {
        private_group_name: '',
        private_group_belong_cloud: "",
        private_key: '',
        private_value: '',
        remarks: ''
      },
      privateRules: {
        private_key: [{
          required: true,
          message: this.$t('common.placeholder') + this.$t('page.private_info.private_key'),
          type: 'error'
        }],
        private_value: [{
          required: true,
          message: this.$t('common.placeholder') + this.$t('page.private_info.private_value'),
          type: 'error'
        }]
      },
      //分组
      privateGroupFormVisible: false,
      privateGroupTargetForm: 'add',
      privateGroupFormData: {
        private_group_name: '',
        private_group_belong_cloud: ''
      },
      privateGroupRules: {
        private_group_name: [{
          required: true,
          message: this.$t('common.placeholder') + this.$t('page.private_group.private_group_name'),
          type: 'error'
        }],
        private_group_belong_cloud: [{
          required: true,
          message: this.$t('common.placeholder') + this.$t('page.private_group.private_group_belong_cloud'),
          type: 'error'
        }]
      },
      selectedRowKeys: [],
      columns: [
        {
          align: 'left',
          width: 200,
          colKey: 'op',
          title: this.$t('common.op'),
        },

        {
          title: this.$t('page.sslorder.label_website'),
          align: 'left',
          width: 250,
          ellipsis: true,
          colKey: 'host_code',
        },
        {
          title: this.$t('page.sslorder.label_apply_status'),
          align: 'left',
          width: 100,
          ellipsis: true,
          colKey: 'apply_status',
        },
        {
          title: this.$t('page.sslorder.label_result_error'),
          align: 'left',
          width: 100,
          ellipsis: true,
          colKey: 'result_error',
        },
        {
          title: this.$t('page.sslorder.label_apply_platform'),
          align: 'left',
          width: 250,
          ellipsis: true,
          colKey: 'apply_platform',
        },
        {
          title: this.$t('page.sslorder.label_apply_method'),
          width: 200,
          ellipsis: true,
          colKey: 'apply_method',
        },
        {
          title: this.$t('page.sslorder.label_apply_dns'),
          width: 200,
          ellipsis: true,
          colKey: 'apply_dns',
        },
        {
          title: this.$t('page.sslorder.label_private_group'),
          width: 200,
          ellipsis: true,
          colKey: 'private_group_name',
        },
        {
          title: this.$t('page.sslorder.label_apply_email'),
          width: 200,
          ellipsis: true,
          colKey: 'apply_email',
        },
        {
          title: this.$t('page.sslorder.label_apply_domain'),
          width: 200,
          ellipsis: true,
          colKey: 'apply_domain',
        },
        {
          title: this.$t('common.create_time'),
          width: 200,
          ellipsis: true,
          colKey: 'create_time',
          sorter: true
        },
        {
          title: "id",
          align: 'left',
          width: 250,
          ellipsis: true,
          colKey: 'id',
        },
      ],
      rowKey: 'id',
      tableLayout: 'auto',
      verticalAlign: 'top',
      hover: true,
      pagination: {
        total: 0,
        current: 1,
        pageSize: 10
      },
      searchformData: {
        apply_domain: '',
        host_code: '',
      },
      deleteIdx: -1,
      //主机字典
      host_dic: {},
      //文件验证(http01)时，所选主机是否具备80端口（主端口或绑定更多端口）
      addHost80Ok: true,
      editHost80Ok: true,
      sslHttpCheckDialogVisible: false,
      sslHttpCheckFormData: {
        item: 'sslhttp_check',
        value: '1',
        remarks: '证书文件验证：本地挑战文件始终优先；本项仅控制本地无挑战文件且后端返回非404/301/302时是否写告警'
      },
      sslHttpCheckRules: {
        item: [{ required: true, message: this.$t('page.systemconfig.label_configuration_item'), type: 'error' }],
        value: [{ required: true, message: this.$t('page.systemconfig.label_configuration_value'), type: 'error' }]
      },
      //订单状态
      sslorder_status_type: [
        {
          label: this.$t('page.sslorder.sslorder_status_type.submitted'),
          value: 'submitted'
        }, {
          label: this.$t('page.sslorder.sslorder_status_type.applying'),
          value: 'applying'
        },
        {
          label: this.$t('page.sslorder.sslorder_status_type.fail'),
          value: 'fail'
        },
        {
          label: this.$t('page.sslorder.sslorder_status_type.success'),
          value: 'success'
        },
        {
          label: this.$t('page.sslorder.sslorder_status_type.renewed'),
          value: 'renewed'
        },
        {
          label: this.$t('page.sslorder.sslorder_status_type.expired'),
          value: 'expired'
        },
      ],
      //平台类型
      sslorder_platform_type: [ ],
      //申请方式
      sslorder_apply_method_type: [
        {
          label: this.$t('page.sslorder.sslorder_apply_method_type.http01'),
          value: 'http01'
        },
        {
          label: this.$t('page.sslorder.sslorder_apply_method_type.dns01'),
          value: 'dns01'
        },
      ],
      sslorder_apply_dns_type: [
        {
          label: this.$t('page.sslorder.sslorder_apply_dns_type.aliyun'),
          value: 'alidns'
        },
        {
          label: this.$t('page.sslorder.sslorder_apply_dns_type.huaweicloud'),
          value: 'huaweicloud'
        },
        {
          label: this.$t('page.sslorder.sslorder_apply_dns_type.tencentcloud'),
          value: 'tencentcloud'
        },
        {
          label: this.$t('page.sslorder.sslorder_apply_dns_type.cloudflare'),
          value: 'cloudflare'
        },
        {
          label: this.$t('page.sslorder.sslorder_apply_dns_type.baiducloud'),
          value:'baiducloud'
        }

      ],
      dns_env: {
        alidns: [
          {
            value: 'ALICLOUD_ACCESS_KEY',
            label: this.$t('page.sslorder.sslorder_apply_dns_config.alidns.access_key'),
          },
          {
            value: 'ALICLOUD_SECRET_KEY',
            label: this.$t('page.sslorder.sslorder_apply_dns_config.alidns.secret_key'),
          },
          {
            value: 'ALICLOUD_SECURITY_TOKEN',
            label: this.$t('page.sslorder.sslorder_apply_dns_config.alidns.security_token'),
          }
        ],
        huaweicloud: [
          {
            value: 'HUAWEICLOUD_ACCESS_KEY_ID',
            label: this.$t('page.sslorder.sslorder_apply_dns_config.huaweicloud.access_key'),
          },
          {
            value: 'HUAWEICLOUD_SECRET_ACCESS_KEY',
            label: this.$t('page.sslorder.sslorder_apply_dns_config.huaweicloud.secret_key'),
          },
          {
            value: 'HUAWEICLOUD_REGION',
            label: this.$t('page.sslorder.sslorder_apply_dns_config.huaweicloud.region'),
          }
        ],
        tencentcloud: [
          {
            value: 'TENCENTCLOUD_SECRET_ID',
            label: this.$t('page.sslorder.sslorder_apply_dns_config.tencentcloud.secret_id'),
          }, {
            value: 'TENCENTCLOUD_SECRET_KEY',
            label: this.$t('page.sslorder.sslorder_apply_dns_config.tencentcloud.secret_key'),
          }
        ],
        cloudflare: [
          {
            value: 'CF_DNS_API_TOKEN',
            label: this.$t('page.sslorder.sslorder_apply_dns_config.cloudflare.dns_api_token'),
          }
        ],
        baiducloud:[
          {
            value:'BAIDUCLOUD_ACCESS_KEY_ID',
            label:this.$t('page.sslorder.sslorder_apply_dns_config.baiducloud.access_key')
          },
          {
            value:'BAIDUCLOUD_SECRET_ACCESS_KEY',
            label:this.$t('page.sslorder.sslorder_apply_dns_config.baiducloud.secret_key')
          }
        ]
      },
      // CA服务器维护相关 
      caServerMaintenanceVisible: false, 
      caServerFormVisible: false,
      caServerFormMode: 'add', // 'add' 或 'edit'
      caServerList: [],
      caServerLoading: false,
      caServerFormData: {
        ca_server_name: '',
        ca_server_address: '',
        remarks: ''
      },
      caServerRules: {
        ca_server_name: [{
          required: true,
          message: this.$t('common.placeholder') + this.$t('page.ca_server_info.ca_server_name'),
          type: 'error'
        }],
        ca_server_address: [{
          required: true,
          message: this.$t('common.placeholder') + this.$t('page.ca_server_info.ca_server_address'),
          type: 'error'
        }],
        remarks: [{
          required: true,
          message: this.$t('common.placeholder') + this.$t('page.ca_server_info.ca_server_remarks'),
          type: 'error'
        }]
      },
      caServerColumns: [
        {
          align: 'left',
          width: 120,
          colKey: 'op',
          title: this.$t('common.op'),
        },
        {
          title: this.$t('page.ca_server_info.ca_server_name'),
          align: 'left',
          width: 200,
          colKey: 'ca_server_name',
        },
        {
          title: this.$t('page.ca_server_info.ca_server_address'),
          align: 'left',
          width: 300,
          colKey: 'ca_server_address',
        },
        {
          title: this.$t('page.ca_server_info.ca_server_remarks'),
          align: 'left',
          width: 200,
          colKey: 'remarks',
        }
      ],
      //END Data
    };
  },
  computed: {
    confirmBody() {
      if (this.deleteIdx > -1) {
        return this.$t('common.confirm_delete');
      }
      return '';
    },
  },
  created() {
  },
  mounted() {
    this.reloadInitData();
  },
  watch: {
    // 监听srcHostCode变化，重新加载数据
    srcHostCode: {
      handler(newVal, oldVal) {
        if (newVal !== oldVal) {
          console.log('srcHostCode changed:', oldVal, '->', newVal);
          // 重置分页到第一页
          this.pagination.current = 1;
          // 重新加载数据
          this.reloadInitData();
        }
      },
      immediate: false // 不需要立即执行，因为mounted已经会执行一次
    }
  },
  methods: {
    hostDisplayLabel(raw: any) {
      return hostLabel(raw);
    },
    isGlobalHostLabel(raw: any) {
      const s = String(raw ?? '').trim();
      if (!s) return false;
      return (
        s === '全局网站:0' ||
        s.startsWith('全局网站') ||
        s.startsWith(hostLabel('全局网站:0')) ||
        /^(Global site|All sites)/i.test(s)
      );
    },
    //初始化数据
    reloadInitData(){
        this.loadHostList().then(() => {
              this.getList("");
              this.getPrivateList("")
              // 加载CA服务器信息
              this.loadCaServerList();
        });
    },
    // 处理CA服务器维护
    handleCaServerMaintenance() {
      this.loadCaServerListForMaintenance();
      this.caServerMaintenanceVisible = true;
    },

    // 加载CA服务器列表用于维护
    loadCaServerListForMaintenance() {
      this.caServerLoading = true;
      wafCaServerInfoListApi({
        pageSize: 100,
        pageIndex: 1
      })
      .then((res) => {
        if (res.code === 0 && res.data && res.data.list) {
          this.caServerList = res.data.list;
        } else {
          this.caServerList = [];
          this.$message.warning(res.msg || this.$t('common.tips.get_failed'));
        }
      })
      .catch((e) => {
        console.error('failed to load CA server list:', e);
        this.caServerList = [];
        this.$message.error(this.$t('common.tips.api_error'));
      })
      .finally(() => {
        this.caServerLoading = false;
      });
    },
    // 处理添加CA服务器
    handleAddCaServer() {
      this.caServerFormMode = 'add';
      this.caServerFormData = {
        ca_server_name: '',
        ca_server_address: '',
        remarks: ''
      };
      this.caServerFormVisible = true;
    },

    // 处理编辑CA服务器
    handleEditCaServer(row) {
      this.caServerFormMode = 'edit';
      this.caServerFormData = { ...row };
      this.caServerFormVisible = true;
    },

    // 处理删除CA服务器
    handleDeleteCaServer(row) {
      // 检查是否为letsencrypt，不允许删除
      if (row.ca_server_name === 'letsencrypt') {
        this.$message.warning(this.$t('page.sslorder.ca_server_letsencrypt_cannot_op'));
        return;
      }
      
      const confirmDialog = this.$dialog.confirm({
        header: this.$t('common.confirm_delete'),
        body: this.$t('common.data_delete_warning'),
        confirmBtn: {
          theme: 'danger',
          content: this.$t('common.confirm')
        },
        cancelBtn: {
          theme: 'default', 
          content: this.$t('common.cancel')
        },
        onConfirm: () => {
          this.deleteCaServer(row.id);
          confirmDialog.hide(); // 手动关闭弹窗
        }
      });
    },

    // 删除CA服务器
    deleteCaServer(id) {
      wafCaServerInfoDelApi({ id })
        .then((res) => {
          if (res.code === 0) {
            this.$message.success(res.msg || this.$t('common.tips.delete_success'));
            this.loadCaServerListForMaintenance();
            this.loadCaServerList(); // 刷新下拉选项
          } else {
            this.$message.warning(res.msg || this.$t('common.tips.delete_failed'));
          }
        })
        .catch((e) => {
          console.error('failed to delete CA server:', e);
          this.$message.error(this.$t('common.tips.delete_failed'));
        });
    },

    // 提交CA服务器表单
    onCaServerSubmit({ result, firstError }) {
      if (!firstError) {
        if (this.caServerFormMode === 'add') {
          // 添加新CA服务器
          wafCaServerInfoAddApi({ ...this.caServerFormData })
            .then((res) => {
              if (res.code === 0) {
                this.$message.success(res.msg || this.$t('common.tips.save_success'));
                this.caServerFormVisible = false; 
                this.loadCaServerListForMaintenance();
                this.loadCaServerList(); // 刷新下拉选项
              } else {
                this.$message.warning(res.msg || this.$t('common.tips.save_failed'));
              }
            })
            .catch((e) => {
              console.error('failed to add CA server:', e);
              this.$message.error(this.$t('common.tips.save_failed'));
            });
        } else {
          // 编辑CA服务器
          wafCaServerInfoEditApi({ ...this.caServerFormData })
            .then((res) => {
              if (res.code === 0) {
                this.$message.success(res.msg || this.$t('common.tips.save_success'));
                this.caServerFormVisible = false; 
                this.loadCaServerListForMaintenance();
                this.loadCaServerList(); // 刷新下拉选项
              } else {
                this.$message.warning(res.msg || this.$t('common.tips.save_failed'));
              }
            })
            .catch((e) => {
              console.error('failed to edit CA server:', e);
              this.$message.error(this.$t('common.tips.save_failed'));
            });
        }
      } else {
        console.log('Errors: ', result);
        this.$message.warning(firstError);
      }
    },
    // 加载CA服务器列表
    loadCaServerList() {
      let that = this;
      wafCaServerInfoListApi({
        pageSize: 100,
        pageIndex: 1
      })
      .then((res) => {
        if (res.code === 0 && res.data && res.data.list) {
          // 将CA服务器信息转换为下拉选项格式
          that.sslorder_platform_type = res.data.list.map(item => ({
            value: item.ca_server_name, // 使用ca_server_name作为键值
            label: item.remarks || item.ca_server_name // 使用remarks作为显示文本，如果remarks为空则使用ca_server_name
          }));
          
          // 如果没有CA服务器数据，保留默认的letsencrypt选项
          if (that.sslorder_platform_type.length === 0) {
            that.sslorder_platform_type = [
              {
                label: that.$t('page.sslorder.sslorder_platform_type.letsencrypt'),
                value: 'letsencrypt'
              }
            ];
          }
        } else {
          console.error('获取CA服务器列表失败:', res.msg);
          // 失败时使用默认选项
          that.sslorder_platform_type = [
            {
              label: that.$t('page.sslorder.sslorder_platform_type.letsencrypt'),
              value: 'letsencrypt'
            }
          ];
        }
      })
      .catch((e) => {
        console.error('failed to load CA server list:', e);
        // 异常时使用默认选项
        that.sslorder_platform_type = [
          {
            label: that.$t('page.sslorder.sslorder_platform_type.letsencrypt'),
            value: 'letsencrypt'
          }
        ];
      });
    },
    // 处理添加密钥分组
    handleAddPrivateGroup(cloudType, targetForm = 'add') {
      this.privateGroupTargetForm = targetForm;
      this.privateGroupFormData = {
        private_group_name: '',
        private_group_belong_cloud: cloudType
      };
      this.privateGroupFormVisible = true;
    },

    // 提交密钥分组表单
    onPrivateGroupSubmit({ result, firstError }) {
      let that = this;
      if (!firstError) {
        const createdGroupName = this.privateGroupFormData.private_group_name;
        const cloudType = this.privateGroupFormData.private_group_belong_cloud;
        wafPrivateGroupAddApi({ ...this.privateGroupFormData })
          .then((res) => {
            if (res.code === 0) {
              that.$message.success(res.msg || that.$t('common.tips.save_success'));
              that.privateGroupFormVisible = false;
              // 刷新分组列表并选中刚新建的分组
              that.getPrivateGroupList(cloudType, that.privateGroupTargetForm, createdGroupName);
            } else {
              that.$message.warning(res.msg || that.$t('common.tips.save_failed'));
            }
          })
          .catch((e) => {
            console.error('failed to add key group:', e);
            that.$message.error(that.$t('common.tips.save_failed'));
          });
      } else {
        console.log('Errors: ', result);
        that.$message.warning(firstError);
      }
    },
    // 处理DNS服务商变更 
    handleDnsChange(value, targetForm = 'add') {
      const target = targetForm === 'edit' ? this.formEditData : this.formData;
      if (value) {
        // 获取对应云服务商的密钥分组列表
        this.getPrivateGroupList(value, targetForm);
        // 同时刷新私钥列表
        this.getPrivateList("");
      } else {
        this.privateGroupList = [];
        target.private_group_name = '';
      }
    },

    // 获取密钥分组列表 
    getPrivateGroupList(cloudType, targetForm = 'add', preferredGroupName = '') {
      wafPrivateGroupListByBelongCloudApi({
        private_group_belong_cloud: cloudType,
        pageSize: 100,
        pageIndex: 1
      }).then(res => {
        const target = targetForm === 'edit' ? this.formEditData : this.formData;
        if (target.apply_dns !== cloudType) {
          return;
        }
        if (res.code === 0) {
          this.privateGroupList = res.data.list || [];
          console.log("getPrivateGroupList", this.privateGroupList);
          const groupNames = this.privateGroupList.map(item => item.private_group_name);
          if (preferredGroupName && groupNames.includes(preferredGroupName)) {
            target.private_group_name = preferredGroupName;
          } else if (target.private_group_name && groupNames.includes(target.private_group_name)) {
            // 保留当前已选分组（如续期订单的原自定义分组）
          } else if (this.privateGroupList.length > 0) {
            target.private_group_name = this.privateGroupList[0].private_group_name;
          } else {
            target.private_group_name = '';
          }
        } else {
          this.$message.warning(res.msg || this.$t('common.tips.get_failed'));
        }
      }).catch(err => {
        console.error('failed to load key groups:', err);
        this.$message.error(this.$t('common.tips.get_failed'));
      });
    },
    // 处理证书文件验证方式设置
    handleSslHttpCheck() {
      // 获取当前配置
      get_detail_by_item_api({ item: 'sslhttp_check' }).then(res => {
        if (res.code === 0 && res.data) {
          this.sslHttpCheckFormData = res.data;
        } else {
          // 如果没有找到配置，使用默认值
          this.sslHttpCheckFormData = {
            item: 'sslhttp_check',
            value: '1',
            remarks: '证书文件验证：本地挑战文件始终优先；本项仅控制本地无挑战文件且后端返回非404/301/302时是否写告警'
          };
        }
        this.sslHttpCheckDialogVisible = true;
      }).catch(err => {
        console.error('failed to load cert file verification config:', err);
        this.$message.error(this.$t('common.tips.api_error'));
      });
    },

    // 提交证书文件验证方式设置
    onSubmitSslHttpCheck({ validateResult }) {
      if (validateResult === true) {
        edit_system_config_api(this.sslHttpCheckFormData).then(res => {
          if (res.code === 0) {
            this.$message.success(this.$t('common.tips.save_success'));
            this.sslHttpCheckDialogVisible = false;
          } else {
            this.$message.error(res.msg || this.$t('common.tips.save_failed'));
          }
        }).catch(err => {
          console.error('failed to save cert file verification config:', err);
          this.$message.error(this.$t('common.tips.save_failed'));
        });
      }
    },
    getPrivateKeyTip(keyName) {
      if (!keyName) {
        return '';
      }
      const tipKey = `page.private_info.key_tips.${keyName}`;
      return this.$te(tipKey) ? this.$t(tipKey) : '';
    },
    // 处理私钥信息
    handlePrivateInfo(keyName, cloudType, groupName,action) {
      console.log(`处理云 ${cloudType}  分组 ${groupName} 私钥信息: ${keyName}, 操作类型: ${action}`);

      if (action === 'edit') {
        // 编辑现有私钥
        const privateInfo = this.private_data.find(item => item.private_key === keyName&& 
        item.private_group_belong_cloud === cloudType &&
        item.private_group_name === groupName);
        if (privateInfo) {
          this.privateFormMode = 'edit';
          this.privateFormData = { ...privateInfo };
          this.privateFormVisible = true;
        } else {
          this.$message.warning(this.$t('common.data_not_found'));
        }
      } else {
        // 添加新私钥
        this.privateFormMode = 'add';
        this.privateFormData = {
          private_group_belong_cloud:cloudType,
          private_group_name: groupName,
          private_key: keyName,
          private_value: '',
          remarks: ''
        };
        this.privateFormVisible = true;
      }
    },

    // 删除已配置的私钥信息（带二次确认弹窗）
    handleDeletePrivateInfo(keyName, cloudType, groupName) {
      const privateInfo = this.private_data.find(item =>
        item.private_key === keyName &&
        item.private_group_belong_cloud === cloudType &&
        item.private_group_name === groupName
      );
      if (!privateInfo) {
        this.$message.warning(this.$t('common.data_not_found'));
        return;
      }
      const confirmDialog = this.$dialog.confirm({
        header: this.$t('common.confirm_delete'),
        body: `${this.$t('common.data_delete_warning')} (${groupName} / ${keyName})`,
        confirmBtn: {
          theme: 'danger',
          content: this.$t('common.confirm')
        },
        cancelBtn: {
          theme: 'default',
          content: this.$t('common.cancel')
        },
        onConfirm: () => {
          wafPrivateInfoDelApi({ id: privateInfo.id })
            .then((res) => {
              if (res.code === 0) {
                this.$message.success(res.msg || this.$t('common.tips.delete_success'));
                this.getPrivateList("");
              } else {
                this.$message.warning(res.msg || this.$t('common.tips.delete_failed'));
              }
            })
            .catch((e) => {
              console.error('failed to delete private key:', e);
              this.$message.error(this.$t('common.tips.delete_failed'));
            })
            .finally(() => {
              confirmDialog.hide();
            });
        }
      });
    },
    // 提交私钥信息表单
    onPrivateSubmit({ result, firstError }) {
      let that = this;
      if (!firstError) {
        if (this.privateFormMode === 'add') {
          // 添加新私钥
          wafPrivateInfoAddApi({ ...this.privateFormData })
            .then((res) => {
              if (res.code === 0) {
                that.$message.success(res.msg);
                that.privateFormVisible = false;
                // 刷新私钥列表
                that.getPrivateList("");
              } else {
                that.$message.warning(res.msg);
              }
            })
            .catch((e) => {
              console.log(e);
            });
        } else {
          // 编辑私钥
          wafPrivateInfoEditApi({ ...this.privateFormData })
            .then((res) => {
              if (res.code === 0) {
                that.$message.success(res.msg);
                that.privateFormVisible = false;
                // 刷新私钥列表
                that.getPrivateList("");
              } else {
                that.$message.warning(res.msg);
              }
            })
            .catch((e) => {
              console.log(e);
            });
        }
      } else {
        console.log('Errors: ', result);
        that.$message.warning(firstError);
      }
    },
    // 检查是否已配置特定的私有密钥 
    hasPrivateKey(keyName, cloudType, groupName) {
      return this.private_data.some(item =>
        item.private_key === keyName &&
        item.private_group_belong_cloud === cloudType &&
        item.private_group_name === groupName
      );
    },
    getPrivateList(keyword) {
      let that = this
      wafPrivateInfoListApi({
        pageSize: 100,
        pageIndex: 1,
      })
        .then((res) => {
          let resdata = res
          console.log(resdata)
          if (resdata.code === 0) {

            that.private_data = resdata.data.list ?? [];
            console.log("private_data", this.private_data)
          }
        })
        .catch((e: Error) => {
          console.log(e);
        })
        .finally(() => {
        });
    },
    // 检测所选主机是否具备80端口（主端口 或 绑定更多端口，逗号分隔），与后端 check80Port 保持一致
    evalHost80(hostCode) {
      return new Promise((resolve) => {
        if (!hostCode) {
          resolve(true);
          return;
        }
        getHostDetail({ code: hostCode })
          .then((res) => {
            if (res.code === 0 && res.data) {
              const port = res.data.port;
              const morePort = res.data.bind_more_port || '';
              const has80 = port === 80
                || String(morePort).split(',').map(p => p.trim()).indexOf('80') !== -1;
              resolve(has80);
            } else {
              resolve(true); // 拿不到详情时不打扰用户，交由后端提交时兜底校验
            }
          })
          .catch((e) => {
            console.log(e);
            resolve(true);
          });
      });
    },
    // 新建：所选主机的80端口检测（仅驱动右侧静态提示，不弹窗）
    checkAddHost80() {
      this.evalHost80(this.formData.host_code).then((ok) => {
        this.addHost80Ok = ok;
      });
    },
    // 续期：所选主机的80端口检测（仅驱动右侧静态提示，不弹窗）
    checkEditHost80() {
      this.evalHost80(this.formEditData.host_code).then((ok) => {
        this.editHost80Ok = ok;
      });
    },
    // 新建：申请方式变更
    handleApplyMethodChange(value) {
      if (value === 'http01') {
        this.checkAddHost80();
      }
    },
    // 续期：申请方式变更
    handleApplyMethodChangeEdit(value) {
      if (value === 'http01') {
        this.checkEditHost80();
      }
    },
    // 续期：主机变更
    changeHostCodeEdit(hostCode) {
      if (hostCode) {
        this.checkEditHost80();
      } else {
        this.editHost80Ok = true;
      }
    },
    changeHostCode(hostCode) {
      console.log("changeHostCode", hostCode)
      // 同步检测该主机是否具备80端口（供文件验证方式提示）
      if (hostCode) {
        this.checkAddHost80();
      } else {
        this.addHost80Ok = true;
      }
      if (hostCode != "") {
        alldomainbyhostcode({ code: hostCode })
          .then((res) => {
            console.log("changeHostCode ", res)
            console.log("changeHostCode ", res.code === 0)
            if (res.code === 0) {
              // 提取所有的label并过滤掉空值
              let labels = res.data
                .map(item => item.label) // 提取所有label
                .filter(label => label); // 过滤掉空字符串或不存在的值
              // 将所有的非空label用逗号连接起来
              let labelsString = labels.join(',');
              this.formData.apply_domain = labelsString;
            } else {
              this.$message.warning(res.msg);
            }
          }).catch((error) => {
            console.log(error)
          })
      }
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
                const item = host_options[i];
                const rawLabel = String(item.label ?? '').trim();
                // SSL 申请不针对全局网站（兼容旧中文标签与本地化标签）
                const isGlobal =
                  item.global_host === 1 ||
                  item.pre_host === '全局网站:0' ||
                  this.isGlobalHostLabel(rawLabel);
                if (isGlobal) continue;
                this.host_dic[item.value] = item.label;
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
    rehandlePageChange(curr, pageInfo) {
      this.pagination.current = curr.current
      if (this.pagination.pageSize != curr.pageSize) {
        this.pagination.current = 1
        this.pagination.pageSize = curr.pageSize
      }
      this.getList("")
    },
    getList(keyword) {
      let that = this;
      that.searchformData.host_code = this.srcHostCode
      sslOrderListApi({
        pageSize: that.pagination.pageSize,
        pageIndex: that.pagination.current,
        ...that.searchformData
      })
        .then((res) => {
          let resdata = res;
          if (resdata.code === 0) {
            this.data = resdata.data.list ?? [];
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
    },
    handleAdd() {
      this.addFormVisible = true;
      this.formData = { ...INITIAL_DATA };
      console.log("mounted sslorder,srchostCode", this.srcHostCode)
      if (this.srcHostCode != "") {
        this.formData.host_code = this.srcHostCode;
        this.changeHostCode(this.srcHostCode)
      }
    },
    onSubmit({
      result,
      firstError
    }): void {
      let that = this;
      if (!firstError) {

        // 如果是http01方式,域名不能包含通配符
        if (this.formData.apply_method == "http01") {
          if (this.formData.apply_domain.indexOf("*") != -1) {
            that.$message.warning(that.$t('page.sslorder.error_domain_not_match_method'));
            return
          }
        }
        // 如果是dns方式,apply_dns不能为空
        if (this.formData.apply_method == "dns01") {
          if (!this.formData.apply_dns) {
            that.$message.warning(that.$t('common.select_placeholder') + that.$t('page.sslorder.label_apply_dns'));
            return
          }
        }
        sslOrderAddApi({
          ...this.formData,
        })
          .then((res) => {
            if (res.code === 0) {
              that.getList('');
              that.$message.success('添加成功');
              that.addFormVisible = false;
            } else {
              that.$message.warning(res.msg);
            }
          });
      }
    },
    handleClickEdit(slotProps) {
      const {
        row
      } = slotProps;
      this.formEditData = {
        ...row,
        skip_dns_verify: row.skip_dns_verify ?? 0
      };
      if (row.apply_method === 'dns01' && row.apply_dns) {
        this.getPrivateGroupList(row.apply_dns, 'edit', row.private_group_name);
      }
      // 文件验证方式：检测该主机是否具备80端口
      this.editHost80Ok = true;
      if (row.apply_method === 'http01' && row.host_code) {
        this.checkEditHost80();
      }
      this.editFormVisible = true;
    },
    onSubmitEdit({
      result,
      firstError
    }): void {
      let that = this;
      if (!firstError) {
        this.formEditData.apply_status = "renewed"
        sslOrderEditApi({
          ...this.formEditData,
        })
          .then((res) => {
            if (res.code === 0) {
              that.getList('');
              that.$message.success('已发起续期');
              that.editFormVisible = false;
            } else {
              that.$message.warning(res.msg);
            }
          });
      }
    },
    handleClickDelete(slotProps) {
      const {
        row
      } = slotProps;
      this.deleteIdx = row.id;
      this.confirmVisible = true;
    },
    onConfirmDelete() {
      let that = this;
      sslOrderDelApi({
        id: this.deleteIdx
      })
        .then((res) => {
          if (res.code === 0) {
            that.getList('');
            that.$message.success('删除成功');
            that.confirmVisible = false;
            that.deleteIdx = -1;
          }
        });
    },
    onCancel() {
      this.confirmVisible = false;
      this.deleteIdx = -1;
    },
    onClickCloseBtn() {
      this.addFormVisible = false;
    },
    onClickCloseEditBtn() {
      this.editFormVisible = false;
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

.highlight-link {
  color: #e34d59;
  /* 红色 */
  cursor: pointer;
  font-weight: bold;
}

.highlight-link:hover {
  text-decoration: underline;
}
</style>
