import { LitElement, nothing } from 'lit';
import { resolveAction, type Gesture } from './actions';
import { normalizeConfig } from './config';
import { cardStyles, drawCard } from './draw/card';
import { buildModel } from './model';
import type { AreaName, Config, Hass, Model } from './types';

const HOLD_MS = 500;
const DOUBLE_TAP_MS = 250;

export class HeatPumpHouseCard extends LitElement {
  static styles = cardStyles;

  private _config?: Config;
  private _hass?: Hass;
  private _model?: Model;
  private _key = '';

  static getConfigElement(): HTMLElement {
    return document.createElement('heat-pump-house-card-editor');
  }

  static getStubConfig() {
    return { heating: {}, store: { type: 'tank' } };
  }

  setConfig(config: unknown) {
    this._config = normalizeConfig(config);
    this._key = '';
    this._refresh();
  }

  set hass(hass: Hass) {
    this._hass = hass;
    this.toggleAttribute('light', hass.themes?.darkMode === false);
    this._refresh();
  }

  getCardSize() {
    return 5;
  }

  /** Full width of whatever section it is in. */
  getGridOptions() {
    return { columns: 'full', min_columns: 6, rows: 'auto' };
  }

  /** Home Assistant sets hass on every state change anywhere: only redraw when the drawing would change. */
  private _refresh() {
    if (!this._config || !this._hass) return;
    const model = buildModel(this._hass, this._config);
    const key = JSON.stringify(model);
    if (key === this._key) return;
    this._key = key;
    this._model = model;
    this.requestUpdate();
  }

  protected render() {
    return this._model && this._config ? drawCard(this._model, this._config) : nothing;
  }

  protected createRenderRoot() {
    const root = super.createRenderRoot();
    this._listen(root as ShadowRoot);
    return root;
  }

  private _fire(type: string, detail: unknown) {
    this.dispatchEvent(new CustomEvent(type, { bubbles: true, composed: true, detail }));
  }

  private _gesture(area: AreaName, gesture: Gesture) {
    const action = this._config && resolveAction(this._config, area, gesture);
    if (action) this._fire('hass-action', action);
    return !!action;
  }

  /** One set of listeners on the shadow root, so a re-render in the middle of a press doesn't lose it. */
  private _listen(root: ShadowRoot) {
    let holdTimer: ReturnType<typeof setTimeout> | undefined;
    let tapTimer: ReturnType<typeof setTimeout> | undefined;
    let held = false;
    let lastTap: { area: AreaName | null; time: number } = { area: null, time: 0 };
    const closest = (ev: Event, selector: string) =>
      (ev.target as Element | null)?.closest?.<HTMLElement>(selector) ?? null;
    const areaOf = (ev: Event) =>
      closest(ev, '[data-area]')?.getAttribute('data-area') as AreaName | undefined;
    const cancelHold = () => clearTimeout(holdTimer);

    root.addEventListener('pointerdown', (ev) => {
      const area = areaOf(ev);
      held = false;
      if (!area) return;
      cancelHold();
      holdTimer = setTimeout(() => (held = this._gesture(area, 'hold')), HOLD_MS);
    });
    root.addEventListener('pointerup', cancelHold);
    root.addEventListener('pointercancel', cancelHold);
    root.addEventListener('contextmenu', (ev) => {
      if (areaOf(ev)) ev.preventDefault();
    });
    root.addEventListener('click', (ev) => {
      const area = areaOf(ev);
      if (!area) {
        const entityId = closest(ev, '[data-entity]')?.getAttribute('data-entity');
        if (entityId) this._fire('hass-more-info', { entityId });
        return;
      }
      if (held) {
        held = false;
        return;
      }
      if (!this._config || !resolveAction(this._config, area, 'double_tap')) {
        this._gesture(area, 'tap');
        return;
      }
      const time = Date.now();
      clearTimeout(tapTimer);
      if (lastTap.area === area && time - lastTap.time < DOUBLE_TAP_MS) {
        lastTap = { area: null, time: 0 };
        this._gesture(area, 'double_tap');
        return;
      }
      lastTap = { area, time };
      tapTimer = setTimeout(() => {
        lastTap = { area: null, time: 0 };
        this._gesture(area, 'tap');
      }, DOUBLE_TAP_MS);
    });
    root.addEventListener('keydown', (ev) => {
      const area = areaOf(ev);
      const key = (ev as KeyboardEvent).key;
      if (area && (key === 'Enter' || key === ' ')) {
        ev.preventDefault();
        this._gesture(area, 'tap');
      }
    });
  }
}
