import Vue from 'vue';
import i18n from '@/i18n';

export interface msgDataItem {
  message_id: string;
  message_data: string;
  message_type: string;
  message_unread_status: boolean;
  message_datetime: string;
  // 以下字段用于铃铛内的分类与合并，后端推来的消息由 store 补齐
  message_count?: number;   // 同一条重复出现的次数
  message_local?: boolean;  // 前端本地产生（连接异常等），非后端推送
  message_kind?: string;    // 本地消息的细分：net=连接 ops=运维
}

// 铃铛按「用户心智」分两类，不按技术来源分：
//   guard  外面来的攻击与安全事件
//   system 软件自己的事（连接状态、运维消息）
// 防护类是可枚举的固定集合，运维类才会不断增加，所以未登记的类型一律归 system。
// 新增防护类消息时记得往这里登记，否则会被埋进「系统」页签。
export const GUARD_MESSAGE_TYPES = [
  '命中保护规则',
  '攻击告警',
  'IP封禁通知',
  '主机防爆破封禁',
  '登录来源变化',
  '用户登录',
  '统一访问认证',
];

// 以下是后端 WebSocket 推送的 raw message_type（用于匹配，勿改值），
// 显示时通过 fe.notification.type_* 按界面语言本地化。
export const MESSAGE_TYPE_KEYS: Record<string, string> = {
  命中保护规则: 'fe.notification.type_rule_hit',
  攻击告警: 'fe.notification.type_attack_alert',
  IP封禁通知: 'fe.notification.type_ip_ban',
  主机防爆破封禁: 'fe.notification.type_host_bruteforce_ban',
  登录来源变化: 'fe.notification.type_login_source_changed',
  用户登录: 'fe.notification.type_user_login',
  统一访问认证: 'fe.notification.type_access_auth',
  连接异常: 'fe.notification.type_connection_error',
  WAF周报: 'fe.notification.type_weekly_report',
  SSL证书过期提醒: 'fe.notification.type_ssl_expire',
  系统错误: 'fe.notification.type_system_error',
  导出结果: 'fe.notification.type_export_result',
  日志导出任务: 'fe.notification.type_log_export_task',
  升级结果: 'fe.notification.type_upgrade_result',
  信息通知: 'fe.notification.type_info_notice',
  实时安全动态: 'fe.notification.type_live_incident',
  系统统计信息: 'fe.notification.type_system_stats',
  操作通知: 'fe.notification.type_operation_notice',
};

// 兼容后端改发 code 或已本地化显示名的情况
const MESSAGE_TYPE_KEY_BY_CODE: Record<string, string> = {
  rule_trigger: 'fe.notification.type_rule_hit',
  attack_info: 'fe.notification.type_attack_alert',
  ip_ban: 'fe.notification.type_ip_ban',
  user_login: 'fe.notification.type_user_login',
  manage_login_abnormal: 'fe.notification.type_login_source_changed',
  access_login: 'fe.notification.type_access_auth',
  access_abnormal: 'fe.notification.type_access_auth',
  weekly_report: 'fe.notification.type_weekly_report',
  ssl_expire: 'fe.notification.type_ssl_expire',
  system_error: 'fe.notification.type_system_error',
  operation_notice: 'fe.notification.type_operation_notice',
  live_incident_start: 'fe.notification.type_live_incident',
  live_incident_recover: 'fe.notification.type_live_incident',
};

export function messageTypeLabelKey(raw: string): string {
  const s = String(raw ?? '');
  if (!s) return '';
  if (MESSAGE_TYPE_KEYS[s]) return MESSAGE_TYPE_KEYS[s];
  if (MESSAGE_TYPE_KEY_BY_CODE[s]) return MESSAGE_TYPE_KEY_BY_CODE[s];
  const keys = Array.from(new Set(Object.values(MESSAGE_TYPE_KEYS)));
  const locales = ['zh_CN', 'en_US', 'ru_RU'];
  return keys.find((key) => locales.some((locale) => i18n.t(key, locale, {}) === s)) || '';
}

const GUARD_LABEL_KEYS = new Set(GUARD_MESSAGE_TYPES.map((raw) => MESSAGE_TYPE_KEYS[raw]).filter(Boolean));

export const CATEGORY_GUARD = 'guard';
export const CATEGORY_SYSTEM = 'system';

export function categoryOf(item: msgDataItem): string {
  const key = messageTypeLabelKey(item && item.message_type);
  return key && GUARD_LABEL_KEYS.has(key) ? CATEGORY_GUARD : CATEGORY_SYSTEM;
}

// 本地消息的 message_type（用于同内容合并），显示时映射到 fe.notification.type_connection_error
export const LOCAL_TYPE_NET = '连接异常';

// 定义的state初始值
const state: { msgData: Array<msgDataItem> } = {
  msgData: [  ],
};

// 本地消息在铃铛里的保留上限，超出丢弃最老的
const LOCAL_MSG_LIMIT = 20;

function nowText(): string {
  const d = new Date();
  const p = (n: number) => (n < 10 ? `0${n}` : `${n}`);
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())} ${p(d.getHours())}:${p(d.getMinutes())}:${p(
    d.getSeconds(),
  )}`;
}

// 只在「未读」范围内合并：已读的是历史记录，不该被后来的消息改写。
function findMergeable(list: Array<msgDataItem>, type: string, data: string): msgDataItem | undefined {
  return list.find(
    (m) => m.message_unread_status && m.message_type === type && m.message_data === data,
  );
}

const mutations = {
  setMsgData(state, data) {
    // eslint-disable-next-line no-param-reassign
    state.msgData= data;
  },
  // 后端 WebSocket 推来的消息。同类型 + 同内容的未读消息合并计数 ——
  // 同一个 IP 命中同一条规则会在一两秒内连推好几条，逐条堆进去铃铛就没法看了。
  addMsgData(state, data) {
    const exist = findMergeable(state.msgData, data.message_type, data.message_data);
    if (exist) {
      exist.message_count = (exist.message_count || 1) + 1;
      exist.message_datetime = data.message_datetime || exist.message_datetime;
      return;
    }
    state.msgData.push({ ...data, message_count: 1 });
  },
  // addLocalMsg 前端本地产生的消息（请求超时、连不上后端等）也收进小铃铛，
  // 落在「系统」页签。同内容只累加次数，避免把右上角的刷屏搬进铃铛。
  addLocalMsg(state, data: { kind?: string; type?: string; text: string }) {
    const type = data.type || LOCAL_TYPE_NET;
    const exist = findMergeable(state.msgData, type, data.text);
    if (exist) {
      exist.message_count = (exist.message_count || 1) + 1;
      exist.message_datetime = nowText();
      return;
    }
    state.msgData.push({
      message_id: `local_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`,
      message_data: data.text,
      message_type: type,
      message_unread_status: true,
      message_datetime: nowText(),
      message_count: 1,
      message_local: true,
      message_kind: data.kind || 'net',
    });
    const locals = state.msgData.filter((m) => m.message_local);
    if (locals.length > LOCAL_MSG_LIMIT) {
      const drop = locals.slice(0, locals.length - LOCAL_MSG_LIMIT).map((m) => m.message_id);
      Vue.set(
        state,
        'msgData',
        state.msgData.filter((m) => drop.indexOf(m.message_id) === -1),
      );
    }
  },
  // 清空某一个页签：防护告警是安全记录、系统消息是状态回声，
  // 一个按钮把两类一起抹掉，用户不敢点。
  markCategoryRead(state, category: string) {
    state.msgData.forEach((m) => {
      if (categoryOf(m) === category) {
        // eslint-disable-next-line no-param-reassign
        m.message_unread_status = false;
      }
    });
    // 本地消息读完即弃，没有回看价值，留着只会把列表撑长
    Vue.set(
      state,
      'msgData',
      state.msgData.filter((m) => !(m.message_local && !m.message_unread_status)),
    );
  },
  // 跳登录页时清掉本地提示：那些「令牌过期」是上一个会话里并发请求的回声，
  // 人都已经被踢回登录页了，再展示一遍没有任何信息量。
  dropLocalMsg(state) {
    Vue.set(state, 'msgData', state.msgData.filter((m) => !m.message_local));
  },
};

const getters = {
  unreadMsg: (state) => state.msgData.filter((item) => item.message_unread_status),
  readMsg: (state) => state.msgData.filter((item) => !item.message_unread_status),
  guardMsg: (state) =>
    state.msgData.filter((item) => item.message_unread_status && categoryOf(item) === CATEGORY_GUARD),
  systemMsg: (state) =>
    state.msgData.filter((item) => item.message_unread_status && categoryOf(item) === CATEGORY_SYSTEM),
  // 连接类未读的累计次数：铃铛是否变色、默认落哪个页签都看它
  netUnreadCount: (state) =>
    state.msgData
      .filter((item) => item.message_unread_status && item.message_local && item.message_kind === 'net')
      .reduce((sum, item) => sum + (item.message_count || 1), 0),
};

const actions = {};

export default {
  namespaced: true,
  state,
  mutations,
  actions,
  getters,
};
