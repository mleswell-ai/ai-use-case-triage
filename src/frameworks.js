/* Framework crosswalk and sources shared by every pack. An indicative mapping, not a certification claim. */
(function (G) {
  'use strict';
  const AIT = (G.AIT = G.AIT || {});
  AIT.CROSSWALK = {
    cols: ['Part of the tool', 'ISO/IEC 42001', 'ISO/IEC 42005', 'NIST AI RMF', 'UK AI Playbook'],
    rows: [
      ['Triage questions and risk tier', '6.1.2 risk assessment; 6.1.4 impact assessment; A.5', 'Scoping and impact assessment of each system', 'Map', '2, 10'],
      ['Data dimension and DPIA triggers', 'A.7 data for AI systems', 'Data considerations', 'Map', '2, 3'],
      ['Decision impact and oversight', 'A.9 use of AI systems', 'Effects on individuals; human oversight', 'Map, Manage', '4'],
      ['People affected and learner contact', 'A.5 assessing impacts; A.8 information for interested parties', 'Impacts on individuals and groups', 'Map', '2, 7'],
      ['Supplier check', 'A.10 third-party and customer relationships', '', 'Govern', '3, 8'],
      ['Autonomy (agents)', 'A.6 life cycle; A.9', 'Reassessment across the life cycle', 'Manage', '4, 5'],
      ['Conditions with named owners and sign-off route', '5.3 roles and authorities; A.3 internal organisation', '', 'Govern', '10'],
      ['Value rubric and pilot gate', '6.2 AI objectives; 9.1 monitoring and evaluation', '', 'Measure', '5, 6'],
      ['Register, stage gates and review dates', '6.1.3 risk treatment; 9.1; A.6', 'Documentation and review', 'Manage, Measure', '5'],
      ['Staff guidance and notices', '7.3 awareness; 7.4 communication; A.8', '', 'Govern', '7, 9'],
      ['Transparency record (ATRS-style)', 'A.8', 'Documentation', 'Govern', '7']],
    note: 'Indicative mapping to help an organisation see where this process sits in a wider AI management system. It is not a claim of conformance or certification.' };
  AIT.PLAYBOOK = ['You know what AI is and what its limitations are', 'You use AI lawfully, ethically and responsibly', 'You know how to use AI securely',
    'You have meaningful human control at the right stages', 'You understand how to manage the full AI life cycle', 'You use the right tool for the job',
    'You are open and collaborative', 'You work with commercial colleagues from the start', 'You have the skills and expertise needed to implement and use AI solutions',
    'You use these principles alongside your organisation’s policies and have the right assurance in place'];
  AIT.SHARED_SOURCES = [
    ['ICO, Guidance on AI and data protection; DPIA screening checklist', 'https://ico.org.uk/for-organisations/uk-gdpr-guidance-and-resources/artificial-intelligence/guidance-on-ai-and-data-protection/'],
    ['ICO, Automated decision-making including profiling, draft update under the Data (Use and Access) Act 2025, consulted 31 March to 29 May 2026', 'https://ico.org.uk/for-organisations/adm/'],
    ['DSIT and GDS, Artificial Intelligence Playbook for the UK Government, published 10 February 2025, updated 9 September 2026', 'https://www.gov.uk/government/publications/ai-playbook-for-the-uk-government/artificial-intelligence-playbook-for-the-uk-government-html'],
    ['GDS, Algorithmic Transparency Recording Standard (ATRS) hub', 'https://www.gov.uk/government/collections/algorithmic-transparency-recording-standard-hub'],
    ['ISO/IEC 42001:2023, Artificial intelligence: management system', 'https://www.iso.org/standard/42001'],
    ['ISO/IEC 42005:2025, Artificial intelligence: AI system impact assessment', 'https://www.iso.org/standard/42005'],
    ['NIST, AI Risk Management Framework 1.0 (2023) and Generative AI Profile, NIST AI 600-1 (2024)', 'https://www.nist.gov/itl/ai-risk-management-framework'],
    ['Goddard, Roudsari and Wyatt (2012), Automation bias: a systematic review, JAMIA 19(1)', 'https://academic.oup.com/jamia/article/19/1/121/732254'],
    ['Cox (2008), What’s wrong with risk matrices? Risk Analysis 28(2)', 'https://doi.org/10.1111/j.1539-6924.2008.01030.x'],
    ['EU Digital Omnibus on AI, in force July 2026: Annex III high-risk obligations apply from 2 December 2027', 'https://www.orrick.com/en/Insights/2026/07/EU-AI-Act-Update-Digital-Omnibus-Finalizes-8-Compliance-Changes']];
})(typeof globalThis !== 'undefined' ? globalThis : window);
