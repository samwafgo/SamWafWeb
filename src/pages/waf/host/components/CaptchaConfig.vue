<template>
  <div class="captcha-config">
    <!-- 能力区：与「站点常开」开关无关。CC 规则等触发来源同样使用这些设置，
         所以它们必须始终可见可改，不能挂在开关的 v-if 后面。 -->
    <t-divider align="left">{{ $t('page.host.captcha.group_ability') }}</t-divider>
    <t-form-item :label="$t('page.host.captcha.engine_type')">
      <t-tooltip class="placement top center" :content="$t('page.host.captcha.engine_type_tips')" placement="top"
                 :overlay-style="{ width: '200px' }" show-arrow>
        <t-radio-group v-model="localCaptchaConfig.engine_type" @change="updateParent">
          <t-radio value="traditional">{{ $t('page.host.captcha.engine_traditional') }}</t-radio>
          <t-radio value="capJs">{{ $t('page.host.captcha.engine_capjs') }}</t-radio>
        </t-radio-group>
      </t-tooltip>
    </t-form-item>

    <t-form-item :label="$t('page.host.captcha.path_prefix')">
      <t-tooltip class="placement top center" :content="$t('page.host.captcha.path_prefix_tips')" placement="top"
                 :overlay-style="{ width: '300px' }" show-arrow>
        <t-input :style="{ width: '300px' }"
                 v-model="localCaptchaConfig.path_prefix"
                 @change="updateParent"
                 :placeholder="$t('page.host.captcha.path_prefix_placeholder')">
          <template #suffix>
            <t-button size="small" theme="primary" @click="generateCaptchaPath">
              {{$t('page.host.generate_random_path')}}
            </t-button>
          </template>
        </t-input>
      </t-tooltip>
    </t-form-item>

    <t-form-item :label="$t('page.host.captcha.exclude_urls')">
      <t-tooltip class="placement top center" :content="$t('page.host.captcha.exclude_urls_tips')" placement="top"
                 :overlay-style="{ width: '200px' }" show-arrow>
        <t-textarea :style="{ width: '480px' }"
                    v-model="localCaptchaConfig.exclude_urls"
                    @change="updateParent"
                    :placeholder="$t('page.host.captcha.exclude_urls_placeholder')">
        </t-textarea>
      </t-tooltip>
      <template #help>{{ $t('page.host.captcha.exclude_urls_desc') }}</template>
    </t-form-item>

    <t-form-item :label="$t('page.host.captcha.contact_info')">
      <t-textarea :style="{ width: '480px' }"
                  v-model="localCaptchaConfig.contact_info"
                  :maxlength="200"
                  @change="updateParent"
                  :placeholder="$t('page.host.captcha.contact_info_placeholder')">
      </t-textarea>
      <template #help>{{ $t('page.host.captcha.contact_info_desc') }}</template>
    </t-form-item>

    <t-form-item :label="$t('page.host.captcha.expire_time')">
      <t-tooltip class="placement top center" :content="$t('page.host.captcha.expire_time_tips')" placement="top"
                 :overlay-style="{ width: '200px' }" show-arrow>
        <t-input-number :style="{ width: '150px' }"
                        v-model="localCaptchaConfig.expire_time"
                        @change="updateParent"
                        :placeholder="$t('page.host.captcha.expire_time_placeholder')">
        </t-input-number>
      </t-tooltip>
      <template #help>{{ $t('page.host.captcha.expire_time_desc') }}</template>
    </t-form-item>


    <!-- capJS配置部分 -->
    <div v-if="localCaptchaConfig.engine_type == 'capJs'">
      <t-divider>{{ $t('page.host.captcha.capjs_config') }}</t-divider>
      
      <t-form-item :label="$t('page.host.captcha.challenge_count')">
        <t-tooltip class="placement top center" :content="$t('page.host.captcha.challenge_count_tips')" placement="top"
                   :overlay-style="{ width: '200px' }" show-arrow>
          <t-input-number :style="{ width: '150px' }"
                          v-model="localCaptchaConfig.cap_js_config.challengeCount"
                          @change="updateParent"
                          :min="1"
                          :max="100">
          </t-input-number>
        </t-tooltip>
      </t-form-item>

      <t-form-item :label="$t('page.host.captcha.challenge_size')">
        <t-tooltip class="placement top center" :content="$t('page.host.captcha.challenge_size_tips')" placement="top"
                   :overlay-style="{ width: '200px' }" show-arrow>
          <t-input-number :style="{ width: '150px' }"
                          v-model="localCaptchaConfig.cap_js_config.challengeSize"
                          @change="updateParent"
                          :min="16"
                          :max="64">
          </t-input-number>
        </t-tooltip>
      </t-form-item>

      <t-form-item :label="$t('page.host.captcha.challenge_difficulty')">
        <t-tooltip class="placement top center" :content="$t('page.host.captcha.challenge_difficulty_tips')" placement="top"
                   :overlay-style="{ width: '200px' }" show-arrow>
          <t-input-number :style="{ width: '150px' }"
                          v-model="localCaptchaConfig.cap_js_config.challengeDifficulty"
                          @change="updateParent"
                          :min="1"
                          :max="10">
          </t-input-number>
        </t-tooltip>
      </t-form-item>

      <t-form-item :label="$t('page.host.captcha.capjs_expires_ms')">
        <t-tooltip class="placement top center" :content="$t('page.host.captcha.capjs_expires_ms_tips')" placement="top"
                   :overlay-style="{ width: '200px' }" show-arrow>
          <t-input-number :style="{ width: '150px' }"
                          v-model="localCaptchaConfig.cap_js_config.expiresMs"
                          @change="updateParent"
                          :min="60000"
                          :max="3600000">
          </t-input-number>
        </t-tooltip>
      </t-form-item>

      <t-form-item :label="$t('page.host.captcha.capjs_info_title_zh')">
        <t-tooltip class="placement top center" :content="$t('page.host.captcha.capjs_info_title_zh_tips')" placement="top"
                   :overlay-style="{ width: '200px' }" show-arrow>
          <t-input :style="{ width: '300px' }"
                   v-model="localCaptchaConfig.cap_js_config.infoTitle.zh"
                   @change="updateParent"
                   :placeholder="$t('page.host.captcha.capjs_info_title_zh_placeholder')">
          </t-input>
        </t-tooltip>
      </t-form-item>

      <t-form-item :label="$t('page.host.captcha.capjs_info_text_zh')">
        <t-tooltip class="placement top center" :content="$t('page.host.captcha.capjs_info_text_zh_tips')" placement="top"
                   :overlay-style="{ width: '200px' }" show-arrow>
          <t-textarea :style="{ width: '400px' }"
                      v-model="localCaptchaConfig.cap_js_config.infoText.zh"
                      @change="updateParent"
                      :placeholder="$t('page.host.captcha.capjs_info_text_zh_placeholder')">
          </t-textarea>
        </t-tooltip>
      </t-form-item>
      
      <t-form-item :label="$t('page.host.captcha.capjs_info_title_en')">
        <t-tooltip class="placement top center" :content="$t('page.host.captcha.capjs_info_title_en_tips')" placement="top"
                   :overlay-style="{ width: '200px' }" show-arrow>
          <t-input :style="{ width: '300px' }"
                   v-model="localCaptchaConfig.cap_js_config.infoTitle.en"
                   @change="updateParent"
                   :placeholder="$t('page.host.captcha.capjs_info_title_en_placeholder')">
          </t-input>
        </t-tooltip>
      </t-form-item>
 
      <t-form-item :label="$t('page.host.captcha.capjs_info_text_en')">
        <t-tooltip class="placement top center" :content="$t('page.host.captcha.capjs_info_text_en_tips')" placement="top"
                   :overlay-style="{ width: '200px' }" show-arrow>
          <t-textarea :style="{ width: '400px' }"
                      v-model="localCaptchaConfig.cap_js_config.infoText.en"
                      @change="updateParent"
                      :placeholder="$t('page.host.captcha.capjs_info_text_en_placeholder')">
          </t-textarea>
        </t-tooltip>
      </t-form-item>

      <t-form-item :label="$t('fe.ui.captcha.capjs_info_title_ru')">
        <t-tooltip :content="$t('fe.ui.captcha.capjs_info_title_ru_tips')" placement="top" :overlay-style="{ width: '200px' }" show-arrow>
          <t-input
            v-model="localCaptchaConfig.cap_js_config.infoTitle.ru"
            :style="{ width: '300px' }"
            :placeholder="$t('fe.ui.captcha.capjs_info_title_ru_placeholder')"
            @change="updateParent"
          />
        </t-tooltip>
      </t-form-item>

      <t-form-item :label="$t('fe.ui.captcha.capjs_info_text_ru')">
        <t-tooltip :content="$t('fe.ui.captcha.capjs_info_text_ru_tips')" placement="top" :overlay-style="{ width: '200px' }" show-arrow>
          <t-textarea
            v-model="localCaptchaConfig.cap_js_config.infoText.ru"
            :style="{ width: '400px' }"
            :placeholder="$t('fe.ui.captcha.capjs_info_text_ru_placeholder')"
            @change="updateParent"
          />
        </t-tooltip>
      </t-form-item>
    </div>

    <!-- 触发来源区：开关只是众多来源之一，不是总闸 -->
    <t-divider align="left">{{ $t('page.host.captcha.group_trigger') }}</t-divider>
    <t-form-item :label="$t('page.host.captcha.is_enable')">
      <t-radio-group v-model="localCaptchaConfig.is_enable_captcha" @change="updateParent">
        <t-radio value="0">{{ $t('common.off') }}</t-radio>
        <t-radio value="1">{{ $t('common.on') }}</t-radio>
      </t-radio-group>
      <template #help>{{ $t('page.host.captcha.is_enable_tips') }}</template>
    </t-form-item>
    <t-form-item :label="$t('page.host.captcha.other_sources')">
      <div class="cap-sources">{{ $t('page.host.captcha.other_sources_desc') }}</div>
    </t-form-item>
  </div>
</template>

<script lang="ts">
export default {
  name: 'CaptchaConfig',
  props: {
    captchaConfig: {
      type: Object,
      required: true
    }
  },
  data() {
    return {
      // 创建一个本地副本，避免直接修改props
      localCaptchaConfig: JSON.parse(JSON.stringify(this.captchaConfig))
    };
  },
  watch: {
    // 当父组件传入的配置变化时更新本地数据
    captchaConfig: {
      handler(newVal) {
        // 避免直接引用，使用深拷贝
        this.localCaptchaConfig = JSON.parse(JSON.stringify(newVal));
        // 确保新字段有默认值
        if (!this.localCaptchaConfig.engine_type) {
          this.localCaptchaConfig.engine_type = 'traditional';
        }
        if (!this.localCaptchaConfig.path_prefix) {
          this.localCaptchaConfig.path_prefix = '';
        }
        // 老配置里没有这一栏，补空串——textarea 绑到 undefined 会变成非受控输入
        if (this.localCaptchaConfig.contact_info === undefined || this.localCaptchaConfig.contact_info === null) {
          this.localCaptchaConfig.contact_info = '';
        }
        if (!this.localCaptchaConfig.cap_js_config) {
          this.localCaptchaConfig.cap_js_config = {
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
          };
        } else {
          if (!this.localCaptchaConfig.cap_js_config.infoTitle) {
            this.localCaptchaConfig.cap_js_config.infoTitle = {
              zh: "验证码验证",
              en: "Captcha Verification",
              ru: "Проверка безопасности"
            };
          } else if (this.localCaptchaConfig.cap_js_config.infoTitle.ru === undefined || this.localCaptchaConfig.cap_js_config.infoTitle.ru === null) {
            this.localCaptchaConfig.cap_js_config.infoTitle.ru = '';
          }
          if (!this.localCaptchaConfig.cap_js_config.infoText) {
            this.localCaptchaConfig.cap_js_config.infoText = {
              zh: "请完成以下验证以继续访问",
              en: "Please complete the following verification to continue",
              ru: "Пожалуйста, пройдите проверку, чтобы продолжить"
            };
          } else if (this.localCaptchaConfig.cap_js_config.infoText.ru === undefined || this.localCaptchaConfig.cap_js_config.infoText.ru === null) {
            this.localCaptchaConfig.cap_js_config.infoText.ru = '';
          }
        }
      },
      immediate: true
    },
    // 监听验证码开关状态，自动生成路径
    'localCaptchaConfig.is_enable_captcha': function(newVal, oldVal) {
      // 从关闭切换到开启时，如果路径为空则自动生成
      if (newVal === '1' && oldVal === '0' && !this.localCaptchaConfig.path_prefix) {
        this.generateCaptchaPath();
      }
    }
  },
  methods: {
    // 当本地数据变化时通知父组件
    updateParent() {
      console.log("CaptchaConfig", JSON.parse(JSON.stringify(this.localCaptchaConfig)))
      // 创建新对象避免直接修改props
      this.$emit('update', JSON.parse(JSON.stringify(this.localCaptchaConfig)));
    },
    // 生成随机验证码路径前缀
    generateCaptchaPath() {
      // 生成格式: /_waf_{8位随机字符}
      const chars = 'abcdefghijklmnopqrstuvwxyz0123456789';
      let randomStr = '';
      for (let i = 0; i < 8; i++) {
        randomStr += chars.charAt(Math.floor(Math.random() * chars.length));
      }
      this.localCaptchaConfig.path_prefix = `/_waf_${randomStr}`;
      this.$message.success(this.$t('page.host.generate_path_success'));
      // 通知父组件更新
      this.updateParent();
    }
  }
};
</script>

<style lang="less" scoped>
/* 说明统一走 t-form-item 的 help 插槽，样式由 TDesign 的 .t-input__help 负责 */
::v-deep .t-input__help {
  line-height: 1.6;
}
.cap-sources {
  font-size: 12px;
  color: var(--td-text-color-secondary);
  line-height: 1.8;
  white-space: pre-line;
}

.mode-desc {
  font-size: 12px;
  color: var(--td-text-color-secondary);
  margin-top: 4px;
}
</style>
