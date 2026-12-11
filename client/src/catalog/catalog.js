/**
 * ArchFlow element catalogue.
 * Every element has: type id, label, short code (shown on the icon), icon (lucide name),
 * node kind (how it is drawn) and a property schema shown in the right-hand properties pane.
 *
 * Icons are original ArchFlow artwork (coloured tile + symbol + code). They are NOT vendor logos.
 *
 * Field spec: { k: key, l: label, t: 'text'|'textarea'|'number'|'select'|'bool', o?: options, d?: default }
 */

const f = (k, l, t = 'text', o, d) => ({ k, l, t, ...(o ? { o } : {}), ...(d !== undefined ? { d } : {}) });

// ---------- shared field groups ----------
const ENV = f('environment', 'Environment', 'select', ['DEV', 'QA', 'PRE-PROD', 'PROD', 'Sandbox']);
const STATUS = f('status', 'Lifecycle status', 'select', ['Existing', 'Planned', 'In build', 'Live', 'To be retired']);
const OWNER = f('owner', 'Owner / team');
const LOADTYPE = f('loadType', 'Load type', 'select', ['Full', 'Delta', 'Full + Delta init', 'Real-time']);
const VOLUME = f('volume', 'Data volume (rows / GB)');
const TECH = f('technicalName', 'Technical name');
const REGION = f('region', 'Region / location');
const SLA = f('sla', 'SLA / availability');
const COST = f('costCenter', 'Cost center / budget');

export const COMMON_FIELDS = [TECH, OWNER, ENV, STATUS];

// ---------- categories ----------
export const CATEGORIES = [
  {
    id: 's4', name: 'SAP S/4HANA', color: '#0057b8',
    fields: [f('sid', 'System ID (SID)'), f('client', 'Client'), f('release', 'Release', 'select', ['1909', '2020', '2021', '2022', '2023', '2025', 'Cloud Public Edition']), f('deployment', 'Deployment', 'select', ['On-premise', 'RISE with SAP (Private Cloud)', 'Public Cloud', 'Hyperscaler IaaS'])],
    items: [
      ['s4_system', 'S/4HANA System', 'S/4', 'Server', 'Complete S/4HANA system (ERP backbone).', [f('modules', 'Modules in scope (FI, CO, MM, SD…)'), f('host', 'Host / URL')]],
      ['s4_module', 'Business Module', 'MOD', 'Boxes', 'Functional area such as FI, CO, MM, SD, PP, EWM.', [f('module', 'Module', 'select', ['FI', 'CO', 'MM', 'SD', 'PP', 'PM', 'QM', 'EWM', 'HCM', 'PS', 'TRM', 'Other'])]],
      ['s4_acdoca', 'Universal Journal', 'ACD', 'BookOpen', 'ACDOCA – single source of truth for finance.', [f('ledger', 'Ledger(s)'), f('companyCodes', 'Company codes')]],
      ['s4_table', 'ABAP Table', 'TAB', 'Table', 'Transparent database table in S/4HANA.', [f('tableName', 'Table name'), f('keyFields', 'Key fields', 'textarea')]],
      ['s4_cds', 'CDS View', 'CDS', 'FileCode2', 'Core Data Services view (VDM, extraction-enabled).', [f('cdsName', 'CDS view name'), f('vdmLayer', 'VDM layer', 'select', ['Basic', 'Composite', 'Consumption', 'Extraction']), f('extractionEnabled', '@Analytics.dataExtraction enabled', 'bool'), f('deltaMethod', 'Delta method', 'select', ['None', 'Generic timestamp', 'CDC (change data capture)'])]],
      ['s4_odp', 'ODP Extractor / Queue', 'ODP', 'ArrowLeftRight', 'Operational Data Provisioning source with delta queue.', [f('odpContext', 'ODP context', 'select', ['ABAP CDS', 'SAPI (DataSources)', 'SLT', 'BW', 'HANA']), f('odpName', 'ODP name'), LOADTYPE]],
      ['s4_slt', 'SLT Replication', 'SLT', 'Repeat', 'SAP Landscape Transformation trigger-based replication.', [f('massTransferId', 'Mass transfer ID'), f('tables', 'Replicated tables', 'textarea')]],
      ['s4_api', 'API / IDoc / BAPI', 'API', 'Plug', 'OData, SOAP, IDoc, RFC or BAPI interface.', [f('apiType', 'Interface type', 'select', ['OData V2', 'OData V4', 'SOAP', 'IDoc', 'RFC/BAPI', 'Event']), f('endpoint', 'Service / message type')]],
      ['s4_embedded', 'Embedded Analytics', 'EA', 'ChartPie', 'Analytical queries & apps inside S/4HANA.', [f('queryName', 'Query name')]],
      ['s4_fiori', 'Fiori App', 'FIO', 'LayoutGrid', 'SAP Fiori launchpad application.', [f('appId', 'App ID'), f('roles', 'Business roles')]],
    ],
  },
  {
    id: 'bw', name: 'SAP BW (7.x)', color: '#4f46e5',
    fields: [f('sid', 'System ID (SID)'), f('infoArea', 'InfoArea'), f('bwVersion', 'BW version', 'select', ['7.3', '7.4', '7.5', '7.5 on HANA'])],
    items: [
      ['bw_system', 'BW System', 'BW', 'Server', 'SAP Business Warehouse 7.x system.', [f('database', 'Database', 'select', ['HANA', 'Oracle', 'MSSQL', 'DB2', 'Other'])]],
      ['bw_datasource', 'DataSource', 'DS', 'FileInput', 'Extraction structure from a source system.', [f('sourceSystem', 'Source system'), LOADTYPE, f('extractor', 'Extractor (e.g. 0FI_GL_14)')]],
      ['bw_psa', 'PSA', 'PSA', 'Layers', 'Persistent Staging Area (inbound copy).', [f('retentionDays', 'Retention (days)', 'number')]],
      ['bw_dso', 'DSO', 'DSO', 'Database', 'DataStore Object (standard / write-optimised / direct update).', [f('dsoType', 'DSO type', 'select', ['Standard', 'Write-optimized', 'Direct update']), f('keyFields', 'Key fields', 'textarea'), VOLUME]],
      ['bw_infocube', 'InfoCube', 'CUBE', 'Box', 'Multidimensional InfoCube (standard / real-time).', [f('cubeType', 'Cube type', 'select', ['Standard', 'Real-time', 'HANA-optimized']), f('dimensions', 'Dimensions', 'textarea'), f('keyFigures', 'Key figures', 'textarea')]],
      ['bw_multiprovider', 'MultiProvider', 'MP', 'Combine', 'Union of InfoProviders for reporting.', [f('partProviders', 'Part providers', 'textarea')]],
      ['bw_infoobject', 'InfoObject', 'IO', 'Tag', 'Characteristic or key figure with master data.', [f('ioType', 'Type', 'select', ['Characteristic', 'Key figure', 'Time characteristic', 'Unit']), f('masterData', 'Has master data / texts / hierarchies', 'bool')]],
      ['bw_transformation', 'Transformation', 'TRF', 'Shuffle', 'Mapping & rules between source and target.', [f('routines', 'Routines (start / end / expert)', 'textarea'), f('ruleSummary', 'Key rules', 'textarea')]],
      ['bw_dtp', 'DTP', 'DTP', 'ArrowRightToLine', 'Data Transfer Process.', [LOADTYPE, f('filter', 'Filter'), f('packageSize', 'Package size', 'number')]],
      ['bw_processchain', 'Process Chain', 'PC', 'Workflow', 'Scheduling & orchestration of loads.', [f('schedule', 'Schedule'), f('steps', 'Steps', 'textarea')]],
      ['bw_bex', 'BEx Query', 'BEx', 'Search', 'BEx query for reporting.', [f('queryName', 'Query technical name'), f('variables', 'Variables', 'textarea')]],
      ['bw_openhub', 'Open Hub Destination', 'OHD', 'ExternalLink', 'Outbound to file / DB table / third party.', [f('destType', 'Destination type', 'select', ['File', 'Database table', 'Third-party tool'])]],
    ],
  },
  {
    id: 'bw4', name: 'SAP BW/4HANA', color: '#2563eb',
    fields: [f('sid', 'System ID (SID)'), f('infoArea', 'InfoArea'), f('release', 'Release', 'select', ['1.0', '2.0', '2021', '2023'])],
    items: [
      ['bw4_system', 'BW/4HANA System', 'BW/4', 'Server', 'SAP BW/4HANA data warehouse.', [f('privateCloud', 'Private Cloud Edition', 'bool')]],
      ['bw4_datasource', 'DataSource (ODP)', 'DS', 'FileInput', 'ODP-based DataSource.', [f('sourceSystem', 'Source system'), f('odpContext', 'ODP context', 'select', ['ODP_CDS', 'ODP_SAP', 'ODP_SLT', 'ODP_BW', 'ODP_HANA', 'File', 'Big Data'])]],
      ['bw4_adso', 'Advanced DSO', 'aDSO', 'Database', 'aDSO – central persistence object.', [f('adsoType', 'aDSO type', 'select', ['Standard (activate data)', 'Staging (inbound only)', 'Data mart', 'Direct update', 'Planning']), f('keyFields', 'Key fields', 'textarea'), f('changeLog', 'Write change log', 'bool'), f('partitioning', 'Partitioning'), VOLUME, f('layer', 'LSA++ layer', 'select', ['Open ODS / Acquisition', 'Harmonisation / Propagation', 'Business transformation', 'Architected data mart', 'Virtualisation'])]],
      ['bw4_compositeprovider', 'CompositeProvider', 'HCPR', 'Combine', 'Union / join for virtual reporting layer.', [f('operation', 'Operation', 'select', ['Union', 'Join', 'Union + Join']), f('partProviders', 'Part providers', 'textarea')]],
      ['bw4_openods', 'Open ODS View', 'ODS', 'Eye', 'Virtual access to external / field-based data.', [f('sourceType', 'Source type', 'select', ['DataSource', 'Database table / view', 'HANA calc view', 'Virtual table'])]],
      ['bw4_infoobject', 'InfoObject', 'IO', 'Tag', 'Characteristic / key figure.', [f('ioType', 'Type', 'select', ['Characteristic', 'Key figure', 'Time', 'Unit']), f('masterData', 'Has master data', 'bool')]],
      ['bw4_transformation', 'Transformation', 'TRF', 'Shuffle', 'Mapping & rules (ABAP or AMDP).', [f('routineType', 'Routine type', 'select', ['None', 'ABAP', 'AMDP (HANA push-down)']), f('ruleSummary', 'Key rules', 'textarea')]],
      ['bw4_dtp', 'DTP', 'DTP', 'ArrowRightToLine', 'Data Transfer Process.', [LOADTYPE, f('filter', 'Filter')]],
      ['bw4_processchain', 'Process Chain', 'PC', 'Workflow', 'Orchestrates loads & housekeeping.', [f('schedule', 'Schedule'), f('steps', 'Steps', 'textarea')]],
      ['bw4_query', 'BW Query', 'QRY', 'Search', 'Analytic query (BW Modeling Tools).', [f('queryName', 'Query name'), f('variables', 'Variables', 'textarea'), f('consumers', 'Consumers (SAC, AfO…)')]],
      ['bw4_calcview', 'HANA Calculation View', 'CV', 'Calculator', 'Native HANA calculation view (mixed scenario).', [f('viewType', 'Type', 'select', ['Dimension', 'Cube', 'Cube with star join'])]],
      ['bw4_amdp', 'AMDP Script', 'AMDP', 'Code', 'ABAP Managed Database Procedure (SQLScript).', [f('className', 'Class / method')]],
    ],
  },
  {
    id: 'papm', name: 'SAP PaPM', color: '#7c3aed',
    fields: [f('environmentId', 'PaPM Environment ID'), f('version', 'Version / scenario'), f('deployment', 'Deployment', 'select', ['On-premise (NW)', 'Cloud (PaPM Cloud)', 'Universal Model'])],
    items: [
      ['papm_environment', 'Environment', 'ENV', 'FolderTree', 'PaPM environment containing functions.', [f('description2', 'Purpose')]],
      ['papm_model_table', 'Model Table', 'MT', 'Table', 'Persistent model table.', [f('fields', 'Fields', 'textarea'), VOLUME]],
      ['papm_model_bw', 'Model BW', 'MBW', 'Database', 'Reads / writes BW InfoProvider.', [f('infoProvider', 'InfoProvider')]],
      ['papm_connection', 'Connection / Remote', 'CON', 'Link2', 'Connection to HANA / remote source.', [f('source', 'Source')]],
      ['papm_join', 'Join', 'JOIN', 'Merge', 'Join of two or more inputs.', [f('joinType', 'Join type', 'select', ['Inner', 'Left outer', 'Right outer', 'Full outer']), f('joinCondition', 'Join condition', 'textarea')]],
      ['papm_calc', 'Calculation Unit', 'CALC', 'Calculator', 'Calculation function / formulas.', [f('formula', 'Formula / logic', 'textarea')]],
      ['papm_allocation', 'Allocation', 'ALLO', 'Split', 'Cost / revenue allocation (driver based).', [f('driver', 'Driver'), f('sender', 'Sender rule'), f('receiver', 'Receiver rule'), f('cycles', 'Iterations / cycles', 'number')]],
      ['papm_rule', 'Derivation / Rule', 'RULE', 'SlidersHorizontal', 'Rule-based derivation or condition.', [f('ruleLogic', 'Rule logic', 'textarea')]],
      ['papm_view', 'View / Query', 'VIEW', 'Eye', 'Read-only view for reporting.', []],
      ['papm_writer', 'Writer', 'WRT', 'PenLine', 'Persists results to a target.', [f('target', 'Target')]],
      ['papm_process', 'Process Template', 'PRC', 'ListChecks', 'Process management / activity sequence.', [f('activities', 'Activities', 'textarea')]],
    ],
  },
  {
    id: 'bpc', name: 'SAP BPC', color: '#c026d3',
    fields: [f('bpcVersion', 'BPC version', 'select', ['10.1 Standard', '10.1 Embedded', '11.x (BW/4HANA)']), f('environmentId', 'Environment')],
    items: [
      ['bpc_environment', 'Environment', 'ENV', 'Building2', 'BPC environment (AppSet).', []],
      ['bpc_model', 'Model', 'MDL', 'Box', 'Planning / consolidation model.', [f('modelType', 'Model type', 'select', ['Financial', 'Consolidation', 'Rate', 'Ownership', 'Generic', 'Embedded (aDSO)']), f('dimensions', 'Dimensions', 'textarea')]],
      ['bpc_dimension', 'Dimension', 'DIM', 'Tag', 'Dimension with members & hierarchy.', [f('dimType', 'Dimension type', 'select', ['Account', 'Entity', 'Time', 'Category', 'Flow', 'Audit', 'Intercompany', 'Currency', 'User-defined'])]],
      ['bpc_inputform', 'Input Form / EPM Report', 'EPM', 'FileSpreadsheet', 'EPM add-in or AfO workbook.', [f('frontend', 'Front-end', 'select', ['EPM Add-in', 'Analysis for Office', 'Web client'])]],
      ['bpc_logic', 'Script Logic / BAdI', 'LGC', 'Code', 'Default logic, script logic or BAdI.', [f('logicFile', 'Logic file / BAdI'), f('trigger', 'Triggered by')]],
      ['bpc_dm_package', 'Data Manager Package', 'DM', 'Package', 'Load / copy / clear package.', [f('packageType', 'Package', 'select', ['Load from BW', 'Load from file', 'Copy', 'Clear', 'Run logic', 'Currency translation'])]],
      ['bpc_bpf', 'Business Process Flow', 'BPF', 'Workflow', 'Guided process with activities.', [f('activities', 'Activities', 'textarea')]],
      ['bpc_consolidation', 'Consolidation Run', 'CONS', 'Merge', 'Currency translation, eliminations, ownership.', [f('ruleSet', 'Rule set')]],
      ['bpc_workstatus', 'Work Status', 'WS', 'Lock', 'Data locking by entity / period.', []],
    ],
  },
  {
    id: 'sac', name: 'SAP Analytics Cloud', color: '#0891b2',
    fields: [f('tenant', 'Tenant URL / ID'), f('folder', 'Folder / location')],
    items: [
      ['sac_tenant', 'SAC Tenant', 'SAC', 'Cloud', 'SAP Analytics Cloud tenant.', [REGION, f('licenses', 'Licence types')]],
      ['sac_story', 'Story', 'STY', 'ChartColumn', 'Dashboard / report story.', [f('pages', 'Pages'), f('audience', 'Audience')]],
      ['sac_analyticapp', 'Analytic Application', 'APP', 'AppWindow', 'Scripted analytic / planning app.', [f('scripts', 'Key scripts', 'textarea')]],
      ['sac_model_analytic', 'Analytic Model', 'ANL', 'ChartPie', 'Analytic (reporting) model.', [f('measures', 'Measures', 'textarea'), f('dimensions', 'Dimensions', 'textarea')]],
      ['sac_model_planning', 'Planning Model', 'PLN', 'Calculator', 'Planning model with versions.', [f('versions', 'Versions'), f('currencyConversion', 'Currency conversion', 'bool'), f('dataAccessControl', 'Data access control', 'bool')]],
      ['sac_live', 'Live Connection', 'LIVE', 'Link', 'Live data connection (no replication).', [f('target', 'Target', 'select', ['BW/4HANA', 'BW', 'S/4HANA', 'HANA', 'Datasphere', 'BPC Embedded']), f('auth', 'Authentication', 'select', ['SAML SSO', 'Basic', 'OAuth'])]],
      ['sac_import', 'Import Connection', 'IMP', 'Download', 'Scheduled import into SAC model.', [f('source', 'Source'), f('schedule', 'Schedule')]],
      ['sac_dataaction', 'Data Action', 'DA', 'Zap', 'Copy, allocation, advanced formulas.', [f('steps', 'Steps', 'textarea')]],
      ['sac_multiaction', 'Multi Action', 'MA', 'ListOrdered', 'Chain of data actions / API steps.', [f('steps', 'Steps', 'textarea')]],
      ['sac_calendar', 'Calendar Task', 'CAL', 'CalendarDays', 'Planning calendar process / task.', [f('assignees', 'Assignees'), f('dueDate', 'Due date')]],
      ['sac_predictive', 'Smart Predict', 'PRD', 'TrendingUp', 'Predictive scenario (classification, regression, time series).', [f('scenario', 'Scenario type', 'select', ['Classification', 'Regression', 'Time series'])]],
    ],
  },
  {
    id: 'bdc', name: 'SAP Business Data Cloud', color: '#0d9488',
    fields: [f('tenant', 'Tenant'), f('space', 'Space')],
    items: [
      ['bdc_tenant', 'Business Data Cloud', 'BDC', 'CloudCog', 'SAP BDC (Datasphere + Databricks + data products).', [REGION]],
      ['bdc_dataproduct', 'Data Product', 'DP', 'PackageCheck', 'Curated SAP or custom data product.', [f('dpType', 'Type', 'select', ['SAP-managed', 'Customer-managed', 'Derived']), f('domain', 'Business domain'), f('sharing', 'Delta sharing', 'bool')]],
      ['bdc_space', 'Datasphere Space', 'SPC', 'LayoutDashboard', 'Isolated modelling space.', [f('storage', 'Storage (GB)', 'number'), f('priority', 'Priority', 'number')]],
      ['bdc_localtable', 'Local Table', 'LT', 'Table', 'Persistent table in Datasphere.', [f('deltaCapture', 'Delta capture', 'bool'), VOLUME]],
      ['bdc_remotetable', 'Remote Table', 'RT', 'Link2', 'Federated / replicated remote table.', [f('access', 'Data access', 'select', ['Remote (federated)', 'Replicated (snapshot)', 'Replicated (real-time)'])]],
      ['bdc_view', 'View (Graphical / SQL)', 'VW', 'Eye', 'Graphical or SQL view.', [f('semanticUsage', 'Semantic usage', 'select', ['Relational dataset', 'Fact', 'Dimension', 'Text', 'Hierarchy']), f('exposedForConsumption', 'Expose for consumption', 'bool')]],
      ['bdc_analyticmodel', 'Analytic Model', 'AM', 'ChartPie', 'Semantic model for SAC consumption.', [f('measures', 'Measures', 'textarea')]],
      ['bdc_replicationflow', 'Replication Flow', 'RF', 'Repeat', 'Mass replication from SAP / cloud sources.', [LOADTYPE, f('targetType', 'Target', 'select', ['Datasphere local table', 'Object store', 'Databricks', 'Google BigQuery', 'Azure Data Lake', 'Amazon S3', 'Kafka'])]],
      ['bdc_dataflow', 'Data Flow', 'DF', 'Workflow', 'ETL data flow with operators / Python.', [f('operators', 'Operators', 'textarea')]],
      ['bdc_transformationflow', 'Transformation Flow', 'TF', 'Shuffle', 'SQL-based (delta) transformation.', [LOADTYPE]],
      ['bdc_taskchain', 'Task Chain', 'TC', 'ListOrdered', 'Orchestrates flows & persistence.', [f('schedule', 'Schedule')]],
      ['bdc_databricks', 'SAP Databricks', 'DBX', 'Flame', 'Lakehouse for data engineering / ML in BDC.', [f('workspace', 'Workspace'), f('unityCatalog', 'Unity Catalog')]],
      ['bdc_insightapp', 'Insight App', 'INS', 'Lightbulb', 'Pre-built analytic app on data products.', []],
      ['bdc_catalog', 'Catalog & Governance', 'CAT', 'BookMarked', 'Metadata catalog, lineage, glossary.', []],
    ],
  },
  {
    id: 'btp', name: 'SAP BTP', color: '#0369a1',
    fields: [f('globalAccount', 'Global account'), f('subaccount', 'Subaccount'), REGION],
    items: [
      ['btp_subaccount', 'Subaccount', 'SUB', 'FolderKanban', 'BTP subaccount / environment.', [f('provider', 'Infrastructure', 'select', ['AWS', 'Azure', 'GCP', 'Alibaba', 'SAP'])]],
      ['btp_cf', 'Cloud Foundry Runtime', 'CF', 'Container', 'Cloud Foundry org / space.', [f('org', 'Org'), f('space', 'Space'), f('memory', 'Memory quota')]],
      ['btp_kyma', 'Kyma Runtime', 'KYM', 'Ship', 'Kubernetes-based runtime.', [f('namespace', 'Namespace')]],
      ['btp_hanacloud', 'SAP HANA Cloud', 'HC', 'Database', 'HANA Cloud database / data lake.', [f('memoryGb', 'Memory (GB)', 'number'), f('dataLake', 'Data lake enabled', 'bool'), f('vectorEngine', 'Vector engine used', 'bool')]],
      ['btp_integration', 'Integration Suite', 'CPI', 'Network', 'Cloud Integration iFlow.', [f('iflow', 'iFlow name'), f('adapter', 'Adapters')]],
      ['btp_apim', 'API Management', 'APIM', 'Plug', 'API proxies, policies, developer portal.', [f('policies', 'Policies')]],
      ['btp_eventmesh', 'Event Mesh', 'EM', 'Radio', 'Event broker (queues / topics).', [f('topics', 'Topics', 'textarea')]],
      ['btp_cap', 'CAP Application', 'CAP', 'Code', 'Cloud Application Programming model app.', [f('language', 'Language', 'select', ['Node.js', 'Java'])]],
      ['btp_buildapps', 'SAP Build', 'BLD', 'Hammer', 'Build Apps / Process Automation / Code.', [f('product', 'Product', 'select', ['Build Apps', 'Build Process Automation', 'Build Code', 'Build Work Zone'])]],
      ['btp_workzone', 'Work Zone', 'WZ', 'LayoutGrid', 'Central launchpad / digital workplace.', []],
      ['btp_aicore', 'AI Core / Gen AI Hub', 'AIC', 'BrainCircuit', 'Model serving & orchestration on BTP.', [f('models', 'Models used'), f('resourceGroup', 'Resource group')]],
      ['btp_joule', 'Joule Agent', 'JOU', 'Sparkles', 'SAP copilot / agent skill.', [f('skill', 'Skill / agent name')]],
      ['btp_identity', 'Identity (IAS / XSUAA)', 'IAS', 'ShieldCheck', 'Authentication & authorisation.', [f('idp', 'Corporate IdP')]],
      ['btp_cloudconnector', 'Cloud Connector', 'SCC', 'Cable', 'Secure tunnel to on-premise systems.', [f('location', 'Location ID')]],
      ['btp_destination', 'Destination', 'DST', 'MapPin', 'Connectivity destination.', [f('url', 'URL'), f('authType', 'Authentication', 'select', ['NoAuthentication', 'BasicAuthentication', 'OAuth2ClientCredentials', 'OAuth2SAMLBearerAssertion', 'PrincipalPropagation'])]],
    ],
  },
  {
    id: 'aws', name: 'AWS', color: '#e8840c',
    fields: [f('accountId', 'Account ID'), REGION, COST],
    items: [
      ['aws_account', 'AWS Account', 'ACCT', 'Cloud', 'AWS account / landing zone.', []],
      ['aws_vpc', 'VPC', 'VPC', 'Network', 'Virtual private cloud.', [f('cidr', 'CIDR'), f('subnets', 'Subnets')]],
      ['aws_ec2', 'EC2', 'EC2', 'Server', 'Virtual machine.', [f('instanceType', 'Instance type'), f('os', 'OS')]],
      ['aws_lambda', 'Lambda', 'λ', 'SquareFunction', 'Serverless function.', [f('runtime', 'Runtime'), f('trigger', 'Trigger')]],
      ['aws_eks', 'EKS / ECS', 'EKS', 'Container', 'Container orchestration.', []],
      ['aws_s3', 'S3 Bucket', 'S3', 'Archive', 'Object storage / data lake.', [f('bucket', 'Bucket name'), f('encryption', 'Encryption', 'select', ['SSE-S3', 'SSE-KMS', 'None'])]],
      ['aws_rds', 'RDS / Aurora', 'RDS', 'Database', 'Managed relational database.', [f('engine', 'Engine')]],
      ['aws_redshift', 'Redshift', 'RS', 'Warehouse', 'Cloud data warehouse.', [f('nodeType', 'Node type')]],
      ['aws_glue', 'Glue', 'GLU', 'Workflow', 'Serverless ETL & catalog.', [f('jobType', 'Job type')]],
      ['aws_kinesis', 'Kinesis', 'KIN', 'Activity', 'Streaming ingestion.', []],
      ['aws_athena', 'Athena', 'ATH', 'Search', 'Serverless SQL on S3.', []],
      ['aws_apigw', 'API Gateway', 'APIG', 'Plug', 'Managed API front door.', []],
      ['aws_messaging', 'SNS / SQS', 'MSG', 'MessagesSquare', 'Notifications & queues.', []],
      ['aws_sagemaker', 'SageMaker', 'SM', 'BrainCircuit', 'ML build / train / deploy.', []],
      ['aws_bedrock', 'Bedrock', 'BR', 'Sparkles', 'Managed foundation models.', [f('model', 'Model')]],
      ['aws_iam', 'IAM', 'IAM', 'KeyRound', 'Identity & access management.', []],
    ],
  },
  {
    id: 'azure', name: 'Microsoft Azure', color: '#0078d4',
    fields: [f('subscription', 'Subscription'), f('resourceGroup', 'Resource group'), REGION],
    items: [
      ['az_subscription', 'Subscription', 'SUB', 'Cloud', 'Azure subscription / landing zone.', []],
      ['az_vnet', 'Virtual Network', 'VNET', 'Network', 'VNet / subnets.', [f('cidr', 'Address space')]],
      ['az_vm', 'Virtual Machine', 'VM', 'Server', 'Azure VM.', [f('size', 'Size')]],
      ['az_functions', 'Functions', 'FN', 'SquareFunction', 'Serverless functions.', []],
      ['az_aks', 'AKS', 'AKS', 'Container', 'Kubernetes service.', []],
      ['az_adls', 'Storage / ADLS Gen2', 'ADLS', 'Archive', 'Blob storage / data lake.', [f('container', 'Container')]],
      ['az_sql', 'Azure SQL', 'SQL', 'Database', 'Managed SQL database.', []],
      ['az_synapse', 'Synapse Analytics', 'SYN', 'Warehouse', 'Analytics / warehouse.', []],
      ['az_fabric', 'Microsoft Fabric', 'FAB', 'Layers', 'OneLake, lakehouse, pipelines.', [f('workspace', 'Workspace')]],
      ['az_datafactory', 'Data Factory', 'ADF', 'Workflow', 'Pipelines & data movement.', [f('pipeline', 'Pipeline')]],
      ['az_databricks', 'Azure Databricks', 'DBX', 'Flame', 'Lakehouse platform.', []],
      ['az_eventhub', 'Event Hubs', 'EH', 'Activity', 'Event streaming.', []],
      ['az_apim', 'API Management', 'APIM', 'Plug', 'API gateway.', []],
      ['az_openai', 'Azure OpenAI / AI Foundry', 'AOAI', 'Sparkles', 'Hosted LLMs.', [f('deployment', 'Deployment / model')]],
      ['az_ml', 'Azure ML', 'AML', 'BrainCircuit', 'Machine learning workspace.', []],
      ['az_entra', 'Entra ID', 'ID', 'ShieldCheck', 'Identity provider.', []],
      ['az_powerbi', 'Power BI', 'PBI', 'ChartColumn', 'Reporting & dashboards.', []],
    ],
  },
  {
    id: 'gcp', name: 'Google Cloud', color: '#d93025',
    fields: [f('projectId', 'Project ID'), REGION],
    items: [
      ['gcp_project', 'GCP Project', 'PRJ', 'Cloud', 'Google Cloud project.', []],
      ['gcp_vpc', 'VPC Network', 'VPC', 'Network', 'Virtual network.', []],
      ['gcp_compute', 'Compute Engine', 'GCE', 'Server', 'Virtual machine.', []],
      ['gcp_functions', 'Cloud Run / Functions', 'RUN', 'SquareFunction', 'Serverless compute.', []],
      ['gcp_gke', 'GKE', 'GKE', 'Container', 'Kubernetes engine.', []],
      ['gcp_gcs', 'Cloud Storage', 'GCS', 'Archive', 'Object storage.', [f('bucket', 'Bucket')]],
      ['gcp_bigquery', 'BigQuery', 'BQ', 'Warehouse', 'Serverless data warehouse.', [f('dataset', 'Dataset')]],
      ['gcp_dataflow', 'Dataflow', 'DFL', 'Workflow', 'Stream & batch processing.', []],
      ['gcp_pubsub', 'Pub/Sub', 'PUB', 'Radio', 'Messaging.', []],
      ['gcp_cloudsql', 'Cloud SQL', 'SQL', 'Database', 'Managed relational DB.', []],
      ['gcp_vertex', 'Vertex AI', 'VAI', 'BrainCircuit', 'ML & generative AI platform.', [f('model', 'Model')]],
      ['gcp_looker', 'Looker', 'LKR', 'ChartColumn', 'BI & semantic layer.', []],
    ],
  },
  {
    id: 'ai', name: 'AI & Machine Learning', color: '#db2777',
    fields: [f('provider', 'Provider / platform'), f('dataClassification', 'Data classification', 'select', ['Public', 'Internal', 'Confidential', 'Restricted'])],
    items: [
      ['ai_llm', 'LLM / Foundation Model', 'LLM', 'Sparkles', 'Large language model.', [f('model', 'Model name / version'), f('hosting', 'Hosting', 'select', ['Vendor API', 'Hyperscaler managed', 'Self-hosted', 'On device']), f('contextWindow', 'Context window')]],
      ['ai_agent', 'AI Agent', 'AGT', 'Bot', 'Autonomous / tool-using agent.', [f('tools', 'Tools available', 'textarea'), f('humanInLoop', 'Human approval required', 'bool')]],
      ['ai_rag', 'RAG Pipeline', 'RAG', 'FileSearch', 'Retrieval-augmented generation.', [f('chunking', 'Chunking strategy'), f('topK', 'Top-K', 'number')]],
      ['ai_vectordb', 'Vector Database', 'VEC', 'Database', 'Embedding store / similarity search.', [f('engine', 'Engine (HANA Vector, pgvector…)')]],
      ['ai_embedding', 'Embedding Model', 'EMB', 'Binary', 'Text / image embeddings.', [f('dimensions', 'Dimensions', 'number')]],
      ['ai_prompt', 'Prompt Template', 'PRM', 'MessageSquareText', 'Prompt / system instructions.', [f('prompt', 'Prompt', 'textarea')]],
      ['ai_guardrails', 'Guardrails', 'GRD', 'ShieldAlert', 'Content filtering, PII masking, policy.', []],
      ['ai_mlmodel', 'ML Model', 'ML', 'BrainCircuit', 'Trained predictive model.', [f('algorithm', 'Algorithm'), f('metrics', 'Quality metrics')]],
      ['ai_training', 'Training Pipeline', 'TRN', 'Dumbbell', 'Feature engineering & training.', []],
      ['ai_docai', 'Document AI / OCR', 'DOC', 'ScanText', 'Extraction from documents.', [f('documentTypes', 'Document types')]],
      ['ai_chatbot', 'Chatbot / Copilot', 'BOT', 'MessageCircle', 'Conversational interface.', [f('channels', 'Channels (Teams, web…)')]],
      ['ai_mcp', 'MCP Server / Tool', 'MCP', 'Wrench', 'Tool / context server for agents.', []],
    ],
  },
  {
    id: 'other', name: 'Other Clouds & Platforms', color: '#475569',
    fields: [REGION, SLA],
    items: [
      ['oth_oracle', 'Oracle Cloud (OCI)', 'OCI', 'Cloud', 'Oracle Cloud Infrastructure.', []],
      ['oth_ibm', 'IBM Cloud', 'IBM', 'Cloud', 'IBM Cloud.', []],
      ['oth_alibaba', 'Alibaba Cloud', 'ALI', 'Cloud', 'Alibaba Cloud.', []],
      ['oth_snowflake', 'Snowflake', 'SNF', 'Snowflake', 'Cloud data platform.', [f('warehouse', 'Warehouse')]],
      ['oth_databricks', 'Databricks', 'DBX', 'Flame', 'Lakehouse platform.', []],
      ['oth_salesforce', 'Salesforce', 'SFDC', 'Users', 'CRM platform.', []],
      ['oth_kafka', 'Kafka', 'KFK', 'Activity', 'Event streaming platform.', [f('topics', 'Topics', 'textarea')]],
      ['oth_onprem', 'On-premise Server', 'ONP', 'HardDrive', 'Data-centre hosted system.', []],
      ['oth_cloud', 'Generic Cloud', 'CLD', 'Cloudy', 'Any cloud service.', []],
      ['oth_database', 'Database', 'DB', 'Database', 'Generic database.', [f('engine', 'Engine')]],
      ['oth_erp', 'Non-SAP ERP / App', 'APP', 'AppWindow', 'Third-party application.', []],
      ['oth_file', 'Flat File / Excel', 'FILE', 'FileSpreadsheet', 'CSV, Excel or flat file.', [f('format', 'Format', 'select', ['CSV', 'XLSX', 'JSON', 'XML', 'Parquet', 'Fixed width'])]],
      ['oth_sftp', 'SFTP', 'SFTP', 'FolderSync', 'File transfer server.', []],
      ['oth_api', 'REST API', 'REST', 'Braces', 'External REST / GraphQL API.', [f('url', 'Endpoint')]],
      ['oth_user', 'User / Persona', 'USR', 'User', 'Business user or role.', [f('role', 'Role'), f('count', 'Number of users', 'number')]],
      ['oth_partner', 'External Partner', 'EXT', 'Handshake', 'Supplier, customer, bank, authority.', []],
    ],
  },
];

// ---------- generic shapes (control flow), mind-map & annotation ----------
export const SHAPE_CATEGORIES = [
  {
    id: 'flow', name: 'Flow & Control', color: '#334155',
    fields: [f('responsible', 'Responsible (RACI)'), f('duration', 'Duration / SLA'), f('system', 'System / tool')],
    items: [
      ['flow_start', 'Start', 'START', 'Play', 'Start event.', [], { kind: 'shape', shape: 'pill', fill: '#dcfce7', stroke: '#16a34a' }],
      ['flow_end', 'End', 'END', 'Square', 'End event.', [], { kind: 'shape', shape: 'pill', fill: '#fee2e2', stroke: '#dc2626' }],
      ['flow_process', 'Process / Task', 'TASK', 'RectangleHorizontal', 'Activity or step.', [f('inputs', 'Inputs'), f('outputs', 'Outputs')], { kind: 'shape', shape: 'rect' }],
      ['flow_subprocess', 'Sub-process', 'SUB', 'Rows3', 'Collapsed sub-process.', [], { kind: 'shape', shape: 'subprocess' }],
      ['flow_decision', 'Decision', 'IF', 'Diamond', 'Gateway / condition.', [f('condition', 'Condition', 'textarea')], { kind: 'shape', shape: 'diamond', fill: '#fef9c3', stroke: '#ca8a04' }],
      ['flow_io', 'Data Input / Output', 'I/O', 'ArrowDownUp', 'Data in or out.', [], { kind: 'shape', shape: 'parallelogram' }],
      ['flow_document', 'Document', 'DOC', 'FileText', 'Report or document.', [], { kind: 'shape', shape: 'document' }],
      ['flow_database', 'Data Store', 'DB', 'Database', 'Persistent data store.', [], { kind: 'shape', shape: 'cylinder' }],
      ['flow_timer', 'Timer / Wait', 'WAIT', 'Timer', 'Schedule or wait state.', [f('schedule', 'Schedule / delay')], { kind: 'shape', shape: 'circle', fill: '#e0f2fe', stroke: '#0284c7' }],
      ['flow_manual', 'Manual Step', 'MAN', 'Hand', 'Manual activity / approval.', [], { kind: 'shape', shape: 'trapezoid' }],
    ],
  },
  {
    id: 'mind', name: 'Mind Map', color: '#f59e0b',
    fields: [f('priority', 'Priority', 'select', ['High', 'Medium', 'Low']), f('link', 'Link / reference')],
    items: [
      ['mind_root', 'Central Topic', 'ROOT', 'Brain', 'Centre of the mind map.', [], { kind: 'mind', level: 0, fill: '#1e293b', text: '#ffffff' }],
      ['mind_topic', 'Main Topic', 'TOP', 'CircleDot', 'First-level branch.', [], { kind: 'mind', level: 1, fill: '#fde68a' }],
      ['mind_subtopic', 'Subtopic', 'SUB', 'Circle', 'Second-level branch.', [], { kind: 'mind', level: 2, fill: '#ffffff' }],
      ['mind_idea', 'Idea', 'IDEA', 'Lightbulb', 'Idea or thought.', [], { kind: 'mind', level: 3, fill: '#ecfccb' }],
    ],
  },
  {
    id: 'annot', name: 'Containers & Notes', color: '#64748b',
    fields: [],
    items: [
      ['group', 'Container / Boundary', 'GRP', 'SquareDashed', 'Group elements: landscape, region, subaccount, layer.', [f('boundaryType', 'Boundary type', 'select', ['Landscape', 'Cloud account / subscription', 'Region', 'Network / VPC', 'BTP subaccount', 'Data layer', 'Swimlane', 'Other'])], { kind: 'group', w: 420, h: 280 }],
      ['note', 'Sticky Note', 'NOTE', 'StickyNote', 'Comment or remark.', [], { kind: 'note', w: 200, h: 120 }],
      ['text', 'Text Label', 'TXT', 'Type', 'Free text on the canvas.', [], { kind: 'text' }],
    ],
  },
];

// ---------- build lookup ----------
export const ALL_CATEGORIES = [...CATEGORIES, ...SHAPE_CATEGORIES];
export const ELEMENTS = {};
for (const cat of ALL_CATEGORIES) {
  cat.elements = cat.items.map(([type, label, code, icon, description, fields = [], opts = {}]) => {
    const el = {
      type, label, code, icon, description,
      category: cat.id, categoryName: cat.name,
      color: opts.color || cat.color,
      kind: opts.kind || 'tech',
      fields: [...(cat.fields || []), ...fields],
      ...opts,
    };
    ELEMENTS[type] = el;
    return el;
  });
}

export const getElement = (type) => ELEMENTS[type] || ELEMENTS.oth_cloud;

// Which palette groups to open first for each diagram type
export const DIAGRAM_TYPES = {
  dataflow: { id: 'dataflow', name: 'Data Flow', description: 'Data lineage from sources through staging and transformations to consumption.', open: ['s4', 'bw4', 'bdc', 'sac'], edgePath: 'smoothstep', flowType: 'Data flow' },
  controlflow: { id: 'controlflow', name: 'Control Flow', description: 'Process steps, decisions, schedules and orchestration.', open: ['flow', 'bw4', 'sac'], edgePath: 'step', flowType: 'Control flow' },
  architecture: { id: 'architecture', name: 'Architecture', description: 'System landscape across SAP, hyperscalers and AI services.', open: ['annot', 'btp', 'aws', 'azure', 'gcp'], edgePath: 'smoothstep', flowType: 'Integration' },
  mindmap: { id: 'mindmap', name: 'Mind Map', description: 'Brainstorm topics, requirements and ideas.', open: ['mind', 'annot'], edgePath: 'bezier', flowType: 'Branch' },
};

// ---------- connection (arrow) property schema ----------
export const EDGE_FIELDS = [
  f('flowType', 'Connection type', 'select', ['Data flow', 'Control flow', 'Integration', 'Dependency', 'Association', 'Branch', 'Trigger / event', 'Authentication']),
  f('transferMode', 'Transfer mode', 'select', ['Batch', 'Delta', 'Full', 'Real-time', 'Event-driven', 'On demand', 'Live (no replication)']),
  f('protocol', 'Protocol / technology', 'select', ['ODP', 'SLT', 'RFC', 'OData', 'REST', 'SOAP', 'IDoc', 'JDBC / ODBC', 'SDI / SDA', 'Replication Flow', 'Live connection', 'Delta Sharing', 'SFTP', 'Kafka', 'AMQP / MQTT', 'HTTPS', 'Other']),
  f('frequency', 'Frequency / schedule'),
  f('volume', 'Data volume'),
  f('condition', 'Condition / branch (e.g. Yes / No)'),
  f('sequence', 'Sequence / step no.'),
  f('transformation', 'Transformation / mapping logic', 'textarea'),
  f('security', 'Security (encryption / auth)'),
  f('errorHandling', 'Error handling / monitoring'),
  OWNER,
];
