<template>
  <scroll-view scroll-y class="static-showcase-page">
    <view class="showcase-hero">
      <text class="showcase-hero__eyebrow">静态视觉原型</text>
      <text class="showcase-hero__title">AI 图片生成小程序</text>
      <text class="showcase-hero__summary">
        按项目 Figma 规则重画全部小程序页面，用于后续把业务页逐页对齐到统一视觉。
      </text>

      <view class="showcase-palette">
        <view v-for="item in palette" :key="item.label" class="showcase-palette__item">
          <view class="showcase-palette__dot" :class="`showcase-palette__dot--${item.tone}`"></view>
          <text>{{ item.label }}</text>
        </view>
      </view>

      <view class="showcase-feature-grid">
        <view v-for="item in features" :key="item.title" class="showcase-feature">
          <view class="showcase-feature__icon">{{ item.icon }}</view>
          <text class="showcase-feature__title">{{ item.title }}</text>
          <text class="showcase-feature__desc">{{ item.desc }}</text>
        </view>
      </view>
    </view>

    <view class="showcase-section">
      <text class="showcase-section__title">页面总览</text>
      <text class="showcase-section__desc">所有页面均为静态 mock，不接真实接口，不依赖后台数据。</text>

      <view class="showcase-phone-grid">
        <StaticPhoneFrame title="AI 绘图" :show-tab="true" active-tab="home" :back="false">
          <view class="mock-stack">
            <view class="mock-row mock-row--between">
              <text class="mock-title">AI 绘图</text>
              <text class="mock-chip mock-chip--active">钻石 1200</text>
            </view>
            <view class="mock-hero">
              <text class="mock-hero__title">AI 创作</text>
              <text class="mock-hero__desc">让想象变为现实，上传照片快速生成</text>
              <view class="mock-row mock-mt-20">
                <view class="mock-button mock-button--ghost mock-button--small">开始创作</view>
              </view>
            </view>
            <view class="mock-icon-grid">
              <view v-for="item in quickEntries" :key="item.label" class="mock-icon-entry">
                <view class="mock-icon">{{ item.icon }}</view>
                <text>{{ item.label }}</text>
              </view>
            </view>
            <view class="mock-row mock-row--between">
              <text class="mock-title">热门推荐</text>
              <text class="mock-meta">更多</text>
            </view>
            <view class="mock-grid-2">
              <StaticTemplateCard
                v-for="item in templates.slice(0, 4)"
                :key="`home-${item.title}`"
                :title="item.title"
                :price="item.price"
                :variant="item.variant"
                :cover-text="item.cover"
                size="compact"
              />
            </view>
            <view class="mock-row mock-row--between">
              <text class="mock-title">最新上线</text>
              <text class="mock-meta">横向滑动</text>
            </view>
          </view>
        </StaticPhoneFrame>

        <StaticPhoneFrame title="分类" :show-tab="true" active-tab="category">
          <view class="mock-sidebar-layout">
            <view class="mock-sidebar">
              <text
                v-for="item in categories"
                :key="item"
                class="mock-sidebar__item"
                :class="{ 'mock-sidebar__item--active': item === '人像' }"
              >
                {{ item }}
              </text>
            </view>
            <view class="mock-content mock-stack">
              <view class="mock-chip-row">
                <text class="mock-chip mock-chip--active">全部</text>
                <text class="mock-chip">热门</text>
                <text class="mock-chip">最新</text>
              </view>
              <view class="mock-grid-2">
                <StaticTemplateCard
                  v-for="item in templates"
                  :key="`category-${item.title}`"
                  :title="item.title"
                  :price="item.price"
                  :variant="item.variant"
                  :cover-text="item.cover"
                  size="compact"
                />
              </view>
            </view>
          </view>
        </StaticPhoneFrame>

        <StaticPhoneFrame title="创作">
          <view class="mock-stack">
            <view>
              <text class="mock-title">上传参考图</text>
              <text class="mock-meta">支持头像、半身照或证件照原图</text>
            </view>
            <view class="mock-upload">
              <text class="mock-upload__plus">+</text>
              <text class="mock-upload__text">点击上传图片</text>
            </view>
            <view class="mock-stack">
              <text class="mock-title">选择图片类型</text>
              <StaticTemplateCard
                title="国风少女"
                subtitle="生成国风风格的少女图片"
                price="20"
                variant="violet"
                cover-text="国风"
                size="wide"
              />
            </view>
            <view class="mock-stack">
              <text class="mock-title">生成数量</text>
              <view class="mock-chip-row">
                <text class="mock-chip mock-chip--active">1 张</text>
                <text class="mock-chip">2 张</text>
                <text class="mock-chip">4 张</text>
              </view>
            </view>
            <view class="mock-card mock-row mock-row--between">
              <text class="mock-meta">本次生成需要</text>
              <text class="mock-title">钻石 20</text>
            </view>
            <view class="mock-button">立即生成</view>
          </view>
        </StaticPhoneFrame>

        <StaticPhoneFrame title="生成结果">
          <view class="mock-stack">
            <view>
              <text class="mock-status">已完成</text>
              <text class="mock-meta mock-block mock-mt-10">任务号：202604240001</text>
            </view>
            <view class="mock-grid-2">
              <view v-for="item in resultImages" :key="item" class="mock-result-image">{{ item }}</view>
            </view>
            <view class="mock-grid-2">
              <view class="mock-button mock-button--secondary">保存图片</view>
              <view class="mock-button mock-button--secondary">分享</view>
            </view>
            <view class="mock-card mock-row mock-row--between">
              <text class="mock-title">再次生成</text>
              <text class="mock-meta">使用相同参数</text>
            </view>
            <view class="mock-button">再来一张（钻石 20）</view>
          </view>
        </StaticPhoneFrame>

        <StaticPhoneFrame title="充值中心">
          <view class="mock-stack">
            <StaticDiamondCard amount="1200" label="当前余额" />
            <view class="mock-stack">
              <text class="mock-title">钻石充值</text>
              <view class="mock-grid-3">
                <view
                  v-for="item in packages"
                  :key="item.amount"
                  class="mock-package"
                  :class="{ 'mock-package--active': item.amount === 300 }"
                >
                  <text class="mock-package__amount">{{ item.amount }} 钻石</text>
                  <text class="mock-package__price">¥{{ item.price }}</text>
                </view>
              </view>
            </view>
            <view class="mock-card mock-row mock-row--between">
              <text class="mock-title">微信支付</text>
              <text class="mock-status">已选择</text>
            </view>
            <view class="mock-button">立即支付 ¥30</view>
          </view>
        </StaticPhoneFrame>

        <StaticPhoneFrame title="看广告得钻石">
          <view class="mock-stack">
            <view class="mock-row mock-row--between">
              <text class="mock-title">今日剩余次数</text>
              <text class="mock-chip mock-chip--active">5 / 5</text>
            </view>
            <view class="mock-video">
              <view class="mock-play">▶</view>
            </view>
            <view class="mock-card mock-stack">
              <text class="mock-title">观看完整视频可获得奖励</text>
              <text class="mock-meta">奖励将在视频播放完成后自动发放到钱包。</text>
              <view class="mock-row mock-row--between">
                <text class="mock-meta">本次奖励</text>
                <text class="mock-title">钻石 +20</text>
              </view>
            </view>
            <view class="mock-button">立即观看</view>
          </view>
        </StaticPhoneFrame>

        <StaticPhoneFrame title="邀请好友">
          <view class="mock-stack">
            <view class="mock-hero">
              <text class="mock-hero__title">邀请好友</text>
              <text class="mock-hero__desc">好友注册并创作，你可获得钻石奖励</text>
            </view>
            <view class="mock-stack">
              <text class="mock-title">我的邀请码</text>
              <view class="mock-copy-box">
                <text class="mock-copy-box__value">ABC123</text>
                <text class="mock-chip mock-chip--active">复制</text>
              </view>
            </view>
            <view class="mock-stack">
              <text class="mock-title">邀请链接</text>
              <view class="mock-copy-box">
                <text class="mock-meta">示例链接已隐藏</text>
                <text class="mock-chip mock-chip--active">复制</text>
              </view>
            </view>
            <view class="mock-card mock-stack">
              <text class="mock-title">奖励规则</text>
              <view v-for="item in inviteRules" :key="item.text" class="mock-row mock-row--between">
                <text class="mock-meta">{{ item.text }}</text>
                <text class="mock-title">+{{ item.reward }}</text>
              </view>
            </view>
            <view class="mock-button">分享邀请链接</view>
          </view>
        </StaticPhoneFrame>

        <StaticPhoneFrame title="我的" :show-tab="true" active-tab="profile">
          <view class="mock-stack">
            <view class="mock-row">
              <view class="mock-avatar"></view>
              <view>
                <text class="mock-title">小画家</text>
                <text class="mock-meta mock-block">编号：10086</text>
              </view>
            </view>
            <StaticDiamondCard amount="1200" label="钻石余额" action="充值" compact />
            <view class="mock-stack">
              <text class="mock-title">我的服务</text>
              <view class="mock-service-grid">
                <view v-for="item in profileServices" :key="item.label" class="mock-service-item">
                  <view class="mock-icon">{{ item.icon }}</view>
                  <text>{{ item.label }}</text>
                </view>
              </view>
            </view>
            <view class="mock-hero">
              <text class="mock-hero__title">邀请好友得钻石</text>
              <text class="mock-hero__desc">按后端规则发放钻石</text>
            </view>
          </view>
        </StaticPhoneFrame>

        <StaticPhoneFrame title="生成历史">
          <view class="mock-stack">
            <view class="mock-chip-row">
              <text class="mock-chip mock-chip--active">全部</text>
              <text class="mock-chip">进行中</text>
              <text class="mock-chip">已完成</text>
              <text class="mock-chip">失败</text>
            </view>
            <view class="mock-list">
              <view v-for="item in historyRows" :key="item.title" class="mock-list-item">
                <view class="mock-thumb"></view>
                <view class="mock-list-main">
                  <text class="mock-list-title">{{ item.title }}</text>
                  <text class="mock-list-meta">{{ item.time }}</text>
                  <text class="mock-list-meta">钻石 {{ item.price }}</text>
                </view>
                <text class="mock-status" :class="{ 'mock-status--danger': item.status === '失败' }">{{ item.status }}</text>
              </view>
            </view>
          </view>
        </StaticPhoneFrame>

        <StaticPhoneFrame title="订单记录">
          <view class="mock-stack">
            <view class="mock-chip-row">
              <text class="mock-chip mock-chip--active">全部</text>
              <text class="mock-chip">待支付</text>
              <text class="mock-chip">已完成</text>
              <text class="mock-chip">已取消</text>
            </view>
            <view class="mock-list">
              <view v-for="item in orderRows" :key="item.title" class="mock-list-item">
                <view class="mock-list-main">
                  <text class="mock-list-title">{{ item.title }}</text>
                  <text class="mock-list-meta">{{ item.time }}</text>
                  <text class="mock-list-meta">¥{{ item.price }}</text>
                </view>
                <view class="mock-text-right">
                  <text class="mock-title">+{{ item.amount }}</text>
                  <text class="mock-status mock-block mock-mt-8">已支付</text>
                </view>
              </view>
            </view>
          </view>
        </StaticPhoneFrame>

        <StaticPhoneFrame title="钻石流水">
          <view class="mock-stack">
            <view class="mock-chip-row">
              <text class="mock-chip mock-chip--active">全部</text>
              <text class="mock-chip">收入</text>
              <text class="mock-chip">支出</text>
            </view>
            <view class="mock-card">
              <view v-for="item in ledgerRows" :key="`${item.title}-${item.time}`" class="mock-ledger-row">
                <view>
                  <text class="mock-list-title">{{ item.title }}</text>
                  <text class="mock-list-meta">{{ item.time }}</text>
                </view>
                <text :class="item.amount > 0 ? 'mock-amount-plus' : 'mock-amount-minus'">
                  {{ item.amount > 0 ? '+' : '' }}{{ item.amount }}
                </text>
              </view>
            </view>
          </view>
        </StaticPhoneFrame>

        <StaticPhoneFrame title="任务详情">
          <view class="mock-stack">
            <text class="mock-status">已完成</text>
            <view class="mock-result-image mock-result-image--detail">国风结果图</view>
            <view class="mock-card">
              <view v-for="item in detailRows" :key="item.label" class="mock-detail-row">
                <text class="mock-meta">{{ item.label }}</text>
                <text class="mock-list-title">{{ item.value }}</text>
              </view>
            </view>
            <view class="mock-grid-2">
              <view class="mock-button mock-button--secondary">重新生成</view>
              <view class="mock-button mock-button--secondary mock-button--danger">删除</view>
            </view>
          </view>
        </StaticPhoneFrame>
      </view>
    </view>

    <view class="showcase-section">
      <text class="showcase-section__title">设计说明与组件规范</text>
      <text class="showcase-section__desc">底部说明区用于给后续业务页迁移时对照 token、按钮、图标和卡片。</text>

      <view class="showcase-spec-grid">
        <view class="showcase-spec-card">
          <text class="showcase-spec-card__title">设计说明</text>
          <text class="showcase-spec-card__line">主色使用 #6C5CE7，辅助使用 #A29BFE。</text>
          <text class="showcase-spec-card__line">页面背景 #F7F8FA，卡片背景 #FFFFFF。</text>
          <text class="showcase-spec-card__line">圆角只使用卡片 16、按钮 12、输入 10、标签 8 的映射值。</text>
          <text class="showcase-spec-card__line">缩略手机壳按 375×812 比例缩放展示。</text>
        </view>

        <view class="showcase-spec-card">
          <text class="showcase-spec-card__title">图标风格</text>
          <view class="mock-icon-grid mock-mt-18">
            <view v-for="item in iconGuide" :key="item.label" class="mock-icon-entry">
              <view class="mock-icon">{{ item.icon }}</view>
              <text>{{ item.label }}</text>
            </view>
          </view>
        </view>

        <view class="showcase-spec-card">
          <text class="showcase-spec-card__title">按钮样式</text>
          <view class="mock-stack mock-mt-18">
            <view class="mock-button">主按钮</view>
            <view class="mock-button mock-button--secondary">次按钮</view>
            <text class="mock-chip mock-chip--active">钻石 20</text>
          </view>
        </view>

        <view class="showcase-spec-card">
          <text class="showcase-spec-card__title">卡片样式</text>
          <view class="mock-mt-18">
            <StaticTemplateCard
              title="国风少女"
              subtitle="生成国风风格的少女图片"
              price="20"
              variant="violet"
              cover-text="卡片"
              size="wide"
            />
          </view>
        </view>
      </view>

      <view class="showcase-registration-note">
        当前页面已注册到 miniapp/pages.json 和 miniapp/src/pages.json，可通过 pages/static-showcase/index 作为视觉验收页打开。
        后续业务页迁移时以本页 mock、ui-figma.json 和 ui-figma.md 对齐页面结构与设计 token。
      </view>
    </view>
  </scroll-view>
</template>

<script setup lang="ts">
import StaticDiamondCard from '@/components/static-showcase/StaticDiamondCard.vue';
import StaticPhoneFrame from '@/components/static-showcase/StaticPhoneFrame.vue';
import StaticTemplateCard from '@/components/static-showcase/StaticTemplateCard.vue';

type TemplateVariant = 'violet' | 'lavender' | 'warm' | 'deep' | 'rose' | 'green';

const palette = [
  { label: '主色 #6C5CE7', tone: 'primary' },
  { label: '辅助 #A29BFE', tone: 'secondary' },
  { label: '背景 #F7F8FA', tone: 'background' },
  { label: '卡片 #FFFFFF', tone: 'card' },
  { label: '成功 #22C55E', tone: 'success' },
  { label: '警告 #F59E0B', tone: 'warning' }
];

const features = [
  { icon: 'AI', title: 'AI 生成', desc: '智能生成精美图片' },
  { icon: '多', title: '超多模板', desc: '丰富风格模板' },
  { icon: '快', title: '极速生成', desc: '几秒出图' },
  { icon: '安', title: '安全隐私', desc: '隐私安全保护' }
];

const quickEntries = [
  { label: '热门', icon: '热' },
  { label: '人像', icon: '人' },
  { label: '动漫', icon: '动' },
  { label: '风景', icon: '景' },
  { label: '更多', icon: '多' }
];

const categories = ['人像', '风格', '动漫', '结果', '艺术', '其他'];

const templates: Array<{
  title: string;
  cover: string;
  price: number;
  variant: TemplateVariant;
}> = [
  { title: '国风少女', cover: '国风', price: 20, variant: 'violet' },
  { title: '日系少女', cover: '日系', price: 20, variant: 'lavender' },
  { title: '写真头像', cover: '写真', price: 20, variant: 'warm' },
  { title: '换装写真', cover: '换装', price: 20, variant: 'rose' },
  { title: '三维卡通', cover: '三维', price: 20, variant: 'green' },
  { title: '职业头像', cover: '职业', price: 20, variant: 'deep' }
];

const resultImages = ['结果一', '结果二', '结果三', '结果四'];

const packages = [
  { amount: 60, price: 6 },
  { amount: 300, price: 30 },
  { amount: 680, price: 68 },
  { amount: 1280, price: 128 },
  { amount: 3280, price: 328 },
  { amount: 6480, price: 648 }
];

const inviteRules = [
  { text: '好友注册', reward: 50 },
  { text: '好友首次生成', reward: 100 },
  { text: '好友首次充值', reward: 200 }
];

const profileServices = [
  { label: '生成历史', icon: '史' },
  { label: '订单记录', icon: '单' },
  { label: '充值记录', icon: '充' },
  { label: '广告奖励', icon: '广' },
  { label: '邀请好友', icon: '邀' },
  { label: '奖励记录', icon: '奖' },
  { label: '钻石流水', icon: '流' },
  { label: '设置', icon: '设' }
];

const historyRows = [
  { title: '国风少女', time: '2026-04-24 12:30', price: 20, status: '已完成' },
  { title: '赛博朋克', time: '2026-04-23 11:20', price: 20, status: '已完成' },
  { title: '写真头像', time: '2026-04-22 18:30', price: 20, status: '失败' }
];

const orderRows = [
  { title: '钻石充值', time: '2026-04-23 12:30', price: 30, amount: '300 钻石' },
  { title: '钻石充值', time: '2026-04-22 18:20', price: 128, amount: '1280 钻石' },
  { title: '钻石充值', time: '2026-04-22 09:15', price: 6, amount: '60 钻石' }
];

const ledgerRows = [
  { title: '生成图片', amount: -20, time: '2026-04-23 12:30' },
  { title: '观看广告奖励', amount: 20, time: '2026-04-23 12:00' },
  { title: '邀请好友奖励', amount: 50, time: '2026-04-23 10:30' },
  { title: '充值购买', amount: 300, time: '2026-04-23 09:15' },
  { title: '生成图片', amount: -20, time: '2026-04-22 18:30' }
];

const detailRows = [
  { label: '任务号', value: '202604230001' },
  { label: '图片类型', value: '国风少女' },
  { label: '生成数量', value: '4 张' },
  { label: '消耗钻石', value: '20' },
  { label: '创建时间', value: '2026-04-23 12:30' }
];

const iconGuide = [
  { label: '首页', icon: '首' },
  { label: '创作', icon: '创' },
  { label: '任务', icon: '任' },
  { label: '我的', icon: '我' },
  { label: '人像', icon: '人' },
  { label: '动漫', icon: '动' },
  { label: '风景', icon: '景' },
  { label: '充值', icon: '充' },
  { label: '邀请', icon: '邀' },
  { label: '设置', icon: '设' }
];
</script>

<style lang="scss">
@import '../../styles/static-showcase.scss';
</style>
