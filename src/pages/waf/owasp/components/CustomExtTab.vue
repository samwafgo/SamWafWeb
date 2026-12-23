<template>
  <div class="custom-ext-wrap">
    <t-alert theme="info" :message="$t('page.owasp.custom_ext.banner')" style="margin-bottom: 12px" />
    <t-alert
      v-if="engineMode === 'DetectionOnly'"
      theme="warning"
      :message="$t('page.owasp.custom_ext.detection_only_tip')"
      style="margin-bottom: 12px"
    />

    <div class="custom-ext-layout">
      <!-- 左侧文件清单 -->
      <div class="custom-ext-sidebar">
        <div class="sidebar-head">
          <span class="sidebar-title">{{ $t('page.owasp.custom_ext.file_list_title') }}</span>
          <t-button theme="primary" size="small" @click="openNewDialog">
            + {{ $t('page.owasp.custom_ext.new_file') }}
          </t-button>
        </div>

        <div v-if="loading" style="padding: 20px 0; text-align: center;">
          <t-loading size="small" />
        </div>
        <div v-else class="file-list">
          <div
            v-for="f in files"
            :key="f.name"
            class="file-item"
            :class="{ active: activeFile && activeFile.name === f.name }"
            @click="selectFile(f)"
          >
            <div class="file-item-top">
              <span class="file-name">{{ f.name }}</span>
              <t-tag v-if="f.system_managed" theme="default" variant="light" size="small">
                {{ $t('page.owasp.custom_ext.system_readonly') }}
              </t-tag>
              <t-tag v-else-if="f.read_only" theme="warning" variant="light" size="small">
                {{ $t('page.owasp.custom_ext.legacy_readonly') }}
              </t-tag>
              <t-switch
                v-else
                :value="f.enabled"
                size="small"
                @click.native.stop
                @change="(val) => onToggleFile(f, val)"
              />
            </div>
            <div class="file-item-meta">
              <span>{{ $t('page.owasp.custom_ext.rule_count', { n: f.rule_count }) }}</span>
              <span v-if="!f.system_managed && !f.read_only">
                · {{ f.enabled ? $t('page.owasp.custom_ext.status_enabled') : $t('page.owasp.custom_ext.status_disabled') }}
              </span>
            </div>
          </div>
        </div>
      </div>

      <!-- 右侧编辑区 -->
      <div class="custom-ext-editor">
        <template v-if="activeFile">
          <div class="editor-head">
            <div class="editor-title-group">
              <strong class="editor-filename">{{ activeFile.name }}</strong>
              <t-tag v-if="activeFile.system_managed" theme="default" variant="light" size="small">
                {{ $t('page.owasp.custom_ext.system_readonly') }}
              </t-tag>
              <t-tag v-else-if="activeFile.read_only" theme="warning" variant="light" size="small">
                {{ $t('page.owasp.custom_ext.legacy_readonly') }}
              </t-tag>
              <t-tag v-else :theme="activeFile.enabled ? 'success' : 'warning'" variant="light" size="small">
                {{ activeFile.enabled ? $t('page.owasp.custom_ext.status_enabled') : $t('page.owasp.custom_ext.status_disabled') }}
              </t-tag>
            </div>
            <div v-if="!activeFile.read_only" class="editor-head-ops">
              <t-popconfirm
                :content="$t('page.owasp.custom_ext.delete_confirm', { name: activeFile.name })"
                @confirm="onDeleteFile"
              >
                <t-button theme="danger" variant="outline" size="small">
                  {{ $t('page.owasp.custom_ext.delete_btn') }}
                </t-button>
              </t-popconfirm>
            </div>
          </div>

          <t-textarea
            v-model="editorContent"
            :readonly="activeFile.read_only"
            :autosize="{ minRows: 14, maxRows: 26 }"
            class="seclang-textarea"
          />

          <t-alert
            v-if="checkResult"
            :theme="checkResult.ok ? 'success' : 'error'"
            :message="checkResult.msg"
            style="margin-top: 10px"
          />

          <div class="editor-foot">
            <span class="id-hint">{{ $t('page.owasp.custom_ext.id_hint') }}</span>
            <div v-if="!activeFile.read_only" class="editor-foot-ops">
              <t-button variant="outline" :loading="validating" @click="onValidate">
                {{ $t('page.owasp.custom_ext.validate_btn') }}
              </t-button>
              <t-button theme="primary" :loading="saving" @click="onSave">
                {{ $t('page.owasp.custom_ext.save_btn') }}
              </t-button>
            </div>
          </div>
        </template>
        <div v-else class="empty-tip">{{ $t('page.owasp.custom_ext.empty_select') }}</div>
      </div>
    </div>

    <!-- 新建扩展文件弹窗 -->
    <t-dialog
      :header="$t('page.owasp.custom_ext.new_file_title')"
      :visible.sync="newDialogVisible"
      width="560px"
      @confirm="onConfirmNewFile"
      @close="newDialogVisible = false"
    >
      <t-form :data="newForm" :label-width="90">
        <t-form-item :label="$t('page.owasp.custom_ext.new_file_name_label')">
          <t-input v-model="newForm.name" :placeholder="$t('page.owasp.custom_ext.new_file_name_ph')" />
        </t-form-item>
      </t-form>
    </t-dialog>
  </div>
</template>

<script lang="ts">
import Vue from 'vue';
import {
  owaspCustomFilesListApi,
  owaspCustomFileValidateApi,
  owaspCustomFileSaveApi,
  owaspCustomFileToggleApi,
  owaspCustomFileDeleteApi,
} from '@/apis/owasp';

export default Vue.extend({
  name: 'OwaspCustomExtTab',
  props: {
    initFile: {
      type: String,
      default: '',
    },
  },
  data() {
    return {
      loading: false,
      validating: false,
      saving: false,
      engineMode: '',
      files: [] as any[],
      activeFile: null as any,
      editorContent: '',
      checkResult: null as { ok: boolean; msg: string } | null,
      newDialogVisible: false,
      newForm: {
        name: '30-local-exclusions.conf',
      },
    };
  },
  mounted() {
    this.loadFiles(this.initFile);
  },
  methods: {
    async loadFiles(preferredName = '') {
      this.loading = true;
      try {
        const res = await owaspCustomFilesListApi();
        if (res.code === 0 && res.data) {
          this.files = res.data.files || [];
          this.engineMode = res.data.engine_mode || '';
          const targetName = preferredName || (this.activeFile && this.activeFile.name) || '';
          let found = this.files.find((f) => f.name === targetName || `overrides/${f.name}` === targetName);
          if (!found) {
            found = this.files.find((f) => !f.read_only) || this.files[0] || null;
          }
          if (found) {
            this.selectFile(found);
          } else {
            this.activeFile = null;
            this.editorContent = '';
          }
        } else {
          this.$message.error(res.msg || '加载失败');
        }
      } finally {
        this.loading = false;
      }
    },
    selectFile(f: any) {
      this.activeFile = f;
      this.editorContent = f.content || '';
      this.checkResult = null;
    },
    openNewDialog() {
      const userCount = this.files.filter((f) => !f.system_managed).length;
      const prefix = Math.min(99, 30 + userCount * 10);
      this.newForm.name = `${prefix}-custom-rules.conf`;
      this.newDialogVisible = true;
    },
    async onConfirmNewFile() {
      const name = (this.newForm.name || '').trim();
      if (!name) {
        this.$message.warning(this.$t('page.owasp.custom_ext.new_file_name_ph') as string);
        return;
      }
      const userCount = this.files.filter((f) => !f.system_managed).length;
      const suggestedId = 100101 + userCount * 100;
      const template = `# Custom OWASP extension rules (preserved across CRS upgrades)\n# Recommended rule ID range: 100000-199999\n\nSecRule REQUEST_URI "@beginsWith /api/example" \\\n    "id:${suggestedId},phase:1,pass,nolog,\\\n    msg:'Example local exclusion',\\\n    ctl:ruleRemoveTargetById=941100;ARGS:content"\n`;
      this.saving = true;
      try {
        const res = await owaspCustomFileSaveApi({ name, content: template });
        if (res.code === 0) {
          this.$message.success(res.msg || (this.$t('page.owasp.custom_ext.save_ok') as string));
          this.newDialogVisible = false;
          await this.loadFiles(name);
        } else {
          this.$message.error(res.msg || '创建失败');
        }
      } finally {
        this.saving = false;
      }
    },
    async onValidate() {
      if (!this.activeFile) return;
      this.validating = true;
      this.checkResult = null;
      try {
        const res = await owaspCustomFileValidateApi({
          name: this.activeFile.name,
          content: this.editorContent,
        });
        if (res.code === 0) {
          this.checkResult = { ok: true, msg: res.msg || (this.$t('page.owasp.custom_ext.validate_ok') as string) };
        } else {
          this.checkResult = { ok: false, msg: res.msg || '预检失败' };
        }
      } finally {
        this.validating = false;
      }
    },
    async onSave() {
      if (!this.activeFile) return;
      this.saving = true;
      this.checkResult = null;
      try {
        const res = await owaspCustomFileSaveApi({
          name: this.activeFile.name,
          content: this.editorContent,
        });
        if (res.code === 0) {
          this.checkResult = { ok: true, msg: res.msg || (this.$t('page.owasp.custom_ext.save_ok') as string) };
          this.$message.success(res.msg || (this.$t('page.owasp.custom_ext.save_ok') as string));
          await this.loadFiles(this.activeFile.name);
        } else {
          this.checkResult = { ok: false, msg: res.msg || '保存失败' };
          this.$message.error(res.msg || '保存失败');
        }
      } finally {
        this.saving = false;
      }
    },
    async onToggleFile(f: any, enabled: boolean) {
      const res = await owaspCustomFileToggleApi({ name: f.name, enabled });
      if (res.code === 0) {
        this.$message.success(res.msg || '操作成功');
        await this.loadFiles(f.name);
      } else {
        this.$message.error(res.msg || '操作失败');
        await this.loadFiles(f.name);
      }
    },
    async onDeleteFile() {
      if (!this.activeFile) return;
      const res = await owaspCustomFileDeleteApi({ name: this.activeFile.name });
      if (res.code === 0) {
        this.$message.success(res.msg || '已删除');
        this.activeFile = null;
        await this.loadFiles();
      } else {
        this.$message.error(res.msg || '删除失败');
      }
    },
  },
});
</script>

<style lang="less" scoped>
.custom-ext-layout {
  display: flex;
  gap: 16px;
  align-items: flex-start;
}
.custom-ext-sidebar {
  width: 300px;
  flex-shrink: 0;
  border: 1px solid #e7e7e7;
  border-radius: 4px;
  padding: 12px;
  background: #fafafa;
}
.sidebar-head {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 10px;
}
.sidebar-title {
  font-weight: 600;
  font-size: 13px;
}
.file-item {
  padding: 8px 10px;
  border-radius: 4px;
  border: 1px solid #e7e7e7;
  background: #fff;
  margin-bottom: 8px;
  cursor: pointer;
  &.active {
    border-color: #0052d9;
    background: #ecf2fe;
  }
}
.file-item-top {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 6px;
}
.file-name {
  font-family: Consolas, Monaco, monospace;
  font-size: 12px;
  font-weight: 600;
  word-break: break-all;
}
.file-item-meta {
  font-size: 12px;
  color: #8c8c8c;
  margin-top: 4px;
}
.custom-ext-editor {
  flex: 1;
  min-width: 0;
  border: 1px solid #e7e7e7;
  border-radius: 4px;
  padding: 14px;
  background: #fff;
}
.editor-head {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 10px;
  gap: 8px;
}
.editor-title-group {
  display: flex;
  align-items: center;
  gap: 8px;
}
.editor-filename {
  font-family: Consolas, Monaco, monospace;
  font-size: 14px;
}
.seclang-textarea :deep(textarea) {
  font-family: Consolas, Monaco, monospace;
  font-size: 12.5px;
  line-height: 1.55;
}
.editor-foot {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-top: 12px;
  flex-wrap: wrap;
  gap: 8px;
}
.id-hint {
  font-size: 12px;
  color: #8c8c8c;
}
.editor-foot-ops {
  display: flex;
  gap: 8px;
}
.empty-tip {
  color: #8c8c8c;
  padding: 32px 0;
  text-align: center;
}
</style>
