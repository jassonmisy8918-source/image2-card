export interface MiniappLoginRuntimeConfig {
  title: string;
  subtitle: string;
  button_text: string;
}

export interface MiniappHomeRuntimeConfig {
  title: string;
  hero_title: string;
  hero_subtitle: string;
  hero_cta: string;
  category_title: string;
  category_all_text: string;
  hot_title: string;
  latest_title: string;
}

export interface MiniappCreateRuntimeConfig {
  title: string;
  subtitle: string;
  upload_text: string;
  template_label: string;
  template_placeholder: string;
  template_hint: string;
  template_id_placeholder: string;
  count_label: string;
  price_prefix: string;
  submit_text: string;
  missing_template_toast: string;
  missing_upload_toast: string;
}

export interface MiniappStatusRuntimeConfig {
  title: string;
  loading_text: string;
  task_id_label: string;
  refresh_text: string;
}

export interface MiniappTabsRuntimeConfig {
  home: string;
  category: string;
  create: string;
  tasks: string;
  profile: string;
}

export interface MiniappUnitsRuntimeConfig {
  diamond: string;
}

export interface MiniappFeaturesRuntimeConfig {
  show_center_create_tab: boolean;
}

export interface MiniappRechargeRuntimeConfig {
  title: string;
  subtitle: string;
  pay_button_text: string;
  payment_method_text: string;
}

export interface MiniappRewardRuntimeConfig {
  ad_title: string;
  ad_subtitle: string;
  watch_button_text: string;
  claim_success_text: string;
}

export interface MiniappInviteRuntimeConfig {
  title: string;
  subtitle: string;
  copy_button_text: string;
  rules_title: string;
}

export interface MiniappResultRuntimeConfig {
  title: string;
  save_button_text: string;
  share_button_text: string;
  regenerate_button_text: string;
}

export interface MiniappRecordsRuntimeConfig {
  orders_title: string;
  wallet_title: string;
  recharge_title: string;
  reward_title: string;
  empty_text: string;
}

export interface MiniappRuntimeConfig {
  app_name: string;
  security_note: string;
  login: MiniappLoginRuntimeConfig;
  home: MiniappHomeRuntimeConfig;
  create: MiniappCreateRuntimeConfig;
  status: MiniappStatusRuntimeConfig;
  tabs: MiniappTabsRuntimeConfig;
  units: MiniappUnitsRuntimeConfig;
  features: MiniappFeaturesRuntimeConfig;
  recharge: MiniappRechargeRuntimeConfig;
  reward: MiniappRewardRuntimeConfig;
  invite: MiniappInviteRuntimeConfig;
  result: MiniappResultRuntimeConfig;
  records: MiniappRecordsRuntimeConfig;
}

export interface MiniappRuntimeConfigPatch {
  app_name?: string;
  security_note?: string;
  login?: Partial<MiniappLoginRuntimeConfig>;
  home?: Partial<MiniappHomeRuntimeConfig>;
  create?: Partial<MiniappCreateRuntimeConfig>;
  status?: Partial<MiniappStatusRuntimeConfig>;
  tabs?: Partial<MiniappTabsRuntimeConfig>;
  units?: Partial<MiniappUnitsRuntimeConfig>;
  features?: Partial<MiniappFeaturesRuntimeConfig>;
  recharge?: Partial<MiniappRechargeRuntimeConfig>;
  reward?: Partial<MiniappRewardRuntimeConfig>;
  invite?: Partial<MiniappInviteRuntimeConfig>;
  result?: Partial<MiniappResultRuntimeConfig>;
  records?: Partial<MiniappRecordsRuntimeConfig>;
}

export interface MiniappConfigResponse {
  config: MiniappRuntimeConfigPatch;
}
