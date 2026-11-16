import { Controller, Get } from '@nestjs/common';
import { ApiOkResponse, ApiServiceUnavailableResponse } from '@nestjs/swagger';
import { AppService } from './app.service.js';

@Controller()
export class AppController {
  constructor(
    private readonly appService: AppService,
  ) {}

  @Get('health')
  @ApiOkResponse({ description: 'Service and database are up' })
  @ApiServiceUnavailableResponse({ description: 'Database is unreachable' })
  async health() {
    return this.appService.healthCheck();
  }
}
