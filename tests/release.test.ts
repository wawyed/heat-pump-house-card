import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

const workflow = (name: string) => readFileSync(`.github/workflows/${name}.yml`, 'utf8');

describe('release workflow', () => {
  it('starts only after the validation of a push to main has passed', () => {
    const release = workflow('release');
    const name = /^name: (.+)$/m.exec(workflow('hacs'))![1].trim();
    expect(release).toContain(`workflows: [${name}]`);
    expect(release).not.toMatch(/^ {2}push:/m);
    expect(release).toContain("github.event.workflow_run.conclusion == 'success'");
    // a pull request from a fork's main branch must never release
    expect(release).toContain("github.event.workflow_run.event == 'push'");
  });

  it('releases the commit that was validated', () => {
    const release = workflow('release');
    expect(release).toContain('ref: ${{ github.event.workflow_run.head_sha || github.sha }}');
    expect(release).toContain('target_commitish: ${{ github.event.workflow_run.head_sha || github.sha }}');
  });
});
