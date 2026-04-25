import { useEffect, useState } from 'react';

import { Alert, Button, Card, Col, Form, Input, Row, Space, Switch, message } from 'antd';

import { fetchMiniappConfig, saveMiniappConfig } from '@/api/config';
import { getApiErrorMessage } from '@/api/http';
import { PageCard } from '@/components/PageCard';
import type { MiniappConfigPayload, MiniappRuntimeConfig } from '@/types/config';

const { TextArea } = Input;

const defaultConfig: MiniappRuntimeConfig = {
  app_name: 'AI 绘图',
  security_note: '小程序只调用后端公开接口，AI Key、COS Secret、微信支付密钥和签名算法均由服务端管理。',
  login: {
    title: 'AI 绘图',
    subtitle: '微信登录后即可创作头像、写真和证件照。',
    button_text: '微信一键登录'
  },
  home: {
    title: 'AI 绘图',
    hero_title: '一键生成专属头像',
    hero_subtitle: '上传照片，选择模板，快速出图',
    hero_cta: '开始创作',
    category_title: '分类入口',
    category_all_text: '全部',
    hot_title: '热门推荐',
    latest_title: '最新上线'
  },
  create: {
    title: '开始创作',
    subtitle: '上传原图，选择模板，生成专属图片',
    upload_text: '上传原图',
    template_label: '当前模板',
    template_placeholder: '请选择模板',
    template_hint: '从分类或模板详情进入后会自动带入模板',
    template_id_placeholder: '模板 ID',
    count_label: '生成数量',
    price_prefix: '本次生成需要',
    submit_text: '立即生成',
    missing_template_toast: '请选择模板',
    missing_upload_toast: '请先上传原图'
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
    features: { ...defaultConfig.features, ...config?.features }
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
    </>
  );
}

export function MiniappConfigPage(): JSX.Element {
  const [form] = Form.useForm<MiniappConfigPayload>();
  const [saving, setSaving] = useState(false);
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
    setSaveError(null);

    try {
      const config = await saveMiniappConfig({ config: mergeMiniappConfig(values.config) });
      form.setFieldsValue({ config: mergeMiniappConfig(config) });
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
        {saveError ? <Alert type="error" showIcon message={saveError} /> : null}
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
