import { Module } from '@nestjs/common';
import { ExportsController } from './exports.controller.js';
import { ImportsController } from './imports.controller.js';
import { JobsService } from './jobs.service.js';
import { JobProcessor } from './processing/job-processor.js';
import { TimerJobProcessor } from './processing/timer-job-processor.js';

@Module({
  controllers: [ExportsController, ImportsController],
  providers: [JobsService, { provide: JobProcessor, useClass: TimerJobProcessor }],
})
export class JobsModule {}
