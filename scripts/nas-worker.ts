import { Worker } from 'bullmq';
import { PrismaClient } from '@prisma/client';
import path from 'path';
import * as dotenv from 'dotenv';

// Load environment variables from .env
dotenv.config({ path: path.join(__dirname, '../.env') });

import { archiveTrackerEntry } from '../src/lib/archiver';
import { connection } from '../src/lib/queue';

const prisma = new PrismaClient();

console.log('🚀 NAS Archiver Worker Starting...');

const worker = new Worker(
  'nas-archiver',
  async (job) => {
    const { entryId } = job.data;
    console.log(`📦 Processing Archival for Entry: ${entryId}`);

    try {
      const entry = await prisma.dailyTracker.findUnique({
        where: { id: entryId },
        include: { user: { select: { name: true, employeeId: true, department: true } } }
      });

      if (!entry) {
        console.error(`❌ Entry ${entryId} not found`);
        return;
      }

      const archiveResult = await archiveTrackerEntry(entry);
      
      if (archiveResult) {
        await (prisma.dailyTracker as any).update({
          where: { id: entryId },
          data: {
            version: archiveResult.version,
            filePath: archiveResult.filePath
          }
        });
        console.log(`✅ Archived Version ${archiveResult.version} for ${entry.user.employeeId}`);
      } else {
        throw new Error('Archival failed - null result');
      }
    } catch (error) {
      console.error(`❌ Archival failed for ${entryId}:`, error);
      throw error; // Let BullMQ handle retries
    }
  },
  { connection: connection as any }
);

worker.on('completed', (job) => {
  console.log(`✨ Job ${job.id} completed successfully`);
});

worker.on('failed', (job, err) => {
  console.error(`🔥 Job ${job?.id} failed:`, err);
});

process.on('SIGTERM', async () => {
  console.log('Stopping worker...');
  await worker.close();
  await prisma.$disconnect();
  process.exit(0);
});

// Periodic keep-alive log to ensure visibility in terminal
setInterval(() => {
    console.log(`[NAS WORKER] Heartbeat: ${new Date().toLocaleTimeString()} - Queue: nas-archiver`);
}, 60000);

// Keep the event loop alive explicitly
const keepAlive = setInterval(() => {}, 1e9);
