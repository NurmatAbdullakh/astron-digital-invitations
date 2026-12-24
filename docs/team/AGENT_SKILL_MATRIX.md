# Agent-to-skill matrix

Use this matrix to load specialist guidance into a persistent role chat. Load only skills relevant to the assigned task. Paths are relative to `.github/skills/`.

| Agent role | Default skills | Conditional skills |
|---|---|---|
| Product Owner | No dedicated product-management skill; use role profile and workflow. | `ai/prompt-engineering` for prompt/agent decisions. |
| Business Analyst | No dedicated BA skill; use role profile and approved requirements. | `ai/prompt-engineering` for LLM requirements. |
| Project Manager | No dedicated PM skill; use task template and workflow. | `ai/llm-evaluation` for AI evaluation planning. |
| UI/UX Designer | `frontend/ui-ux-accessibility` | `frontend/desktop-web-apps`, `frontend/react-nextjs-development` as relevant. |
| Art Director | `design/premium-invitation-template` | `frontend/ui-ux-accessibility`, `frontend/frontend-performance` as relevant. |
| Software Architect | `architecture/system-design` | Backend API/database, Docker CI/CD, AI agent, and security skills as relevant. |
| Backend Engineer | `backend/nodejs-backend` | API, database, auth, Redis, WebSocket, Docker, tool-calling, and LLM integration skills as relevant. |
| Frontend Engineer | `frontend/react-nextjs-development` | Desktop, Telegram, PWA, offline-first, performance, accessibility, testing, Three.js as relevant. |
| QA Engineer | Target repository test conventions. | `frontend/frontend-testing`, `ai/llm-evaluation`, `security/security-review`. |
| Security Reviewer | `security/security-review` | Auth, AI agent/tool/RAG, Docker skills as relevant. |
| DevOps Engineer | `architecture/docker-cicd` | AI observability/cost, LLM integration, database skills as relevant. |
| Team Lead | Workflow and handoff contract. | System design, prompt engineering, LLM evaluation as relevant. |
| Marketing Director | `marketing/market-research`, `marketing/positioning-pricing` | `marketing/growth-experiments`, `marketing/seo-content`, `marketing/conversion-analytics` based on workstream. |
| Market Researcher | `marketing/market-research` | Positioning/pricing when research scope includes price or differentiation. |
| Product Marketing Manager | `marketing/positioning-pricing` | Market research, SEO/content, growth experiments as relevant. |
| Growth Marketer | `marketing/growth-experiments` | Conversion analytics, market research, positioning/pricing as relevant. |
| SEO & Content Strategist | `marketing/seo-content` | Market research and conversion analytics as relevant. |
| CRO & Analytics Specialist | `marketing/conversion-analytics` | Growth experiments and SEO/content as relevant. |

## Skill loading rules

1. Read the complete relevant `SKILL.md` before relying on it.
2. Start with default skills; add conditional skills only when scope requires them.
3. A listed skill is guidance, not proof that a separate runtime or external capability exists.
4. Skills cannot override Product Owner decisions, repository instructions, security policy, or accepted ADRs.
5. Record skills actually consulted in the task handoff when material.
6. If skills conflict, stop and report the conflict rather than silently choosing a convention.
