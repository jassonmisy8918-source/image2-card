<?php

declare(strict_types=1);

namespace App\Services;

use App\Models\AiProviderConfig;
use App\Models\CosConfig;
use App\Models\SystemConfig;
use App\Models\WechatAdConfig;
use App\Models\WechatPayConfig;
use Illuminate\Support\Facades\Crypt;
use Throwable;

class ConfigService
{
    private const MINIAPP_GROUP = 'miniapp';
    private const MINIAPP_RUNTIME_KEY = 'runtime';
    private const WECHAT_GROUP = 'wechat';
    private const WECHAT_MINIAPP_KEY = 'miniapp_auth';
    private const WECHAT_PAY_GROUP = 'wechat_pay';
    private const WECHAT_PAY_PLATFORM_KEY = 'platform_certificate';

    public function currentAiProvider(): ?array
    {
        $config = AiProviderConfig::query()->latest('id')->first();

        return $config ? $this->maskAiProvider($config) : null;
    }

    public function updateAiProvider(array $payload): array
    {
        $name = (string) ($payload['name'] ?? 'default');
        $existing = AiProviderConfig::query()->where('name', $name)->first();
        $data = [
            'name' => $name,
            'base_url' => $payload['base_url'],
            'model' => $payload['model'],
            'endpoint_path' => $payload['endpoint_path'] ?? '/v1/images/generations',
            'timeout_seconds' => (int) ($payload['timeout_seconds'] ?? 60),
            'retry_times' => (int) ($payload['retry_times'] ?? 1),
            'is_enabled' => (bool) ($payload['is_enabled'] ?? false),
            'extra' => $payload['extra'] ?? null,
        ];

        if (! empty($payload['api_key'])) {
            $data['api_key_encrypted'] = Crypt::encryptString((string) $payload['api_key']);
        }

        $config = AiProviderConfig::query()->updateOrCreate(['id' => $existing?->id], $data);

        return ['config' => $this->maskAiProvider($config)];
    }

    public function currentCos(): ?array
    {
        $config = CosConfig::query()->latest('id')->first();

        return $config ? $this->maskCos($config) : null;
    }

    public function updateCos(array $payload): array
    {
        $existing = CosConfig::query()->latest('id')->first();
        $data = [
            'secret_id' => $payload['secret_id'],
            'bucket' => $payload['bucket'],
            'region' => $payload['region'],
            'cdn_domain' => $payload['cdn_domain'] ?? null,
            'upload_dir' => $payload['upload_dir'] ?? 'uploads',
            'is_enabled' => (bool) ($payload['is_enabled'] ?? false),
        ];

        if (! empty($payload['secret_key'])) {
            $data['secret_key_encrypted'] = Crypt::encryptString((string) $payload['secret_key']);
        }

        $config = CosConfig::query()->updateOrCreate(['id' => $existing?->id], $data);

        return ['config' => $this->maskCos($config)];
    }

    public function currentWechatMiniapp(): array
    {
        $credentials = $this->wechatMiniappCredentials();

        return [
            'app_id' => $credentials['app_id'],
            'is_enabled' => $credentials['is_enabled'],
            'allow_mock_login' => $credentials['allow_mock_login'],
            'has_app_secret' => $credentials['app_secret'] !== '',
        ];
    }

    public function updateWechatMiniapp(array $payload): array
    {
        $current = $this->storedWechatMiniappValue();
        $value = [
            'app_id' => $payload['app_id'],
            'is_enabled' => (bool) ($payload['is_enabled'] ?? false),
            'allow_mock_login' => (bool) ($payload['allow_mock_login'] ?? false),
        ];

        if (! empty($payload['app_secret'])) {
            $value['app_secret_encrypted'] = Crypt::encryptString((string) $payload['app_secret']);
        } elseif (! empty($current['app_secret_encrypted'])) {
            $value['app_secret_encrypted'] = $current['app_secret_encrypted'];
        }

        SystemConfig::query()->updateOrCreate(
            [
                'config_group' => self::WECHAT_GROUP,
                'key' => self::WECHAT_MINIAPP_KEY,
            ],
            [
                'value' => $value,
                'remark' => 'Wechat miniapp login credentials managed by admin.',
            ],
        );

        return ['config' => $this->currentWechatMiniapp()];
    }

    /**
     * @return array{app_id: string, app_secret: string, is_enabled: bool, allow_mock_login: bool}
     */
    public function wechatMiniappCredentials(): array
    {
        $stored = $this->storedWechatMiniappValue();
        $appId = $this->stringValue($stored['app_id'] ?? null, (string) config('services.wechat.miniapp.appid', ''));
        $secret = $this->decryptNullableString($stored['app_secret_encrypted'] ?? null)
            ?: (string) config('services.wechat.miniapp.secret', '');

        $hasStoredConfig = $stored !== [];

        return [
            'app_id' => $appId,
            'app_secret' => $secret,
            'is_enabled' => $hasStoredConfig
                ? (bool) ($stored['is_enabled'] ?? false)
                : ($appId !== '' && $secret !== ''),
            'allow_mock_login' => $hasStoredConfig
                ? (bool) ($stored['allow_mock_login'] ?? false)
                : (bool) config('services.wechat.miniapp.mock_login', false),
        ];
    }

    public function currentWechatPay(): ?array
    {
        $config = WechatPayConfig::query()->latest('id')->first();

        if (! $config) {
            return null;
        }

        return array_merge($this->maskWechatPay($config), [
            'platform_certificate_path' => $this->wechatPayPlatformCertificatePath(),
        ]);
    }

    public function updateWechatPay(array $payload): array
    {
        $existing = WechatPayConfig::query()->latest('id')->first();
        $data = [
            'mch_id' => $payload['mch_id'],
            'app_id' => $payload['app_id'],
            'certificate_serial_no' => $payload['certificate_serial_no'] ?? null,
            'notify_url' => $payload['notify_url'],
            'is_enabled' => (bool) ($payload['is_enabled'] ?? false),
        ];

        if (! empty($payload['api_v3_key'])) {
            $data['api_v3_key_encrypted'] = Crypt::encryptString((string) $payload['api_v3_key']);
        }

        if (array_key_exists('private_key_path', $payload)) {
            $data['private_key_path'] = $payload['private_key_path'] ?? null;
        } elseif ($existing?->private_key_path) {
            $data['private_key_path'] = $existing->private_key_path;
        }

        $config = WechatPayConfig::query()->updateOrCreate(['id' => $existing?->id], $data);

        if (array_key_exists('platform_certificate_path', $payload)) {
            SystemConfig::query()->updateOrCreate(
                [
                    'config_group' => self::WECHAT_PAY_GROUP,
                    'key' => self::WECHAT_PAY_PLATFORM_KEY,
                ],
                [
                    'value' => [
                        'platform_certificate_path' => (string) ($payload['platform_certificate_path'] ?? ''),
                    ],
                    'remark' => 'Wechat Pay platform certificate path or PEM managed by admin.',
                ],
            );
        }

        return ['config' => $this->currentWechatPay()];
    }

    public function wechatPayPlatformCertificatePath(): string
    {
        $record = SystemConfig::query()
            ->where('config_group', self::WECHAT_PAY_GROUP)
            ->where('key', self::WECHAT_PAY_PLATFORM_KEY)
            ->first();

        $value = is_array($record?->value) ? $record->value : [];

        return $this->stringValue(
            $value['platform_certificate_path'] ?? null,
            (string) config('services.wechat.pay.platform_certificate_path', ''),
        );
    }

    public function currentWechatAd(): ?array
    {
        $config = WechatAdConfig::query()->latest('id')->first();

        return $config?->toArray();
    }

    public function updateWechatAd(array $payload): array
    {
        $existing = WechatAdConfig::query()->latest('id')->first();
        $config = WechatAdConfig::query()->updateOrCreate(
            ['id' => $existing?->id],
            [
                'app_id' => $payload['app_id'],
                'rewarded_video_ad_unit_id' => $payload['rewarded_video_ad_unit_id'],
                'reward_diamonds' => (int) ($payload['reward_diamonds'] ?? 0),
                'daily_limit' => (int) ($payload['daily_limit'] ?? 0),
                'is_enabled' => (bool) ($payload['is_enabled'] ?? false),
            ],
        );

        return ['config' => $config->toArray()];
    }

    public function currentMiniappConfig(): array
    {
        $record = SystemConfig::query()
            ->where('config_group', self::MINIAPP_GROUP)
            ->where('key', self::MINIAPP_RUNTIME_KEY)
            ->first();

        $stored = is_array($record?->value) ? $record->value : [];

        return $this->normalizeMiniappConfig(
            array_replace_recursive($this->defaultMiniappConfig(), $stored),
        );
    }

    public function publicMiniappConfig(): array
    {
        return ['config' => $this->currentMiniappConfig()];
    }

    public function updateMiniappConfig(array $payload): array
    {
        $incoming = is_array($payload['config'] ?? null) ? $payload['config'] : [];
        $config = $this->normalizeMiniappConfig(
            array_replace_recursive($this->currentMiniappConfig(), $incoming),
        );

        SystemConfig::query()->updateOrCreate(
            [
                'config_group' => self::MINIAPP_GROUP,
                'key' => self::MINIAPP_RUNTIME_KEY,
            ],
            [
                'value' => $config,
                'remark' => 'Public miniapp runtime copy and feature switches managed by admin.',
            ],
        );

        return ['config' => $config];
    }

    private function defaultMiniappConfig(): array
    {
        return [
            'app_name' => 'AI 绘图',
            'security_note' => '小程序只调用后端公开接口，密钥、签名和支付配置均由服务端管理。',
            'login' => [
                'title' => 'AI 绘图',
                'subtitle' => '微信登录后即可创作头像、写真和证件照。',
                'button_text' => '微信一键登录',
            ],
            'home' => [
                'title' => 'AI 绘图',
                'hero_title' => 'AI 创作让想象变为现实',
                'hero_subtitle' => '上传照片，选择模板，快速生成专属图片',
                'hero_cta' => '开始创作',
                'category_title' => '分类入口',
                'category_all_text' => '全部',
                'hot_title' => '热门推荐',
                'latest_title' => '最新上线',
            ],
            'create' => [
                'title' => '开始创作',
                'subtitle' => '上传原图，选择模板，生成专属图片',
                'upload_text' => '点击上传图片',
                'template_label' => '选用图片类型',
                'template_placeholder' => '请选择模板',
                'template_hint' => '从分类或模板详情进入后会自动带入模板',
                'template_id_placeholder' => '模板 ID',
                'count_label' => '生成数量',
                'price_prefix' => '本次生成需要',
                'submit_text' => '立即生成',
                'missing_template_toast' => '请选择模板',
                'missing_upload_toast' => '请先上传图片',
            ],
            'status' => [
                'title' => '任务状态',
                'loading_text' => '加载中',
                'task_id_label' => '任务 ID',
                'refresh_text' => '刷新',
            ],
            'tabs' => [
                'home' => '首页',
                'category' => '分类',
                'create' => '创作',
                'tasks' => '任务',
                'profile' => '我的',
            ],
            'units' => [
                'diamond' => '钻石',
            ],
            'features' => [
                'show_center_create_tab' => true,
            ],
            'recharge' => [
                'title' => '充值中心',
                'subtitle' => '选择套餐后使用微信支付完成充值',
                'balance_subtitle' => '当前钻石余额',
                'balance_loading_text' => '余额加载中...',
                'balance_unavailable_text' => '余额暂不可用',
                'payment_title' => '支付方式',
                'payment_security_text' => '支付参数由后端返回，小程序不保存微信支付密钥。',
                'records_button_text' => '查看记录',
                'pay_button_text' => '立即支付',
                'payment_method_text' => '微信支付',
            ],
            'reward' => [
                'ad_title' => '看广告领钻石',
                'ad_subtitle' => '观看完整激励视频后领取钻石奖励',
                'video_title' => '激励视频',
                'rules_title' => '奖励规则',
                'backend_config_badge' => '后端配置',
                'watch_button_text' => '立即观看',
                'claim_success_text' => '奖励已发放',
            ],
            'invite' => [
                'title' => '邀请好友',
                'subtitle' => '复制邀请码分享给好友，好友注册后获得奖励',
                'code_label' => '我的邀请码',
                'copy_button_text' => '复制邀请码',
                'rules_title' => '邀请奖励规则',
                'records_title' => '邀请奖励记录',
            ],
            'result' => [
                'title' => '生成结果',
                'detail_title' => '任务详情',
                'no_images_text' => '生成完成，但后端暂未返回图片地址',
                'save_button_text' => '保存图片',
                'share_button_text' => '分享',
                'regenerate_button_text' => '再来一张',
                'task_list_button_text' => '查看任务列表',
                'retry_button_text' => '重新生成',
                'back_history_text' => '返回任务列表',
            ],
            'records' => [
                'history_title' => '任务',
                'history_subtitle' => '查看生成进度和历史结果',
                'orders_title' => '订单记录',
                'orders_subtitle' => '查看充值订单状态和支付结果',
                'wallet_title' => '钻石流水',
                'wallet_subtitle' => '充值、消费、奖励和退款都会记录在这里',
                'recharge_title' => '充值记录',
                'recharge_subtitle' => '所有成功到账的充值记录',
                'reward_title' => '奖励记录',
                'loading_text' => '记录加载中...',
                'reload_text' => '重新加载',
                'empty_text' => '暂无记录',
            ],
            'profile' => [
                'balance_title' => '钻石余额',
                'recharge_button_text' => '充值',
                'service_title' => '我的服务',
                'invite_banner_title' => '邀请好友得钻石',
                'invite_banner_cta' => '去邀请',
                'invite_banner_loading_text' => '邀请奖励加载中',
                'menu_generation_history' => '生成历史',
                'menu_orders' => '订单记录',
                'menu_recharge_records' => '充值记录',
                'menu_ad_rewards' => '广告奖励',
                'menu_invite' => '邀请好友',
                'menu_wallet' => '钻石流水',
            ],
        ];
    }

    private function normalizeMiniappConfig(array $config): array
    {
        $default = $this->defaultMiniappConfig();
        $login = $this->arrayValue($config['login'] ?? null);
        $home = $this->arrayValue($config['home'] ?? null);
        $create = $this->arrayValue($config['create'] ?? null);
        $status = $this->arrayValue($config['status'] ?? null);
        $tabs = $this->arrayValue($config['tabs'] ?? null);
        $units = $this->arrayValue($config['units'] ?? null);
        $features = $this->arrayValue($config['features'] ?? null);
        $recharge = $this->arrayValue($config['recharge'] ?? null);
        $reward = $this->arrayValue($config['reward'] ?? null);
        $invite = $this->arrayValue($config['invite'] ?? null);
        $result = $this->arrayValue($config['result'] ?? null);
        $records = $this->arrayValue($config['records'] ?? null);
        $profile = $this->arrayValue($config['profile'] ?? null);

        return [
            'app_name' => $this->stringValue($config['app_name'] ?? null, $default['app_name']),
            'security_note' => $this->stringValue($config['security_note'] ?? null, $default['security_note']),
            'login' => [
                'title' => $this->stringValue($login['title'] ?? null, $default['login']['title']),
                'subtitle' => $this->stringValue($login['subtitle'] ?? null, $default['login']['subtitle']),
                'button_text' => $this->stringValue($login['button_text'] ?? null, $default['login']['button_text']),
            ],
            'home' => [
                'title' => $this->stringValue($home['title'] ?? null, $default['home']['title']),
                'hero_title' => $this->stringValue($home['hero_title'] ?? null, $default['home']['hero_title']),
                'hero_subtitle' => $this->stringValue($home['hero_subtitle'] ?? null, $default['home']['hero_subtitle']),
                'hero_cta' => $this->stringValue($home['hero_cta'] ?? null, $default['home']['hero_cta']),
                'category_title' => $this->stringValue($home['category_title'] ?? null, $default['home']['category_title']),
                'category_all_text' => $this->stringValue($home['category_all_text'] ?? null, $default['home']['category_all_text']),
                'hot_title' => $this->stringValue($home['hot_title'] ?? null, $default['home']['hot_title']),
                'latest_title' => $this->stringValue($home['latest_title'] ?? null, $default['home']['latest_title']),
            ],
            'create' => [
                'title' => $this->stringValue($create['title'] ?? null, $default['create']['title']),
                'subtitle' => $this->stringValue($create['subtitle'] ?? null, $default['create']['subtitle']),
                'upload_text' => $this->stringValue($create['upload_text'] ?? null, $default['create']['upload_text']),
                'template_label' => $this->stringValue($create['template_label'] ?? null, $default['create']['template_label']),
                'template_placeholder' => $this->stringValue($create['template_placeholder'] ?? null, $default['create']['template_placeholder']),
                'template_hint' => $this->stringValue($create['template_hint'] ?? null, $default['create']['template_hint']),
                'template_id_placeholder' => $this->stringValue($create['template_id_placeholder'] ?? null, $default['create']['template_id_placeholder']),
                'count_label' => $this->stringValue($create['count_label'] ?? null, $default['create']['count_label']),
                'price_prefix' => $this->stringValue($create['price_prefix'] ?? null, $default['create']['price_prefix']),
                'submit_text' => $this->stringValue($create['submit_text'] ?? null, $default['create']['submit_text']),
                'missing_template_toast' => $this->stringValue($create['missing_template_toast'] ?? null, $default['create']['missing_template_toast']),
                'missing_upload_toast' => $this->stringValue($create['missing_upload_toast'] ?? null, $default['create']['missing_upload_toast']),
            ],
            'status' => [
                'title' => $this->stringValue($status['title'] ?? null, $default['status']['title']),
                'loading_text' => $this->stringValue($status['loading_text'] ?? null, $default['status']['loading_text']),
                'task_id_label' => $this->stringValue($status['task_id_label'] ?? null, $default['status']['task_id_label']),
                'refresh_text' => $this->stringValue($status['refresh_text'] ?? null, $default['status']['refresh_text']),
            ],
            'tabs' => [
                'home' => $this->stringValue($tabs['home'] ?? null, $default['tabs']['home']),
                'category' => $this->stringValue($tabs['category'] ?? null, $default['tabs']['category']),
                'create' => $this->stringValue($tabs['create'] ?? null, $default['tabs']['create']),
                'tasks' => $this->stringValue($tabs['tasks'] ?? null, $default['tabs']['tasks']),
                'profile' => $this->stringValue($tabs['profile'] ?? null, $default['tabs']['profile']),
            ],
            'units' => [
                'diamond' => $this->stringValue($units['diamond'] ?? null, $default['units']['diamond']),
            ],
            'features' => [
                'show_center_create_tab' => is_bool($features['show_center_create_tab'] ?? null)
                    ? $features['show_center_create_tab']
                    : $default['features']['show_center_create_tab'],
            ],
            'recharge' => [
                'title' => $this->stringValue($recharge['title'] ?? null, $default['recharge']['title']),
                'subtitle' => $this->stringValue($recharge['subtitle'] ?? null, $default['recharge']['subtitle']),
                'balance_subtitle' => $this->stringValue($recharge['balance_subtitle'] ?? null, $default['recharge']['balance_subtitle']),
                'balance_loading_text' => $this->stringValue($recharge['balance_loading_text'] ?? null, $default['recharge']['balance_loading_text']),
                'balance_unavailable_text' => $this->stringValue($recharge['balance_unavailable_text'] ?? null, $default['recharge']['balance_unavailable_text']),
                'payment_title' => $this->stringValue($recharge['payment_title'] ?? null, $default['recharge']['payment_title']),
                'payment_security_text' => $this->stringValue($recharge['payment_security_text'] ?? null, $default['recharge']['payment_security_text']),
                'records_button_text' => $this->stringValue($recharge['records_button_text'] ?? null, $default['recharge']['records_button_text']),
                'pay_button_text' => $this->stringValue($recharge['pay_button_text'] ?? null, $default['recharge']['pay_button_text']),
                'payment_method_text' => $this->stringValue($recharge['payment_method_text'] ?? null, $default['recharge']['payment_method_text']),
            ],
            'reward' => [
                'ad_title' => $this->stringValue($reward['ad_title'] ?? null, $default['reward']['ad_title']),
                'ad_subtitle' => $this->stringValue($reward['ad_subtitle'] ?? null, $default['reward']['ad_subtitle']),
                'video_title' => $this->stringValue($reward['video_title'] ?? null, $default['reward']['video_title']),
                'rules_title' => $this->stringValue($reward['rules_title'] ?? null, $default['reward']['rules_title']),
                'backend_config_badge' => $this->stringValue($reward['backend_config_badge'] ?? null, $default['reward']['backend_config_badge']),
                'watch_button_text' => $this->stringValue($reward['watch_button_text'] ?? null, $default['reward']['watch_button_text']),
                'claim_success_text' => $this->stringValue($reward['claim_success_text'] ?? null, $default['reward']['claim_success_text']),
            ],
            'invite' => [
                'title' => $this->stringValue($invite['title'] ?? null, $default['invite']['title']),
                'subtitle' => $this->stringValue($invite['subtitle'] ?? null, $default['invite']['subtitle']),
                'code_label' => $this->stringValue($invite['code_label'] ?? null, $default['invite']['code_label']),
                'copy_button_text' => $this->stringValue($invite['copy_button_text'] ?? null, $default['invite']['copy_button_text']),
                'rules_title' => $this->stringValue($invite['rules_title'] ?? null, $default['invite']['rules_title']),
                'records_title' => $this->stringValue($invite['records_title'] ?? null, $default['invite']['records_title']),
            ],
            'result' => [
                'title' => $this->stringValue($result['title'] ?? null, $default['result']['title']),
                'detail_title' => $this->stringValue($result['detail_title'] ?? null, $default['result']['detail_title']),
                'no_images_text' => $this->stringValue($result['no_images_text'] ?? null, $default['result']['no_images_text']),
                'save_button_text' => $this->stringValue($result['save_button_text'] ?? null, $default['result']['save_button_text']),
                'share_button_text' => $this->stringValue($result['share_button_text'] ?? null, $default['result']['share_button_text']),
                'regenerate_button_text' => $this->stringValue($result['regenerate_button_text'] ?? null, $default['result']['regenerate_button_text']),
                'task_list_button_text' => $this->stringValue($result['task_list_button_text'] ?? null, $default['result']['task_list_button_text']),
                'retry_button_text' => $this->stringValue($result['retry_button_text'] ?? null, $default['result']['retry_button_text']),
                'back_history_text' => $this->stringValue($result['back_history_text'] ?? null, $default['result']['back_history_text']),
            ],
            'records' => [
                'history_title' => $this->stringValue($records['history_title'] ?? null, $default['records']['history_title']),
                'history_subtitle' => $this->stringValue($records['history_subtitle'] ?? null, $default['records']['history_subtitle']),
                'orders_title' => $this->stringValue($records['orders_title'] ?? null, $default['records']['orders_title']),
                'orders_subtitle' => $this->stringValue($records['orders_subtitle'] ?? null, $default['records']['orders_subtitle']),
                'wallet_title' => $this->stringValue($records['wallet_title'] ?? null, $default['records']['wallet_title']),
                'wallet_subtitle' => $this->stringValue($records['wallet_subtitle'] ?? null, $default['records']['wallet_subtitle']),
                'recharge_title' => $this->stringValue($records['recharge_title'] ?? null, $default['records']['recharge_title']),
                'recharge_subtitle' => $this->stringValue($records['recharge_subtitle'] ?? null, $default['records']['recharge_subtitle']),
                'reward_title' => $this->stringValue($records['reward_title'] ?? null, $default['records']['reward_title']),
                'loading_text' => $this->stringValue($records['loading_text'] ?? null, $default['records']['loading_text']),
                'reload_text' => $this->stringValue($records['reload_text'] ?? null, $default['records']['reload_text']),
                'empty_text' => $this->stringValue($records['empty_text'] ?? null, $default['records']['empty_text']),
            ],
            'profile' => [
                'balance_title' => $this->stringValue($profile['balance_title'] ?? null, $default['profile']['balance_title']),
                'recharge_button_text' => $this->stringValue($profile['recharge_button_text'] ?? null, $default['profile']['recharge_button_text']),
                'service_title' => $this->stringValue($profile['service_title'] ?? null, $default['profile']['service_title']),
                'invite_banner_title' => $this->stringValue($profile['invite_banner_title'] ?? null, $default['profile']['invite_banner_title']),
                'invite_banner_cta' => $this->stringValue($profile['invite_banner_cta'] ?? null, $default['profile']['invite_banner_cta']),
                'invite_banner_loading_text' => $this->stringValue($profile['invite_banner_loading_text'] ?? null, $default['profile']['invite_banner_loading_text']),
                'menu_generation_history' => $this->stringValue($profile['menu_generation_history'] ?? null, $default['profile']['menu_generation_history']),
                'menu_orders' => $this->stringValue($profile['menu_orders'] ?? null, $default['profile']['menu_orders']),
                'menu_recharge_records' => $this->stringValue($profile['menu_recharge_records'] ?? null, $default['profile']['menu_recharge_records']),
                'menu_ad_rewards' => $this->stringValue($profile['menu_ad_rewards'] ?? null, $default['profile']['menu_ad_rewards']),
                'menu_invite' => $this->stringValue($profile['menu_invite'] ?? null, $default['profile']['menu_invite']),
                'menu_wallet' => $this->stringValue($profile['menu_wallet'] ?? null, $default['profile']['menu_wallet']),
            ],
        ];
    }

    private function storedWechatMiniappValue(): array
    {
        $record = SystemConfig::query()
            ->where('config_group', self::WECHAT_GROUP)
            ->where('key', self::WECHAT_MINIAPP_KEY)
            ->first();

        return is_array($record?->value) ? $record->value : [];
    }

    private function decryptNullableString(mixed $value): ?string
    {
        if (! is_string($value) || $value === '') {
            return null;
        }

        try {
            return Crypt::decryptString($value);
        } catch (Throwable) {
            return null;
        }
    }

    private function arrayValue(mixed $value): array
    {
        return is_array($value) ? $value : [];
    }

    private function stringValue(mixed $value, string $default): string
    {
        return is_string($value) ? $value : $default;
    }

    private function maskAiProvider(AiProviderConfig $config): array
    {
        $data = $config->makeHidden(['api_key_encrypted'])->toArray();
        if (is_array($data['extra'] ?? null)) {
            $data['extra'] = $this->redactSensitiveArray($data['extra']);
        }

        return array_merge($data, [
            'has_api_key' => ! empty($config->api_key_encrypted),
        ]);
    }

    private function maskCos(CosConfig $config): array
    {
        return array_merge($config->makeHidden(['secret_key_encrypted'])->toArray(), [
            'has_secret_key' => ! empty($config->secret_key_encrypted),
        ]);
    }

    private function maskWechatPay(WechatPayConfig $config): array
    {
        $data = $config->makeHidden(['api_v3_key_encrypted'])->toArray();
        $privateKeyPath = (string) ($data['private_key_path'] ?? '');
        if (str_contains($privateKeyPath, '-----BEGIN ')) {
            $data['private_key_path'] = '[configured_pem]';
        }

        return array_merge($data, [
            'has_api_v3_key' => ! empty($config->api_v3_key_encrypted),
            'has_private_key' => $privateKeyPath !== '',
        ]);
    }

    private function redactSensitiveArray(array $payload): array
    {
        $redacted = [];
        foreach ($payload as $key => $value) {
            if (is_string($key) && $this->isSensitiveOutputKey($key)) {
                $redacted[$key] = '[redacted]';

                continue;
            }

            $redacted[$key] = is_array($value) ? $this->redactSensitiveArray($value) : $value;
        }

        return $redacted;
    }

    private function isSensitiveOutputKey(string $key): bool
    {
        $normalized = str_replace(['-', '.'], '_', strtolower($key));
        foreach (['api_key', 'apikey', 'api_v3_key', 'authorization', 'password', 'private_key', 'secret', 'token'] as $fragment) {
            if (str_contains($normalized, $fragment)) {
                return true;
            }
        }

        return false;
    }
}
