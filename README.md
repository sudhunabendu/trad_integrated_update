# TradeLenz Screening API - Node.js + PostgreSQL

This project implements a production-grade Node.js service structure for the TradeLenz Screening API PRD v1.5. It includes PostgreSQL migrations, seed data, API key authentication, tenant isolation, risk configuration, screening endpoints, marketplace tenant provisioning, metering, audit logging, health/readiness checks, and Prometheus metrics.

## Quick start

```bash
cp .env.example .env
npm install
docker compose up -d postgres redis
npm run migrate
npm run seed
npm run dev
```

Test a seeded key:

```bash
curl -X POST http://localhost:3000/v1/screening/transaction \
  -H 'Authorization: ApiKey tl_live_acme_001' \
  -H 'Content-Type: application/json' \
  -d '{
    "transaction_id":"PO-2026-00123",
    "request_id":"demo-1",
    "parties":[{"party_id":"v1","name":"Bright Star Toys Shenzhen Co","address":{"country":"CN","city":"Shenzhen"}}],
    "products":[{"transaction_line_id":"L1","htn":"9503.00.00","description":"toy building blocks","country_of_origin":"CN","country_of_import":"US"}]
  }'
```


## Metering and billing endpoints

```bash
# Last 12 months of usage aggregates for a tenant
curl http://localhost:3000/v1/tenants/ten_acme/usage/history \
  -H 'Authorization: ApiKey tl_live_acme_001'

# Platform-wide billing CSV export for a month
curl 'http://localhost:3000/admin/api/billing/report?year_month=2026-06' \
  -H 'Authorization: ApiKey tl_admin_platform_001' \
  -o tradelenz-billing-report-2026-06.csv
```

Notes:

- `GET /v1/tenants/:id/usage/history` returns `usage_aggregates_monthly` buckets for the last 12 months by default. Optional query params: `months` and `to_year_month`.
- `GET /admin/api/billing/report` streams a platform-wide CSV export. API_Caller billing uses `billing_tiers`; marketplace billing uses the tenant snapshot overage rate.

## Folder structure

```text
src/
  config/          environment, database, Redis, logger
  controllers/     HTTP orchestration
  db/              query helpers
  jobs/            BullMQ async screening and rollup jobs
  middlewares/     auth, scopes, rate limits, errors, validation
  routes/          versioned Express routes
  services/        domain services: screening, scoring, tenants, webhooks, metering
  utils/           crypto, IDs, string normalization, HTTP errors
  validators/      Joi request schemas
db/
  migrations/      PostgreSQL schema
  seeds/           reference data for local/regression use
scripts/           migrate, seed, key hashing helpers
tests/             API and service tests
```

## Security notes

- Raw API keys are only seeded for local development; production keys should be generated and displayed once.
- Stored key verification uses HMAC-SHA256 and timing-safe comparison.
- `.env` stores DB connection and secrets locally. In production, use a secrets manager and inject values as environment variables.
- Never commit real `.env` files or production secrets.

## Implemented PRD coverage

- Multi-tenant API key model with `tl_live_`, `tl_test_`, `tl_admin_`, and `mk_live_*` prefixes.
- Tenant and marketplace schemas, marketplace SKUs, tenant contacts, risk configs, list entries, metering, audit log, and staging tables.
- Screening APIs: party, product, transaction, synchronous and async job polling.
- Two-step product jurisdiction gate: product category gate plus import destination publisher resolution.
- Test tenant 100-screening lifetime cap.
- Risk configuration validation for weights and threshold ordering.
- Health, readiness, metrics, current/history usage, billing CSV export, regulatory reference endpoints, and webhook CRUD.

Some AI calls and external webhook delivery are implemented behind service interfaces/stubs so you can plug in Anthropic and a queue worker safely without changing controllers.
