/**
 * FIFO queue module for sequentially processing asynchronous tasks.
 * @module Queue
 * @since 1.0.0
 */

/**
 * FIFO queue for sequentially processing asynchronous tasks (such as widget alerts or animations).
 *
 * When loaded in a browser, a default singleton instance is exposed on `window.Queue`.
 * Call `Queue.create()` whenever you need additional independent queue instances.
 * @since 1.0.0
 */
export class Queue
{
  /** @type {any[]} */
  #queue;
  /** @type {boolean} */
  #inUse;

  constructor()
  {
    this.#queue = [];
    this.#inUse = false;
  }

  /**
   * Creates and returns a new, independent {@link Queue} instance.
   *
   * Useful in browser widgets where `window.Queue` is already an initialized default instance
   * and you want additional separate queues (for example, one for alerts and one for chat).
   * @returns {Queue}
   * @since 2.0.0
   * @example
   * ```js
   * const chatQueue = Queue.create();
   * ```
   */
  create()
  {
    return new Queue();
  }

  /**
   * Creates and returns a new, independent {@link Queue} instance.
   * @returns {Queue}
   * @static
   * @since 2.0.0
   */
  static create()
  {
    return new Queue();
  }

  /**
   * Returns the number of elements currently in the queue.
   * @returns {number}
   * @since 1.0.0
   */
  length()
  {
    return this.#queue.length;
  }

  /**
   * Returns whether the queue is currently usable.
   * @returns {boolean}
   * @since 1.0.0
   */
  ready()
  {
    return this.#inUse === false;
  }

  /**
   * Returns whether the queue is currently empty.
   * @returns {boolean}
   * @since 1.0.0
   */
  empty()
  {
    return this.length() === 0;
  }

  /**
   * Returns the zero-based length for array operations. An empty queue still returns 0.
   *
   * A queue with 4 elements would return 3 as indexLength(), since queue[3] points to the 4th element.
   * @returns {number}
   * @since 1.0.0
   */
  indexLength()
  {
    const len = this.length();
    return len > 0 ? len - 1 : 0;
  }

  /**
   * Adds an element to the end of the queue.
   * @param {any} element - The element to add
   * @since 1.0.0
   */
  add(element)
  {
    this.#queue.push(element);
  }

  /**
   * Removes one or more elements from the queue, starting with the given index.
   * @param {number} index - The index to start removing elements from
   * @param {number} [deleteCount=1] - The number of elements to remove
   * @since 1.0.0
   */
  remove(index, deleteCount = 1)
  {
    if (!this.empty())
    {
      this.#queue.splice(index, deleteCount);
    }
  }

  /**
   * Removes the first element of the queue.
   * @since 1.0.0
   */
  removeFirst()
  {
    this.remove(0);
  }

  /**
   * Removes the last element of the queue.
   * @since 1.0.0
   */
  removeLast()
  {
    this.remove(-1);
  }

  /**
   * Returns the element at the given index, or `null` if the queue is empty or the index is out of bounds.
   *
   * Supports negative indices to count from the end (e.g., `-1` returns the last element).
   * @param {number} index - Zero-based index (positive or negative) of the element to retrieve.
   * @returns {any | null}
   * @since 1.0.0
   */
  get(index)
  {
    if (this.empty()) { return null; }
    if (index >= 0 && index <= this.indexLength()) { return this.#queue[index]; }
    if (index < 0 && Math.abs(index) <= this.length()) { return this.#queue[this.length() + index]; }

    return null;
  }

  /**
   * Returns the first element in the queue or null if it is empty.
   * @returns {any | null}
   * @since 1.0.0
   */
  first()
  {
    return this.get(0);
  }

  /**
   * Returns the last element in the queue or null if it is empty.
   * @returns {any | null}
   * @since 1.0.0
   */
  last()
  {
    return this.get(-1);
  }

  /**
   * Passes the first queue element to `promiseFunc` and removes it from the queue after the returned `Promise` settles.
   *
   * Resolves to `true` after the element is processed, or `false` immediately if the queue is empty or already busy.
   * @param {(element: any) => Promise<any> | any} promiseFunc - Async function executed with the first queue element.
   * @param {number} [delayAfter=0] - Milliseconds to wait after `promiseFunc` resolves before unlocking and resolving.
   * @param {(() => void) | boolean} [funcBeforeResolve] - Optional callback invoked before resolving, or `true` to call `SE_API.resumeQueue()`.
   * @returns {Promise<boolean>}
   * @since 1.0.0
   */
  processFirst(promiseFunc, delayAfter = 0, funcBeforeResolve)
  {
    if (this.empty() || !this.ready())
    {
      return Promise.resolve(false);
    }

    const first = this.first();
    this.#inUse = true;

    return new Promise((resolve, reject) =>
    {
      const finish = (/** @type {() => void} */ cb) =>
      {
        this.removeFirst();
        this.#inUse = false;

        if (typeof funcBeforeResolve === 'function')
        {
          funcBeforeResolve();
        }
        else if (funcBeforeResolve === true && typeof window !== 'undefined')
        {
          window.SE_API?.resumeQueue();
        }

        cb();
      };

      Promise.resolve()
        .then(() => promiseFunc(first))
        .then(() =>
        {
          if (delayAfter > 0)
          {
            setTimeout(() => finish(() => resolve(true)), delayAfter);
          }
          else
          {
            finish(() => resolve(true));
          }
        })
        .catch((err) =>
        {
          finish(() => reject(err));
        });
    });
  }

  /**
   * Sequentially processes every element in the queue with `promiseFunc` until the queue is empty.
   *
   * Safe to call multiple times when new items arrive while already processing; concurrent calls exit immediately while the active loop continues draining the queue.
   * @param {(element: any) => Promise<any> | any} promiseFunc - Async function executed for each queue element.
   * @param {number} [delayBetween=0] - Milliseconds to wait between processing cycles.
   * @param {(() => void) | boolean} [funcBeforeResolve=false] - Optional callback invoked after each element, or `true` to call `SE_API.resumeQueue()`.
   * @returns {Promise<void>}
   * @since 1.0.0
   * @example
   * ```js
   * Queue.add({ name: 'Alice' });
   * Queue.processEach(async (item) => {
   *   DOM.setText('#alert', `${item.name} subscribed!`);
   *   await new Promise((r) => setTimeout(r, 3000));
   * }, 500, true);
   * ```
   */
  async processEach(promiseFunc, delayBetween = 0, funcBeforeResolve = false)
  {
    if (!this.ready()) { return; }

    while (!this.empty())
    {
      try
      {
        const processed = await this.processFirst(promiseFunc, delayBetween, funcBeforeResolve);
        if (!processed) { break; }
      }
      catch (err)
      {
        console.error(err);
      }
    }
  }
}

if (typeof window !== 'undefined')
{
  window.Queue ??= new Queue();
}

export default Queue;
