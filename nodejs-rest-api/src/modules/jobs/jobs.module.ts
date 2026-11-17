import { Module } from '@nestjs/common';
import { ExportsController } from './exports.controller.js';
import { ImportsController } from './imports.controller.js';
import { JobsService } from './jobs.service.js';

@Module({
  controllers: [ExportsController, ImportsController],
  providers: [JobsService],
})
export class JobsModule {}
