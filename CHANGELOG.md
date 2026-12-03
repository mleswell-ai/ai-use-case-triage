# Changelog

Rule changes are versioned because a governance tool must be able to say which rules produced a decision. Every approval record states the rules version.

## 5.1 (3 December 2026)

**Changed**
- Business rules version 1.1. A "Not sure" answer to how far the AI acts on its own is now Red until it is confirmed (new rule RD11), with the conditions for agents that act: fewest permissions, an action log and a pause switch, and a sandbox test before it acts on live systems. In version 1.0 it was Amber, which treated not knowing more lightly than a confirmed "acts in ways that are hard to reverse" answer (Red), against the rule that Not sure counts as the riskier answer. AM9 now applies only to a confirmed "acts within set limits".
- Two worked examples added for this case (42 in total, 13 borderline). The other 40 give the same results under both versions.
- 93 tests pass. Parity check: 20,000 of 20,000 identical (9,414 triaged, 10,586 rejected by both as incomplete or contradictory); RD11 applied in 439 of the triaged sets.

## 5.0 (3 December 2026)

**New**
- Business mode, now the default: 26 rules for a UK professional services firm (Fictional Services, fictional), with four tiers (Green, Amber, Red, Not permitted), each rule citing its sources and rating the strength of support.
- Describe it in a sentence: keyword rules pre-fill answers and show the words they matched. They never mark client, personal or special category data as absent by omission.
- Plain questions, asked once: at most 13, down from 18. The client, personal and special category questions are answered by one information question, and follow-ups appear only when they matter.
- No dead ends: unanswered questions count as Not sure and the result is marked provisional, with a warning when it could still turn out Not permitted.
- What happens next on the result, and a ready-to-send approval request (reasons, conditions with owners and due dates, answers given) with a register row.
- 40 worked examples with reviewed expected results, checked live in the page.
- Parity check (`scripts/parity_check.py`) against an independent Python implementation of the rules: 20,000 of 20,000 identical when last run (9,414 triaged, 10,586 rejected by both as incomplete or contradictory). Continuous integration runs the tests and the parity check on every push.

**Changed**
- The generic "UK organisations" rule pack is retired. Its separate scoring model gave different tiers from the business rules for similar ideas; Business mode replaces it. Register entries made with it are no longer shown.
- The claim that averaging lets a low score hide a severe one is now labelled a judgement call. Cox (2008) shows coarse risk scores can mislead but does not test highest against average.
- The README follows the portfolio structure (Problem, What I built, How it fits a change programme, What it shows, Demo link, Limits) and no longer quotes programme figures.

**Unchanged**
- Schools mode rules (v4.0), outputs, value rubric, stage gates and register.

## 4.0 (3 December 2026)

**New**
- Value scoring with the programme's rubric (time saved, reach, benefit and ease, each 1 to 3) and modelled net capacity after checking time.
- Portfolio call from risk and value: Fast-track, Assure then pilot, Allow, Park or Redesign.
- Five stage gates in the register: safety, set-up, pilot (quality no worse and a net time benefit in at least 60% of cases), scale and review (realised against modelled value). Moves that skip a gate are blocked with the reason.
- Autonomy dimension and question for AI agents, with hard stops for agents acting through unassessed products or directly with children, and conditions for least-privilege permissions, action logs, a pause switch and an accountable owner.
- UK organisations rule pack alongside the schools pack, with a 12-point supplier assurance checklist and rules for regulated advice and monitoring people.
- Transparency record draft structured after the two tiers of the UK Algorithmic Transparency Recording Standard.
- Framework crosswalk to ISO/IEC 42001, ISO/IEC 42005, NIST AI RMF and the UK AI Playbook.
- Register: risk and value matrix, pipeline chart, JSON back up and restore or merge, CSV download outside Claude.
- Test suite: 22 worked cases and property tests across generated answer combinations.

**Fixed**
- The condition "Tell everyone present before each recording starts" was added to every use case, not only recordings. A regression test now guards it.
- Fonts were loaded from Google, which contradicted the offline claim. They are now embedded, and a Content Security Policy blocks all network connections.
- Download buttons only worked inside Claude. They now work in any browser.
- The approval record showed "Rules v3.0" while the page did not state a version. The version now comes from one constant.

**Changed**
- Rules separated from the page into an engine and rule packs, built into one HTML file.
- Links and register entries from version 3 still open (read as the schools pack).

## 3.2 (30 November 2026)

First public version: schools-only triage, DfE product safety standards supplier check, staff guidance, parent notice, approval record and register.
