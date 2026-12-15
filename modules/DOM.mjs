/**
 * Static DOM querying, styling, class, media, and attribute manipulation module.
 * @module DOM
 * @since 1.0.0
 */
import Utils from './Utils.mjs';

/**
 * Applies a single CSS property to an HTMLElement, handling both standard properties and CSS custom properties (`--*`).
 * Passing `null` or `undefined` clears the inline property.
 * @param {HTMLElement} elem
 * @param {string} property
 * @param {string | number | null | undefined} value
 */
function applyCSSProperty(elem, property, value)
{
  if (!Utils.allset(elem?.style, property)) { return; }

  const normalized = value == null ? '' : String(value);

  if (property.startsWith('--'))
  {
    if (normalized === '' && typeof elem.style.removeProperty === 'function')
    {
      elem.style.removeProperty(property);
    }
    else
    {
      elem.style.setProperty(property, normalized);
    }
  }
  else
  {
    const camelProp = property.includes('-') ? Utils.kebabCaseToCamelCase(property) : property;
    elem.style[/** @type {any} */ (camelProp)] = normalized;
  }
}

/**
 * Normalizes a `data-*` attribute key (e.g., `'data-msg-id'` or `'msg-id'`) to its `dataset` camelCase key (`'msgId'`).
 * @param {string} dataName
 * @returns {string}
 */
function normalizeDataKey(dataName)
{
  if (!Utils.isString(dataName)) { return ''; }
  const stripped = dataName.startsWith('data-') ? dataName.slice(5) : dataName;
  return stripped.includes('-') ? Utils.kebabCaseToCamelCase(stripped) : stripped;
}

/**
 * Static DOM querying, styling, class, media, and attribute manipulation helpers.
 * @since 1.0.0
 */
export class DOM
{
  /**
   * Finds and returns the first matching Node in the document.
   *
   * Returns either an `Element` or `null` if nothing was found.
   * @param {string} selector - The selector can be any valid CSS-selector, but no Element.
   * @param {Element | null} [inElement=null] - You can pass an HTMLElement as second parameter to perform the query only on that element.
   * @returns {Element | null}
   * @static
   * @since 1.0.0
   */
  static find(selector, inElement = null)
  {
    return (inElement === null) ? document.querySelector(selector) : inElement.querySelector(selector);
  }

  /**
   * Finds and returns all matching Nodes in the document.
   *
   * Always returns a `NodeListOf<Element>`. If no matches were found, this list will be empty.
   * @param {string} selector - The selector can be any valid CSS-selector, but no Element.
   * @param {Element | null} [inElement=null] - You can pass an HTMLElement as second parameter to perform the query only on that element.
   * @returns {NodeListOf<Element>}
   * @static
   * @since 1.0.0
   */
  static findAll(selector, inElement = null)
  {
    return (inElement === null) ? document.querySelectorAll(selector) : inElement.querySelectorAll(selector);
  }

  /**
   * Finds and returns all matching Nodes in the document.
   *
   * Returns a `NodeListOf<Element>` or `null` if no matches were found.
   *
   * This is an alternative to {@link DOM.findAll}, in case you want the same `null` return value on non-matching selectors as {@link DOM.find}.
   * @param {string} selector - The selector can be any valid CSS-selector, but no Element.
   * @param {Element | null} [inElement=null] - You can pass an HTMLElement as second parameter to perform the query only on that element.
   * @returns {NodeListOf<Element> | null}
   * @static
   * @since 1.0.0
   */
  static findAllOrNull(selector, inElement = null)
  {
    const find = DOM.findAll(selector, inElement);
    return (find.length > 0) ? find : null;
  }

  /**
   * Finds the first matching `Element` for the selector and executes the given function with it as parameter.
   *
   * If no matching element was found, the function will not be executed.
   *
   * Make sure your given function expects the passed `Element` as parameter.
   * @param {string | Element} selector - The selector can either be a valid CSS-selector or a DOM-Element.
   * @param {(element: Element) => void} exec - The function to execute with the found element as first parameter.
   * @static
   * @since 1.0.0
   */
  static onFirst(selector, exec)
  {
    const element = DOM.isHTMLElement(selector)
      ? /** @type {Element} */ (selector)
      : DOM.find(/** @type {string} */ (selector));
    if (element !== null) { exec(element); }
  }

  /**
   * Finds matching elements for the selector (or accepts a single `Element` / `NodeList`) and executes the given function on each `Element`.
   *
   * These will execute sequentially, not all at once.
   *
   * If no matches were found, the function will not be executed.
   * @param {string | Element | NodeListOf<Element> | Element[]} selector - A valid CSS-selector, a single DOM Element, or a list of Elements.
   * @param {(element: Element) => void} exec - The function to execute on each element.
   * @static
   * @since 1.0.0
   */
  static onEach(selector, exec)
  {
    if (DOM.isHTMLElement(selector))
    {
      exec(/** @type {Element} */ (selector));
      return;
    }

    const elements = (typeof selector === 'string') ? DOM.findAll(selector) : selector;
    if (elements != null && typeof /** @type {any} */ (elements)[Symbol.iterator] === 'function')
    {
      for (const element of /** @type {Iterable<Element>} */ (elements))
      {
        exec(element);
      }
    }
  }

  /**
   * Returns whether the passed Node is an Element node.
   * @param {any} node - The Node object to check. Cannot be a selector.
   * @returns {boolean}
   * @static
   * @since 1.0.0
   */
  static isHTMLElement(node)
  {
    return node?.nodeType === 1;
  }

  /**
   * Returns whether the passed Element is an audio element.
   * @param {any} element - The Element to check. Cannot be a selector.
   * @returns {boolean}
   * @static
   * @since 1.0.0
   */
  static isAudioElement(element)
  {
    return DOM.isHTMLElement(element) && element.nodeName?.toLowerCase() === 'audio';
  }

  /**
   * Returns whether the passed Element is an img element.
   * @param {any} element - The Element to check. Cannot be a selector.
   * @returns {boolean}
   * @static
   * @since 1.0.0
   */
  static isImgElement(element)
  {
    return DOM.isHTMLElement(element) && element.nodeName?.toLowerCase() === 'img';
  }

  /**
   * Returns whether the passed Element is a picture element.
   * @param {any} element - The Element to check. Cannot be a selector.
   * @returns {boolean}
   * @static
   * @since 1.0.0
   */
  static isPictureElement(element)
  {
    return DOM.isHTMLElement(element) && element.nodeName?.toLowerCase() === 'picture';
  }

  /**
   * Returns whether the passed Element is either an img or picture element.
   * @param {any} element - The Element to check. Cannot be a selector.
   * @returns {boolean}
   * @static
   * @since 1.0.0
   */
  static isImageElement(element)
  {
    return DOM.isImgElement(element) || DOM.isPictureElement(element);
  }

  /**
   * Returns whether the passed Element is a video element.
   * @param {any} element - The Element to check. Cannot be a selector.
   * @returns {boolean}
   * @static
   * @since 1.0.0
   */
  static isVideoElement(element)
  {
    return DOM.isHTMLElement(element) && element.nodeName?.toLowerCase() === 'video';
  }

  /**
   * Returns whether the passed Element is any type of media-node. This can either be an image, a video or an audio element.
   *
   * Checks for {@link DOM.isAudioElement}, {@link DOM.isImageElement} and {@link DOM.isVideoElement} internally.
   * @param {any} element - The Element to check. Cannot be a selector.
   * @returns {boolean}
   * @static
   * @since 1.0.0
   */
  static isMediaElement(element)
  {
    return DOM.isAudioElement(element) || DOM.isImageElement(element) || DOM.isVideoElement(element);
  }

  /**
   * Updates the src attribute for image, audio and video elements.
   *
   * If an element has multiple sources for different types defined, only the matching type will be updated.
   *
   * The most commonly used types are `video/mp4`, `video/webm`, `audio/mpeg` & `audio/ogg` depending on the type of media you want to change.
   *
   * If the media-type mismatches the element-type (e.g. you try to update an audio source to `video/mpeg`) the function will exit without changing anything.
   * @param {string | Element} selector - The selector can either be a valid CSS-selector or a DOM-Element.
   * @param {string} newSrc - The new source URL for the element
   * @param {string} [type=""] - Can be set to only update the matching source tags.
   * @static
   * @since 1.0.0
   */
  static updateSrc(selector, newSrc, type = '')
  {
    const element = DOM.isHTMLElement(selector)
      ? /** @type {Element} */ (selector)
      : DOM.find(/** @type {string} */ (selector));

    if (DOM.isImgElement(element)) { DOM.updateImgSrc(/** @type {HTMLImageElement} */ (element), newSrc); }
    else if (DOM.isPictureElement(element)) { DOM.updatePictureSrc(/** @type {HTMLPictureElement} */ (element), newSrc, type); }
    else if (DOM.isAudioElement(element)) { DOM.updateAudioSrc(/** @type {HTMLAudioElement} */ (element), newSrc, type); }
    else if (DOM.isVideoElement(element)) { DOM.updateVideoSrc(/** @type {HTMLVideoElement} */ (element), newSrc, type); }
  }

  /**
   * Updates the src attribute of an `<img>` directly.
   *
   * NOTE: This is part of {@link DOM.updateSrc} and should not be called directly unless you have already validated the element.
   * @param {HTMLImageElement} element - The DOM-Element you want to update the source of.
   * @param {string} newSrc - The new source URL for the element
   * @static
   * @since 1.0.0
   */
  static updateImgSrc(element, newSrc)
  {
    if (element && element.src !== newSrc) { element.src = newSrc; }
  }

  /**
   * Updates the `<source>` children of a `<picture>` directly, depending on the given media query.
   *
   * NOTE: This is part of {@link DOM.updateSrc} and should not be called directly unless you have already validated the element.
   * @param {HTMLPictureElement} element - The DOM-Element you want to update the source of.
   * @param {string} newSrc - The new source URL for the element
   * @param {string} [media=""] - Can be set to only update the matching source tags.
   * @static
   * @since 1.0.0
   */
  static updatePictureSrc(element, newSrc, media = '')
  {
    let selector = 'source';
    if (media !== '')
    {
      const mediaQuery = media.includes('(') ? media : `(${media})`;
      selector = `source[media='${mediaQuery}']`;
    }

    const source = /** @type {HTMLSourceElement | null} */ (DOM.find(selector, element));
    if (source !== null && source.srcset !== newSrc)
    {
      source.srcset = newSrc;
    }
  }

  /**
   * Updates the `<source>` child or `src` attribute of an `<audio>` element directly, depending on the given media-type.
   *
   * NOTE: This is part of {@link DOM.updateSrc} and should not be called directly unless you have already validated the element.
   * @param {HTMLAudioElement} element - The DOM-Element you want to update the source of.
   * @param {string} newSrc - The new source URL for the element
   * @param {string} [type=""] - Can be set to only update the matching source tags.
   * @static
   * @since 1.0.0
   */
  static updateAudioSrc(element, newSrc, type = '')
  {
    if (type !== '' && (!Utils.isString(type) || !type.startsWith('audio/'))) { return; }

    const source = /** @type {HTMLSourceElement | null} */ (DOM.find(type === '' ? 'source' : `source[type='${type}']`, element));
    if (source !== null)
    {
      if (source.src !== newSrc)
      {
        source.src = newSrc;
        if (typeof element.load === 'function') { element.load(); }
      }
    }
    else if (type === '' && element.src !== newSrc)
    {
      element.src = newSrc;
      if (typeof element.load === 'function') { element.load(); }
    }
  }

  /**
   * Updates the `<source>` child or `src` attribute of a `<video>` element directly, depending on the given media-type.
   *
   * NOTE: This is part of {@link DOM.updateSrc} and should not be called directly unless you have already validated the element.
   * @param {HTMLVideoElement} element - The DOM-Element you want to update the source of.
   * @param {string} newSrc - The new source URL for the element
   * @param {string} [type=""] - Can be set to only update the matching source tags.
   * @static
   * @since 1.0.0
   */
  static updateVideoSrc(element, newSrc, type = '')
  {
    if (type !== '' && (!Utils.isString(type) || !type.startsWith('video/'))) { return; }

    const source = /** @type {HTMLSourceElement | null} */ (DOM.find(type === '' ? 'source' : `source[type='${type}']`, element));
    if (source !== null)
    {
      if (source.src !== newSrc)
      {
        source.src = newSrc;
        if (typeof element.load === 'function') { element.load(); }
      }
    }
    else if (type === '' && element.src !== newSrc)
    {
      element.src = newSrc;
      if (typeof element.load === 'function') { element.load(); }
    }
  }

  /**
   * Sets the volume for matching `<audio>` and `<video>` elements.
   * @param {string | Element | NodeListOf<Element> | Element[]} selector - A valid CSS-selector, DOM-Element, or list of Elements.
   * @param {number} volume - The volume as a number between 0 and 100 (clamped automatically).
   * @static
   * @since 1.0.0
   */
  static setVolume(selector, volume)
  {
    const clamped = Math.min(1, Math.max(0, volume / 100));
    DOM.onEach(selector, (element) =>
    {
      if (DOM.isAudioElement(element) || DOM.isVideoElement(element))
      {
        /** @type {HTMLMediaElement} */ (element).volume = clamped;
      }
    });
  }

  /**
   * Adds one or more classes to the element(s) matching the selector.
   * @param {string | Element | NodeListOf<Element> | Element[]} selector - A valid CSS-selector, DOM-Element, or list of Elements.
   * @param {string | string[]} newClass - Can either be a string if you only want to add one class or an array if you want to add multiple.
   * @static
   * @since 1.0.0
   */
  static addClass(selector, newClass)
  {
    DOM.onEach(selector, (elem) =>
    {
      if (Array.isArray(newClass))
      {
        elem.classList.add(...newClass);
      }
      else
      {
        elem.classList.add(newClass);
      }
    });
  }

  /**
   * Removes one or more classes from the element(s) matching the selector.
   * @param {string | Element | NodeListOf<Element> | Element[]} selector - A valid CSS-selector, DOM-Element, or list of Elements.
   * @param {string | string[]} remClass - Can either be a string, if you only want to remove one class, or an array if you want to remove multiple.
   * @static
   * @since 1.0.0
   */
  static removeClass(selector, remClass)
  {
    DOM.onEach(selector, (elem) =>
    {
      if (Array.isArray(remClass))
      {
        elem.classList.remove(...remClass);
      }
      else
      {
        elem.classList.remove(remClass);
      }
    });
  }

  /**
   * Removes one or more classes from the element(s) matching the selector and then adds one or more classes afterward.
   *
   * Shorter form of {@link DOM.removeClass} and {@link DOM.addClass} on the same element/selector.
   * @param {string | Element | NodeListOf<Element> | Element[]} selector - A valid CSS-selector, DOM-Element, or list of Elements.
   * @param {string | string[]} remClass - Class name or array of class names to remove.
   * @param {string | string[]} newClass - Class name or array of class names to add.
   * @static
   * @since 1.0.0
   */
  static swapClass(selector, remClass, newClass)
  {
    DOM.removeClass(selector, remClass);
    DOM.addClass(selector, newClass);
  }

  /**
   * Finds all matching elements for the given selector and replaces their text content with the `text` parameter.
   * @param {string | Element | NodeListOf<Element> | Element[]} selector - A valid CSS-selector, DOM-Element, or list of Elements.
   * @param {string} text - The new text to insert.
   * @static
   * @since 1.0.0
   */
  static setText(selector, text)
  {
    DOM.onEach(selector, (elem) => { /** @type {HTMLElement} */ (elem).innerText = text; });
  }

  /**
   * Finds all matching elements for the given selector and replaces their `innerHTML` with the `htmlString` parameter.
   * NOTE: Only use this method if you need to render trusted HTML-content. For names and user-generated messages, please use {@link DOM.setText} instead.
   * @param {string | Element | NodeListOf<Element> | Element[]} selector - A valid CSS-selector, DOM-Element, or list of Elements.
   * @param {string} htmlString - The new HTML to insert.
   * @static
   * @since 1.0.0
   */
  static setHTML(selector, htmlString)
  {
    DOM.onEach(selector, (elem) => { elem.innerHTML = htmlString; });
  }

  /**
   * Returns either the computed CSS-property of the first matching element as string or null if no element was found.
   *
   * If you pass `"*"` as property, this function will return the whole `CSSStyleDeclaration` object instead.
   *
   * NOTE: Most properties return a string value with their corresponding CSS unit (e.g., `"16px"`).
   *
   * See {@link DOM.getCSSInt} or {@link DOM.getCSSFloat} if you want to return a numeric value.
   * @param {string | Element} selector - The selector can either be a valid CSS-selector or a DOM-Element.
   * @param {string} [property='*'] - The property to return the computed value of. Defaults to `'*'`.
   * @param {string | null} [pseudoElement=null] - Can be used to get properties of pseudo-elements like `:after` or `:before`.
   * @returns {string | CSSStyleDeclaration | null}
   * @static
   * @since 1.0.0
   */
  static getCSS(selector, property = '*', pseudoElement = null)
  {
    const element = DOM.isHTMLElement(selector)
      ? /** @type {Element} */ (selector)
      : DOM.find(/** @type {string} */ (selector));

    if (!element || !Utils.isset(property)) { return null; }

    const computed = window.getComputedStyle(element, pseudoElement);
    if (property === '*') { return computed; }

    const cssProp = property.startsWith('--') ? property : Utils.camelCaseToKebabCase(property);
    return Utils.isset(computed) ? computed.getPropertyValue(cssProp) : null;
  }

  /**
   * Returns the computed CSS property of the first matching element parsed as an integer, or `null` if not found or not numeric.
   * @param {string | Element} selector - A valid CSS selector or a DOM element.
   * @param {string} property - The CSS property to read.
   * @param {string | null} [pseudoElement=null] - Optional pseudo-element (e.g., `":before"`).
   * @returns {number | null}
   * @static
   * @since 1.0.0
   */
  static getCSSInt(selector, property, pseudoElement = null)
  {
    const value = DOM.getCSS(selector, property, pseudoElement);
    if (typeof value !== 'string' || value === '') { return null; }
    const parsed = parseInt(value, 10);
    return Number.isNaN(parsed) ? null : parsed;
  }

  /**
   * Returns the computed CSS property of the first matching element parsed as a floating-point number, or `null` if not found or not numeric.
   * @param {string | Element} selector - A valid CSS selector or a DOM element.
   * @param {string} property - The CSS property to read.
   * @param {string | null} [pseudoElement=null] - Optional pseudo-element (e.g., `":before"`).
   * @returns {number | null}
   * @static
   * @since 1.0.0
   */
  static getCSSFloat(selector, property, pseudoElement = null)
  {
    const value = DOM.getCSS(selector, property, pseudoElement);
    if (typeof value !== 'string' || value === '') { return null; }
    const parsed = parseFloat(value);
    return Number.isNaN(parsed) ? null : parsed;
  }

  /**
   * Sets the value for a given style property on matching elements.
   *
   * The value should be a string with units, and you can only change one property. Passing `""`, `null`, or `undefined` clears the inline property. To update multiple properties at once see {@link DOM.mergeCSS} or {@link DOM.setCSS}.
   * @param {string | Element | NodeListOf<Element> | Element[]} selector - A valid CSS-selector, DOM-Element, or list of Elements.
   * @param {string} property - The property name you want to change (supports camelCase, kebab-case, and `--custom-properties`).
   * @param {string | number | null | undefined} value - The property value you want to set.
   * @static
   * @since 1.0.0
   */
  static setCSSProp(selector, property, value)
  {
    DOM.onEach(selector, (elem) =>
    {
      applyCSSProperty(/** @type {HTMLElement} */ (elem), property, value);
    });
  }

  /**
   * Merges multiple CSS-properties into existing style declarations on matching elements.
   *
   * The passed object should have the form of `{ "propName1": "newValueWithUnit", "prop2": "123px", ... }`.
   * @param {string | Element | NodeListOf<Element> | Element[]} selector - A valid CSS-selector, DOM-Element, or list of Elements.
   * @param {Record<string, string | number | null | undefined>} cssObj - Object with key-value pairs of properties you want to update.
   * @static
   * @since 1.0.0
   */
  static mergeCSS(selector, cssObj)
  {
    if (!cssObj || typeof cssObj !== 'object') { return; }

    DOM.onEach(selector, (elem) =>
    {
      for (const [prop, value] of Object.entries(cssObj))
      {
        applyCSSProperty(/** @type {HTMLElement} */ (elem), prop, value);
      }
    });
  }

  /**
   * Sets all inline CSS-properties on matching elements.
   *
   * Accepts either an object `{ "propName1": "newValueWithUnit", ... }` or a raw CSS string.
   *
   * NOTE: This will completely overwrite all existing inline CSS declarations.
   * @param {string | Element | NodeListOf<Element> | Element[]} selector - A valid CSS-selector, DOM-Element, or list of Elements.
   * @param {Record<string, string | number | null | undefined> | string} cssObj - Object of CSS property pairs or a CSS string.
   * @static
   * @since 1.0.0
   */
  static setCSS(selector, cssObj)
  {
    DOM.onEach(selector, (elem) =>
    {
      const htmlElem = /** @type {HTMLElement} */ (elem);
      if (typeof cssObj === 'string')
      {
        htmlElem.style.cssText = cssObj;
      }
      else if (cssObj && typeof cssObj === 'object')
      {
        htmlElem.style.cssText = '';
        for (const [prop, value] of Object.entries(cssObj))
        {
          applyCSSProperty(htmlElem, prop, value);
        }
      }
    });
  }

  /**
   * Returns whether the matching element has the given attribute defined.
   *
   * Returns true as long as it is defined, even if it is empty.
   * @param {string | Element} selector - The selector can either be a valid CSS-selector or a DOM-Element.
   * @param {string} attrName - Name of the attribute to check for.
   * @returns {boolean}
   * @static
   * @since 1.0.0
   */
  static hasAttr(selector, attrName)
  {
    const element = DOM.isHTMLElement(selector)
      ? /** @type {Element} */ (selector)
      : DOM.find(/** @type {string} */ (selector));
    return Boolean(element?.hasAttribute(attrName));
  }

  /**
   * Gets the value of the specified attribute for a matching element.
   *
   * Returns `null` if the attribute doesn't exist, or `undefined` if no matching element was found.
   * @param {string | Element} selector - The selector can either be a valid CSS-selector or a DOM-Element.
   * @param {string} attrName - Name of the attribute to get.
   * @returns {string | null | undefined}
   * @static
   * @since 1.0.0
   */
  static getAttr(selector, attrName)
  {
    const element = DOM.isHTMLElement(selector)
      ? /** @type {Element} */ (selector)
      : DOM.find(/** @type {string} */ (selector));
    return element?.getAttribute(attrName);
  }

  /**
   * Sets the value of the specified attribute for every matching element.
   *
   * If the attribute didn't exist before it will be added, else updated.
   * @param {string | Element | NodeListOf<Element> | Element[]} selector - A valid CSS-selector, DOM-Element, or list of Elements.
   * @param {string} attrName - Name of the attribute to set.
   * @param {string | number} attrValue - New value of the attribute.
   * @static
   * @since 1.0.0
   */
  static setAttr(selector, attrName, attrValue)
  {
    DOM.onEach(selector, (element) => { element?.setAttribute(attrName, String(attrValue)); });
  }

  /**
   * Removes the given attribute of every element matching the selector.
   * @param {string | Element | NodeListOf<Element> | Element[]} selector - A valid CSS-selector, DOM-Element, or list of Elements.
   * @param {string} attrName - Name of the attribute to remove.
   * @static
   * @since 1.0.0
   */
  static remAttr(selector, attrName)
  {
    DOM.onEach(selector, (element) => { element?.removeAttribute(attrName); });
  }

  /**
   * Returns whether the element has the given data-attribute.
   *
   * Returns true as long as the name is defined, even if it is empty.
   * Accepts camelCase (`"msgId"`), kebab-case (`"msg-id"`), or `"data-msg-id"`.
   * @param {string | Element} selector - The selector can either be a valid CSS-selector or a DOM-Element.
   * @param {string} dataName - Name of the data-attribute to check for.
   * @returns {boolean}
   * @static
   * @since 1.0.0
   */
  static hasDataAttr(selector, dataName)
  {
    const key = normalizeDataKey(dataName);
    if (!key) { return false; }
    const element = /** @type {HTMLElement | null} */ (DOM.isHTMLElement(selector) ? selector : DOM.find(/** @type {string} */ (selector)));
    return Utils.isset(element?.dataset?.[key], false);
  }

  /**
   * Gets the value of the specified data-attribute on the matching element.
   *
   * Returns undefined if the attribute or element doesn't exist.
   * Accepts camelCase (`"msgId"`), kebab-case (`"msg-id"`), or `"data-msg-id"`.
   * @param {string | Element} selector - The selector can either be a valid CSS-selector or a DOM-Element.
   * @param {string} dataName - Name of the data-attribute to get.
   * @returns {string | undefined}
   * @static
   * @since 1.0.0
   */
  static getDataAttr(selector, dataName)
  {
    const key = normalizeDataKey(dataName);
    if (!key) { return undefined; }
    const element = /** @type {HTMLElement | null} */ (DOM.isHTMLElement(selector) ? selector : DOM.find(/** @type {string} */ (selector)));
    return element?.dataset?.[key];
  }

  /**
   * Sets the value for the specified data-attribute on all matching elements.
   *
   * If the data-attribute didn't exist before it will be added, else updated.
   * Accepts camelCase (`"msgId"`), kebab-case (`"msg-id"`), or `"data-msg-id"`.
   * @param {string | Element | NodeListOf<Element> | Element[]} selector - A valid CSS-selector, DOM-Element, or list of Elements.
   * @param {string} dataName - Name of the data-attribute to set.
   * @param {string | number} dataValue - New value of the data-attribute.
   * @static
   * @since 1.0.0
   */
  static setDataAttr(selector, dataName, dataValue)
  {
    const key = normalizeDataKey(dataName);
    if (!key) { return; }
    DOM.onEach(selector, (element) =>
    {
      const htmlElem = /** @type {HTMLElement} */ (element);
      if (htmlElem?.dataset) { htmlElem.dataset[key] = String(dataValue); }
    });
  }

  /**
   * Removes the specified data-attribute from all matching elements.
   * Accepts camelCase (`"msgId"`), kebab-case (`"msg-id"`), or `"data-msg-id"`.
   * @param {string | Element | NodeListOf<Element> | Element[]} selector - A valid CSS-selector, DOM-Element, or list of Elements.
   * @param {string} dataName - Name of the data-attribute to remove.
   * @static
   * @since 1.0.0
   */
  static remDataAttr(selector, dataName)
  {
    const key = normalizeDataKey(dataName);
    if (!key) { return; }
    DOM.onEach(selector, (element) =>
    {
      const htmlElem = /** @type {HTMLElement} */ (element);
      if (htmlElem?.dataset && htmlElem.dataset[key] !== undefined)
      {
        delete htmlElem.dataset[key];
      }
    });
  }
}

if (typeof window !== 'undefined')
{
  window.DOM ??= DOM;
}

export default DOM;
