---
name: project-progress-report
description: Project reporting rule for D:\images2-pro. Use at the end of every coding, verification, planning, review, or repository-change task in this project to report completion percentage, finished work, verification evidence, remaining risks, and the next practical milestone.
---

# Project Progress Report

## Required Final Report

At the end of each project task, include a concise progress block.

The block must include:

- Completion: a percentage estimate for the requested task.
- Completed: concrete work completed in this turn.
- Verification: commands, builds, tests, or checks that were run, including failures if any.
- Remaining risks: known gaps, warnings, blockers, or deferred work.
- Next step: the most practical next task or milestone.

## Rules

- Do not claim 100% unless implementation and relevant verification both passed.
- If verification was skipped or impossible, state that clearly and keep completion below 100%.
- If the user asks for status mid-task, report current progress and then continue unless they ask to stop.
- Keep the progress block short enough to scan; avoid restating the full history.

