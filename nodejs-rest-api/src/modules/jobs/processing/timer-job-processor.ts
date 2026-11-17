import { Injectable, Logger, OnModuleDestroy } from '@nestjs/common';
import type { Job } from '../../../generated/prisma/client.js';
import { JobState } from '../../../generated/prisma/enums.js';
import { PrismaService } from '../../../prisma/prisma.service.js';
import { getJobDurationMs } from './job-durations.config.js';
import { JobProcessor } from './job-processor.js';

/**
 * Dummy processor: waits the configured time with an in-process timer, then marks the job finished.
 * Known limitations: timers are lost on restart (pending jobs are not recovered) and a failed
 * update is only logged, not retried.
 */
@Injectable()
export class TimerJobProcessor extends JobProcessor implements OnModuleDestroy {
  private readonly logger = new Logger(TimerJobProcessor.name);
  private readonly timers = new Map<string, NodeJS.Timeout>();

  constructor(private readonly prisma: PrismaService) {
    super();
  }

  enqueue(job: Job): void {
    const timer = setTimeout(() => {
      this.timers.delete(job.id);
      void this.finish(job.id);
    }, getJobDurationMs(job));
    this.timers.set(job.id, timer);
  }

  onModuleDestroy(): void {
    for (const timer of this.timers.values()) {
      clearTimeout(timer);
    }
    this.timers.clear();
  }

  private async finish(id: string): Promise<void> {
    try {
      // Idempotent: only a still-pending job is updated (Prisma bumps updatedAt).
      await this.prisma.job.updateMany({
        where: { id, state: JobState.pending },
        data: { state: JobState.finished },
      });
    } catch (error) {
      this.logger.error(`Failed to finish job ${id}`, error instanceof Error ? error.stack : String(error));
    }
  }
}
