import { defineStore } from 'pinia';

import { fetchMiniappConfig } from '@/api';
import type {
  MiniappCreateRuntimeConfig,
  MiniappFeaturesRuntimeConfig,
  MiniappHomeRuntimeConfig,
  MiniappInviteRuntimeConfig,
  MiniappLoginRuntimeConfig,
  MiniappProfileRuntimeConfig,
  MiniappRechargeRuntimeConfig,
  MiniappRecordsRuntimeConfig,
  MiniappResultRuntimeConfig,
  MiniappRewardRuntimeConfig,
  MiniappRuntimeConfig,
  MiniappRuntimeConfigPatch,
  MiniappStatusRuntimeConfig,
  MiniappTabsRuntimeConfig,
  MiniappUnitsRuntimeConfig
} from '@/types';

export const defaultMiniappConfig: MiniappRuntimeConfig = {
  app_name: 'AI 绘图',
  security_note: '小程序只调用后端公开接口，密钥、签名和支付配置均由服务端管理。',
  login: {
    title: 'AI 绘图',
    subtitle: '微信登录后即可创作头像、写真和证件照。',
    button_text: '微信一键登录'
  },
  home: {
    title: 'AI 绘图',
    hero_title: 'AI 创作让想象变为现实',
    hero_subtitle: '上传照片，选择模板，快速生成专属图片',
    hero_cta: '开始创作',
    category_title: '分类入口',
    category_all_text: '全部',
    hot_title: '热门推荐',
    latest_title: '最新上线'
  },
  create: {
    title: '开始创作',
    subtitle: '上传原图，选择模板，生成专属图片',
    upload_text: '点击上传图片',
    template_label: '选用图片类型',
    template_placeholder: '请选择模板',
    template_hint: '从分类或模板详情进入后会自动带入模板',
    template_id_placeholder: '模板 ID',
    count_label: '生成数量',
    price_prefix: '本次生成需要',
    submit_text: '立即生成',
    missing_template_toast: '请选择模板',
    missing_upload_toast: '请先上传图片'
  },
  status: {
    title: '任务状态',
    loading_text: '加载中',
    task_id_label: '任务 ID',
    refresh_text: '刷新'
  },
  tabs: {
    home: '首页',
    category: '分类',
    create: '创作',
    tasks: '任务',
    profile: '我的'
  },
  units: {
    diamond: '钻石'
  },
  features: {
    show_center_create_tab: true
  },
  recharge: {
    title: '充值中心',
    subtitle: '选择套餐后使用微信支付完成充值',
    balance_subtitle: '当前钻石余额',
    balance_loading_text: '余额加载中...',
    balance_unavailable_text: '余额暂不可用',
    payment_title: '支付方式',
    payment_security_text: '支付参数由后端返回，小程序不保存微信支付密钥。',
    records_button_text: '查看记录',
    pay_button_text: '立即支付',
    payment_method_text: '微信支付'
  },
  reward: {
    ad_title: '看广告领钻石',
    ad_subtitle: '观看完整激励视频后领取钻石奖励',
    video_title: '激励视频',
    rules_title: '奖励规则',
    backend_config_badge: '后端配置',
    watch_button_text: '立即观看',
    claim_success_text: '奖励已发放'
  },
  invite: {
    title: '邀请好友',
    subtitle: '复制邀请码分享给好友，好友注册后获得奖励',
    code_label: '我的邀请码',
    copy_button_text: '复制邀请码',
    rules_title: '邀请奖励规则',
    records_title: '邀请奖励记录'
  },
  result: {
    title: '生成结果',
    detail_title: '任务详情',
    no_images_text: '生成完成，但后端暂未返回图片地址',
    save_button_text: '保存图片',
    share_button_text: '分享',
    regenerate_button_text: '再来一张',
    task_list_button_text: '查看任务列表',
    retry_button_text: '重新生成',
    back_history_text: '返回任务列表'
  },
  records: {
    history_title: '任务',
    history_subtitle: '查看生成进度和历史结果',
    orders_title: '订单记录',
    orders_subtitle: '查看充值订单状态和支付结果',
    wallet_title: '钻石流水',
    wallet_subtitle: '充值、消费、奖励和退款都会记录在这里',
    recharge_title: '充值记录',
    recharge_subtitle: '所有成功到账的充值记录',
    reward_title: '奖励记录',
    loading_text: '记录加载中...',
    reload_text: '重新加载',
    empty_text: '暂无记录'
  },
  profile: {
    balance_title: '钻石余额',
    recharge_button_text: '充值',
    service_title: '我的服务',
    invite_banner_title: '邀请好友得钻石',
    invite_banner_cta: '去邀请',
    invite_banner_loading_text: '邀请奖励加载中',
    menu_generation_history: '生成历史',
    menu_orders: '订单记录',
    menu_recharge_records: '充值记录',
    menu_ad_rewards: '广告奖励',
    menu_invite: '邀请好友',
    menu_wallet: '钻石流水'
  }
};

interface ConfigState {
  config: MiniappRuntimeConfig;
  loaded: boolean;
  loading: boolean;
  error: string | null;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return Boolean(value && typeof value === 'object' && !Array.isArray(value));
}

function stringValue(value: unknown, fallback: string): string {
  return typeof value === 'string' && value.trim().length > 0 ? value : fallback;
}

function booleanValue(value: unknown, fallback: boolean): boolean {
  return typeof value === 'boolean' ? value : fallback;
}

function camelizeKey(key: string): string {
  return key.replace(/_([a-z])/g, (_, letter: string) => letter.toUpperCase());
}

function fieldValue(source: unknown, key: string): unknown {
  if (!isRecord(source)) {
    return undefined;
  }

  return source[key] ?? source[camelizeKey(key)];
}

function stringField(source: unknown, key: string, fallback: string): string {
  return stringValue(fieldValue(source, key), fallback);
}

function booleanField(source: unknown, key: string, fallback: boolean): boolean {
  return booleanValue(fieldValue(source, key), fallback);
}

function objectValue<T extends object>(value: unknown): Partial<T> {
  return isRecord(value) ? (value as Partial<T>) : {};
}

export function normalizeMiniappConfig(input?: MiniappRuntimeConfigPatch | null): MiniappRuntimeConfig {
  const source = objectValue<MiniappRuntimeConfigPatch>(input);
  const login = objectValue<MiniappLoginRuntimeConfig>(source.login);
  const home = objectValue<MiniappHomeRuntimeConfig>(source.home);
  const create = objectValue<MiniappCreateRuntimeConfig>(source.create);
  const status = objectValue<MiniappStatusRuntimeConfig>(source.status);
  const tabs = objectValue<MiniappTabsRuntimeConfig>(source.tabs);
  const units = objectValue<MiniappUnitsRuntimeConfig>(source.units);
  const features = objectValue<MiniappFeaturesRuntimeConfig>(source.features);
  const recharge = objectValue<MiniappRechargeRuntimeConfig>(source.recharge);
  const reward = objectValue<MiniappRewardRuntimeConfig>(source.reward);
  const invite = objectValue<MiniappInviteRuntimeConfig>(source.invite);
  const result = objectValue<MiniappResultRuntimeConfig>(source.result);
  const records = objectValue<MiniappRecordsRuntimeConfig>(source.records);
  const profile = objectValue<MiniappProfileRuntimeConfig>(source.profile);

  return {
    app_name: stringField(source, 'app_name', defaultMiniappConfig.app_name),
    security_note: stringField(source, 'security_note', defaultMiniappConfig.security_note),
    login: {
      title: stringField(login, 'title', defaultMiniappConfig.login.title),
      subtitle: stringField(login, 'subtitle', defaultMiniappConfig.login.subtitle),
      button_text: stringField(login, 'button_text', defaultMiniappConfig.login.button_text)
    },
    home: {
      title: stringField(home, 'title', defaultMiniappConfig.home.title),
      hero_title: stringField(home, 'hero_title', defaultMiniappConfig.home.hero_title),
      hero_subtitle: stringField(home, 'hero_subtitle', defaultMiniappConfig.home.hero_subtitle),
      hero_cta: stringField(home, 'hero_cta', defaultMiniappConfig.home.hero_cta),
      category_title: stringField(home, 'category_title', defaultMiniappConfig.home.category_title),
      category_all_text: stringField(home, 'category_all_text', defaultMiniappConfig.home.category_all_text),
      hot_title: stringField(home, 'hot_title', defaultMiniappConfig.home.hot_title),
      latest_title: stringField(home, 'latest_title', defaultMiniappConfig.home.latest_title)
    },
    create: {
      title: stringField(create, 'title', defaultMiniappConfig.create.title),
      subtitle: stringField(create, 'subtitle', defaultMiniappConfig.create.subtitle),
      upload_text: stringField(create, 'upload_text', defaultMiniappConfig.create.upload_text),
      template_label: stringField(create, 'template_label', defaultMiniappConfig.create.template_label),
      template_placeholder: stringField(create, 'template_placeholder', defaultMiniappConfig.create.template_placeholder),
      template_hint: stringField(create, 'template_hint', defaultMiniappConfig.create.template_hint),
      template_id_placeholder: stringField(create, 'template_id_placeholder', defaultMiniappConfig.create.template_id_placeholder),
      count_label: stringField(create, 'count_label', defaultMiniappConfig.create.count_label),
      price_prefix: stringField(create, 'price_prefix', defaultMiniappConfig.create.price_prefix),
      submit_text: stringField(create, 'submit_text', defaultMiniappConfig.create.submit_text),
      missing_template_toast: stringField(create, 'missing_template_toast', defaultMiniappConfig.create.missing_template_toast),
      missing_upload_toast: stringField(create, 'missing_upload_toast', defaultMiniappConfig.create.missing_upload_toast)
    },
    status: {
      title: stringField(status, 'title', defaultMiniappConfig.status.title),
      loading_text: stringField(status, 'loading_text', defaultMiniappConfig.status.loading_text),
      task_id_label: stringField(status, 'task_id_label', defaultMiniappConfig.status.task_id_label),
      refresh_text: stringField(status, 'refresh_text', defaultMiniappConfig.status.refresh_text)
    },
    tabs: {
      home: stringField(tabs, 'home', defaultMiniappConfig.tabs.home),
      category: stringField(tabs, 'category', defaultMiniappConfig.tabs.category),
      create: stringField(tabs, 'create', defaultMiniappConfig.tabs.create),
      tasks: stringField(tabs, 'tasks', defaultMiniappConfig.tabs.tasks),
      profile: stringField(tabs, 'profile', defaultMiniappConfig.tabs.profile)
    },
    units: {
      diamond: stringField(units, 'diamond', defaultMiniappConfig.units.diamond)
    },
    features: {
      show_center_create_tab: booleanField(features, 'show_center_create_tab', defaultMiniappConfig.features.show_center_create_tab)
    },
    recharge: {
      title: stringField(recharge, 'title', defaultMiniappConfig.recharge.title),
      subtitle: stringField(recharge, 'subtitle', defaultMiniappConfig.recharge.subtitle),
      balance_subtitle: stringField(recharge, 'balance_subtitle', defaultMiniappConfig.recharge.balance_subtitle),
      balance_loading_text: stringField(recharge, 'balance_loading_text', defaultMiniappConfig.recharge.balance_loading_text),
      balance_unavailable_text: stringField(recharge, 'balance_unavailable_text', defaultMiniappConfig.recharge.balance_unavailable_text),
      payment_title: stringField(recharge, 'payment_title', defaultMiniappConfig.recharge.payment_title),
      payment_security_text: stringField(recharge, 'payment_security_text', defaultMiniappConfig.recharge.payment_security_text),
      records_button_text: stringField(recharge, 'records_button_text', defaultMiniappConfig.recharge.records_button_text),
      pay_button_text: stringField(recharge, 'pay_button_text', defaultMiniappConfig.recharge.pay_button_text),
      payment_method_text: stringField(recharge, 'payment_method_text', defaultMiniappConfig.recharge.payment_method_text)
    },
    reward: {
      ad_title: stringField(reward, 'ad_title', defaultMiniappConfig.reward.ad_title),
      ad_subtitle: stringField(reward, 'ad_subtitle', defaultMiniappConfig.reward.ad_subtitle),
      video_title: stringField(reward, 'video_title', defaultMiniappConfig.reward.video_title),
      rules_title: stringField(reward, 'rules_title', defaultMiniappConfig.reward.rules_title),
      backend_config_badge: stringField(reward, 'backend_config_badge', defaultMiniappConfig.reward.backend_config_badge),
      watch_button_text: stringField(reward, 'watch_button_text', defaultMiniappConfig.reward.watch_button_text),
      claim_success_text: stringField(reward, 'claim_success_text', defaultMiniappConfig.reward.claim_success_text)
    },
    invite: {
      title: stringField(invite, 'title', defaultMiniappConfig.invite.title),
      subtitle: stringField(invite, 'subtitle', defaultMiniappConfig.invite.subtitle),
      code_label: stringField(invite, 'code_label', defaultMiniappConfig.invite.code_label),
      copy_button_text: stringField(invite, 'copy_button_text', defaultMiniappConfig.invite.copy_button_text),
      rules_title: stringField(invite, 'rules_title', defaultMiniappConfig.invite.rules_title),
      records_title: stringField(invite, 'records_title', defaultMiniappConfig.invite.records_title)
    },
    result: {
      title: stringField(result, 'title', defaultMiniappConfig.result.title),
      detail_title: stringField(result, 'detail_title', defaultMiniappConfig.result.detail_title),
      no_images_text: stringField(result, 'no_images_text', defaultMiniappConfig.result.no_images_text),
      save_button_text: stringField(result, 'save_button_text', defaultMiniappConfig.result.save_button_text),
      share_button_text: stringField(result, 'share_button_text', defaultMiniappConfig.result.share_button_text),
      regenerate_button_text: stringField(result, 'regenerate_button_text', defaultMiniappConfig.result.regenerate_button_text),
      task_list_button_text: stringField(result, 'task_list_button_text', defaultMiniappConfig.result.task_list_button_text),
      retry_button_text: stringField(result, 'retry_button_text', defaultMiniappConfig.result.retry_button_text),
      back_history_text: stringField(result, 'back_history_text', defaultMiniappConfig.result.back_history_text)
    },
    records: {
      history_title: stringField(records, 'history_title', defaultMiniappConfig.records.history_title),
      history_subtitle: stringField(records, 'history_subtitle', defaultMiniappConfig.records.history_subtitle),
      orders_title: stringField(records, 'orders_title', defaultMiniappConfig.records.orders_title),
      orders_subtitle: stringField(records, 'orders_subtitle', defaultMiniappConfig.records.orders_subtitle),
      wallet_title: stringField(records, 'wallet_title', defaultMiniappConfig.records.wallet_title),
      wallet_subtitle: stringField(records, 'wallet_subtitle', defaultMiniappConfig.records.wallet_subtitle),
      recharge_title: stringField(records, 'recharge_title', defaultMiniappConfig.records.recharge_title),
      recharge_subtitle: stringField(records, 'recharge_subtitle', defaultMiniappConfig.records.recharge_subtitle),
      reward_title: stringField(records, 'reward_title', defaultMiniappConfig.records.reward_title),
      loading_text: stringField(records, 'loading_text', defaultMiniappConfig.records.loading_text),
      reload_text: stringField(records, 'reload_text', defaultMiniappConfig.records.reload_text),
      empty_text: stringField(records, 'empty_text', defaultMiniappConfig.records.empty_text)
    },
    profile: {
      balance_title: stringField(profile, 'balance_title', defaultMiniappConfig.profile.balance_title),
      recharge_button_text: stringField(profile, 'recharge_button_text', defaultMiniappConfig.profile.recharge_button_text),
      service_title: stringField(profile, 'service_title', defaultMiniappConfig.profile.service_title),
      invite_banner_title: stringField(profile, 'invite_banner_title', defaultMiniappConfig.profile.invite_banner_title),
      invite_banner_cta: stringField(profile, 'invite_banner_cta', defaultMiniappConfig.profile.invite_banner_cta),
      invite_banner_loading_text: stringField(profile, 'invite_banner_loading_text', defaultMiniappConfig.profile.invite_banner_loading_text),
      menu_generation_history: stringField(profile, 'menu_generation_history', defaultMiniappConfig.profile.menu_generation_history),
      menu_orders: stringField(profile, 'menu_orders', defaultMiniappConfig.profile.menu_orders),
      menu_recharge_records: stringField(profile, 'menu_recharge_records', defaultMiniappConfig.profile.menu_recharge_records),
      menu_ad_rewards: stringField(profile, 'menu_ad_rewards', defaultMiniappConfig.profile.menu_ad_rewards),
      menu_invite: stringField(profile, 'menu_invite', defaultMiniappConfig.profile.menu_invite),
      menu_wallet: stringField(profile, 'menu_wallet', defaultMiniappConfig.profile.menu_wallet)
    }
  };
}

export const useConfigStore = defineStore('config', {
  state: (): ConfigState => ({
    config: normalizeMiniappConfig(),
    loaded: false,
    loading: false,
    error: null
  }),
  getters: {
    diamondUnit: (state) => state.config.units.diamond
  },
  actions: {
    async loadConfig(force = false) {
      if (this.loaded && !force) {
        return this.config;
      }

      this.loading = true;
      this.error = null;

      try {
        const response = await fetchMiniappConfig();
        this.config = normalizeMiniappConfig(response.config);
      } catch (error) {
        this.config = normalizeMiniappConfig();
        this.error = error instanceof Error ? error.message : '小程序配置加载失败';
      } finally {
        this.loaded = true;
        this.loading = false;
      }

      return this.config;
    }
  }
});
