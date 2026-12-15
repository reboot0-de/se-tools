/**
 * Core helper module for checking and invoking global `window` functions.
 * @module Core
 * @since 2.0.0
 */

/**
 * Core helper utilities for checking and invoking global `window` functions.
 * @since 2.0.0
 */
export class Core
{
  /**
   * Returns whether a callable function with the given name exists directly on `window`.
   *
   * NOTE: The function must exist directly on `window` and cannot be a nested property path.
   * @param {string} funcName - The name of the global function to check for.
   * @returns {boolean}
   * @static
   * @since 1.0.0
   * @example
   * ```js
   * if (Core.funcExists('onFollow')) {
   *   console.log('Follow handler is registered');
   * }
   * ```
   */
  static funcExists(funcName)
  {
    return typeof window !== 'undefined' && typeof window[funcName] === 'function';
  }

  /**
   * Checks whether a global function exists on `window` and invokes it with the given arguments.
   *
   * NOTE: The function must exist directly on `window` and cannot be a nested property path.
   * @param {string} funcName - The name of the global function to call.
   * @param {...any} params - Zero or more arguments to pass to the function.
   * @returns {any} The return value of the invoked function, or `undefined` if it does not exist.
   * @static
   * @since 1.0.0
   * @example
   * ```js
   * Core.callFunc('onCustomAlert', { user: 'reboot0', amount: 5 });
   * ```
   */
  static callFunc(funcName, ...params)
  {
    if (this.funcExists(funcName))
    {
      return window[funcName](...params);
    }
    return undefined;
  }
}

if (typeof window !== 'undefined')
{
  window.Core ??= Core;
}

export default Core;
