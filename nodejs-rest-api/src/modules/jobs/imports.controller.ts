import { Body, Controller, Get, HttpCode, HttpStatus, Post } from '@nestjs/common';
import { ApiBadRequestResponse, ApiCreatedResponse, ApiOkResponse, ApiTags } from '@nestjs/swagger';
import { JobsService } from './jobs.service.js';
import { CreateImportDto } from './jobs.dto.js';
import { JobType } from '../../generated/prisma/enums.js';
import { JobsRoute } from './jobs.types.js';

@ApiTags(JobsRoute.IMPORTS)
@Controller(JobsRoute.IMPORTS)
export class ImportsController {
  constructor(private readonly jobsService: JobsService) {}

  @Post()
  @HttpCode(HttpStatus.CREATED)
  @ApiCreatedResponse({ description: 'Import job queued with state "pending"' })
  @ApiBadRequestResponse({ description: 'Invalid payload' })
  create(@Body() createImportDto: CreateImportDto) {
    return this.jobsService.createImport(createImportDto);
  }

  @Get()
  @ApiOkResponse({ description: 'Import jobs grouped by state: { pending: [...], finished: [...] }' })
  findAll() {
    return this.jobsService.findAllGroupedByState(JobType.import);
  }
}
