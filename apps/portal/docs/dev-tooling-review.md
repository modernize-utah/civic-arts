# Developer tooling review: "4 switches to flip before you vibe code"

Status: Draft for Dillon's review (2026-11-12). Nothing here has been installed or adopted.

Source: PDF "Pre-flight checklist: 4 switches to flip before you vibe code" (companion to a reel), shared by Dillon on 2026-11-12. It recommends four Claude Code add-ons. This file records what the PDF says, how each add-on fits the portal's rules, and a recommendation.

How to read each section:

- **Source says:** what the PDF states. Benchmark and capability claims are the author's own and have not been verified.
- **Fit with portal rules:** checked against CLAUDE.md and docs/. This is my interpretation.
- **Recommendation:** a suggestion only. Dillon decides.

None of the links, package names, or install commands in the PDF were checked. Before anyone installs anything, confirm the repository owner, read the README, and check the package name exactly (the PDF itself warns about this).

## Summary

| Add-on | What it claims | Recommendation |
|---|---|---|
| 1. Ponytail | Claude writes simpler, shorter code | Do not install. Its rules adapted into docs/simplicity-principles.md and CLAUDE.md (approved 2026-11-12) |
| 2. OmniRoute | Routes requests across 370+ AI providers so you never hit a limit | Do not use for this project |
| 3. Graphify | Code knowledge graph so Claude rereads less | Not now. Possible later trial on a branch (backlog) |
| 4. Agent Skills (Addy Osmani) | Plan, build, test, review, ship skills | Do not install. Overlaps the three-checkpoint process |

## 1. Ponytail ("write less code")

**Source says:** makes Claude choose the simplest working solution (built-ins first, no extra abstractions). The author's benchmark (39 tasks) showed 53% less code. Installed as a Claude Code plugin from github.com/DietrichGebert/ponytail.

**Fit with portal rules:**

- The goal matches existing habits: "Read existing code and notes rather than regenerating the app," and work one bounded task at a time.
- A plugin runs with the same permissions as Claude Code (the PDF says so). It adds a third-party dependency to every session for a behavior that one written rule can ask for.
- The 53% figure is unverified, and "less code" is not the portal's measure of success. Permission checks, tests, and attribution sometimes need more code, not less.

**Outcome (2026-11-12):** Dillon wants the effect. The plugin's written rules (skills/ponytail/SKILL.md, MIT) were read and adapted into docs/simplicity-principles.md, with a pointer line in CLAUDE.md Build rules. The plugin also ships hooks and scripts (hooks/*.js, a status band that reads past sessions); those were not reviewed and are not used. Wording approved by Dillon 2026-11-12.

**Original recommendation:** do not install. If Dillon wants the behavior, add a line to CLAUDE.md Build rules such as "Prefer the simplest change that meets the acceptance criteria: existing components and built-ins first; no new abstractions or packages without a reason stated at Checkpoint 1." (Proposed wording, needs approval.)

## 2. OmniRoute ("never stall at a limit")

**Source says:** a free, self-hosted gateway in front of 370+ AI providers (150+ with free tiers). When one hits a limit, it falls back to the next automatically. Runs locally (npm or Docker) on localhost:20128.

**Fit with portal rules:**

- **Data exposure.** Every prompt carries repository content: code, the data dictionary, the permissions matrix, query results from the dev database, and sometimes production verification output. Automatic fallback means Dillon would not control which provider receives a given request. Free-tier providers' data-use and retention terms vary and some may use inputs for training. That conflicts with the data rules (development data kept separate, retention undecided, no expansion of access to financial systems).
- **Accounts.** Project services must be owned by admin@wjarts.org. Signing up for multiple AI providers to feed the gateway adds accounts outside that rule.
- **Consistency.** Switching models mid-task can change output quality without notice, which undermines the checkpoint reports.
- **Relevance.** Cloud sessions (like this one) run in a managed container, so a localhost gateway on Dillon's computer would not apply to them anyway.

**Recommendation:** do not use for this project. If usage limits become a real problem, raise it as a plan or account question for the organization account rather than routing around it.

**Governance gap:** there is no written rule on which AI services may receive CASWJ data. This belongs in an org-wide AI-use policy, not only in this repository.

## 3. Graphify ("stop rereading files")

**Source says:** builds a knowledge graph of the codebase (graphify-out/graph.json plus an interactive graph.html) that Claude queries instead of grepping. Python package `graphifyy` (two y's); `graphify claude install` adds a CLAUDE.md rule and a hook.

**Fit with portal rules:**

- `graphify claude install` edits CLAUDE.md automatically. CLAUDE.md is a reviewed project file; changes to it should be deliberate.
- It installs a hook that runs on Claude's actions. Hooks run with full permissions.
- The graph would need to be kept out of the repository (add graphify-out/ to .gitignore) or it will go stale and add noise to commits.
- The benefit is plausible for a growing codebase, but no measurement backs it for this repository. Sessions here already start from CLAUDE.md, the docs, and the session handoff.
- The look-alike package name is a typo-squatting risk; install only the exact name after checking the publisher.

**Recommendation:** not now. If Dillon is interested, backlog a bounded trial: run it on a throwaway branch without the CLAUDE.md and hook step, compare one or two sessions, then decide.

## 4. Agent Skills by Addy Osmani

**Source says:** a set of engineering skills (/spec, /plan, /build, /test, /review, /ship) that Claude picks by stage. Installed as a plugin from github.com/addyosmani/agent-skills.

**Fit with portal rules:**

- The portal already has its own stage gates: Checkpoint 1 (criteria), Checkpoint 2 (database dry run and apply), Checkpoint 3 (merge and push), each needing Dillon's approval. A generic /ship skill could prompt Claude toward merge, push, or deploy steps on its own terms. CLAUDE.md would still govern, but the two would compete.
- These sessions already have comparable built-in skills (code review, testing strategy, deploy checklist, architecture), so the add-on mostly duplicates them.
- Third-party plugin, same permissions caveat as above.

**Recommendation:** do not install. If any one practice from it is useful (for example a specific test or review checklist), copy that practice into docs/ as a principle, the way the reel takeaways were handled in docs/ui-ux-principles.md.

## Open questions for Dillon

1. ~~Add the "simplest change" rule (Section 1) to CLAUDE.md?~~ Yes; wording approved 2026-11-12.
2. Backlog a Graphify trial (Section 3)? Yes / no.
3. Start an org-wide AI-use policy item covering which AI services may receive CASWJ data (Section 2)? This is outside the portal repository.
