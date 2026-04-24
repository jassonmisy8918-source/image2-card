# 🎨 AI 图片生成小程序 - Figma UI 结构稿

---

## 📁 一、Figma 文件结构

AI Image MiniApp
├── 🎨 Design System
│   ├── Colors
│   ├── Typography
│   ├── Spacing
│   ├── Effects
│   ├── Components
│
├── 📱 Mobile (MiniApp)
│   ├── Home 首页
│   ├── Category 分类
│   ├── Create 创作
│   ├── Result 结果
│   ├── Profile 我的
│   ├── Recharge 充值
│   ├── Ad Reward 广告
│   ├── Invite 邀请
│   ├── History 历史
│   ├── Wallet 流水
│
├── 🧩 Admin (后台)
│   ├── Dashboard
│   ├── Categories
│   ├── ImageTypes
│   ├── AI Provider
│   ├── Orders
│   ├── Users

---

## 🎨 二、设计系统（Design System）

### 🎯 Colors

Primary:
- #6C5CE7
- #A29BFE

Gradient:
- #6C5CE7 → #A29BFE

Text:
- #333333
- #666666
- #999999

Background:
- #F7F8FA
- #FFFFFF

Status:
- Success: #22C55E
- Error: #EF4444
- Warning: #F59E0B

---

### 🔤 Typography

- H1: 24 / Bold
- H2: 20 / Semibold
- H3: 18 / Medium
- Body: 14 / Regular
- Caption: 12 / Regular

字体：
- PingFang SC
- Inter

---

### 📏 Spacing

4 / 8 / 12 / 16 / 20 / 24 / 32

---

### 🔲 圆角

- Card: 16
- Button: 12
- Input: 10
- Tag: 8

---

### 🌫️ 阴影

0px 4px 20px rgba(0,0,0,0.05)

---

## 🧩 三、组件规范

### 🔘 Button

Primary：
- 高度：44
- 圆角：12
- 渐变背景

Secondary：
- 边框按钮
- 紫色边框

---

### 🪟 Card

- padding: 16
- radius: 16
- background: #fff
- shadow: soft

---

### 🖼️ 图片卡片

- 宽: 160
- 高: 200

内容：
- 图片
- 标题
- 价格（钻石icon）

---

### 📱 TabBar

- 高度: 60

Tab：
- 首页
- 分类
- 创作（高亮）
- 任务
- 我的

---

## 📱 四、页面结构

---

### 🏠 首页 Home

Frame: 375x812

结构：
- Header（标题 + 钻石余额）
- Banner（渐变 + 按钮）
- 分类入口（横滑）
- 热门推荐（2列卡片）
- 最新上线（横滑）
- TabBar

---

### 📂 分类 Category

布局：左右结构

左：
- 分类列表（80宽）

右：
- 图片Grid（2列）

---

### 🎨 创作 Create

- 上传图片
- 选择模板
- 生成数量（1x / 2x / 4x）
- 价格提示
- 生成按钮（底部固定）

---

### 🖼️ 结果 Result

- 状态：已完成
- 图片Grid
- 按钮：
  - 保存
  - 分享
  - 再生成

---

### 👤 我的 Profile

- 用户信息
- 钻石卡片（渐变）

功能入口：
- 生成记录
- 订单
- 广告奖励
- 邀请

- 邀请Banner

---

### 💰 充值 Recharge

- 余额显示
- 套餐（2列）
- 支付方式
- 立即支付按钮

---

### 🎁 广告页

- 视频区域
- 奖励说明
- 按钮：立即观看

---

### 👥 邀请页

- Banner
- 邀请码
- 复制按钮
- 奖励规则

---

### 📜 历史记录

列表：
- 图片
- 时间
- 状态

---

### 💎 钻石流水

列表：
- 类型
- 数量（红 / 绿）
- 时间

---

## ⚙️ 五、Auto Layout 规范

页面：
- Direction: Vertical
- Padding: 16
- Gap: 16

卡片：
- Direction: Vertical
- Gap: 8

---

## 💻 六、开发映射（uni-app）

- 375px = 750rpx
- 16px = 32rpx

样式变量：

--primary: #6C5CE7;
--radius: 12px;
--shadow: 0 4px 20px rgba(0,0,0,0.05);

---

## 🧠 七、AI 设计提示词（可选）

mobile app UI design, chinese AI image generation mini program, purple gradient, clean UI, card layout, rounded corners, soft shadow, figma style, high fidelity

---

## ✅ 使用方式

1. 复制本文件
2. 导入 Figma / Notion / 飞书
3. 按结构创建 Frame + Component
4. 直接开发

---

## 🚀 可继续扩展

- Figma JSON 自动导入
- uni-app 页面代码
- React Admin 后台 UI