import { describe, it, beforeEach, afterEach } from 'node:test';
import assert from 'node:assert/strict';
import Events from '../modules/Events.mjs';
import ECH0Events from '../modules/ECH0/Events.mjs';
import { createMockWindow } from './helpers/mockDom.mjs';

describe('ECH0Events (OBS / ECH0 custom event provider)', () =>
{
  let prevWindow;

  beforeEach(() =>
  {
    prevWindow = globalThis.window;
    globalThis.window = createMockWindow().window;
  });

  afterEach(() =>
  {
    globalThis.window = prevWindow;
  });

  it('bridges obs-message postMessage payloads to obsCustomEvent and invokes onECH0(name, data)', () =>
  {
    const received = [];
    window.onECH0 = (name, data) => received.push({ name, data });

    const events = new Events();
    const ech0 = new ECH0Events(events);

    assert.equal(events.hasProvider('ech0'), true);
    assert.equal(events.expectsEventName('ECH0'), true);
    // Should not needlessly attach StreamElements onEventReceived when only onECH0 is defined
    assert.equal(window.getListenerCount('onEventReceived'), 0);
    assert.equal(window.getListenerCount('message'), 1);
    assert.equal(window.getListenerCount('obsCustomEvent'), 1);

    // Non-matching postMessage payloads are ignored
    window.dispatchEvent('message', {
      data: { listener: 'other-message', event: { name: 'ignored' } },
    });
    assert.equal(received.length, 0);

    // Matching obs-message payload bridges through obsCustomEvent and parses JSON string data
    window.dispatchEvent('message', {
      data: {
        listener: 'obs-message',
        event: {
          name: 'update-theme',
          data: JSON.stringify({ theme: 'dark', background: 'transparent' }),
        },
      },
    });

    assert.deepEqual(received, [
      {
        name: 'update-theme',
        data: { theme: 'dark', background: 'transparent' },
      },
    ]);

    ech0.unregisterListeners();
  });

  it('handles direct obsCustomEvent dispatches with JSON strings, objects, empty data, and invalid JSON safely', () =>
  {
    const received = [];
    window.onECH0 = (name, data) => received.push({ name, data });

    const events = new Events();
    new ECH0Events(events);

    // Empty / omitted data defaults to {}
    window.dispatchEvent(new CustomEvent('obsCustomEvent', {
      detail: { name: 'ping' },
    }));

    // Already-parsed object data passes through intact
    window.dispatchEvent(new CustomEvent('obsCustomEvent', {
      detail: { name: 'direct-obj', data: { count: 3, items: ['a', 'b'] } },
    }));

    // Arbitrary JSON string (nested object)
    window.dispatchEvent(new CustomEvent('obsCustomEvent', {
      detail: { name: 'nested-json', data: '{"user":{"id":42},"enabled":true}' },
    }));

    // Malformed JSON falls back to {} instead of throwing
    assert.doesNotThrow(() =>
    {
      window.dispatchEvent(new CustomEvent('obsCustomEvent', {
        detail: { name: 'broken-json', data: '{not-valid-json' },
      }));
    });

    assert.deepEqual(received, [
      { name: 'ping', data: {} },
      { name: 'direct-obj', data: { count: 3, items: ['a', 'b'] } },
      { name: 'nested-json', data: { user: { id: 42 }, enabled: true } },
      { name: 'broken-json', data: {} },
    ]);

    events.unregister('ech0');
  });

  it('attaches and detaches listeners cleanly on refresh() and unregister()', () =>
  {
    const events = new Events();
    new ECH0Events(events);

    // No window.onECH0 yet -> zero window listeners attached
    assert.equal(window.getListenerCount('message'), 0);
    assert.equal(window.getListenerCount('obsCustomEvent'), 0);

    // Dynamically define window.onECH0 and refresh
    const calls = [];
    window.onECH0 = (name, data) => calls.push([name, data]);
    events.refresh();

    assert.equal(window.getListenerCount('message'), 1);
    assert.equal(window.getListenerCount('obsCustomEvent'), 1);

    window.dispatchEvent(new CustomEvent('obsCustomEvent', {
      detail: { name: 'hello', data: '{"ok":true}' },
    }));
    assert.deepEqual(calls, [['hello', { ok: true }]]);

    // Unregistering provider detaches both listeners
    assert.equal(events.unregister('ech0'), true);
    assert.equal(window.getListenerCount('message'), 0);
    assert.equal(window.getListenerCount('obsCustomEvent'), 0);
  });
});
