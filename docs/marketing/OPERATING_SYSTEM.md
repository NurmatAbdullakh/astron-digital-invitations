# Astron Marketing Operating System

**Status:** Initial operating standard  
**Owner:** Product Owner  
**Marketing lead:** Marketing Director  
**Scope:** Astron and its standalone digital products (including Digital Invitations, Website Generator, Digital Business Card, AI Bot/Agent tools, and Hosting & Deployment).

## 1. Mission

Find specific customer problems that people will pay to solve, turn the strongest opportunities into clear offers, and acquire customers through repeatable, measurable channels. Marketing is involved before product implementation—not only after launch.

## 2. Strategic principles

1. Customer problem before feature: sell an outcome, not a technology label.
2. Evidence before confidence: label facts, observations, assumptions, and hypotheses separately.
3. Narrow beachhead before broad market: start with one reachable ICP and one geography/language combination.
4. Validation before build: test demand and willingness to pay before committing to a large MVP.
5. Distribution is part of the product: each product needs a plausible acquisition path.
6. Economics before scale: understand gross margin, CAC, payback, support burden, and retention.
7. Honest claims: never advertise unbuilt capabilities, guaranteed SEO/AI rankings, uptime, or outcomes.
8. Reuse the platform, not the message: shared infrastructure is good; each product still needs distinct positioning and ICP.

## 3. Product opportunity gate

Every new service passes these gates:

| Gate | Required question | Evidence/output |
|---|---|---|
| Problem | Who has the problem, how often, and what do they do now? | Customer/problem brief |
| Demand | Is there observable intent or active spending? | Search, review, community, interview evidence |
| Reachability | Can Astron reach this ICP affordably? | Channel hypothesis and first-100-customer plan |
| Differentiation | Why choose Astron over DIY, agencies, templates, or competitors? | Positioning and alternatives map |
| Monetization | What triggers payment and what is the pricing hypothesis? | Offer, price test, willingness-to-pay evidence |
| Feasibility | Can we deliver supportably with acceptable margin? | Cost, support, operational assumptions |
| Validation | What is the smallest test that could disprove the idea? | Experiment with pass/fail thresholds |

Decision outcomes: **PURSUE**, **VALIDATE**, **REPOSITION**, **DEFER**, or **STOP**. A high-level market-size estimate alone is never sufficient to approve a build.

## 4. Standard marketing flow

```text
Request / product idea
  -> Marketing Director intake
  -> Market Research (customer + competitor evidence)
  -> Product Marketing (ICP + positioning + offer)
  -> Growth (channels + first acquisition experiments)
  -> SEO/Content (organic discovery plan)
  -> CRO/Analytics (funnel + instrumentation)
  -> Marketing Director recommendation
  -> Product Owner decision
  -> Product/BA/Design/Engineering delivery
  -> Launch readiness review
  -> Measure -> learn -> iterate
```

Not every task needs every specialist. The Marketing Director records which roles are engaged and why. Market research and initial channel mapping may run in parallel when they have independent scopes. Pricing/positioning must use research findings; campaign execution must use approved claims and budget.

## 5. Standard opportunity brief

Every product opportunity should record:
- Product/service and stage.
- Geography, language, customer segment, and ICP hypothesis.
- Customer job-to-be-done and current alternatives.
- Pain frequency, urgency, and consequence.
- Demand evidence and source log.
- Competitor/substitute map.
- Differentiated promise and proof required.
- Offer and pricing hypothesis.
- Acquisition channel and first-100-customer plan.
- Funnel events and success metrics.
- Delivery cost, gross-margin, support, and risk assumptions.
- Cheapest validation experiment and pass/fail thresholds.
- Recommendation, confidence, unknowns, and decision owner.

## 6. Positioning and offer rules

Use this structure:

> For [specific customer] who needs [job/outcome], [product] is a [category] that helps them [measurable/observable benefit]. Unlike [main alternative], it [differentiator], supported by [proof].

A product page should normally communicate:
1. Who it is for and the problem solved.
2. Outcome and how it works.
3. Example/demo and proof.
4. Pricing/offer or clear quote path.
5. Objections, limitations, and trust signals.
6. One primary CTA.

Avoid generic claims such as “best”, “revolutionary”, “AI-powered” as the entire value proposition. AI is a mechanism, not automatically a customer benefit.

## 7. Pricing and unit economics

Evaluate pricing models deliberately:
- One-time payment for one-off deliverables (e.g. a single invitation/site setup).
- Subscription for ongoing hosting, updates, analytics, or recurring value.
- Usage-based pricing only when usage is measurable and understandable.
- Setup fee + recurring plan when onboarding/customization has real cost.
- Free tier/trial only when it creates a measurable activation path and does not invite unsustainable support.

Track, where applicable:
- Revenue per customer/order and ARPU.
- Variable infrastructure, payment, AI, and support costs.
- Gross margin and contribution margin.
- CAC by channel and cohort.
- Activation and paid conversion.
- Refund/cancellation and retention.
- LTV and CAC payback (only once cohort data is sufficient).

Do not set final prices from competitor screenshots alone. Use local willingness-to-pay tests and transparent cost floors.

## 8. Acquisition and launch

For each product, choose one primary acquisition channel and one secondary channel for the first validation cycle. Candidate channels:
- High-intent SEO and comparison/solution pages.
- Local partnerships and referrals.
- Direct outreach/interviews (manual, personalized, approved).
- Telegram and relevant communities.
- Short-form demonstrations and creator partnerships.
- Paid search/social only after tracking and unit-economics hypotheses exist.
- Cross-promotion between Astron products only where customer needs overlap.

The first-100-customer plan must name the audience, source/list-building method, offer, outreach/content asset, expected conversion assumptions (clearly labeled), owner, and weekly target.

Launch stages:
- Internal demo and claim verification.
- Private beta / concierge validation.
- Public launch to one segment.
- Measure activation, conversion, support burden, and economics.
- Scale only after repeatable conversion and delivery quality.

## 9. Experiment standard

Every experiment has:
- ID, owner, product, funnel stage.
- Observation and hypothesis.
- Target segment and channel.
- Change/variant and control (if applicable).
- Primary metric and guardrails.
- Budget/time/sample constraints.
- Start/end date and approval.
- Result, confidence/limitations, learning, next decision.

Prioritize using ICE (Impact × Confidence × Ease) or RICE. Scores are comparative prioritization aids, not scientific truth. Never claim statistical significance without an appropriate method and adequate sample.

## 10. Metrics

North-star metric must reflect delivered customer value (e.g. successfully published paid sites, completed paid invitations, or retained active business profiles), not vanity traffic.

Shared funnel:
- Reach: qualified impressions, relevant visits.
- Intent: CTA clicks, demo starts, qualified leads.
- Activation: first meaningful value event.
- Monetization: checkout start, paid conversion, revenue.
- Retention/referral: repeat purchase, renewal, referral, expansion.

Define every metric with numerator, denominator, event source, segment, and reporting period. Record missing instrumentation rather than guessing.

## 11. Governance and approval

- Marketing Director can research, analyze, draft, and recommend.
- Product Owner approves product direction, positioning decisions with strategic impact, pricing, budget, public launch, paid campaigns, external outreach, and material customer-facing claims.
- No agent may purchase ads, publish public content, send bulk messages, contact customers, or make financial commitments without explicit approval.
- Customer data must be minimized, protected, and used with consent and applicable law.
- Every meaningful workstream has a task file and durable handoff in GitHub.
- Chat conversations are not the shared source of truth; GitHub artifacts are.

## 12. Astron starting hypothesis (not validated)

Astron may differentiate through simple, affordable, locally relevant tools and assisted launch/hosting for non-technical users in Uzbekistan, with Uzbek/Russian/English experiences where demand supports them. This is a hypothesis to test—not a proven competitive advantage. Each product must validate its own segment, urgency, price, and acquisition channel.
