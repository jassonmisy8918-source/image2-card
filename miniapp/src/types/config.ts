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
  rules_title: string;
  daily_limit_text: string;
  selected_template_empty_text: string;
  template_load_error_text: string;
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
  balance_subtitle: string;
  balance_loading_text: string;
  balance_unavailable_text: string;
  packages_loading_text: string;
  packages_empty_text: string;
  packages_error_text: string;
  reload_packages_text: string;
  package_rules_title: string;
  package_bonus_prefix: string;
  payment_title: string;
  payment_security_text: string;
  records_button_text: string;
  pay_button_text: string;
  payment_method_text: string;
}

export interface MiniappRewardRuntimeConfig {
  ad_title: string;
  ad_subtitle: string;
  video_title: string;
  progress_title: string;
  claimed_label: string;
  remaining_label: string;
  per_reward_label: string;
  latest_record_title: string;
  profile_loading_text: string;
  profile_error_text: string;
  no_ad_unit_text: string;
  daily_limit_reached_text: string;
  disabled_text: string;
  no_record_text: string;
  rules_title: string;
  rules_loading_text: string;
  rules_reload_text: string;
  backend_config_badge: string;
  watch_button_text: string;
  claim_success_text: string;
}

export interface MiniappInviteRuntimeConfig {
  title: string;
  subtitle: string;
  code_label: string;
  copy_button_text: string;
  share_button_text: string;
  copy_link_text: string;
  bind_hint_text: string;
  info_loading_text: string;
  info_error_text: string;
  reload_info_text: string;
  no_code_text: string;
  copy_success_text: string;
  copy_link_success_text: string;
  rules_title: string;
  records_title: string;
}

export interface MiniappResultRuntimeConfig {
  title: string;
  detail_title: string;
  no_images_text: string;
  save_button_text: string;
  share_button_text: string;
  regenerate_button_text: string;
  task_list_button_text: string;
  retry_button_text: string;
  back_history_text: string;
}

export interface MiniappRecordsRuntimeConfig {
  history_title: string;
  history_subtitle: string;
  orders_title: string;
  orders_subtitle: string;
  wallet_title: string;
  wallet_subtitle: string;
  recharge_title: string;
  recharge_subtitle: string;
  reward_title: string;
  loading_text: string;
  reload_text: string;
  empty_text: string;
}

export interface MiniappProfileRuntimeConfig {
  balance_title: string;
  recharge_button_text: string;
  recent_status_title: string;
  status_loading_text: string;
  status_ready_text: string;
  rules_title: string;
  config_error_text: string;
  generation_empty_text: string;
  generation_empty_hint: string;
  ad_reward_empty_text: string;
  ad_reward_empty_hint: string;
  invite_empty_text: string;
  invite_empty_hint: string;
  service_title: string;
  invite_banner_title: string;
  invite_banner_cta: string;
  invite_banner_loading_text: string;
  menu_generation_history: string;
  menu_orders: string;
  menu_recharge_records: string;
  menu_ad_rewards: string;
  menu_invite: string;
  menu_wallet: string;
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
  profile: MiniappProfileRuntimeConfig;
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
  profile?: Partial<MiniappProfileRuntimeConfig>;
}

export interface MiniappConfigResponse {
  config: MiniappRuntimeConfigPatch;
}
