import { useEffect, useState } from 'react';

import { Alert, Button, Card, Col, Form, Input, Row, Space, Switch, message } from 'antd';

import { fetchMiniappConfig, saveMiniappConfig } from '@/api/config';
import { getApiErrorMessage } from '@/api/http';
import { PageCard } from '@/components/PageCard';
import type { MiniappConfigPayload, MiniappRuntimeConfig } from '@/types/config';

import { ConfigValidationHint } from './ConfigValidationHint';

const { TextArea } = Input;

const defaultConfig: MiniappRuntimeConfig = {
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

function mergeMiniappConfig(config?: MiniappRuntimeConfig): MiniappRuntimeConfig {
  return {
    ...defaultConfig,
    ...config,
    login: { ...defaultConfig.login, ...config?.login },
    home: { ...defaultConfig.home, ...config?.home },
    create: { ...defaultConfig.create, ...config?.create },
    status: { ...defaultConfig.status, ...config?.status },
    tabs: { ...defaultConfig.tabs, ...config?.tabs },
    units: { ...defaultConfig.units, ...config?.units },
    features: { ...defaultConfig.features, ...config?.features },
    recharge: { ...defaultConfig.recharge, ...config?.recharge },
    reward: { ...defaultConfig.reward, ...config?.reward },
    invite: { ...defaultConfig.invite, ...config?.invite },
    result: { ...defaultConfig.result, ...config?.result },
    records: { ...defaultConfig.records, ...config?.records },
    profile: { ...defaultConfig.profile, ...config?.profile }
  };
}

function CopyFields(): JSX.Element {
  return (
    <>
      <Card title="登录页文案" size="small">
        <Row gutter={16}>
          <Col span={8}>
            <Form.Item name={['config', 'login', 'title']} label="标题" rules={[{ required: true }]}>
              <Input />
            </Form.Item>
          </Col>
          <Col span={8}>
            <Form.Item name={['config', 'login', 'subtitle']} label="副标题">
              <Input />
            </Form.Item>
          </Col>
          <Col span={8}>
            <Form.Item name={['config', 'login', 'button_text']} label="按钮文案" rules={[{ required: true }]}>
              <Input />
            </Form.Item>
          </Col>
        </Row>
      </Card>

      <Card title="首页文案" size="small">
        <Row gutter={16}>
          <Col span={8}>
            <Form.Item name={['config', 'home', 'title']} label="首页标题" rules={[{ required: true }]}>
              <Input />
            </Form.Item>
          </Col>
          <Col span={8}>
            <Form.Item name={['config', 'home', 'hero_title']} label="Banner 标题">
              <Input />
            </Form.Item>
          </Col>
          <Col span={8}>
            <Form.Item name={['config', 'home', 'hero_cta']} label="Banner 按钮">
              <Input />
            </Form.Item>
          </Col>
          <Col span={12}>
            <Form.Item name={['config', 'home', 'hero_subtitle']} label="Banner 副标题">
              <Input />
            </Form.Item>
          </Col>
          <Col span={6}>
            <Form.Item name={['config', 'home', 'category_title']} label="分类标题">
              <Input />
            </Form.Item>
          </Col>
          <Col span={6}>
            <Form.Item name={['config', 'home', 'category_all_text']} label="全部分类文案">
              <Input />
            </Form.Item>
          </Col>
          <Col span={6}>
            <Form.Item name={['config', 'home', 'hot_title']} label="热门标题">
              <Input />
            </Form.Item>
          </Col>
          <Col span={6}>
            <Form.Item name={['config', 'home', 'latest_title']} label="最新标题">
              <Input />
            </Form.Item>
          </Col>
        </Row>
      </Card>

      <Card title="创作页文案" size="small">
        <Row gutter={16}>
          <Col span={8}>
            <Form.Item name={['config', 'create', 'title']} label="创作标题" rules={[{ required: true }]}>
              <Input />
            </Form.Item>
          </Col>
          <Col span={8}>
            <Form.Item name={['config', 'create', 'subtitle']} label="创作副标题">
              <Input />
            </Form.Item>
          </Col>
          <Col span={8}>
            <Form.Item name={['config', 'create', 'upload_text']} label="上传按钮">
              <Input />
            </Form.Item>
          </Col>
          <Col span={8}>
            <Form.Item name={['config', 'create', 'template_label']} label="模板标签">
              <Input />
            </Form.Item>
          </Col>
          <Col span={8}>
            <Form.Item name={['config', 'create', 'template_placeholder']} label="模板占位">
              <Input />
            </Form.Item>
          </Col>
          <Col span={8}>
            <Form.Item name={['config', 'create', 'template_id_placeholder']} label="模板 ID 占位">
              <Input />
            </Form.Item>
          </Col>
          <Col span={8}>
            <Form.Item name={['config', 'create', 'count_label']} label="数量标签">
              <Input />
            </Form.Item>
          </Col>
          <Col span={8}>
            <Form.Item name={['config', 'create', 'price_prefix']} label="价格前缀">
              <Input />
            </Form.Item>
          </Col>
          <Col span={8}>
            <Form.Item name={['config', 'create', 'submit_text']} label="生成按钮">
              <Input />
            </Form.Item>
          </Col>
          <Col span={12}>
            <Form.Item name={['config', 'create', 'template_hint']} label="模板提示">
              <Input />
            </Form.Item>
          </Col>
          <Col span={6}>
            <Form.Item name={['config', 'create', 'missing_template_toast']} label="未选模板提示">
              <Input />
            </Form.Item>
          </Col>
          <Col span={6}>
            <Form.Item name={['config', 'create', 'missing_upload_toast']} label="未上传提示">
              <Input />
            </Form.Item>
          </Col>
        </Row>
      </Card>

      <Card title="任务状态文案" size="small">
        <Row gutter={16}>
          <Col span={6}>
            <Form.Item name={['config', 'status', 'title']} label="标题">
              <Input />
            </Form.Item>
          </Col>
          <Col span={6}>
            <Form.Item name={['config', 'status', 'loading_text']} label="加载文案">
              <Input />
            </Form.Item>
          </Col>
          <Col span={6}>
            <Form.Item name={['config', 'status', 'task_id_label']} label="任务 ID 标签">
              <Input />
            </Form.Item>
          </Col>
          <Col span={6}>
            <Form.Item name={['config', 'status', 'refresh_text']} label="刷新按钮">
              <Input />
            </Form.Item>
          </Col>
        </Row>
      </Card>

      <Card title="底部导航文案" size="small">
        <Row gutter={16}>
          <Col span={4}>
            <Form.Item name={['config', 'tabs', 'home']} label="首页">
              <Input />
            </Form.Item>
          </Col>
          <Col span={5}>
            <Form.Item name={['config', 'tabs', 'category']} label="分类">
              <Input />
            </Form.Item>
          </Col>
          <Col span={5}>
            <Form.Item name={['config', 'tabs', 'create']} label="创作">
              <Input />
            </Form.Item>
          </Col>
          <Col span={5}>
            <Form.Item name={['config', 'tabs', 'tasks']} label="任务">
              <Input />
            </Form.Item>
          </Col>
          <Col span={5}>
            <Form.Item name={['config', 'tabs', 'profile']} label="我的">
              <Input />
            </Form.Item>
          </Col>
        </Row>
      </Card>

      <Card title="充值页文案" size="small">
        <Row gutter={16}>
          <Col span={8}>
            <Form.Item name={['config', 'recharge', 'title']} label="标题">
              <Input />
            </Form.Item>
          </Col>
          <Col span={8}>
            <Form.Item name={['config', 'recharge', 'subtitle']} label="副标题">
              <Input />
            </Form.Item>
          </Col>
          <Col span={8}>
            <Form.Item name={['config', 'recharge', 'balance_subtitle']} label="余额标题">
              <Input />
            </Form.Item>
          </Col>
          <Col span={6}>
            <Form.Item name={['config', 'recharge', 'balance_loading_text']} label="余额加载">
              <Input />
            </Form.Item>
          </Col>
          <Col span={6}>
            <Form.Item name={['config', 'recharge', 'balance_unavailable_text']} label="余额不可用">
              <Input />
            </Form.Item>
          </Col>
          <Col span={6}>
            <Form.Item name={['config', 'recharge', 'payment_title']} label="支付标题">
              <Input />
            </Form.Item>
          </Col>
          <Col span={6}>
            <Form.Item name={['config', 'recharge', 'payment_method_text']} label="支付方式">
              <Input />
            </Form.Item>
          </Col>
          <Col span={12}>
            <Form.Item name={['config', 'recharge', 'payment_security_text']} label="支付安全说明">
              <Input />
            </Form.Item>
          </Col>
          <Col span={6}>
            <Form.Item name={['config', 'recharge', 'records_button_text']} label="记录按钮">
              <Input />
            </Form.Item>
          </Col>
          <Col span={6}>
            <Form.Item name={['config', 'recharge', 'pay_button_text']} label="支付按钮">
              <Input />
            </Form.Item>
          </Col>
        </Row>
      </Card>

      <Card title="广告奖励文案" size="small">
        <Row gutter={16}>
          <Col span={8}>
            <Form.Item name={['config', 'reward', 'ad_title']} label="广告页标题">
              <Input />
            </Form.Item>
          </Col>
          <Col span={8}>
            <Form.Item name={['config', 'reward', 'ad_subtitle']} label="广告页副标题">
              <Input />
            </Form.Item>
          </Col>
          <Col span={8}>
            <Form.Item name={['config', 'reward', 'video_title']} label="视频标题">
              <Input />
            </Form.Item>
          </Col>
          <Col span={6}>
            <Form.Item name={['config', 'reward', 'rules_title']} label="规则标题">
              <Input />
            </Form.Item>
          </Col>
          <Col span={6}>
            <Form.Item name={['config', 'reward', 'backend_config_badge']} label="后端配置标识">
              <Input />
            </Form.Item>
          </Col>
          <Col span={6}>
            <Form.Item name={['config', 'reward', 'watch_button_text']} label="观看按钮">
              <Input />
            </Form.Item>
          </Col>
          <Col span={6}>
            <Form.Item name={['config', 'reward', 'claim_success_text']} label="领取成功提示">
              <Input />
            </Form.Item>
          </Col>
        </Row>
      </Card>

      <Card title="邀请页文案" size="small">
        <Row gutter={16}>
          <Col span={8}>
            <Form.Item name={['config', 'invite', 'title']} label="标题">
              <Input />
            </Form.Item>
          </Col>
          <Col span={8}>
            <Form.Item name={['config', 'invite', 'subtitle']} label="副标题">
              <Input />
            </Form.Item>
          </Col>
          <Col span={8}>
            <Form.Item name={['config', 'invite', 'code_label']} label="邀请码标签">
              <Input />
            </Form.Item>
          </Col>
          <Col span={8}>
            <Form.Item name={['config', 'invite', 'copy_button_text']} label="复制按钮">
              <Input />
            </Form.Item>
          </Col>
          <Col span={8}>
            <Form.Item name={['config', 'invite', 'rules_title']} label="规则标题">
              <Input />
            </Form.Item>
          </Col>
          <Col span={8}>
            <Form.Item name={['config', 'invite', 'records_title']} label="记录标题">
              <Input />
            </Form.Item>
          </Col>
        </Row>
      </Card>

      <Card title="生成结果页文案" size="small">
        <Row gutter={16}>
          <Col span={6}>
            <Form.Item name={['config', 'result', 'title']} label="标题">
              <Input />
            </Form.Item>
          </Col>
          <Col span={6}>
            <Form.Item name={['config', 'result', 'detail_title']} label="详情标题">
              <Input />
            </Form.Item>
          </Col>
          <Col span={12}>
            <Form.Item name={['config', 'result', 'no_images_text']} label="无图片提示">
              <Input />
            </Form.Item>
          </Col>
          <Col span={6}>
            <Form.Item name={['config', 'result', 'save_button_text']} label="保存按钮">
              <Input />
            </Form.Item>
          </Col>
          <Col span={6}>
            <Form.Item name={['config', 'result', 'share_button_text']} label="分享按钮">
              <Input />
            </Form.Item>
          </Col>
          <Col span={6}>
            <Form.Item name={['config', 'result', 'regenerate_button_text']} label="再次生成">
              <Input />
            </Form.Item>
          </Col>
          <Col span={6}>
            <Form.Item name={['config', 'result', 'task_list_button_text']} label="任务列表">
              <Input />
            </Form.Item>
          </Col>
          <Col span={6}>
            <Form.Item name={['config', 'result', 'retry_button_text']} label="重试按钮">
              <Input />
            </Form.Item>
          </Col>
          <Col span={6}>
            <Form.Item name={['config', 'result', 'back_history_text']} label="返回历史">
              <Input />
            </Form.Item>
          </Col>
        </Row>
      </Card>

      <Card title="记录页文案" size="small">
        <Row gutter={16}>
          <Col span={6}>
            <Form.Item name={['config', 'records', 'history_title']} label="任务标题">
              <Input />
            </Form.Item>
          </Col>
          <Col span={6}>
            <Form.Item name={['config', 'records', 'orders_title']} label="订单标题">
              <Input />
            </Form.Item>
          </Col>
          <Col span={6}>
            <Form.Item name={['config', 'records', 'wallet_title']} label="流水标题">
              <Input />
            </Form.Item>
          </Col>
          <Col span={6}>
            <Form.Item name={['config', 'records', 'recharge_title']} label="充值记录标题">
              <Input />
            </Form.Item>
          </Col>
          <Col span={12}>
            <Form.Item name={['config', 'records', 'history_subtitle']} label="任务副标题">
              <Input />
            </Form.Item>
          </Col>
          <Col span={12}>
            <Form.Item name={['config', 'records', 'orders_subtitle']} label="订单副标题">
              <Input />
            </Form.Item>
          </Col>
          <Col span={12}>
            <Form.Item name={['config', 'records', 'wallet_subtitle']} label="流水副标题">
              <Input />
            </Form.Item>
          </Col>
          <Col span={12}>
            <Form.Item name={['config', 'records', 'recharge_subtitle']} label="充值副标题">
              <Input />
            </Form.Item>
          </Col>
          <Col span={6}>
            <Form.Item name={['config', 'records', 'reward_title']} label="奖励记录标题">
              <Input />
            </Form.Item>
          </Col>
          <Col span={6}>
            <Form.Item name={['config', 'records', 'loading_text']} label="加载文案">
              <Input />
            </Form.Item>
          </Col>
          <Col span={6}>
            <Form.Item name={['config', 'records', 'reload_text']} label="重载按钮">
              <Input />
            </Form.Item>
          </Col>
          <Col span={6}>
            <Form.Item name={['config', 'records', 'empty_text']} label="空状态">
              <Input />
            </Form.Item>
          </Col>
        </Row>
      </Card>

      <Card title="我的页文案" size="small">
        <Row gutter={16}>
          <Col span={6}>
            <Form.Item name={['config', 'profile', 'balance_title']} label="余额标题">
              <Input />
            </Form.Item>
          </Col>
          <Col span={6}>
            <Form.Item name={['config', 'profile', 'recharge_button_text']} label="充值按钮">
              <Input />
            </Form.Item>
          </Col>
          <Col span={6}>
            <Form.Item name={['config', 'profile', 'service_title']} label="服务标题">
              <Input />
            </Form.Item>
          </Col>
          <Col span={6}>
            <Form.Item name={['config', 'profile', 'invite_banner_cta']} label="邀请按钮">
              <Input />
            </Form.Item>
          </Col>
          <Col span={12}>
            <Form.Item name={['config', 'profile', 'invite_banner_title']} label="邀请 Banner 标题">
              <Input />
            </Form.Item>
          </Col>
          <Col span={12}>
            <Form.Item name={['config', 'profile', 'invite_banner_loading_text']} label="邀请加载文案">
              <Input />
            </Form.Item>
          </Col>
          <Col span={4}>
            <Form.Item name={['config', 'profile', 'menu_generation_history']} label="生成历史">
              <Input />
            </Form.Item>
          </Col>
          <Col span={4}>
            <Form.Item name={['config', 'profile', 'menu_orders']} label="订单">
              <Input />
            </Form.Item>
          </Col>
          <Col span={4}>
            <Form.Item name={['config', 'profile', 'menu_recharge_records']} label="充值记录">
              <Input />
            </Form.Item>
          </Col>
          <Col span={4}>
            <Form.Item name={['config', 'profile', 'menu_ad_rewards']} label="广告奖励">
              <Input />
            </Form.Item>
          </Col>
          <Col span={4}>
            <Form.Item name={['config', 'profile', 'menu_invite']} label="邀请">
              <Input />
            </Form.Item>
          </Col>
          <Col span={4}>
            <Form.Item name={['config', 'profile', 'menu_wallet']} label="流水">
              <Input />
            </Form.Item>
          </Col>
        </Row>
      </Card>
    </>
  );
}

export function MiniappConfigPage(): JSX.Element {
  const [form] = Form.useForm<MiniappConfigPayload>();
  const [saving, setSaving] = useState(false);
  const [saveStatus, setSaveStatus] = useState<string | null>(null);
  const [saveError, setSaveError] = useState<string | null>(null);

  useEffect(() => {
    void (async () => {
      try {
        const config = await fetchMiniappConfig();
        form.setFieldsValue({ config: mergeMiniappConfig(config) });
      } catch (error) {
        setSaveError(getApiErrorMessage(error, '加载小程序运行时配置失败'));
      }
    })();
  }, [form]);

  const submit = async (values: MiniappConfigPayload): Promise<void> => {
    setSaving(true);
    setSaveStatus(null);
    setSaveError(null);

    try {
      const config = await saveMiniappConfig({ config: mergeMiniappConfig(values.config) });
      form.setFieldsValue({ config: mergeMiniappConfig(config) });
      setSaveStatus('小程序运行时配置已保存并回填最新服务端配置');
      message.success('小程序运行时配置已保存');
    } catch (error) {
      const errorMessage = getApiErrorMessage(error, '保存小程序运行时配置失败');
      setSaveError(errorMessage);
      message.error(errorMessage);
    } finally {
      setSaving(false);
    }
  };

  return (
    <PageCard title="小程序运行时配置" description="管理可公开下发给小程序的文案、单位和展示开关。">
      <Space direction="vertical" size="large" style={{ width: '100%' }}>
        {saveStatus ? <Alert type="success" showIcon message={saveStatus} /> : null}
        {saveError ? <Alert type="error" showIcon message={saveError} /> : null}
        <ConfigValidationHint configName="小程序运行时配置" serverCheckKey="miniapp_runtime" auditAction="公开文案、入口开关和安全边界说明" />
        <Alert
          type="info"
          showIcon
          message="公开配置边界"
          description="这里不会配置或下发 AI Key、COS Secret、微信支付密钥、COS 签名算法。敏感配置只进入对应后台配置页并提交到后端。"
        />

        <Form form={form} layout="vertical" onFinish={submit} initialValues={{ config: defaultConfig }}>
          <Space direction="vertical" size="middle" style={{ width: '100%' }}>
            <Card title="基础信息" size="small">
              <Row gutter={16}>
                <Col span={8}>
                  <Form.Item name={['config', 'app_name']} label="应用名称" rules={[{ required: true }]}>
                    <Input />
                  </Form.Item>
                </Col>
                <Col span={8}>
                  <Form.Item name={['config', 'units', 'diamond']} label="钻石单位" rules={[{ required: true }]}>
                    <Input />
                  </Form.Item>
                </Col>
                <Col span={8}>
                  <Form.Item
                    name={['config', 'features', 'show_center_create_tab']}
                    label="显示底部中心创作按钮"
                    valuePropName="checked"
                  >
                    <Switch />
                  </Form.Item>
                </Col>
              </Row>
              <Form.Item name={['config', 'security_note']} label="安全边界说明">
                <TextArea rows={3} />
              </Form.Item>
            </Card>

            <CopyFields />

            <Button type="primary" htmlType="submit" loading={saving}>
              保存配置
            </Button>
          </Space>
        </Form>
      </Space>
    </PageCard>
  );
}
