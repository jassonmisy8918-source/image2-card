<?php

declare(strict_types=1);

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Services\AdminOperationLogService;
use App\Services\ConfigService;
use App\Services\WechatPayService;
use Illuminate\Http\Request;
use Throwable;

class AdminConfigController extends Controller
{
    public function aiProvider(ConfigService $config): array
    {
        return $this->success(['config' => $config->currentAiProvider()]);
    }

    public function updateAiProvider(Request $request, ConfigService $config, AdminOperationLogService $log): array
    {
        $data = $request->validate([
            'name' => ['nullable', 'string', 'max:100'],
            'base_url' => ['required', 'url'],
            'api_key' => ['nullable', 'string'],
            'model' => ['required', 'string', 'max:100'],
            'endpoint_path' => ['nullable', 'string', 'max:200'],
            'timeout_seconds' => ['nullable', 'integer', 'min:1', 'max:600'],
            'retry_times' => ['nullable', 'integer', 'min:0', 'max:10'],
            'is_enabled' => ['nullable', 'boolean'],
            'extra' => ['nullable', 'array'],
        ]);

        $result = $config->updateAiProvider($data);
        $log->record($request, 'configs.ai_provider.update', 'ai_provider_config', $result['config']['id'] ?? null, $result['config']);

        return $this->success($result);
    }

    public function cos(ConfigService $config): array
    {
        return $this->success(['config' => $config->currentCos()]);
    }

    public function updateCos(Request $request, ConfigService $config, AdminOperationLogService $log): array
    {
        $data = $request->validate([
            'secret_id' => ['required', 'string', 'max:200'],
            'secret_key' => ['nullable', 'string'],
            'bucket' => ['required', 'string', 'max:200'],
            'region' => ['required', 'string', 'max:100'],
            'cdn_domain' => ['nullable', 'string', 'max:255'],
            'upload_dir' => ['nullable', 'string', 'max:200'],
            'is_enabled' => ['nullable', 'boolean'],
        ]);

        $result = $config->updateCos($data);
        $log->record($request, 'configs.cos.update', 'cos_config', $result['config']['id'] ?? null, $result['config']);

        return $this->success($result);
    }

    public function wechatMiniapp(ConfigService $config): array
    {
        return $this->success(['config' => $config->currentWechatMiniapp()]);
    }

    public function updateWechatMiniapp(Request $request, ConfigService $config, AdminOperationLogService $log): array
    {
        $data = $request->validate([
            'app_id' => ['required', 'string', 'max:64'],
            'app_secret' => ['nullable', 'string'],
            'is_enabled' => ['nullable', 'boolean'],
            'allow_mock_login' => ['nullable', 'boolean'],
        ]);

        $result = $config->updateWechatMiniapp($data);
        $log->record($request, 'configs.wechat_miniapp.update', 'system_config', null, $result['config']);

        return $this->success($result);
    }

    public function wechatPay(ConfigService $config): array
    {
        return $this->success(['config' => $config->currentWechatPay()]);
    }

    public function updateWechatPay(Request $request, ConfigService $config, AdminOperationLogService $log): array
    {
        $data = $request->validate([
            'mch_id' => ['required', 'string', 'max:64'],
            'app_id' => ['required', 'string', 'max:64'],
            'api_v3_key' => ['nullable', 'string'],
            'certificate_serial_no' => ['nullable', 'string', 'max:128'],
            'private_key_path' => ['nullable', 'string'],
            'platform_certificate_path' => ['nullable', 'string'],
            'notify_url' => ['required', 'url'],
            'is_enabled' => ['nullable', 'boolean'],
        ]);

        $result = $config->updateWechatPay($data);
        $log->record($request, 'configs.wechat_pay.update', 'wechat_pay_config', $result['config']['id'] ?? null, $result['config']);

        return $this->success($result);
    }

    public function downloadWechatPayCertificate(
        Request $request,
        WechatPayService $pay,
        AdminOperationLogService $log,
    ): array {
        try {
            $result = $pay->downloadPlatformCertificate();
        } catch (Throwable $exception) {
            $log->record($request, 'configs.wechat_pay.download_certificate.failed', 'system_config', null, [
                'outcome' => 'failed',
                'error' => $exception->getMessage(),
            ]);

            throw $exception;
        }

        $log->record($request, 'configs.wechat_pay.download_certificate', 'system_config', null, array_merge($result, [
            'outcome' => 'succeeded',
        ]));

        return $this->success($result);
    }

    public function wechatAd(ConfigService $config): array
    {
        return $this->success(['config' => $config->currentWechatAd()]);
    }

    public function updateWechatAd(Request $request, ConfigService $config, AdminOperationLogService $log): array
    {
        $data = $request->validate([
            'app_id' => ['required', 'string', 'max:64'],
            'rewarded_video_ad_unit_id' => ['required', 'string', 'max:128'],
            'reward_diamonds' => ['required', 'integer', 'min:0'],
            'daily_limit' => ['required', 'integer', 'min:0'],
            'is_enabled' => ['nullable', 'boolean'],
        ]);

        $result = $config->updateWechatAd($data);
        $log->record($request, 'configs.wechat_ad.update', 'wechat_ad_config', $result['config']['id'] ?? null, $result['config']);

        return $this->success($result);
    }

    public function miniapp(ConfigService $config): array
    {
        return $this->success($config->publicMiniappConfig());
    }

    public function updateMiniapp(Request $request, ConfigService $config, AdminOperationLogService $log): array
    {
        $data = $request->validate([
            'config' => ['required', 'array:app_name,security_note,login,home,create,status,tabs,units,features,recharge,reward,invite,result,records,profile'],
            'config.app_name' => ['nullable', 'string', 'max:80'],
            'config.security_note' => ['nullable', 'string', 'max:300'],
            'config.login' => ['nullable', 'array:title,subtitle,button_text'],
            'config.login.title' => ['nullable', 'string', 'max:80'],
            'config.login.subtitle' => ['nullable', 'string', 'max:160'],
            'config.login.button_text' => ['nullable', 'string', 'max:40'],
            'config.home' => ['nullable', 'array:title,hero_title,hero_subtitle,hero_cta,category_title,category_all_text,hot_title,latest_title'],
            'config.home.title' => ['nullable', 'string', 'max:80'],
            'config.home.hero_title' => ['nullable', 'string', 'max:80'],
            'config.home.hero_subtitle' => ['nullable', 'string', 'max:160'],
            'config.home.hero_cta' => ['nullable', 'string', 'max:40'],
            'config.home.category_title' => ['nullable', 'string', 'max:60'],
            'config.home.category_all_text' => ['nullable', 'string', 'max:20'],
            'config.home.hot_title' => ['nullable', 'string', 'max:60'],
            'config.home.latest_title' => ['nullable', 'string', 'max:60'],
            'config.create' => ['nullable', 'array:title,subtitle,upload_text,template_label,template_placeholder,template_hint,template_id_placeholder,count_label,price_prefix,submit_text,missing_template_toast,missing_upload_toast'],
            'config.create.title' => ['nullable', 'string', 'max:80'],
            'config.create.subtitle' => ['nullable', 'string', 'max:160'],
            'config.create.upload_text' => ['nullable', 'string', 'max:40'],
            'config.create.template_label' => ['nullable', 'string', 'max:40'],
            'config.create.template_placeholder' => ['nullable', 'string', 'max:80'],
            'config.create.template_hint' => ['nullable', 'string', 'max:160'],
            'config.create.template_id_placeholder' => ['nullable', 'string', 'max:40'],
            'config.create.count_label' => ['nullable', 'string', 'max:40'],
            'config.create.price_prefix' => ['nullable', 'string', 'max:80'],
            'config.create.submit_text' => ['nullable', 'string', 'max:40'],
            'config.create.missing_template_toast' => ['nullable', 'string', 'max:60'],
            'config.create.missing_upload_toast' => ['nullable', 'string', 'max:60'],
            'config.status' => ['nullable', 'array:title,loading_text,task_id_label,refresh_text'],
            'config.status.title' => ['nullable', 'string', 'max:80'],
            'config.status.loading_text' => ['nullable', 'string', 'max:40'],
            'config.status.task_id_label' => ['nullable', 'string', 'max:40'],
            'config.status.refresh_text' => ['nullable', 'string', 'max:40'],
            'config.tabs' => ['nullable', 'array:home,category,create,tasks,profile'],
            'config.tabs.home' => ['nullable', 'string', 'max:20'],
            'config.tabs.category' => ['nullable', 'string', 'max:20'],
            'config.tabs.create' => ['nullable', 'string', 'max:20'],
            'config.tabs.tasks' => ['nullable', 'string', 'max:20'],
            'config.tabs.profile' => ['nullable', 'string', 'max:20'],
            'config.units' => ['nullable', 'array:diamond'],
            'config.units.diamond' => ['nullable', 'string', 'max:20'],
            'config.features' => ['nullable', 'array:show_center_create_tab'],
            'config.features.show_center_create_tab' => ['nullable', 'boolean'],
            'config.recharge' => ['nullable', 'array:title,subtitle,balance_subtitle,balance_loading_text,balance_unavailable_text,payment_title,payment_security_text,records_button_text,pay_button_text,payment_method_text'],
            'config.recharge.title' => ['nullable', 'string', 'max:80'],
            'config.recharge.subtitle' => ['nullable', 'string', 'max:160'],
            'config.recharge.balance_subtitle' => ['nullable', 'string', 'max:80'],
            'config.recharge.balance_loading_text' => ['nullable', 'string', 'max:60'],
            'config.recharge.balance_unavailable_text' => ['nullable', 'string', 'max:60'],
            'config.recharge.payment_title' => ['nullable', 'string', 'max:80'],
            'config.recharge.payment_security_text' => ['nullable', 'string', 'max:160'],
            'config.recharge.records_button_text' => ['nullable', 'string', 'max:40'],
            'config.recharge.pay_button_text' => ['nullable', 'string', 'max:40'],
            'config.recharge.payment_method_text' => ['nullable', 'string', 'max:40'],
            'config.reward' => ['nullable', 'array:ad_title,ad_subtitle,video_title,rules_title,backend_config_badge,watch_button_text,claim_success_text'],
            'config.reward.ad_title' => ['nullable', 'string', 'max:80'],
            'config.reward.ad_subtitle' => ['nullable', 'string', 'max:160'],
            'config.reward.video_title' => ['nullable', 'string', 'max:80'],
            'config.reward.rules_title' => ['nullable', 'string', 'max:80'],
            'config.reward.backend_config_badge' => ['nullable', 'string', 'max:40'],
            'config.reward.watch_button_text' => ['nullable', 'string', 'max:40'],
            'config.reward.claim_success_text' => ['nullable', 'string', 'max:60'],
            'config.invite' => ['nullable', 'array:title,subtitle,code_label,copy_button_text,rules_title,records_title'],
            'config.invite.title' => ['nullable', 'string', 'max:80'],
            'config.invite.subtitle' => ['nullable', 'string', 'max:160'],
            'config.invite.code_label' => ['nullable', 'string', 'max:40'],
            'config.invite.copy_button_text' => ['nullable', 'string', 'max:40'],
            'config.invite.rules_title' => ['nullable', 'string', 'max:80'],
            'config.invite.records_title' => ['nullable', 'string', 'max:80'],
            'config.result' => ['nullable', 'array:title,detail_title,no_images_text,save_button_text,share_button_text,regenerate_button_text,task_list_button_text,retry_button_text,back_history_text'],
            'config.result.title' => ['nullable', 'string', 'max:80'],
            'config.result.detail_title' => ['nullable', 'string', 'max:80'],
            'config.result.no_images_text' => ['nullable', 'string', 'max:120'],
            'config.result.save_button_text' => ['nullable', 'string', 'max:40'],
            'config.result.share_button_text' => ['nullable', 'string', 'max:40'],
            'config.result.regenerate_button_text' => ['nullable', 'string', 'max:40'],
            'config.result.task_list_button_text' => ['nullable', 'string', 'max:40'],
            'config.result.retry_button_text' => ['nullable', 'string', 'max:40'],
            'config.result.back_history_text' => ['nullable', 'string', 'max:40'],
            'config.records' => ['nullable', 'array:history_title,history_subtitle,orders_title,orders_subtitle,wallet_title,wallet_subtitle,recharge_title,recharge_subtitle,reward_title,loading_text,reload_text,empty_text'],
            'config.records.history_title' => ['nullable', 'string', 'max:80'],
            'config.records.history_subtitle' => ['nullable', 'string', 'max:160'],
            'config.records.orders_title' => ['nullable', 'string', 'max:80'],
            'config.records.orders_subtitle' => ['nullable', 'string', 'max:160'],
            'config.records.wallet_title' => ['nullable', 'string', 'max:80'],
            'config.records.wallet_subtitle' => ['nullable', 'string', 'max:160'],
            'config.records.recharge_title' => ['nullable', 'string', 'max:80'],
            'config.records.recharge_subtitle' => ['nullable', 'string', 'max:160'],
            'config.records.reward_title' => ['nullable', 'string', 'max:80'],
            'config.records.loading_text' => ['nullable', 'string', 'max:60'],
            'config.records.reload_text' => ['nullable', 'string', 'max:40'],
            'config.records.empty_text' => ['nullable', 'string', 'max:60'],
            'config.profile' => ['nullable', 'array:balance_title,recharge_button_text,service_title,invite_banner_title,invite_banner_cta,invite_banner_loading_text,menu_generation_history,menu_orders,menu_recharge_records,menu_ad_rewards,menu_invite,menu_wallet'],
            'config.profile.balance_title' => ['nullable', 'string', 'max:80'],
            'config.profile.recharge_button_text' => ['nullable', 'string', 'max:40'],
            'config.profile.service_title' => ['nullable', 'string', 'max:80'],
            'config.profile.invite_banner_title' => ['nullable', 'string', 'max:80'],
            'config.profile.invite_banner_cta' => ['nullable', 'string', 'max:40'],
            'config.profile.invite_banner_loading_text' => ['nullable', 'string', 'max:60'],
            'config.profile.menu_generation_history' => ['nullable', 'string', 'max:40'],
            'config.profile.menu_orders' => ['nullable', 'string', 'max:40'],
            'config.profile.menu_recharge_records' => ['nullable', 'string', 'max:40'],
            'config.profile.menu_ad_rewards' => ['nullable', 'string', 'max:40'],
            'config.profile.menu_invite' => ['nullable', 'string', 'max:40'],
            'config.profile.menu_wallet' => ['nullable', 'string', 'max:40'],
        ]);

        $result = $config->updateMiniappConfig($data);
        $log->record($request, 'configs.miniapp.update', 'system_config', null, $result['config']);

        return $this->success($result);
    }
}
