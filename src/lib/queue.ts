import { Queue } from 'bullmq';
import IORedis from 'ioredis';

const redisUrl = process.env.REDIS_URL || 'redis://localhost:6379';

// Shared connection is more efficient for BullMQ
export const connection = new IORedis(redisUrl, {
  maxRetriesPerRequest: null, // Critical for BullMQ
}) as any;

/**
 * NAS Archiver Queue
 * Handles offloading tracker entry archival to NAS
 */
export const nasArchiverQueue = new Queue('nas-archiver', {
  connection,
  defaultJobOptions: {
    attempts: 5, // Retry up to 5 times
    backoff: {
      type: 'exponential',
      delay: 5000, // 5s, 10s, 20s...
    },
    removeOnComplete: true, // Clean up successful jobs
    removeOnFail: false, // Keep failed jobs for debugging
  },
});
