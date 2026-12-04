import { readdirSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { parse } from 'yaml';
import { normalizeConfig } from '../src/config';
import { AREA_NAMES, ENTITY_KEYS } from '../src/types';

const files = [
  'README.md',
  ...readdirSync('docs')
    .filter((f) => f.endsWith('.md'))
    .map((f) => `docs/${f}`),
];
const read = (f: string) => readFileSync(f, 'utf8');
const examples = files.flatMap((file) =>
  [...read(file).matchAll(/```yaml\r?\n([\s\S]*?)```/g)]
    .map((m) => m[1])
    .filter((yaml) => yaml.includes('custom:heat-pump-house-card'))
    .map((yaml, i) => [`${file} #${i + 1}`, yaml]),
);

describe('documentation', () => {
  it('has examples to check', () => expect(examples.length).toBeGreaterThanOrEqual(6));
  it.each(examples)('%s is a valid config with known keys', (_name, yaml) => {
    const raw = parse(yaml);
    expect(() => normalizeConfig(raw)).not.toThrow();
    for (const key of Object.keys(raw.entities ?? {})) expect(ENTITY_KEYS).toContain(key);
    for (const key of Object.keys(raw.areas ?? {})) expect(AREA_NAMES).toContain(key);
  });
  it('the README images have full addresses, so they show outside GitHub', () => {
    const links = [...read('README.md').matchAll(/!\[[^\]]*\]\(([^)]+)\)/g)].map((m) => m[1]);
    expect(links.length).toBeGreaterThan(0);
    for (const link of links) expect(link).toMatch(/^https:\/\//);
  });
  it('the README leaves the install steps out of the Marketplace listing', () => {
    const readme = read('README.md');
    const shown = readme.replace(
      /<!-- ha-marketplace:exclude-start -->[\s\S]*?<!-- ha-marketplace:exclude-end -->/g,
      '',
    );
    expect(readme).toContain('## Install');
    expect(shown).not.toContain('## Install');
    expect(shown).toContain('## Minimum config');
  });
  it('documents every entity key and area', () => {
    const configuration = read('docs/configuration.md');
    for (const key of [...ENTITY_KEYS, ...AREA_NAMES]) expect(configuration).toContain(`\`${key}\``);
  });
});
