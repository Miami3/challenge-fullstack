import { Injectable } from '@nestjs/common';
import { ExportFormat, ImportFormat, JobState, JobType } from '../../generated/prisma/enums.js';
import type { Job } from '../../generated/prisma/client.js';
import { PrismaService } from '../../prisma/prisma.service.js';
import type { CreateExportDto, CreateImportDto } from './jobs.dto.js';
import { JobProcessor } from './processing/job-processor.js';

export type JobsByState = Record<JobState, Job[]>;

@Injectable()
export class JobsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly processor: JobProcessor,
  ) {}

  async createExport({ bookId, type }: CreateExportDto): Promise<Job> {
    const job = await this.prisma.job.create({
      data: { type: JobType.export, bookId, exportFormat: ExportFormat[type] },
    });
    this.processor.enqueue(job);
    return job;
  }

  async createImport({ bookId, type, url }: CreateImportDto): Promise<Job> {
    const job = await this.prisma.job.create({
      data: { type: JobType.import, bookId, importFormat: ImportFormat[type], url },
    });
    this.processor.enqueue(job);
    return job;
  }

  async findAllGroupedByState(type: JobType): Promise<JobsByState> {
    const jobs = await this.prisma.job.findMany({
      where: { type },
      orderBy: { createdAt: 'asc' },
    });
    return { pending: [], finished: [], ...Object.groupBy(jobs, (job) => job.state) };
  }
}
