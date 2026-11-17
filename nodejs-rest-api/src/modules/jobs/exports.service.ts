import { Injectable } from '@nestjs/common';
import { ExportFormat, JobType } from '../../generated/prisma/enums.js';
import { PrismaService } from '../../prisma/prisma.service.js';
import type { CreateExportDto } from './jobs.dto.js';

@Injectable()
export class ExportsService {
  constructor(private readonly prisma: PrismaService) {}

  async create(createExportDto: CreateExportDto) {
    const { bookId, type } = createExportDto;

    return await this.prisma.job.create({
      data: {
        type: JobType.export,
        bookId: bookId,
        exportFormat: ExportFormat[type],
      },
    });
  }
}
