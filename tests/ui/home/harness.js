/** Just enough of a browser for the start screen and the map. */
import { createHome } from '../../../src/ui/home/index.js';
import { placeOf } from '../../../src/shared/campaign.js';

class Node {
  constructor(tag) {
    this.tagName = tag.toUpperCase();
    this.attributes = new Map();
    this.listeners = new Map();
    this.children = [];
    this.parent = null;
    this.className = '';
    this.textContent = '';
    this.hidden = false;
    this.style = {};
    this.onclick = null;
  }

  get classList() {
    const names = () => this.className.split(' ').filter(Boolean);
    const has = (name) => names().includes(name);
    const toggle = (name, on = !has(name)) => {
      this.className = [...names().filter((other) => other !== name), ...(on ? [name] : [])].join(' ');
    };
    return { contains: has, toggle, add: (name) => toggle(name, true), remove: (name) => toggle(name, false) };
  }

  setAttribute(name, value) {
    if (name === 'class') this.className = String(value);
    this.attributes.set(name, String(value));
  }
  getAttribute(name) { return this.attributes.get(name) ?? null; }
  removeAttribute(name) { this.attributes.delete(name); }
  addEventListener(type, listener) {
    this.listeners.set(type, [...(this.listeners.get(type) ?? []), listener]);
  }
  click(at = {}) {
    for (const listener of this.listeners.get('click') ?? []) listener({ target: this, ...at });
    this.onclick?.({ target: this, ...at });
  }

  appendChild(child) {
    child.remove();
    child.parent = this;
    this.children.push(child);
    return child;
  }
  append(...children) { children.forEach((child) => this.appendChild(child)); }
  replaceChildren(...children) {
    [...this.children].forEach((child) => child.remove());
    this.append(...children);
  }
  remove() {
    if (this.parent) this.parent.children = this.parent.children.filter((child) => child !== this);
    this.parent = null;
  }

  *walk() {
    yield this;
    for (const child of this.children) yield* child.walk();
  }
  focus() { globalThis.document.activeElement = this; }
  getBoundingClientRect() { return { left: 10, top: 20, width: 100, height: 150 }; }
  get clientWidth() { return 320; }
  get clientHeight() { return 480; }
}

function installDom() {
  const frames = [];
  globalThis.document = {
    createElement: (tag) => new Node(tag),
    createElementNS: (_space, tag) => new Node(tag),
    documentElement: new Node('html'),
    activeElement: null,
  };
  globalThis.window = {
    requestAnimationFrame: (run) => frames.push(run),
    cancelAnimationFrame: () => { frames.length = 0; },
    performance: { now: () => 0 },
    matchMedia: () => ({ matches: false }),
  };
  return frames;
}

/** A stage that draws nothing and writes down what it was asked. A guest is at x below 100. */
function fakeStage(log) {
  return {
    settled: false,
    lively: true,
    showPip(place, guests) { log.push(['showPip', place, guests]); },
    showHill(home) { log.push(['showHill', home]); },
    at: (x) => (x < 100 ? 'marmot' : null),
    act(key) { log.push(['act', key]); },
    setCalm() {},
    setExtraClear() {},
    setQuality(choice) { log.push(['setQuality', choice]); },
    update() { return true; },
    resize() {},
    dispose() {},
  };
}

/** The live levels `1` to `count`, each in the place of its part. */
export const levels = (count) => Array.from({ length: count }, (_, i) => ({ id: i + 1, place: placeOf(i + 1), dots: 1 }));
/** Level numbers `1` to `count`. */
export const upTo = (count) => Array.from({ length: count }, (_, i) => i + 1);

/**
 * The screens, with what they call written down.
 * @param {Partial<ReturnType<import('../../../src/contracts.js').HomeCallbacks['getState']>>} [state]
 * @param {{ noStage?: boolean, hill?: import('../../../src/ui/home/hill.js').HillScreen|null }} [device]
 */
export function open(state = {}, { noStage = false, hill } = {}) {
  const frames = installDom();
  const root = new Node('div');
  const now = {
    levels: levels(200), solved: [], feats: [], newest: null, muted: false, soundChosen: true,
    updateReady: false, ...state,
  };
  const calls = [];
  const drawn = [];
  /** What lies on the device's back button. */
  const layers = [];
  const call = (name) => (...args) => calls.push([name, ...args]);
  let view = null;
  const home = createHome(root, {
    getState: () => now,
    onPlay: call('play'),
    onSettings: call('settings'),
    onLanguage: call('language'),
    onSound: (muted) => {
      calls.push(['sound', muted]);
      Object.assign(now, { muted, soundChosen: true });
    },
    onUpdate: call('update'),
    onSfx: call('sfx'),
    // Only where a test says that the app can make hills.
    ...now.withMine ? { onMine: call('mine') } : {},
    onReadAloud: call('read'),
    canReadAloud: () => true,
    onSettled: call('settled'),
    onLayer: (kind, onBack) => {
      const layer = { kind, onBack };
      layers.push(layer);
      return () => {
        const at = layers.indexOf(layer);
        if (at >= 0) layers.splice(at, 1);
      };
    },
    createStage: () => {
      if (noStage) throw new Error('no second canvas');
      view = fakeStage(drawn);
      return view;
    },
  }, hill === undefined ? undefined : { hill });

  const all = () => [...root.walk()];
  const byClass = (name) => all().filter((node) => node.classList.contains(name));
  const keys = () => all().map((node) => node.getAttribute('data-key')).filter(Boolean);
  const find = (key) => all().find((node) => node.getAttribute('data-key') === key) ?? null;
  return {
    home,
    root,
    state: now,
    calls,
    drawn,
    layers,
    all,
    byClass,
    keys,
    find,
    tap: (key) => find(key).click(),
    called: (name) => calls.filter(([what]) => what === name),
    /** Every word on the screen. */
    words: (node = root) => [...node.walk()].map((each) => each.textContent).filter(Boolean),
    /** The device's back button: the topmost layer goes. */
    deviceBack() {
      layers.pop().onBack();
    },
    /** One frame of the screen. */
    frame(at = 100) {
      frames.splice(0).forEach((run) => run(at));
    },
    get view() { return view; },
  };
}
