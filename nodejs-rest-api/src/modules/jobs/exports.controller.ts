import { Body, Controller, Get, HttpCode, HttpStatus, Post } from '@nestjs/common';
import { ApiBadRequestResponse, ApiCreatedResponse, ApiOkResponse, ApiTags } from '@nestjs/swagger';
import { JobsService } from './jobs.service.js';
import { CreateExportDto } from './jobs.dto.js';
import { JobType } from '../../generated/prisma/enums.js';
import { JobsRoute } from './jobs.types.js';

@ApiTags(JobsRoute.EXPORTS)
@Controller(JobsRoute.EXPORTS)
export class ExportsController {
  constructor(private readonly jobsService: JobsService) {}

  @Post()
  @HttpCode(HttpStatus.CREATED)
  @ApiCreatedResponse({ description: 'Export job queued with state "pending"' })
  @ApiBadRequestResponse({ description: 'Invalid payload' })
  create(@Body() createExportDto: CreateExportDto) {
    return this.jobsService.createExport(createExportDto);
  }

  @Get()
  @ApiOkResponse({ description: 'Export jobs grouped by state: { pending: [...], finished: [...] }' })
  findAll() {
    return this.jobsService.findAllGroupedByState(JobType.export);
  }
}
