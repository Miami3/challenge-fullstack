import { Test } from '@nestjs/testing';
import type { Job } from '../../../generated/prisma/client.js';
import { ExportFormat, ImportFormat, JobState, JobType } from '../../../generated/prisma/enums.js';
import { PrismaService } from '../../../prisma/prisma.service.js';
import { ExportType, ImportType } from '../jobs.types.js';
import { JobsService } from '../jobs.service.js';
import { JobProcessor } from '../processing/job-processor.js';

const buildJob = (overrides: Partial<Job> = {}): Job => ({
  id: 'job-1',
  type: JobType.export,
  state: JobState.pending,
  bookId: 'book-1',
  exportFormat: ExportFormat.epub,
  importFormat: null,
  url: null,
  createdAt: new Date('2026-01-01T00:00:00Z'),
  updatedAt: new Date('2026-01-01T00:00:00Z'),
  ...overrides,
});

describe('JobsService', () => {
  let service: JobsService;
  let processor: { enqueue: ReturnType<typeof vi.fn> };
  let prisma: { job: { create: ReturnType<typeof vi.fn>; findMany: ReturnType<typeof vi.fn> } };

  beforeEach(async () => {
    prisma = { job: { create: vi.fn(), findMany: vi.fn() } };
    processor = { enqueue: vi.fn() };
    const moduleRef = await Test.createTestingModule({
      providers: [
        JobsService,
        { provide: PrismaService, useValue: prisma },
        { provide: JobProcessor, useValue: processor },
      ],
    }).compile();
    service = moduleRef.get(JobsService);
  });

  describe('createExport', () => {
    it.each([
      [ExportType.EPUB, ExportFormat.epub],
      [ExportType.PDF, ExportFormat.pdf],
    ])('creates an export job for type %s', async (type, exportFormat) => {
      const created = buildJob({ exportFormat });
      prisma.job.create.mockResolvedValue(created);

      const result = await service.createExport({ bookId: 'book-1', type });

      expect(prisma.job.create).toHaveBeenCalledWith({
        data: { type: JobType.export, bookId: 'book-1', exportFormat },
      });
      expect(result).toBe(created);
      expect(processor.enqueue).toHaveBeenCalledExactlyOnceWith(created);
    });
  });

  describe('createImport', () => {
    it.each([
      [ImportType.WORD, ImportFormat.word],
      [ImportType.PDF, ImportFormat.pdf],
      [ImportType.WATTPAD, ImportFormat.wattpad],
      [ImportType.EVERNOTE, ImportFormat.evernote],
    ])('creates an import job for type %s', async (type, importFormat) => {
      const created = buildJob({ type: JobType.import, importFormat, exportFormat: null });
      prisma.job.create.mockResolvedValue(created);

      const result = await service.createImport({
        bookId: 'book-1',
        type,
        url: 'https://example.com/book',
      });

      expect(prisma.job.create).toHaveBeenCalledWith({
        data: {
          type: JobType.import,
          bookId: 'book-1',
          importFormat,
          url: 'https://example.com/book',
        },
      });
      expect(result).toBe(created);
      expect(processor.enqueue).toHaveBeenCalledExactlyOnceWith(created);
    });
  });

  describe('findAllGroupedByState', () => {
    it('queries only the requested job type, oldest first', async () => {
      prisma.job.findMany.mockResolvedValue([]);

      await service.findAllGroupedByState(JobType.import);

      expect(prisma.job.findMany).toHaveBeenCalledWith({
        where: { type: JobType.import },
        orderBy: { createdAt: 'asc' },
      });
    });

    it('returns empty groups when there are no jobs', async () => {
      prisma.job.findMany.mockResolvedValue([]);

      await expect(service.findAllGroupedByState(JobType.export)).resolves.toEqual({
        pending: [],
        finished: [],
      });
    });

    it('groups jobs by state and keeps order within each group', async () => {
      const pendingA = buildJob({ id: 'a' });
      const finished = buildJob({ id: 'b', state: JobState.finished });
      const pendingB = buildJob({ id: 'c' });
      prisma.job.findMany.mockResolvedValue([pendingA, finished, pendingB]);

      const result = await service.findAllGroupedByState(JobType.export);

      expect(result.pending).toEqual([pendingA, pendingB]);
      expect(result.finished).toEqual([finished]);
    });

    it('keeps an empty array for a state with no jobs', async () => {
      prisma.job.findMany.mockResolvedValue([buildJob()]);

      const result = await service.findAllGroupedByState(JobType.export);

      expect(result.finished).toEqual([]);
    });
  });
});
