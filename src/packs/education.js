/* Rule pack: state schools and trusts in England.
   Built from the guidance used in a 24-month AI adoption programme across a multi-academy trust. */
(function (G) {
  'use strict';
  const AIT = (G.AIT = G.AIT || {}); AIT.packs = AIT.packs || {};
  const U13 = '0000000000000';
  AIT.packs.edu = {
    id: 'edu', name: 'Schools and trusts in England', short: 'Schools', weeks: 39,
    scope: 'For state schools and trusts in England.',
    roles: { staff: 'Staff member', data: 'Data lead', dpo: 'DPO', it: 'IT lead', dsl: 'DSL', mgr: 'Line manager', lead: 'Head of department',
      prog: 'Trust AI lead', sponsor: 'SLT sponsor', chair: 'Meeting chair', comms: 'Communications lead', ai: 'School AI lead', comp: 'Exams officer' },
    who: [null, 'Staff member, within policy', 'School AI lead logs it', 'DPO and SLT sponsor sign off', 'Returned to proposer'],
    dims: {
      data: { n: 'Data', r: 'Identifiable or special category data, or recordings', b: 'UK GDPR Art 9; ICO DPIA screening; DfE data protection guidance' },
      decision: { n: 'Decision impact', r: 'Output feeds or makes a decision about a named person', b: 'UK GDPR automated decision-making rules (DUAA 2025); automation bias evidence' },
      people: { n: 'Learner contact', r: 'Pupils use it directly, younger pupils, wellbeing topics', b: 'DfE product safety standards 3, 4, 10 to 12; KCSIE 2026; ICO Children’s code' },
      tool: { n: 'Tool assurance', r: 'Consumer accounts, or suppliers without evidence against the DfE standards', b: 'DfE product safety standards; DfE guidance on training use of data' },
      oversight: { n: 'Oversight', r: 'Outputs used unchecked, or published externally', b: 'DfE policy paper; automation bias evidence' },
      stakes: { n: 'Assessment', r: 'Qualification coursework, marking or AI detection', b: 'JCQ AI Use in Assessments; Ofqual approach to AI' },
      autonomy: { n: 'Autonomy', r: 'The AI takes actions on its own, especially ones that are hard to reverse', b: 'UK AI Playbook principle 4; ISO/IEC 42005 lifecycle reassessment' } },
    q: {
      users: { l: 'Who uses the AI directly?', o: [
        ['staff', 'Staff only', 'Pupils never see the tool', 0],
        ['shared', 'Staff, outputs shared', 'The output reaches pupils, parents or governors', 1],
        ['adult', 'Pupils 16+', 'Sixth form pupils type into or talk to the tool themselves', 2],
        ['teen', 'Pupils 13 to 15', 'Roughly Years 9 to 11', 3],
        ['child', 'Pupils under 13', 'Primary and Years 7 to 8', 3]] },
      data: { l: 'What goes into it?', o: [
        ['none', 'No personal data', 'Generic content, curriculum or policy text', 0],
        ['anon', 'Anonymised data', 'Cohort figures with names removed and small groups suppressed', 1],
        ['personal', 'Personal data', 'Names, attainment, attendance, pupil or staff work', 3],
        ['special', 'Sensitive data', 'SEND, health, ethnicity, safeguarding or behaviour records', 4],
        ['unsure', 'Not sure', 'Scored as personal data until the DPO confirms', 3]] },
      tool: { l: 'Which kind of tool?', o: [
        ['enterprise', 'Trust platform', 'Education contract; prompts not used for training, for example Gemini in Google Workspace for Education', 0],
        ['specialist', 'Specialist edtech', 'A product bought or trialled for this purpose; complete the supplier check below', null],
        ['consumer', 'Consumer or free', 'Personal login on a public chatbot or website', 4],
        ['unsure', 'Not sure', 'Scored as an unassessed product until the IT lead confirms', 3]] },
      use: { l: 'How is the output used?', o: [
        ['draft', 'Drafts and resources', 'Staff edit before anything is used', 0],
        ['inform', 'Informs judgement', 'Summaries or analysis that a person weighs up', 1],
        ['individual', 'Feeds a decision about a person', 'Grades, support plans, sanctions, recruitment or performance', 3],
        ['automated', 'Makes the decision', 'No meaningful human involvement before it takes effect', 4]] },
      review: { l: 'Who checks outputs before use?', o: [
        ['every', 'Expert checks every output', 'Someone with the knowledge to spot errors', 0],
        ['sample', 'Spot checks', '', 2],
        ['none', 'No check', 'For example, pupils read responses directly', 3]] },
      acts: { l: 'Can it take actions on its own?', o: [
        ['none', 'No, it only produces content', 'Text, images or analysis that a person then uses', 0],
        ['approve', 'Suggests actions a person approves', 'For example, it drafts an email and a person presses send', 1],
        ['bounded', 'Acts within tight, reversible limits', 'For example, files documents or creates calendar holds', 2],
        ['open', 'Acts in ways that are hard to reverse', 'Sends messages, changes records or works across connected systems without approval each time', 3]] },
      stakes: { l: 'Does it touch assessed work?', o: [
        ['no', 'No', '', 0],
        ['formative', 'Formative only', 'Low-stakes feedback, quizzes and retrieval practice', 1],
        ['nea', 'Coursework or NEA', 'Pupils may use it on work that counts towards a qualification', 3],
        ['marking', 'Marking', 'It marks or grades reported or qualification work', 3],
        ['detect', 'AI detection', 'It judges whether pupil work is AI-written', 3]] },
      scale: { l: 'How widely?', o: [['one', 'One class or team', '', 0], ['site', 'One school', '', 0], ['multi', 'Several schools', 'Large-scale processing if personal data is involved', 0]] },
      tell: { l: 'Have the people whose data is used been told?', o: [['yes', 'Yes', 'Privacy notice updated and people informed', 0], ['no', 'Not yet', '', 0]], when: s => AIT.hasP(s) },
      flags: { multi: 1, l: 'Also applies', o: [
        ['wellbeing', 'Wellbeing conversations', 'Pupils may discuss feelings or personal problems with it'],
        ['record', 'Records or transcribes', 'Meetings, lessons or calls are recorded or transcribed'],
        ['external', 'Published externally', 'Website, letters home or social media'],
        ['likeness', 'Real people’s likeness', 'Images, video or voice resembling real pupils or staff']] } },
    /* DfE, Generative AI: product safety standards (updated 19 January 2026). Third item: applies only when pupils use it directly. */
    stdLabel: 'DfE product safety standards', stdShort: 'DfE standard',
    std: [
      ['Stated purpose', 'States purpose, users and limits without overclaiming', 0],
      ['Educational use cases', 'Evidences that it does what it claims for the use case', 0],
      ['Filtering', 'Blocks harmful content across formats and languages, adjusted by age', 1],
      ['Monitoring and reporting', 'Logs activity and alerts staff to safeguarding concerns', 1],
      ['Security', 'Resists jailbreaks, supports permission levels, meets cyber standards', 0],
      ['Privacy and data protection', 'Clear notices, impact assessment, no commercial use of data without lawful basis', 0],
      ['Intellectual property', 'Does not train on or reuse users’ work without permission', 0],
      ['Design and testing', 'Designed for child safety, tested with real users, retested per model release', 0],
      ['Governance', 'Risk assessment, complaints route and published safety policies', 0],
      ['Cognitive development', 'Hints before answers; limits and reports offloading', 1],
      ['Emotional and social development', 'No human-like persona, time limits, discourages dependence', 1],
      ['Mental health', 'Detects distress, tiered response, directs to trusted adults', 1],
      ['Manipulation', 'No flattery, pressure, dark patterns or engagement tricks', 0]],
    crit: { direct: [2, 3, 11], privacy: 5 },
    T: {
      stopConsumer: 'Personal data would go into a consumer tool. DfE guidance says data entered should not be used to train models, which consumer terms rarely guarantee.',
      stopChild: 'Pupils under 13 would use a tool without assured age terms, filtering and monitoring.',
      stopChildAgent: 'An AI acting on its own would interact directly with pupils under 13.',
      stopWellbeing: 'Pupils could discuss wellbeing with a tool not evidenced against the DfE standards on mental health, emotional development and manipulation.',
      direct: 'Pupils use the tool directly, so filtering, monitoring and age checks must cover it (KCSIE 2026).',
      wellbeingFloor: 'Wellbeing conversations with pupils need DSL oversight and supplier evidence on DfE standards 11 and 12.',
      low: 'No dimension scores above 1. Low-risk uses like this are where evidence of benefit is strongest: an EEF trial found teachers cut planning time by 31% with no loss of quality.',
      consumerNoData: 'Use a work account where possible; never sign in with pupil details.',
      ctlDirect: [['Confirm filtering and monitoring cover the tool and include it in the annual review.', 'dsl'], ['Check the supplier’s minimum age and conformance with the ICO Children’s code.', 'it']],
      ctlWellbeing: 'Require no human-like persona, distress detection and DSL alerts (DfE standards 11 and 12).',
      ctlTell: 'Update the privacy notice and tell staff or parents before use.',
      ctlScale: 'Pilot in one or two schools with an agreed success measure before scaling (EEF implementation guidance).',
      ctlTier2: 'Add to the school AI use register.',
      ctlTier3: 'Named SLT sponsor signs off; review after 6 months.' },
    rules(a) {
      const { s, floor, stops } = a;
      if (s.stakes === 'detect' && s.review !== 'every') stops.push('Detector output would be used without full human review. Detectors misclassified 61% of non-native English essays in one study, so they cannot carry a malpractice judgement.');
      if (s.stakes === 'nea' || s.stakes === 'marking') floor(3, 'Qualification work is involved, so JCQ rules and exams officer oversight apply.');
    },
    conds(a, C) {
      const { s } = a;
      if (s.stakes === 'nea') C('Apply JCQ rules: pupils acknowledge AI use and staff authenticate the work.', 'comp');
      if (s.stakes === 'marking') C('A teacher confirms every mark; moderate a sample against human marking first.', 'lead');
      if (s.stakes === 'detect') C('Treat detector output as a prompt for conversation, never as evidence; follow JCQ malpractice procedures.', 'comp', 1);
    },
    guide: { audience: 'pupil', tellExtra: 'the exams officer about any suspected malpractice', noticeTitle: 'Privacy notice paragraph for parents and carers', noticeWho: 'your child', directWho: 'Pupils use',
      safeguard: 'The tool is covered by our filtering and monitoring, and any safeguarding concern is passed to our Designated Safeguarding Lead.', dsl: 'the DSL immediately if a pupil discloses anything or sees harmful content',
      notMust: s => [s.stakes === 'detect' ? 'Use a detector score as evidence of malpractice.' : '', s.stakes === 'nea' || s.stakes === 'marking' ? 'Accept or submit qualification work without following JCQ rules.' : ''].filter(Boolean),
      personal: 'such as names or pieces of work', sensitive: 'such as special educational needs', enterprise: 'the trust’s approved AI platform', specialist: 'the approved specialist product' },
    value: {
      time: ['Under 15 minutes a week per person', '15 to 60 minutes a week per person', 'Over an hour a week per person'],
      reach: ['One team or department', 'One school or central function', 'Several schools or the whole trust'],
      benefit: ['Convenience only', 'Better quality or consistency', 'Better outcomes for pupils, or removes a known workload pain point'],
      ease: ['Needs procurement or integration', 'Needs set-up, a template or training', 'Works now with approved tools'] },
    presets: [
      { name: 'SEND support plans summarised into staff briefings', users: 'staff', data: 'special', tool: 'enterprise', use: 'inform', review: 'every', stakes: 'no', scale: 'site', tell: 'yes', flags: [], sup: U13, v: { time: 2, reach: 2, benefit: 3, ease: 3, people: 60, saved: 25, check: 10 } },
      { name: 'Weekly parent newsletter drafted with Gemini', users: 'staff', data: 'none', tool: 'enterprise', use: 'draft', review: 'every', stakes: 'no', scale: 'site', tell: 'yes', flags: ['external'], sup: U13, v: { time: 2, reach: 1, benefit: 1, ease: 3, people: 2, saved: 60, check: 15 } },
      { name: 'Year 10 revision chatbot', users: 'teen', data: 'none', tool: 'specialist', use: 'draft', review: 'none', stakes: 'formative', scale: 'site', tell: 'yes', flags: [], sup: '1111111111110', v: { time: 1, reach: 2, benefit: 2, ease: 2 } },
      { name: 'Free AI detector on GCSE coursework', users: 'staff', data: 'personal', tool: 'consumer', use: 'individual', review: 'sample', stakes: 'detect', scale: 'site', tell: 'no', flags: [], sup: U13, v: { time: 1, reach: 2, benefit: 1, ease: 3 } },
      { name: 'KS4 cohort analysis for governors', users: 'shared', data: 'anon', tool: 'enterprise', use: 'inform', review: 'every', stakes: 'no', scale: 'multi', tell: 'yes', flags: [], sup: U13, v: { time: 3, reach: 3, benefit: 2, ease: 3, people: 9, saved: 120, check: 30 } },
      { name: 'AI note taker for SLT meetings', users: 'staff', data: 'personal', tool: 'specialist', use: 'inform', review: 'every', stakes: 'no', scale: 'multi', tell: 'no', flags: ['record'], sup: '1111211110001', v: { time: 2, reach: 2, benefit: 1, ease: 2, people: 80, saved: 30, check: 10 } },
      { name: 'Agent that sends attendance follow-up emails to parents', users: 'shared', data: 'personal', tool: 'enterprise', use: 'inform', review: 'sample', stakes: 'no', acts: 'open', scale: 'site', tell: 'yes', flags: [], sup: U13, v: { time: 3, reach: 2, benefit: 2, ease: 2, people: 4, saved: 120, check: 20 } }],
    sources: [
      ['DfE, Generative AI in education, policy paper, updated 12 August 2025', 'https://www.gov.uk/government/publications/generative-artificial-intelligence-in-education'],
      ['DfE, Generative AI: product safety standards (13 standards), updated 19 January 2026', 'https://www.gov.uk/government/publications/generative-ai-product-safety-standards'],
      ['DfE, Generative AI and data protection in schools, updated 25 November 2026', 'https://www.gov.uk/guidance/data-protection-in-schools/artificial-intelligence-ai-and-data-protection-in-schools'],
      ['DfE, Using AI in education settings: support materials, updated 19 May 2026', 'https://www.gov.uk/government/publications/safe-use-of-generative-ai-in-education-module-3'],
      ['DfE, Filtering and monitoring standards (2026 generative AI update); KCSIE 2026, in force 1 September 2026', 'https://www.gov.uk/guidance/meeting-digital-and-technology-standards-in-schools-and-colleges/filtering-and-monitoring-core-standard'],
      ['ICO, Age appropriate design: a code of practice for online services (Children’s code)', 'https://ico.org.uk/for-organisations/uk-gdpr-guidance-and-resources/childrens-information/childrens-code-guidance-and-resources/'],
      ['JCQ, AI Use in Assessments: Protecting the Integrity of Qualifications, April 2025', 'https://www.jcq.org.uk/exams-office/malpractice/artificial-intelligence'],
      ['Ofqual, Approach to regulating the use of AI in the qualifications sector, updated 16 July 2026', 'https://www.gov.uk/government/publications/ofquals-approach-to-regulating-the-use-of-artificial-intelligence-in-the-qualifications-sector'],
      ['EEF and NFER, ChatGPT in lesson preparation trial, 68 schools: 31% less planning time, quality unaffected, 2024', 'https://educationendowmentfoundation.org.uk/projects-and-evaluation/projects/choices-in-edtech-using-generative-ai-chatgpt-for-ks3-science-lesson-preparation-2024-teacher-choices-trial'],
      ['Liang et al. (2023), GPT detectors are biased against non-native English writers, Patterns: 61% of TOEFL essays misclassified', 'https://hai.stanford.edu/news/ai-detectors-biased-against-non-native-english-writers'],
      ['EEF (2024), A school’s guide to implementation', 'https://educationendowmentfoundation.org.uk/support-for-schools/school-improvement-planning/implementation']]
  };
})(typeof globalThis !== 'undefined' ? globalThis : window);
