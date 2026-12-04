import { render } from 'lit';
import { drawCard } from '../src/draw/card';
import { buildModel } from '../src/model';
import type { Config, Hass } from '../src/types';
import { config, hass } from './fixtures';

export function draw(c: Config = config(), h: Hass = hass()) {
  const el = document.createElement('div');
  render(drawCard(buildModel(h, c), c), el);
  const q = (selector: string) => el.querySelector(selector);
  const texts = () =>
    [...el.querySelectorAll('text, .name')].map((t) => t.textContent?.replace(/\s+/g, ' ').trim());
  return { el, q, texts };
}
