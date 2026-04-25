---
name: miniapp-ui-figma-rules
description: Strict Figma implementation rules for the `miniapp` uni-app frontend in this repository. Use when Codex designs, refactors, reviews, or validates miniapp pages, components, tab bars, layout tokens, or visual styles so the code matches `ui-figma.md` and `ui-figma.json` instead of ad hoc UI choices.
---

# Miniapp UI Figma Rules

## Read Order

- Read the repository root `ui-figma.json` first.
- Read the repository root `ui-figma.md` second.
- Treat `ui-figma.json` as the measurable source of truth for tokens, component sizes, page sections, tab items, and layout structure.
- Use `ui-figma.md` to confirm narrative intent, labels, and page purpose when the JSON is less explicit.
- If existing miniapp code conflicts with those files, fix the code. Do not preserve visual drift for compatibility with the old skeleton.

## Hard Constraints

- Use the purple token set:
  - Primary `#6C5CE7`
  - Secondary primary `#A29BFE`
  - Gradient `#6C5CE7 -> #A29BFE`
  - Text `#333333`, `#666666`, `#999999`
  - Background `#F7F8FA`
  - Card `#FFFFFF`
  - Success `#22C55E`
  - Error `#EF4444`
  - Warning `#F59E0B`
- Use typography exactly as defined:
  - H1 `24/Bold`
  - H2 `20/Semibold`
  - H3 `18/Medium`
  - Body `14/Regular`
  - Caption `12/Regular`
  - Prefer `PingFang SC`; use `Inter` only when a secondary Latin font is needed.
- Use only the spacing scale `4 / 8 / 12 / 16 / 20 / 24 / 32`.
- Use only the defined radii:
  - Card `16`
  - Button `12`
  - Input `10`
  - Tag `8`
- Use the soft shadow `0px 4px 20px rgba(0,0,0,0.05)`.
- Keep the mobile frame logic at `375px = 750rpx`; map `16px = 32rpx`.
- Keep miniapp copy in Chinese unless a backend field or protocol requires English.
- Use the tab bar contract exactly:
  - `首页`
  - `分类`
  - `创作`
  - `任务`
  - `我的`
- Keep `创作` as the emphasized center action.

## Reject These Drifts

- Do not keep or introduce the current green theme.
- Do not keep English page titles, English tab labels, or English CTA copy for user-facing miniapp screens.
- Do not invent extra brand colors, arbitrary shadows, or new radius scales.
- Do not replace the specified sections with generic dashboard blocks.
- Do not remove required page sections just because the current API data is incomplete. Render placeholders, loading states, or empty states inside the required structure.

## Component Contracts

- Implement the primary button at `343x44`, radius `12`, white text, gradient background.
- Implement the secondary button at `343x44`, radius `12`, white background, purple border, purple text.
- Implement cards with white background, padding `16`, radius `16`, and soft shadow.
- Implement the image template card at approximately `160x214` with preview image, title, and diamond price.
- Implement the bottom tab bar as a white surface with shadow; do not collapse it into four tabs.
- Default page auto layout to vertical flow with padding `16` and gap `16`.
- Default card internal layout to vertical flow with gap `8`.

## Page Contracts

- `Home 首页`
  - Include header with title and diamond balance.
  - Include hero banner with gradient background and CTA.
  - Include horizontal category entry area.
  - Include hot templates as a two-column card grid.
  - Include latest/new section if the page has enough content.
  - Include bottom tab bar.
- `Category 分类`
  - Use left category sidebar plus right two-column template grid.
- `Create 创作`
  - Include upload area.
  - Include selected template section.
  - Include generate count tags `1x / 2x / 4x` or equivalent Chinese copy.
  - Include price hint.
  - Include fixed bottom primary generate button.
- `Result 结果`
  - Include completion status.
  - Include generated image grid.
  - Include save, share, and regenerate actions.
- `Profile 我的`
  - Include user info block.
  - Include gradient diamond card.
  - Include entries for generation history, orders, ad rewards, and invite rewards.
  - Include invite banner.
- `Recharge 充值`
  - Include balance display.
  - Include two-column package grid.
  - Include payment method and pay CTA.
- `Ad Reward 广告`
  - Include video area, reward explanation, and watch CTA.
- `Invite 邀请`
  - Include banner, invite code, copy button, and reward rules.
- `History 历史`
  - Include image, time, and status rows.
- `Wallet 流水`
  - Include ledger rows with type, amount color, and time.

## uni-app Implementation Rules

- Centralize shared tokens in `miniapp/uni.scss` and shared layout/component utilities in `miniapp/src/styles/common.scss`.
- Prefer shared utility classes and page-level composition over one-off inline style values.
- Keep page navigation titles, CTA copy, and tab labels consistent with the Chinese page names in the Figma sources.
- When the current backend does not yet provide all fields, preserve the Figma page skeleton and fill missing areas with placeholder or empty-state content instead of deleting sections.
- When building or refactoring a page, compare the implementation against both the token layer and the page contract layer before finishing.

## Validation Checklist

- Confirm the implemented page uses the purple token system instead of the old green theme.
- Confirm spacing, radius, and shadow values come from the allowed scale.
- Confirm user-facing copy is Chinese.
- Confirm the page contains the required sections for its page type and keeps them in the intended order.
- Confirm tab bar items and labels match the Figma contract.
- Confirm every intentional deviation is called out explicitly in the final report with a reason.
