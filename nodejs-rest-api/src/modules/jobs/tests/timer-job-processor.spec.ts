import { Logger } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import type { Job } from '../../../generated/prisma/client.js';
import { ExportFormat, JobState, JobType } from '../../../generated/prisma/enums.js';
import { PrismaService } from '../../../prisma/prisma.service.js';
import { TimerJobProcessor } from '../processing/timer-job-processor.js';

const buildJob = (overrides: Partial<Job> = {}): Job => ({
  id: 'job-1',
  type: JobType.export,
  state: JobState.pending,
  bookId: 'book-1',
  exportFormat: ExportFormat.epub,
  importFormat: null,
  url: null,
  createdAt: new Date(),
  updatedAt: new Date(),
  ...overrides,
});

describe('TimerJobProcessor', () => {
  let processor: TimerJobProcessor;
  let updateMany: ReturnType<typeof vi.fn>;

  beforeEach(async () => {
    vi.useFakeTimers();
    updateMany = vi.fn().mockResolvedValue({ count: 1 });
    const moduleRef = await Test.createTestingModule({
      providers: [TimerJobProcessor, { provide: PrismaService, useValue: { job: { updateMany } } }],
    }).compile();
    processor = moduleRef.get(TimerJobProcessor);
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it.each([
    ['epub export', buildJob(), 10],
    ['pdf export', buildJob({ exportFormat: ExportFormat.pdf }), 25],
    ['import', buildJob({ type: JobType.import, exportFormat: null }), 60],
  ])('finishes a %s only after %i seconds', async (_name, job, seconds) => {
    processor.enqueue(job);

    await vi.advanceTimersByTimeAsync(seconds * 1000 - 1);
    expect(updateMany).not.toHaveBeenCalled();

    await vi.advanceTimersByTimeAsync(1);
    expect(updateMany).toHaveBeenCalledExactlyOnceWith({
      where: { id: job.id, state: JobState.pending },
      data: { state: JobState.finished },
    });
  });

  it('processes jobs independently', async () => {
    processor.enqueue(buildJob({ id: 'fast' }));
    processor.enqueue(buildJob({ id: 'slow', exportFormat: ExportFormat.pdf }));

    await vi.advanceTimersByTimeAsync(10_000);
    expect(updateMany).toHaveBeenCalledTimes(1);
    expect(updateMany.mock.calls[0][0].where.id).toBe('fast');

    await vi.advanceTimersByTimeAsync(15_000);
    expect(updateMany).toHaveBeenCalledTimes(2);
  });

  it('logs and swallows a failed update', async () => {
    const logError = vi.spyOn(Logger.prototype, 'error').mockImplementation(() => undefined);
    updateMany.mockRejectedValue(new Error('db down'));
    processor.enqueue(buildJob());

    await expect(vi.advanceTimersByTimeAsync(10_000)).resolves.not.toThrow();
    expect(updateMany).toHaveBeenCalledTimes(1);
    expect(logError).toHaveBeenCalledTimes(1);
  });

  it('clears pending timers on module destroy', async () => {
    processor.enqueue(buildJob());
    processor.onModuleDestroy();

    await vi.advanceTimersByTimeAsync(60_000);
    expect(updateMany).not.toHaveBeenCalled();
  });
});
