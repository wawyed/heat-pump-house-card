import { describe, expect, it } from 'vitest';
import { isNewer } from '../scripts/version-check.mjs';

describe('version check', () => {
  it('the first release needs no tags', () => expect(isNewer('1.0.0', [])).toBe(true));
  it('an already tagged version is not newer', () => expect(isNewer('1.0.0', ['v1.0.0'])).toBe(false));
  it('compares numbers, not text', () => expect(isNewer('1.0.10', ['v1.0.9'])).toBe(true));
  it('compares with the highest tag and ignores other tags', () => {
    expect(isNewer('1.0.0', ['v1.0.1', 'latest'])).toBe(false);
    expect(isNewer('2.0.0', ['latest', 'v1.9.9', 'v1.10.0'])).toBe(true);
  });
});
