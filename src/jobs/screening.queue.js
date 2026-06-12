import { Queue, Worker } from 'bullmq';
import { redis } from '../config/redis.js';
import { screenParty, screenProduct, screenTransaction } from '../services/screening.service.js';
import { logger } from '../config/logger.js';
export const screeningQueue = new Queue('screening', { connection: redis });
export const screeningWorker = new Worker('screening', async job => {
  const { tenant_id, subject_type, payload } = job.data;
  if (subject_type === 'party') return screenParty(tenant_id, payload);
  if (subject_type === 'product') return screenProduct(tenant_id, payload);
  return screenTransaction(tenant_id, payload);
}, { connection: redis, concurrency: 5 });
screeningWorker.on('failed', (job, err) => logger.error({ job_id: job?.id, err }, 'screening job failed'));
