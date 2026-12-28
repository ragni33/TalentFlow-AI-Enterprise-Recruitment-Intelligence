/**
 * Skills ontology (synthetic, hand-written).
 * Each entry: id, label, German label, aliases (EN + DE), group and related skills with a
 * 0..1 similarity. It stands in for an embedding model; see docs/SIMULATED-CAPABILITIES.md.
 */
const s = (id, label, group, aliases = [], related = {}, de = null) => ({ id, label, group, aliases, related, de: de || label });

export const SKILLS = [
  // AI and data
  s('python', 'Python', 'Engineering', ['python 3'], { r: 0.55, java: 0.45, go: 0.45 }),
  s('ml', 'Machine learning', 'AI and data', ['maschinelles lernen', 'ml models', 'ml-modelle'], { statistics: 0.65, 'deep-learning': 0.8, forecasting: 0.6 }, 'Maschinelles Lernen'),
  s('deep-learning', 'Deep learning', 'AI and data', ['neural networks', 'pytorch', 'tensorflow', 'neuronale netze'], { ml: 0.8, nlp: 0.65 }),
  s('nlp', 'Natural language processing', 'AI and data', ['nlp', 'text classification', 'sprachverarbeitung', 'text mining'], { llm: 0.75, 'deep-learning': 0.65 }, 'Sprachverarbeitung'),
  s('llm', 'LLM applications', 'AI and data', ['llm', 'large language models', 'prompt engineering', 'große sprachmodelle', 'llm-anwendungen'], { nlp: 0.75, rag: 0.8 }, 'LLM-Anwendungen'),
  s('rag', 'Retrieval-augmented generation', 'AI and data', ['rag', 'semantic search', 'semantische suche', 'vector database', 'vector databases', 'embeddings'], { llm: 0.8, 'search-eng': 0.7 }),
  s('search-eng', 'Search engineering', 'AI and data', ['elasticsearch', 'opensearch', 'full-text search', 'volltextsuche'], { rag: 0.7 }),
  s('mlops', 'MLOps', 'AI and data', ['model deployment', 'model monitoring', 'mlflow', 'modellbetrieb'], { cicd: 0.6, kubernetes: 0.55, 'data-pipelines': 0.6 }),
  s('sql', 'SQL', 'AI and data', ['postgresql', 'postgres', 'snowflake', 'bigquery'], { 'data-modelling': 0.6 }),
  s('statistics', 'Statistics', 'AI and data', ['statistical modelling', 'statistik', 'hypothesis testing', 'regression analysis'], { ml: 0.65, experimentation: 0.75, r: 0.55 }, 'Statistik'),
  s('experimentation', 'Experiment design', 'AI and data', ['a/b testing', 'a/b tests', 'a/b-tests', 'causal inference'], { statistics: 0.75 }, 'Experimentdesign'),
  s('r', 'R', 'AI and data', ['tidyverse'], { python: 0.55, statistics: 0.55 }),
  s('data-modelling', 'Data modelling', 'AI and data', ['dbt', 'datenmodellierung', 'data warehouse'], { sql: 0.6, 'data-pipelines': 0.7 }, 'Datenmodellierung'),
  s('data-pipelines', 'Data pipelines', 'AI and data', ['airflow', 'etl', 'datenpipelines', 'spark'], { 'data-modelling': 0.7, mlops: 0.6 }, 'Datenpipelines'),
  s('bi', 'Business intelligence', 'AI and data', ['power bi', 'tableau', 'looker', 'dashboards'], { sql: 0.55, 'fin-reporting': 0.5 }),
  s('forecasting', 'Demand forecasting', 'Operations and supply chain', ['time series', 'bedarfsprognose', 'absatzprognose', 'demand planning', 'bedarfsplanung'], { statistics: 0.6, inventory: 0.6, ml: 0.5 }, 'Bedarfsprognose'),
  // Engineering
  s('typescript', 'TypeScript', 'Engineering', ['javascript'], { react: 0.6, java: 0.5 }),
  s('react', 'React', 'Engineering', ['next.js', 'vue'], { typescript: 0.6 }),
  s('java', 'Java', 'Engineering', ['spring boot', 'kotlin'], { go: 0.6, typescript: 0.5 }),
  s('go', 'Go', 'Engineering', ['golang'], { java: 0.6 }),
  s('api', 'API design', 'Engineering', ['rest apis', 'rest api', 'fastapi', 'graphql', 'schnittstellenentwicklung'], { microservices: 0.7 }, 'API-Design'),
  s('microservices', 'Distributed systems', 'Engineering', ['microservices', 'event-driven architecture', 'kafka', 'verteilte systeme'], { api: 0.7, kubernetes: 0.6 }, 'Verteilte Systeme'),
  s('kubernetes', 'Kubernetes', 'Engineering', ['docker', 'helm', 'container orchestration'], { cloud: 0.7, cicd: 0.6 }),
  s('cloud', 'Cloud platforms', 'Engineering', ['aws', 'azure', 'gcp', 'terraform', 'cloud-plattformen'], { kubernetes: 0.7, 'cloud-sec': 0.6 }, 'Cloud-Plattformen'),
  s('cicd', 'CI/CD', 'Engineering', ['github actions', 'gitlab ci', 'continuous delivery'], { kubernetes: 0.6, mlops: 0.6 }),
  s('testing', 'Automated testing', 'Engineering', ['unit testing', 'test automation', 'testautomatisierung'], { cicd: 0.5 }, 'Testautomatisierung'),
  // Security
  s('siem', 'Security monitoring', 'Security', ['siem', 'splunk', 'sentinel', 'soc operations'], { incident: 0.75 }, 'Sicherheitsüberwachung'),
  s('incident', 'Incident response', 'Security', ['digital forensics', 'vorfallsreaktion', 'incident handling'], { siem: 0.75, 'risk-mgmt': 0.5 }),
  s('cloud-sec', 'Cloud security', 'Security', ['iam', 'zero trust', 'cloud-sicherheit'], { cloud: 0.6, iso27001: 0.5 }, 'Cloud-Sicherheit'),
  s('iso27001', 'ISO 27001', 'Security', ['isms', 'information security management', 'bsi grundschutz', 'nis2'], { 'risk-mgmt': 0.65, audit: 0.55 }),
  s('pentest', 'Penetration testing', 'Security', ['threat modelling', 'penetrationstests', 'vulnerability management'], { incident: 0.55 }, 'Penetrationstests'),
  // Finance
  s('ifrs', 'IFRS reporting', 'Finance', ['ifrs', 'hgb', 'us gaap', 'konzernabschluss', 'group accounting'], { 'fin-reporting': 0.8 }, 'IFRS-Berichterstattung'),
  s('fin-reporting', 'Financial reporting', 'Finance', ['month-end close', 'monatsabschluss', 'management reporting', 'finanzberichterstattung'], { ifrs: 0.7, controlling: 0.75, bi: 0.5 }, 'Finanzberichterstattung'),
  s('fin-model', 'Financial modelling', 'Finance', ['dcf', 'finanzmodellierung', 'scenario modelling', 'szenariorechnung'], { controlling: 0.7, forecasting: 0.5 }, 'Finanzmodellierung'),
  s('controlling', 'Budgeting and controlling', 'Finance', ['controlling', 'budgeting', 'budgetplanung', 'fp&a', 'kostenrechnung'], { 'fin-reporting': 0.75, 'fin-model': 0.7 }, 'Budgetierung und Controlling'),
  s('audit', 'Internal controls', 'Finance', ['internal audit', 'internes kontrollsystem', 'sox'], { iso27001: 0.5, 'risk-mgmt': 0.65 }, 'Internes Kontrollsystem'),
  s('sap', 'SAP', 'Business systems', ['sap s/4hana', 's/4hana', 'sap fi/co', 'sap mm', 'sap ibp'], { erp: 0.85 }),
  s('erp', 'ERP systems', 'Business systems', ['erp', 'oracle netsuite', 'erp-systeme', 'dynamics 365'], { sap: 0.75 }, 'ERP-Systeme'),
  // Operations and supply chain
  s('lean', 'Lean process improvement', 'Operations and supply chain', ['lean', 'six sigma', 'kaizen', 'prozessoptimierung', 'continuous improvement'], { 'process-map': 0.8 }, 'Prozessoptimierung'),
  s('process-map', 'Process mapping', 'Operations and supply chain', ['bpmn', 'prozessmodellierung', 'process mining'], { lean: 0.8 }, 'Prozessmodellierung'),
  s('procurement', 'Procurement', 'Operations and supply chain', ['strategic sourcing', 'einkauf', 'supplier negotiation', 'lieferantenmanagement', 'supplier management'], { negotiation: 0.65, logistics: 0.5 }, 'Einkauf'),
  s('inventory', 'Inventory planning', 'Operations and supply chain', ['bestandsplanung', 'stock optimisation', 'bestandsoptimierung', 's&op'], { forecasting: 0.7, logistics: 0.6 }, 'Bestandsplanung'),
  s('logistics', 'Logistics', 'Operations and supply chain', ['transport management', 'warehouse operations', 'transportmanagement', 'lagerlogistik'], { inventory: 0.6 }, 'Logistik'),
  s('risk-mgmt', 'Risk management', 'Operations and supply chain', ['risikomanagement', 'risk assessment', 'business continuity'], { audit: 0.65, iso27001: 0.6 }, 'Risikomanagement'),
  // Product and commercial
  s('roadmap', 'Product roadmapping', 'Product and commercial', ['roadmap', 'product strategy', 'produktstrategie'], { discovery: 0.7, 'project-mgmt': 0.55 }, 'Produkt-Roadmap'),
  s('discovery', 'Product discovery', 'Product and commercial', ['user research', 'customer interviews', 'nutzerforschung'], { roadmap: 0.7, experimentation: 0.5 }),
  s('agile', 'Agile delivery', 'Product and commercial', ['scrum', 'kanban', 'agile methoden'], { 'project-mgmt': 0.7 }, 'Agile Methoden'),
  s('project-mgmt', 'Project management', 'Product and commercial', ['prince2', 'pmp', 'projektmanagement', 'programme management'], { agile: 0.7, stakeholder: 0.55 }, 'Projektmanagement'),
  s('stakeholder', 'Stakeholder management', 'Product and commercial', ['stakeholder-management', 'cross-functional leadership'], { 'project-mgmt': 0.55, 'key-account': 0.5 }),
  s('enterprise-sales', 'Enterprise sales', 'Product and commercial', ['b2b sales', 'solution selling', 'b2b-vertrieb', 'vertrieb'], { 'key-account': 0.8, negotiation: 0.65 }, 'B2B-Vertrieb'),
  s('key-account', 'Key account management', 'Product and commercial', ['account management', 'key-account-management', 'customer success'], { 'enterprise-sales': 0.8, stakeholder: 0.55 }),
  s('crm', 'CRM systems', 'Business systems', ['salesforce', 'hubspot', 'crm'], { bi: 0.4 }, 'CRM-Systeme'),
  s('negotiation', 'Negotiation', 'Product and commercial', ['contract negotiation', 'verhandlungsführung', 'vertragsverhandlung'], { 'enterprise-sales': 0.6, procurement: 0.65 }, 'Verhandlungsführung'),
  s('energy', 'Energy sector knowledge', 'Product and commercial', ['heat pumps', 'wärmepumpen', 'building automation', 'energiewirtschaft'], {}, 'Energiewirtschaft'),
  // Languages
  s('german', 'German (working proficiency)', 'Languages', ['deutsch c1', 'deutsch c2', 'german c1', 'german c2', 'deutsch (muttersprache)', 'german (native)'], {}, 'Deutsch (verhandlungssicher)'),
  s('english', 'English (working proficiency)', 'Languages', ['english c1', 'english c2', 'englisch c1', 'englisch c2', 'english (native)'], {}, 'Englisch (verhandlungssicher)'),
  s('dutch', 'Dutch (working proficiency)', 'Languages', ['dutch c1', 'dutch (native)', 'niederländisch c1'], { german: 0.35 }, 'Niederländisch'),
];

export const SKILL_BY_ID = Object.fromEntries(SKILLS.map((x) => [x.id, x]));
export const skillLabel = (id) => SKILL_BY_ID[id]?.label ?? id;
