import { describe, it, beforeEach, afterEach } from 'node:test';
import assert from 'node:assert/strict';
import Core from '../modules/Core.mjs';
import { createMockWindow } from './helpers/mockDom.mjs';

describe('Core', () =>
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

  it('funcExists returns true only for callable functions on window', () =>
  {
    window.myHandler = () => 'ok';
    window.notAFunction = { id: 'onFollow' };
    window.strValue = 'hello';

    assert.equal(Core.funcExists('myHandler'), true);
    assert.equal(Core.funcExists('notAFunction'), false);
    assert.equal(Core.funcExists('strValue'), false);
    assert.equal(Core.funcExists('missing'), false);
  });

  it('callFunc invokes window function with arguments and returns result', () =>
  {
    let received = null;
    window.greet = (a, b) =>
    {
      received = [a, b];
      return `${a} ${b}`;
    };

    const result = Core.callFunc('greet', 'hello', 'world');
    assert.deepEqual(received, ['hello', 'world']);
    assert.equal(result, 'hello world');
  });

  it('callFunc safely ignores missing or non-function properties', () =>
  {
    window.fakeFn = 123;
    assert.doesNotThrow(() => Core.callFunc('fakeFn', 1));
    assert.equal(Core.callFunc('doesNotExist'), undefined);
  });
});
