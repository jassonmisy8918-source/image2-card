# Project Instructions

## Progress Reporting

After every task in this project, the final response must include a concise progress summary in Chinese with these exact labels:

- `完成度`: percentage estimate for the requested task.
- `已完成`: concrete work completed.
- `验证`: commands, tests, builds, or checks run.
- `剩余风险`: known warnings, gaps, blockers, or deferred work.
- `下一步`: the most practical next milestone.

Do not claim 100% unless the implementation and relevant verification both passed.
If verification was skipped or blocked, say so explicitly and keep completion below 100%.

The same rule is captured as the project skill `.codex/skills/project-progress-report`.

## Miniapp UI Rules

For any miniapp UI, page, layout, style token, or design refactor task, follow `.codex/skills/miniapp-ui-figma-rules/SKILL.md` and validate against the repository root `ui-figma.md` and `ui-figma.json`.

## CEO Subagent Workflow

When the user asks to continue development with subagents, parallel review, or a CEO/main-process style workflow, follow `.codex/skills/ceo-subagent-workflow/SKILL.md`: keep the main process responsible for coding and integration, use two bounded native subagents for independent review/exploration, and start Docker/PHP container verification only at the end unless explicitly instructed otherwise.
