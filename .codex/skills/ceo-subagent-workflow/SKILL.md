---
name: ceo-subagent-workflow
description: Use this project workflow when the user asks Codex to act as a CEO/main integrator, open two subagents, parallelize review/exploration, continue development with delegated checks, or avoid single-threaded execution while the main process keeps coding.
---

# CEO Subagent Workflow

## Operating Model

- Treat the main Codex process as the CEO/integrator: it owns the plan, writes or patches code, resolves tradeoffs, integrates feedback, and runs final verification.
- Use exactly two Codex native subagents when the user explicitly asks for subagents or this workflow is directly invoked.
- Keep subagents independent and bounded. Assign them review, exploration, risk analysis, or verification lanes, not the immediate blocking implementation task.
- Do not wait idle for subagents if the main process can continue safe non-overlapping coding work.
- Do not let subagents rewrite the global plan, revert unrelated files, or take ownership of shared integration decisions.
- Prefer this pattern for this project’s ongoing development work: one backend/COS/API reviewer and one miniapp/Figma/UI reviewer, unless the active task clearly needs different lanes.

## Execution Rules

1. Start with a short Chinese status update that names the main-process next action and the two delegated lanes.
2. Spawn two subagents with concrete, self-contained prompts and read-only or disjoint write scopes.
3. Continue implementation in the main process immediately after spawning agents.
4. Integrate only evidence-backed subagent findings. If an agent suggests broad rewrites, narrow them to the current task.
5. Run local non-Docker checks during implementation. Start Docker/PHP container checks only at the end unless the user explicitly changes that order.
6. Finish with the project progress block required by `project-progress-report`.

## Default Two-Agent Split

- Agent 1: backend correctness review. Check COS upload, generation-result transfer to COS, Laravel validation, persistence, and tests.
- Agent 2: miniapp Figma compliance review. Check `ui-figma.json`, `ui-figma.md`, tab contracts, Chinese copy, purple tokens, required page sections, and build risks.

## Guardrails

- Follow higher-priority Codex subagent rules: do not spawn agents unless the user explicitly requested subagents/delegation or the current task instruction activates this workflow.
- Keep the main process responsible for final code quality. Subagent output is advisory until verified.
- Do not use Docker early when the user has asked to write code first and start Docker last.
