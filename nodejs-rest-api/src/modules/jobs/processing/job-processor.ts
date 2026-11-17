import type { Job } from '../../../generated/prisma/client.js';

/**
 * Abstract class so it doubles as the Nest DI token.
 * The current implementation is a timer-based dummy; swap it for BullMQ, SQS, etc. by changing
 * the provider in JobsModule.
 */
export abstract class JobProcessor {
  abstract enqueue(job: Job): void;
}
