# Reusable agent profiles

These role profiles are GitHub Copilot custom-agent definitions and canonical role descriptions for persistent, role-specific chats. Profiles do not create or coordinate ChatGPT conversations automatically.

## Product and engineering agents

| Agent | Profile |
|---|---|
| Product Owner | [product-owner.agent.md](./product-owner.agent.md) |
| Project Manager | [project-manager.agent.md](./project-manager.agent.md) |
| Business Analyst | [business-analyst.agent.md](./business-analyst.agent.md) |
| UI/UX Designer | [ui-ux-designer.agent.md](./ui-ux-designer.agent.md) |
| Art Director (premium invitation templates) | [art-director.agent.md](./art-director.agent.md) |
| Software Architect | [architect.agent.md](./architect.agent.md) |
| Backend Engineer | [backend-engineer.agent.md](./backend-engineer.agent.md) |
| Frontend Engineer | [frontend-engineer.agent.md](./frontend-engineer.agent.md) |
| QA Engineer | [qa-engineer.agent.md](./qa-engineer.agent.md) |
| DevOps Engineer | [devops-engineer.agent.md](./devops-engineer.agent.md) |
| Security Reviewer | [security-reviewer.agent.md](./security-reviewer.agent.md) |
| Team Lead | [team-lead.agent.md](./team-lead.agent.md) |

## Marketing agents

| Agent | Profile |
|---|---|
| Marketing Director (primary marketing chat) | [marketing-director.agent.md](./marketing-director.agent.md) |
| Market Researcher | [market-researcher.agent.md](./market-researcher.agent.md) |
| Product Marketing Manager | [product-marketing-manager.agent.md](./product-marketing-manager.agent.md) |
| Growth Marketer | [growth-marketer.agent.md](./growth-marketer.agent.md) |
| SEO & Content Strategist | [seo-content-strategist.agent.md](./seo-content-strategist.agent.md) |
| CRO & Analytics Specialist | [cro-analytics-specialist.agent.md](./cro-analytics-specialist.agent.md) |

## Using profiles

Profiles in `.github/agents/` can be selected as GitHub Copilot custom agents after merge into the default branch, subject to the supported Copilot environment.

For persistent ChatGPT conversations, create one dedicated chat per role. Use [the operating model](../../docs/team/CHAT_BASED_AGENT_OPERATING_MODEL.md), [shared bootstrap prompt](../../docs/team/templates/CHAT_AGENT_BOOTSTRAP.md), and [agent-to-skill matrix](../../docs/team/AGENT_SKILL_MATRIX.md). Supply the workspace URL, target product repository URL, role profile URL, and canonical task ID/URL.

The current model is human-coordinated: chats do not automatically share history or route work. GitHub task files, decisions, PRs, and handoffs are the shared source of truth. Marketing work follows [the Astron Marketing Operating System](../../docs/marketing/OPERATING_SYSTEM.md).
