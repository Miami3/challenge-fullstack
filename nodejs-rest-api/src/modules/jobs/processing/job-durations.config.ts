import type { Job } from '../../../generated/prisma/client.js';
import { ExportFormat, JobType } from '../../../generated/prisma/enums.js';

export const EXPORT_DURATION_SECONDS: Record<ExportFormat, number> = {
  [ExportFormat.epub]: 10,
  [ExportFormat.pdf]: 25,
};

export const IMPORT_DURATION_SECONDS = 60;

/**
 * Optional multiplier (env `JOB_DURATION_SCALE`, default 1) so demos, tests and local runs
 * can go faster, e.g. `0.1` turns 60s into 6s. Invalid values fall back to 1.
 */
function getDurationScale(): number {
  const scale = Number(process.env.JOB_DURATION_SCALE ?? 1);
  return Number.isFinite(scale) && scale >= 0 ? scale : 1;
}

export function getJobDurationMs(job: Pick<Job, 'type' | 'exportFormat'>): number {
  const seconds =
    job.type === JobType.import ? IMPORT_DURATION_SECONDS : EXPORT_DURATION_SECONDS[job.exportFormat!];
  return seconds * 1000 * getDurationScale();
}
