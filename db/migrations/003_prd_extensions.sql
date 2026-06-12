
CREATE TABLE IF NOT EXISTS audit_events(
 event_id VARCHAR(32) PRIMARY KEY,
 event_type VARCHAR(64),
 actor_type VARCHAR(32),
 actor_id VARCHAR(64),
 tenant_id VARCHAR(64),
 metadata JSONB,
 created_at TIMESTAMP DEFAULT now()
);
CREATE TABLE IF NOT EXISTS staging_jobs(
 staging_job_id VARCHAR(32) PRIMARY KEY,
 status VARCHAR(16) DEFAULT 'PENDING',
 source_url TEXT,
 agency_code VARCHAR(32),
 qa_summary JSONB,
 created_at TIMESTAMP DEFAULT now()
);
CREATE TABLE IF NOT EXISTS staged_entries(
 staged_entry_id VARCHAR(32) PRIMARY KEY,
 staging_job_id VARCHAR(32),
 status VARCHAR(16) DEFAULT 'PENDING',
 entry_data JSONB
);
