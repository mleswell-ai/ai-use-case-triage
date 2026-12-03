# AI use-case triage

**Describe an AI idea in a sentence and find out, in about a minute, whether it can go ahead, who must sign it off and what has to be in place first. The rules decide, not an AI, so every result traces to a published rule and its evidence.**

**[Try the live demo](https://mleswell-ai.github.io/ai-use-case-triage/)** (works on a phone; opens on a worked example)

![Business mode: the describe box and worked examples at the top, the questions on the left, and on the right a triage tag showing tier 3 Red with what happens next](docs/screenshots/desktop-business.png)

## Problem

When staff start proposing uses of AI, most organisations either judge each one case by case, which is slow and inconsistent, or send everything to the data protection officer, which creates a queue and pushes people towards unapproved tools. Neither tells the person proposing the idea what would make a risky idea acceptable, or what to do next. Good governance gives low-risk ideas a fast, predictable yes, gives higher-risk ones a clear route with named owners, and says no only where the law or professional rules draw a line.

## What I built

A single web page that triages a proposed use of AI against published rules. It has two rule sets, chosen with the switch at the top.

**Business mode** holds 26 rules for a UK professional services firm of about 1,500 staff (the firm, Fictional Services, is fictional; the rules cite real UK law and guidance):

- **Describe it in a sentence.** Keyword rules on the page fill in what they can and show the words they matched. Everything else is marked for checking, and an unanswered question counts as "Not sure", the riskier answer, so the result is labelled provisional until it is answered. The keyword rules never mark client, personal or special category data as absent just because the sentence does not mention them.
- **Plain questions, asked once.** At most 13 questions, down from 18 in the rules, and follow-ups such as "have the people been told?" appear only when they matter.
- **A clear next step.** The result says what happens next (conditions to set up, who signs off, when it is reviewed). It also warns when a provisional result could still turn out Not permitted, and gives a ready-to-send approval request with the reasons, each condition's owner and due date, and the answers given.
- **Four tiers with named hard stops:** Green, Amber, Red and Not permitted. The rules draw on UK GDPR and the Data (Use and Access) Act 2025, ICO guidance, the SRA's 2026 warning notice on misuse of AI, ICAEW and PCRT guidance on AI and client data, and FRC guidance on AI in audit. Every rule states its sources and rates how strongly they support it.
- **Explains itself.** Every rule that applied, with its evidence; the single changes that would lower the tier; and the register row to log the idea.
- **42 worked examples,** including 13 borderline cases, each with a reviewed expected result that the page checks live.

**Schools mode** is the original version, for schools and trusts in England (DfE generative AI guidance and product safety standards, KCSIE 2026, JCQ rules on AI in assessments, ICO guidance). It adds a value rubric, five stage gates from idea to scale, staff guidance and privacy notice drafts, and a register with a risk and value matrix.

Both modes contain no AI, make no network requests (a Content Security Policy blocks them) and store nothing outside the browser.

## How it fits a change programme

Triage is the front door of an AI adoption programme: it is where staff ideas meet governance, so it decides whether governance speeds adoption up or slows it down.

- **Low-risk ideas get a fast yes.** Public or internal information on the approved platform, with every output checked, is Green: owner sign-off under the acceptable use policy.
- **Risky ideas get a route, not a refusal.** Red means "complete these assessments, then the owner and the data protection officer decide", with every task owned and dated.
- **Hard stops are few and named.** Only four designs are Not permitted, each tied to a legal or regulatory line, and the Redesign tab shows what would make the idea acceptable.
- **Every idea becomes a register row** with an owner and a review date, which gives the programme its use-case pipeline.

## What it shows

- **Governance by design:** deterministic rules set the tier, a named person approves, and every result states the rules version.
- **Evidence-led rules:** each rule cites its sources and rates the strength of support, and judgement calls are labelled as judgement calls.
- **Designed for the person being governed:** fewer, plainer questions, nothing asked twice, and a next step rather than a verdict.
- **Testing before claims:** 93 automated tests, the 42 worked examples checked in the browser as well as in code, and a parity check against an independent Python implementation of the same rules.
- **Platform-neutral design:** the rules live in one JSON file that both a web page and a Python program run unchanged.
- **AI as pair-programmer, product-owned by me:** I made the design decisions; the expected results were reviewed before they were fixed as the test set (the first 40 by an independent QA check; the 2 added with rules version 1.1 were set by hand before the engine was run).

## Demo link

**[mleswell-ai.github.io/ai-use-case-triage](https://mleswell-ai.github.io/ai-use-case-triage/)**

Three things to try in 30 seconds:

1. Click **Start your own** and type: *An agent that automatically pays supplier invoices from a new vendor*.
2. Choose **CV shortlisting assistant** and open **Redesign** to see what would make it acceptable.
3. On any Amber or Red result, click **Copy approval request**.

![Describing an idea in a sentence: answers filled from the description are marked with the words they matched, unanswered ones are flagged, and the provisional result warns it could be Not permitted](docs/screenshots/desktop-describe.png)

| Phone | Schools mode |
|---|---|
| ![Business mode on a phone, showing the tier card first](docs/screenshots/phone-business.png) | ![Schools mode: triage questions and the hanging triage tag](docs/screenshots/desktop-schools.png) |

## Limits

- **Fictional firm, synthetic examples.** Fictional Services and the 42 worked examples are invented, and the rules have not been piloted in a real firm.
- **Not yet validated against expert judgement.** The next step is to ask a data protection officer to tier 10 to 15 real past ideas independently and publish how often the rules agree.
- **The describe box is keyword matching.** It was written against the first 40 worked examples, so it has not been tested on independent descriptions. That is why it only pre-fills answers, marks them for checking and never fills an answer that would lower the risk by omission.
- **Not legal advice.** The rules structure a decision; the data protection officer confirms the lawful basis and DPIA outcome, and professional leads confirm the regulatory position.
- **Some sources are still moving.** The ICO's automated decision-making guidance under the Data (Use and Access) Act 2025 is still in draft (final version due winter 2026), and the ICO opened a call for evidence on agentic AI in October 2026. EU AI Act duties for high-risk systems in Annex III apply from 2 December 2027 to firms serving the EU. Sources were checked on 3 December 2026.

## Evidence behind the design

| Design choice | Evidence | Strength of support |
|---|---|---|
| Rules, not a model, set the tier | Mirzadeh et al. (2025), [GSM-Symbolic](https://iclr.cc/virtual/2025/poster/30620), ICLR: model answers change when only the numbers in a problem change. Atil et al. (2024), [Non-determinism of "deterministic" LLM settings](https://arxiv.org/abs/2408.04667) (preprint). ICO and Alan Turing Institute, [Explaining decisions made with AI](https://ico.org.uk/for-organisations/uk-gdpr-guidance-and-resources/artificial-intelligence/explaining-decisions-made-with-artificial-intelligence/). | Moderate |
| A named person approves; the page shows the evidence for every rule | ICO (2026, draft), [What are the ADM safeguards?](https://ico.org.uk/for-organisations/uk-gdpr-guidance-and-resources/individual-rights/automated-decision-making/what-are-the-adm-safeguards/): human involvement cannot be tokenistic. Goddard, Roudsari and Wyatt (2012), [Automation bias: a systematic review](https://doi.org/10.1136/amiajnl-2011-000089), JAMIA 19(1): how advice is presented, and stressing accountability, can reduce over-reliance (healthcare studies). | Strong that approval is needed; moderate that it works |
| Data protection officer signs off Red | UK GDPR [Article 35](https://www.legislation.gov.uk/eur/2016/679/article/35): a DPIA is required for likely high-risk processing, and the DPO's advice must be sought. ICO, [When do we need to do a DPIA?](https://ico.org.uk/for-organisations/uk-gdpr-guidance-and-resources/accountability-and-governance/data-protection-impact-assessments-dpias/when-do-we-need-to-do-a-dpia/) | Strong |
| Four named hard stops | Data (Use and Access) Act 2025 [s.80](https://www.legislation.gov.uk/ukpga/2025/18/section/80); SRA (2026) Misuse of AI warning notice; ICAEW (2026) AI and client data; PCRT bodies (2026) AI guidance. Full list in the page's rules table. | Strong for the legal lines; banning solely automated decisions outright is a firm policy judgement call |
| Highest risk wins, not the average | Cox (2008), [What's wrong with risk matrices?](https://doi.org/10.1111/j.1539-6924.2008.01030.x), Risk Analysis 28(2): coarse risk scores can mis-rank risks, but the paper does not test highest against average. | Judgement call |
| Unanswered or "Not sure" counts as the riskier answer, and the result is provisional | ICO DPIA guidance (above): if in any doubt, do a DPIA. | Moderate; more reviews add workload |
| Ask only what is needed, once; follow-ups only when relevant; pre-fill from the description | GDS, [GOV.UK Design System: question pages](https://design-system.service.gov.uk/patterns/question-pages/): only ask for information you really need, ask for each piece once, and pre-populate earlier answers rather than asking for them again. | Moderate (government design guidance based on user research, not a controlled study) |
| All questions on one page rather than one per page | The same GOV.UK pattern recommends one question per page. This page keeps them together so the result can be seen responding to each answer. | Judgement call, against the guidance |
| Fixed, reviewed test set before publication | NIST (2023), [AI RMF 1.0](https://nvlpubs.nist.gov/nistpubs/ai/NIST.AI.100-1.pdf); DSIT and GDS (2025), [AI Playbook for the UK Government](https://www.gov.uk/government/publications/ai-playbook-for-the-uk-government/artificial-intelligence-playbook-for-the-uk-government-html): test before deployment. | Moderate |
| Two implementations checked against each other | Differential (back-to-back) testing, an established software technique: run the same inputs through two implementations and treat any difference as a bug. | Judgement call; no study tests it for governance rules |

Every rule's own sources and strength ratings are in [`rules/business-rules.json`](rules/business-rules.json) and in the rules table on the page.

## Run it yourself

No dependencies are needed to build or test. Node.js 20 or later, and Python 3.8 or later for the parity check:

```sh
node --test                        # 93 tests: the 42 worked examples, the form and describe box, engine properties, schools rules
python3 scripts/parity_check.py    # browser engine against the Python implementation, 5,000 generated cases
node scripts/build.mjs             # builds docs/index.html (the live page)
python3 scripts/check_page.py      # optional: browser check of both modes and screenshots (Python Playwright)
```

The parity check last ran on 20,000 generated answer sets (3 December 2026, rules version 1.1): all 20,000 gave identical results in both implementations (9,414 complete sets with the same tier, rules, conditions, owners and dates; the rest deliberately incomplete or contradictory, and rejected by both).

```
rules/business-rules.json       the business rules (Fictional Services, v1.1; changes in CHANGELOG.md)
rules/business-test-cases.csv   the 42 worked examples with reviewed expected results
reference/triage.py             Python implementation of the rules, used by the parity check
src/business.js                 Business mode rules engine (a port of reference/triage.py)
src/business-form.js            the plain-English questions and how they map to the rules
src/business-parse.js           describe-it-in-a-sentence keyword rules
src/business-ui.js              Business mode page and the mode switch
src/engine.js, src/packs/       Schools mode engine and rule pack
src/app.js, src/parse.js, src/outputs.js, src/frameworks.js   Schools mode page, describe box, records, crosswalk
test/                           node:test suite
scripts/                        build, parity check and browser check
docs/index.html                 the built page (GitHub Pages)
```

## Author

Designed and product-owned by [mleswell-ai](https://github.com/mleswell-ai), built with Claude as pair-programmer. A personal project; Fictional Services is fictional and no real organisation's data is used. Released under the [MIT licence](LICENSE). Fonts are under the SIL Open Font License; see [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md).
