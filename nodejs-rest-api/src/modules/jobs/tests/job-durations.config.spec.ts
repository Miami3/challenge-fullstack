import { ExportFormat, JobType } from '../../../generated/prisma/enums.js';
import { getJobDurationMs } from '../processing/job-durations.config.js';

describe('getJobDurationMs', () => {
  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it.each([
    [JobType.export, ExportFormat.epub, 10_000],
    [JobType.export, ExportFormat.pdf, 25_000],
    [JobType.import, null, 60_000],
  ])('%s/%s takes %i ms', (type, exportFormat, expected) => {
    expect(getJobDurationMs({ type, exportFormat })).toBe(expected);
  });

  it('applies JOB_DURATION_SCALE', () => {
    vi.stubEnv('JOB_DURATION_SCALE', '0.1');
    expect(getJobDurationMs({ type: JobType.import, exportFormat: null })).toBe(6_000);
  });

  it.each(['abc', '-1'])('falls back to scale 1 for invalid value %s', (value) => {
    vi.stubEnv('JOB_DURATION_SCALE', value);
    expect(getJobDurationMs({ type: JobType.import, exportFormat: null })).toBe(60_000);
  });
});
