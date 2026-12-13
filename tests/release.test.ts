import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

import { releaseNotes } from '../scripts/release-notes.mjs';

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

describe('release notes', () => {
  const read = (f: string) => readFileSync(f, 'utf8');
  const log = '# Changelog\n\n## 1.1.0\n\n- New thing.\n\n## 1.0.0\n\n- First.\n';
  it('are the section for that version only', () => {
    expect(releaseNotes('1.1.0', log)).toBe('- New thing.');
    expect(releaseNotes('1.0.0', log.replace(/\n/g, '\r\n'))).toBe('- First.');
  });
  it('are required: a version without a section, or with an empty one, is an error', () => {
    expect(() => releaseNotes('1.2.0', log)).toThrow(/1\.2\.0/);
    expect(() => releaseNotes('1.1.0', '## 1.1.0\n\n## 1.0.0\n- First.')).toThrow(/1\.1\.0/);
  });
  it('exist for the current version, so a missing entry fails before anything is published', () => {
    const { version } = JSON.parse(read('package.json'));
    expect(releaseNotes(version, read('CHANGELOG.md'))).not.toBe('');
  });
  it('are what the release is published with', () => {
    const release = workflow('release');
    expect(release).toContain('node scripts/release-notes.mjs > release-notes.md');
    expect(release).toContain('body_path: release-notes.md');
  });
});
