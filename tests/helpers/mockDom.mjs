/**
 * Lightweight browser-faithful DOM & Window mock for unit testing without external dependencies.
 */

export class MockStyleDeclaration
{
  constructor()
  {
    this._props = new Map();
  }

  get cssText()
  {
    return [...this._props.entries()].map(([k, v]) => `${k}: ${v};`).join(' ');
  }

  set cssText(val)
  {
    this._props.clear();
    if (typeof val !== 'string' || !val.trim()) { return; }
    for (const part of val.split(';'))
    {
      const idx = part.indexOf(':');
      if (idx === -1) { continue; }
      const prop = part.slice(0, idx).trim();
      const value = part.slice(idx + 1).trim();
      if (prop) { this._props.set(prop, value); }
    }
  }

  setProperty(prop, value)
  {
    this._props.set(prop, String(value));
  }

  getPropertyValue(prop)
  {
    // Matches real browser behavior: getPropertyValue requires kebab-case (or --custom-prop)
    if (!prop.startsWith('--') && /[A-Z]/.test(prop)) { return ''; }
    return this._props.get(prop) ?? '';
  }
}

function createStyleProxy()
{
  const decl = new MockStyleDeclaration();
  return new Proxy(decl, {
    get(target, prop)
    {
      if (prop in target)
      {
        const val = target[prop];
        return typeof val === 'function' ? val.bind(target) : val;
      }
      if (typeof prop === 'string')
      {
        if (prop.startsWith('--')) { return undefined; }
        const kebab = prop.replace(/([a-z0-9])([A-Z])/g, '$1-$2').toLowerCase();
        return target._props.get(kebab) ?? '';
      }
      return undefined;
    },
    set(target, prop, value)
    {
      if (prop === 'cssText')
      {
        target.cssText = value;
        return true;
      }
      if (typeof prop === 'string')
      {
        // Real browsers ignore direct bracket assignment for CSS custom properties
        if (prop.startsWith('--')) { return true; }
        const kebab = prop.replace(/([a-z0-9])([A-Z])/g, '$1-$2').toLowerCase();
        target._props.set(kebab, String(value));
        return true;
      }
      return false;
    },
  });
}

export class MockElement
{
  constructor(tagName, attrs = {})
  {
    this.nodeType = 1;
    this.nodeName = tagName.toUpperCase();
    this.tagName = this.nodeName;
    this.children = [];
    this._attributes = new Map();
    this._classes = new Set();
    this.dataset = {};
    this._style = createStyleProxy();
    this.innerText = '';
    this.innerHTML = '';
    this.src = '';
    this.srcset = '';
    this._volume = 1;
    this.loadCount = 0;

    for (const [k, v] of Object.entries(attrs))
    {
      this.setAttribute(k, v);
    }

    this.classList = {
      add: (...names) => names.forEach((n) => this._classes.add(n)),
      remove: (...names) => names.forEach((n) => this._classes.delete(n)),
      contains: (name) => this._classes.has(name),
    };
  }

  get style()
  {
    return this._style;
  }

  set style(val)
  {
    // Real browser behavior: assigning to element.style assigns String(val) to style.cssText
    this._style.cssText = String(val);
  }

  get volume()
  {
    return this._volume;
  }

  set volume(v)
  {
    if (v < 0 || v > 1 || Number.isNaN(v))
    {
      throw new RangeError('IndexSizeError: volume must be between 0 and 1');
    }
    this._volume = v;
  }

  load()
  {
    this.loadCount += 1;
  }

  appendChild(child)
  {
    this.children.push(child);
    return child;
  }

  setAttribute(name, value)
  {
    this._attributes.set(name, String(value));
    if (name === 'id') { this.id = String(value); }
    if (name === 'class')
    {
      this._classes = new Set(String(value).split(/\s+/).filter(Boolean));
    }
    if (name === 'src') { this.src = String(value); }
    if (name === 'srcset') { this.srcset = String(value); }
  }

  getAttribute(name)
  {
    return this._attributes.has(name) ? this._attributes.get(name) : null;
  }

  hasAttribute(name)
  {
    return this._attributes.has(name);
  }

  removeAttribute(name)
  {
    this._attributes.delete(name);
  }

  matchesSingle(selector)
  {
    const s = selector.trim();
    if (s.startsWith('#')) { return this.id === s.slice(1); }
    if (s.startsWith('.')) { return this._classes.has(s.slice(1)); }

    const attrMatch = /^([a-zA-Z0-9]*)\[([a-zA-Z0-9-]+)=['"]([^'"]*)['"]\]$/.exec(s);
    if (attrMatch)
    {
      const [, tag, attr, val] = attrMatch;
      if (tag && this.nodeName.toLowerCase() !== tag.toLowerCase()) { return false; }
      return this.getAttribute(attr) === val;
    }

    return this.nodeName.toLowerCase() === s.toLowerCase();
  }

  matches(selector)
  {
    return selector.split(',').some((part) => this.matchesSingle(part));
  }

  querySelectorAll(selector)
  {
    const results = [];
    const walk = (node) =>
    {
      for (const child of node.children)
      {
        if (child.matches(selector)) { results.push(child); }
        walk(child);
      }
    };
    walk(this);
    return results;
  }

  querySelector(selector)
  {
    return this.querySelectorAll(selector)[0] ?? null;
  }
}

export function createMockWindow()
{
  const listeners = new Map();
  const root = new MockElement('body');

  const doc = {
    body: root,
    querySelector: (sel) => root.querySelector(sel),
    querySelectorAll: (sel) => root.querySelectorAll(sel),
    createElement: (tag, attrs) => new MockElement(tag, attrs),
  };

  const win = {
    document: doc,
    navigator: {
      userAgent: 'Mozilla/5.0 Chrome/127.0.6533.120 Safari/537.36',
    },
    addEventListener(type, fn)
    {
      if (!listeners.has(type)) { listeners.set(type, new Set()); }
      listeners.get(type).add(fn);
    },
    removeEventListener(type, fn)
    {
      listeners.get(type)?.delete(fn);
    },
    dispatchEvent(typeOrEvent, payload)
    {
      const isEventObj = typeof typeOrEvent === 'object' && typeOrEvent !== null && typeof typeOrEvent.type === 'string';
      const type = isEventObj ? typeOrEvent.type : typeOrEvent;
      const eventArg = isEventObj ? typeOrEvent : payload;
      for (const fn of [...(listeners.get(type) ?? [])])
      {
        fn(eventArg);
      }
      return true;
    },
    getListenerCount(type)
    {
      return listeners.get(type)?.size ?? 0;
    },
    getComputedStyle(element)
    {
      if (!element || element.nodeType !== 1)
      {
        throw new TypeError("Failed to execute 'getComputedStyle' on 'Window': parameter 1 is not of type 'Element'.");
      }
      return element.style;
    },
  };

  return { window: win, document: doc, root };
}
