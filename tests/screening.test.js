import { describe, it, expect } from 'vitest';
import request from 'supertest';
import { createApp } from '../src/app.js';
const app=createApp();
describe('health', () => { it('liveness', async()=>{ const r=await request(app).get('/healthz'); expect(r.status).toBe(200); }); });
// Integration tests require local PostgreSQL/Redis and seeded data.
