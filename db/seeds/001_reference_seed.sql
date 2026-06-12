INSERT INTO geo_locations(location_code,location_name,location_type,bloc_code) VALUES
('EU','European Union','bloc',NULL),('DE','Germany','country','EU'),('FR','France','country','EU'),('IT','Italy','country','EU'),('ES','Spain','country','EU'),('NL','Netherlands','country','EU'),('BE','Belgium','country','EU'),('PL','Poland','country','EU'),('US','United States','country',NULL),('CN','China','country',NULL),('JP','Japan','country',NULL),('GB','United Kingdom','country',NULL),('KR','South Korea','country',NULL),('AU','Australia','country',NULL),('CA','Canada','country',NULL),('IN','India','country',NULL),('BR','Brazil','country',NULL),('MX','Mexico','country',NULL),('NO','Norway','country',NULL),('IS','Iceland','country',NULL),('LI','Liechtenstein','country',NULL)
ON CONFLICT DO NOTHING;
INSERT INTO agencies(agency_id,code,name,publisher_type,publisher_code,category,regulated_product_categories,excluded_product_categories) VALUES
('ag_cpsc','CPSC','Consumer Product Safety Commission','country','US','consumer_product','["toy","electronics","consumer_product"]','[]'),
('ag_fda','FDA','Food and Drug Administration','country','US','food_drug','["food","drug"]','[]'),
('ag_cbp','CBP','Customs and Border Protection','country','US','customs','["all"]','[]'),
('ag_bis','BIS','Bureau of Industry and Security','country','US','export_control','["all"]','[]'),
('ag_eu_sanctions','EU_SANCTIONS','EU Consolidated Sanctions','bloc','EU','sanctions','["all"]','[]')
ON CONFLICT DO NOTHING;
INSERT INTO lists(list_id,agency_id,code,name,version,effective_from,effective_to,is_active,source_url,data_ingestion_id,package_tier) VALUES
('lst_cpsc','ag_cpsc','CPSC_IMPORT_ALERTS','CPSC Import Alerts','2026-04','2026-04-19',NULL,true,'https://cpsc.gov','ing_seed','FOUNDATION'),
('lst_fda_66','ag_fda','FDA_IA_66_40','FDA Import Alert 66-40 (Drug GMP Violations)','2026-04','2026-05-10',NULL,true,'https://fda.gov','ing_seed','FOUNDATION'),
('lst_cbp_wro','ag_cbp','CBP_WRO','CBP Withhold Release Orders','2026-04','2026-04-19',NULL,true,'https://cbp.gov','ing_seed','FOUNDATION'),
('lst_bis','ag_bis','BIS_ENTITY_LIST','BIS Entity List','2026-04','2026-04-19',NULL,true,'https://bis.doc.gov','ing_seed','ENTERPRISE'),
('lst_eu_sanctions','ag_eu_sanctions','EU_CONSOLIDATED_SANCTIONS','EU Consolidated Sanctions','2026-04','2026-04-19',NULL,true,'https://ec.europa.eu','ing_seed','FOUNDATION')
ON CONFLICT DO NOTHING;
INSERT INTO list_entries(list_entry_id,list_id,type,name,name_normalized,name_aliases,country,city,address,alert_type,product_category,external_reference_id,raw_data_json) VALUES
('le_bright_star','lst_cpsc','party','Bright Star Toys Shenzhen Co','BRIGHT STAR TOYS SHENZHEN CO','[]','CN','Shenzhen','Industrial Park','RED',NULL,'CPSC-001','{"hazards":[{"type":"LEAD","description":"Excess lead in toy coating"}],"enforcement_type":"IMPORT_ALERT"}'),
('le_cpsc_toy_blocks','lst_cpsc','product','Toy building blocks with lead paint','TOY BUILDING BLOCKS WITH LEAD PAINT','[]','CN',NULL,NULL,'RED','toy','CPSC-P-001','{"hazards":[{"type":"LEAD","description":"Lead paint hazard"}],"enforcement_type":"IMPORT_ALERT"}'),
('le_cpsc_adapter','lst_cpsc','product','Unsafe power adapter','UNSAFE POWER ADAPTER','[]','CN',NULL,NULL,'RED','electronics','CPSC-P-002','{"hazards":[{"type":"FIRE","description":"Fire risk"},{"type":"ELECTRICAL","description":"Shock hazard"}],"enforcement_type":"RECALL"}'),
('le_fda_drug','lst_fda_66','product','Drug GMP violation','DRUG GMP VIOLATION','[]','IN',NULL,NULL,'RED','drug','FDA-IA-66-40','{"hazards":[{"type":"BIOLOGICAL","description":"GMP quality risk"}],"enforcement_type":"IMPORT_ALERT"}'),
('le_cbp_cotton','lst_cbp_wro','product','Cotton apparel forced labor WRO','COTTON APPAREL FORCED LABOR WRO','[]','CN',NULL,NULL,'RED','apparel','WRO-001','{"hazards":[{"type":"CHEMICAL","description":"Forced labor regulatory concern"}],"enforcement_type":"WRO"}'),
('le_bis_party','lst_bis','party','Restricted Advanced Micro Systems','RESTRICTED ADVANCED MICRO SYSTEMS','[]','CN','Beijing','', 'RED',NULL,'BIS-001','{"hazards":[],"enforcement_type":"ENTITY_LIST"}'),
('le_eu_party','lst_eu_sanctions','party','Blocked EU Entity GmbH','BLOCKED EU ENTITY GMBH','[]','DE','Berlin','', 'RED',NULL,'EU-SAN-001','{"hazards":[],"enforcement_type":"SANCTIONS"}')
ON CONFLICT DO NOTHING;
INSERT INTO marketplaces(marketplace_code,marketplace_name,status) VALUES ('SAP_ARIBA','SAP Ariba','active'),('MSFT_DYNAMICS_365','Microsoft Dynamics 365','active'),('ORACLE_CLOUD','Oracle Cloud Marketplace','active'),('COUPA','Coupa App Marketplace','active') ON CONFLICT DO NOTHING;
INSERT INTO marketplace_skus(sku_code,sku_name,list_tier_code,ai_features_enabled,mkt_included_transactions,description,status) VALUES ('MKT_FOUNDATION','Foundation','FOUNDATION',false,10000,'Foundation screening','active'),('MKT_FOUNDATION_AI','Foundation + AI','FOUNDATION',true,10000,'Foundation screening with AI','active'),('MKT_ENTERPRISE','Enterprise','ENTERPRISE',true,100000,'Enterprise screening with AI','active') ON CONFLICT DO NOTHING;
INSERT INTO tenants(tenant_id,name,slug,status,tenant_type,tenant_home,list_tier_code,ai_features_enabled,is_test_tenant,external_reference_id,created_at,mkt_package_name,mkt_included_transactions,mkt_overage_unit_price_cents,mkt_validity_starts_at,mkt_validity_ends_at) VALUES
('ten_acme','Acme Imports LLC','acme','active','API_Caller','Direct Contract','FOUNDATION',true,false,NULL,now(),NULL,NULL,NULL,NULL,NULL),
('ten_contoso','Contoso Manufacturing','contoso','active','API_Caller','Direct Contract','ENTERPRISE',true,false,NULL,now(),NULL,NULL,NULL,NULL,NULL),
('ten_sandbox','Sandbox Test Tenant','sandbox','active','API_Caller','Internal QA','FOUNDATION',true,true,NULL,now(),NULL,NULL,NULL,NULL,NULL),
('ten_mk_nimbus','Nimbus Trading Partners','sap_ariba-mkt-sub-nimbus','active','Market_place_app','SAP_ARIBA','FOUNDATION',true,false,'MKT-SUB-NIMBUS',now(),'Foundation + AI',10000,35,'2026-04-19','2027-04-19'),
('ten_mk_trial','Zephyr Evaluation Group','sap_ariba-mkt-sub-trial','active','Market_place_app','SAP_ARIBA','FOUNDATION',true,true,'MKT-SUB-TRIAL',now(),'Foundation + AI',NULL,NULL,'2026-04-19','2027-04-19')
ON CONFLICT DO NOTHING;
INSERT INTO tenant_contacts(tenant_contact_id,tenant_id,legal_name,address_line_1,city,country,zip_code,locale,timezone,primary_contact_name,primary_contact_email,primary_contact_phone,created_at,updated_at) SELECT 'tc_'||tenant_id, tenant_id, name, '500 Market Street', 'San Francisco', 'US', '94105', 'en-US', 'America/Los_Angeles', 'Alex Morgan', tenant_id||'@example.com', '+14155550100', now(), now() FROM tenants ON CONFLICT DO NOTHING;
INSERT INTO billing_tiers(tier_id,tenant_id,rate_type,tier_code,package_code,lower_bound,upper_bound,unit_price_cents,currency,effective_from,effective_to,created_by) VALUES
('bt_mkt_overage',NULL,'MKT_OVERAGE',NULL,NULL,NULL,NULL,35,'USD','2026-04-19',NULL,'seed'),
('bt_foundation_t1',NULL,'API_CALLER_TIER','T1','FOUNDATION',0,10000,NULL,'USD','2026-04-19',NULL,'seed'),
('bt_foundation_t2',NULL,'API_CALLER_TIER','T2','FOUNDATION',10001,100000,NULL,'USD','2026-04-19',NULL,'seed')
ON CONFLICT DO NOTHING;
-- The following hashes assume API_KEY_HMAC_SECRET from .env.
INSERT INTO api_keys(api_key_id,tenant_id,name,key_prefix,key_hash,scopes,created_at) VALUES
('key_acme','ten_acme','Acme dev key','tl_live_','a1053385e8701d713ab44bfd8d4fe95c88894f4b3b09631ab3ad5a92bad8fc51','["screening:read","screening:write","admin"]',now()),
('key_contoso','ten_contoso','Contoso dev key','tl_live_','506366f1beee0a3e5f8827fed32b8c4e8cd0275978c651a2529a03ed8151f644','["screening:read","screening:write"]',now()),
('key_sandbox','ten_sandbox','Sandbox dev key','tl_test_','58312425fcc71b2c1da08e4cade033ba9df563f2315bed409335a266877ae5c0','["screening:read","screening:write"]',now()),
('key_admin','ten_acme','Platform admin dev key','tl_admin_','6f0d8056f313ca62842e1e7e64639b9333c47e2923980e8ccefe2a201780b22b','["admin","screening:read","screening:write"]',now())
ON CONFLICT DO NOTHING;
INSERT INTO marketplace_api_keys(marketplace_key_id,marketplace_code,name,key_prefix,key_hash,status,created_at) VALUES ('mk_ariba','SAP_ARIBA','SAP Ariba partner dev key','mk_live_ariba_','d37060a01166136d3272d96a8f8a6775ff983efef203fc1c8c33b4889f8f6931','active',now()) ON CONFLICT DO NOTHING;
INSERT INTO list_updates(update_id,list_code,list_name,agency_code,publisher_type,publisher_code,applies_to_countries,entries_updated_count,updated_at,updated_at_timezone,effective_from,effective_to) VALUES ('upd_seed_fda','FDA_IA_66_40','FDA Import Alert 66-40 (Drug GMP Violations)','FDA','country','US','["US"]',1,now(),'UTC','2026-05-10',NULL) ON CONFLICT DO NOTHING;
