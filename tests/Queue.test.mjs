import { describe, it, beforeEach, afterEach } from 'node:test';
import assert from 'node:assert/strict';
import Queue from '../modules/Queue.mjs';
import { createMockWindow } from './helpers/mockDom.mjs';

describe('Queue', () =>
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

  it('supports positive and negative indexing including first() and last()', () =>
  {
    const q = new Queue();
    assert.equal(q.first(), null);
    assert.equal(q.last(), null);

    q.add('a');
    q.add('b');
    q.add('c');

    assert.equal(q.length(), 3);
    assert.equal(q.indexLength(), 2);
    assert.equal(q.first(), 'a');
    assert.equal(q.last(), 'c');
    assert.equal(q.get(-1), 'c');
    assert.equal(q.get(-2), 'b');
    assert.equal(q.get(-3), 'a');
    assert.equal(q.get(-4), null);
    assert.equal(q.get(3), null);
  });

  it('processFirst resolves immediately to false when empty or busy', async () =>
  {
    const q = new Queue();
    assert.equal(await q.processFirst(async () => {}), false);
  });

  it('processFirst unlocks queue and removes item even on rejection', async () =>
  {
    const q = new Queue();
    q.add('bad');
    q.add('good');

    await assert.rejects(
      () => q.processFirst(async () => { throw new Error('boom'); }),
      /boom/
    );

    assert.equal(q.ready(), true);
    assert.equal(q.length(), 1);
    assert.equal(q.first(), 'good');

    const processed = [];
    assert.equal(await q.processFirst(async (item) => { processed.push(item); }), true);
    assert.deepEqual(processed, ['good']);
    assert.equal(q.empty(), true);
  });

  it('processEach handles boolean true (SE_API.resumeQueue) and custom callbacks without throwing', async () =>
  {
    let resumed = 0;
    window.SE_API = { resumeQueue: () => { resumed += 1; } };

    const q = new Queue();
    q.add(1);
    q.add(2);

    const seen = [];
    await q.processEach(async (n) => { seen.push(n); }, 0, true);

    assert.deepEqual(seen, [1, 2]);
    assert.equal(resumed, 2);
    assert.equal(q.empty(), true);

    // Custom callback
    let customCalls = 0;
    q.add('x');
    await q.processEach(async () => {}, 0, () => { customCalls += 1; });
    assert.equal(customCalls, 1);
  });

  it('processEach picks up items added while processing without duplicate loops', async () =>
  {
    const q = new Queue();
    q.add('first');

    const seen = [];
    const run = q.processEach(async (item) =>
    {
      seen.push(item);
      if (item === 'first')
      {
        q.add('second');
        // Re-invoking processEach while busy should be a safe no-op
        await q.processEach(async () => { seen.push('duplicate'); });
      }
    });

    await run;
    assert.deepEqual(seen, ['first', 'second']);
  });

  it('create() produces independent Queue instances from both the class and an instance', () =>
  {
    const q1 = Queue.create();
    const q2 = q1.create();

    q1.add('only-in-q1');
    assert.equal(q1.length(), 1);
    assert.equal(q2.length(), 0);
  });
});
