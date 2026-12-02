# Graph Report - Roinerportfolio  (2026-12-01)

## Corpus Check
- 32 files · ~844,917 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 8 file(s) not represented in the graph (top: .css 5, (none) 2, .example 1)

## Summary
- 352 nodes · 526 edges · 26 communities (18 shown, 8 thin omitted)
- Extraction: 100% EXTRACTED · 0% INFERRED · 0% AMBIGUOUS
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `e3c934d7`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)
- dependencies
- App.tsx
- portfolioProfile.ts
- TerminalPanel.tsx
- ref_app_components_ui_use_mobile
- ref_data_portfolioprofile
- package.json
- ref_lib_projectmedia
- HeroVideo.tsx
- scripts
- projectsContactTransition.ts
- projectMedia.ts
- compilerOptions
- ref_lib_i18n_languagecontext
- devDependencies
- expProjectsTransition.ts
- HeroCrtTransition.tsx
- chat.ts
- AiTerminalView.tsx
- graphify.sh
- contactAiTransition.ts
- AGENTS.md
- Roiner Hernandez - Portfolio

## God Nodes (most connected - your core abstractions)
1. `TerminalPanel` - 17 edges
2. `compilerOptions` - 17 edges
3. `runProjectsContactTransition()` - 15 edges
4. `react` - 11 edges
5. `runExpProjectsTransition()` - 11 edges
6. `handler()` - 10 edges
7. `scripts` - 10 edges
8. `HeroVideo()` - 9 edges
9. `runContactAiTransition()` - 9 edges
10. `useLanguage()` - 6 edges

## Surprising Connections (you probably didn't know these)
- `buildSystemPrompt()` --calls--> `buildPortfolioKnowledgeContext()`  [EXTRACTED]
  api/chat.ts → src/data/portfolioProfile.ts
- `HeroVideo()` --calls--> `useHeroCrtTransition()`  [EXTRACTED]
  src/app/components/hero/HeroVideo.tsx → src/app/components/hero/HeroCrtTransition.tsx
- `HeroVideo()` --calls--> `useLanguage()`  [EXTRACTED]
  src/app/components/hero/HeroVideo.tsx → src/lib/i18n/LanguageContext.tsx
- `TerminalPanelProps` --references--> `SectionLocation`  [EXTRACTED]
  src/app/components/hero/TerminalPanel.tsx → src/app/components/hero/sectionHistory.ts
- `ProjectMediaPanel()` --calls--> `getProjectMedia()`  [EXTRACTED]
  src/app/components/hero/TerminalPanel.tsx → src/lib/projectMedia.ts

## Import Cycles
- None detected.

## Communities (26 total, 8 thin omitted)

### Community 0 - "dependencies"
Cohesion: 0.22
Nodes (9): dependencies, @fontsource-variable/ibm-plex-sans, @fontsource-variable/jetbrains-mono, lucide-react, motion, react, react-dom, tw-animate-css (+1 more)

### Community 1 - "App.tsx"
Cohesion: 0.28
Nodes (6): ref_react_dom_client, ref_vercel_analytics_react, App(), TerminalOverlay(), LanguageProvider(), src_styles_index

### Community 2 - "portfolioProfile.ts"
Cohesion: 0.08
Nodes (30): aboutData, aboutDataEn, aboutDataEs, AboutProject, cvData, cvDataEn, cvDataEs, CvDownload (+22 more)

### Community 3 - "TerminalPanel.tsx"
Cohesion: 0.06
Nodes (35): react, AgentId, agentRobotId(), AI_SLASH_COMMANDS, allAutocompleteCommands, AVATAR_COMMAND_CONFIG, AVATAR_POSES, AvatarPose (+27 more)

### Community 6 - "package.json"
Cohesion: 0.08
Nodes (23): name, vite, pnpm, overrides, private, type, version, @fontsource-variable/ibm-plex-sans (+15 more)

### Community 9 - "HeroVideo.tsx"
Cohesion: 0.10
Nodes (25): ref_motion_react, HeroNameTreatment(), HeroNameTreatmentProps, LETTER_MAP, AGENT_ROBOT, AUTOCOMPLETE_COMMANDS, HERO_COMMANDS, HeroVideo() (+17 more)

### Community 10 - "scripts"
Cohesion: 0.20
Nodes (10): scripts, build, dev, dev:vercel, graphify:detect, graphify:extract, graphify:init, graphify:update (+2 more)

### Community 11 - "projectsContactTransition.ts"
Cohesion: 0.19
Nodes (20): bakeGlitch(), Box, canvas(), clamp01(), decodedImgs, easeInOutCubic(), easeOutCubic(), finalBox() (+12 more)

### Community 12 - "projectMedia.ts"
Cohesion: 0.38
Nodes (6): getProjectMedia(), mediaKey(), normalizeMediaFileName(), ProjectImage, projectMedia, ProjectMediaCaption

### Community 14 - "compilerOptions"
Cohesion: 0.11
Nodes (18): compilerOptions, allowImportingTsExtensions, baseUrl, esModuleInterop, isolatedModules, jsx, lib, module (+10 more)

### Community 27 - "devDependencies"
Cohesion: 0.20
Nodes (10): devDependencies, tailwindcss, @tailwindcss/vite, @types/node, @types/react, @types/react-dom, typescript, @vercel/node (+2 more)

### Community 30 - "expProjectsTransition.ts"
Cohesion: 0.16
Nodes (18): Box, cellHash(), clamp01(), easeInOutSine(), easeOutBack(), easeOutCubic(), EXP_PROJECTS_DURATION_MS, EXP_PROJECTS_REDUCED_MS (+10 more)

### Community 33 - "HeroCrtTransition.tsx"
Cohesion: 0.09
Nodes (27): AgentRobot(), AGENT_SPRITES, AgentId, AgentSprite, Eye, Box, boxStyle(), clamp01() (+19 more)

### Community 34 - "chat.ts"
Cohesion: 0.16
Nodes (22): buildSystemPrompt(), ChatMessage, ERROR_MESSAGES, ErrorCode, fetchOpenRouterReply(), getClientIp(), getEnv(), globalHits (+14 more)

### Community 38 - "AiTerminalView.tsx"
Cohesion: 0.09
Nodes (22): Agent, AGENTS, AiAgentsCrew(), AiAgentsCrewProps, ensureGlobalStyle(), ENTRANCE_ORDER, Eye, fireBeam() (+14 more)

### Community 42 - "graphify.sh"
Cohesion: 0.83
Nodes (3): init_graphify(), resolve_python(), graphify.sh script

### Community 47 - "contactAiTransition.ts"
Cohesion: 0.24
Nodes (12): CaBox, clamp01(), CONTACT_AI_TIMELINE, easeInCubic(), easeInOutCubic(), easeOutCubic(), lerp(), RunContactAiOptions (+4 more)

### Community 52 - "Roiner Hernandez - Portfolio"
Cohesion: 0.33
Nodes (5): AI mode with Vercel Functions, Folder map, Roiner Hernandez - Portfolio, Scripts, Stack

## Knowledge Gaps
- **167 isolated node(s):** `ChatMessage`, `Lang`, `ErrorCode`, `ERROR_MESSAGES`, `ipHits` (+162 more)
  These have ≤1 connection - possible missing edges or undocumented components. (Counts symbols only; 195 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **8 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `react` connect `TerminalPanel.tsx` to `HeroCrtTransition.tsx`, `App.tsx`, `portfolioProfile.ts`, `AiTerminalView.tsx`, `package.json`, `HeroVideo.tsx`?**
  _High betweenness centrality (0.184) - this node is a cross-community bridge._
- **Why does `scripts` connect `scripts` to `package.json`?**
  _High betweenness centrality (0.045) - this node is a cross-community bridge._
- **Why does `devDependencies` connect `devDependencies` to `package.json`?**
  _High betweenness centrality (0.045) - this node is a cross-community bridge._
- **What connects `ChatMessage`, `Lang`, `ErrorCode` to the rest of the system?**
  _167 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `portfolioProfile.ts` be split into smaller, more focused modules?**
  _Cohesion score 0.08064516129032258 - nodes in this community are weakly interconnected._
- **Should `TerminalPanel.tsx` be split into smaller, more focused modules?**
  _Cohesion score 0.06236786469344609 - nodes in this community are weakly interconnected._
- **Should `package.json` be split into smaller, more focused modules?**
  _Cohesion score 0.07671957671957672 - nodes in this community are weakly interconnected._