import { Body, Controller, HttpCode, HttpStatus, Post } from '@nestjs/common';
import { ApiBadRequestResponse, ApiCreatedResponse, ApiTags } from '@nestjs/swagger';
import { ExportsService } from './exports.service.js';
import { CreateExportDto } from './jobs.dto.js';
import { JobsRoute } from './jobs.types.js';

@ApiTags(JobsRoute.EXPORTS)
@Controller(JobsRoute.EXPORTS)
export class ExportsController {
  constructor(private readonly exportsService: ExportsService) {}

  @Post()
  @HttpCode(HttpStatus.CREATED)
  @ApiCreatedResponse({ description: 'Export job queued with state "pending"' })
  @ApiBadRequestResponse({ description: 'Invalid payload' })
  create(@Body() createExportDto: CreateExportDto) {
    return this.exportsService.create(createExportDto);
  }
}
