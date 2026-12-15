/**
 * Static utility module for strings, numbers, colors, regex matching, and browser/OBS detection.
 * @module Utils
 * @since 1.0.0
 */

/**
 * Static utility helpers for strings, numbers, colors, regex matching, and browser/OBS detection.
 * @since 1.0.0
 */
export class Utils
{
  /**
   * Returns whether the parameter is neither undefined, an empty string nor null.
   *
   * The second parameter is an optional check for empty strings, in case you need to allow those in certain scenarios.
   * @param {any} field - The value you want to check.
   * @param {boolean} [noEmptyString=true] - If set to false, this will not check for empty strings.
   * @returns {boolean}
   * @static
   * @since 1.0.0
   */
  static isset(field, noEmptyString = true)
  {
    return noEmptyString
      ? (field !== undefined && field !== null && field !== '')
      : (field !== undefined && field !== null);
  }

  /**
   * Returns whether every passed parameter is neither `undefined`, `null`, nor an empty string.
   *
   * NOTE: This function does not accept a `noEmptyString` option and always disallows empty strings.
   * If you need to allow empty strings, chain {@link Utils.isset} with `noEmptyString = false` instead.
   * @param {...any} fields - One or more values to check.
   * @returns {boolean}
   * @static
   * @since 1.0.0
   */
  static allset(...fields)
  {
    return fields.length > 0 && fields.every((field) => Utils.isset(field));
  }

  /**
   * Returns whether the passed value is of type string.
   * @param {any} value - The value you want to check
   * @returns {boolean}
   * @static
   * @since 1.0.0
   */
  static isString(value)
  {
    return typeof value === 'string';
  }

  /**
   * Removes leading and trailing whitespace and collapses consecutive whitespace characters into a single space.
   * @param {string} text - The string to normalize.
   * @returns {string}
   * @static
   * @since 1.0.0
   */
  static trimSpaces(text)
  {
    if (!Utils.isset(text)) { return ''; }
    if (!Utils.isString(text)) { return String(text); }
    return text.replace(/\s+/g, ' ').trim();
  }

  /**
   * Creates and returns a list (Array) from a comma-separated string, after removing whitespaces with {@link Utils.trimSpaces}.
   *
   * The splitter character can be changed for more flexibility. Defaults to a comma.
   *
   * If the passed baseText is not of type string, this function just returns an empty array.
   * @param {string} baseText - The string you want to create a list from.
   * @param {string} [splitter=','] - The character you want to use as a separator for each entry.
   * @param {boolean} [deleteEmptyStrings=false] - If set to true, the returned list will not contain empty strings (`""`).
   * @returns {string[]}
   * @static
   * @since 1.0.0
   */
  static createList(baseText, splitter = ',', deleteEmptyStrings = false)
  {
    if (!Utils.isString(baseText)) { return []; }
    const list = baseText.split(splitter).map((item) => Utils.trimSpaces(item));
    return deleteEmptyStrings ? list.filter((item) => item !== '') : list;
  }

  /**
   * Generates and returns a random color as a 6-digit hex-string.
   * @returns {string}
   * @static
   * @since 1.0.0
   */
  static getRandomHexColor()
  {
    const channel = () => Utils.getRandomNumber(0, 255).toString(16).padStart(2, '0');
    return `#${channel()}${channel()}${channel()}`;
  }

  /**
   * Generates and returns a random color as RGB-string.
   * @returns {string}
   * @static
   * @since 1.0.0
   */
  static getRandomRGBColor()
  {
    return `rgb(${Utils.getRandomNumber(0, 255)}, ${Utils.getRandomNumber(0, 255)}, ${Utils.getRandomNumber(0, 255)})`;
  }

  /**
   * Generates and returns a random color as RGBA-string.
   *
   * You can pass the alpha value as parameter. (Defaults to 1)
   * @param {number} [alpha=1] - The decimal value for the alpha-channel (transparency) between 0 and 1.
   * @returns {string}
   * @static
   * @since 1.0.0
   */
  static getRandomRGBAColor(alpha = 1)
  {
    const a = (alpha >= 0 && alpha <= 1) ? alpha : 1;
    return `rgba(${Utils.getRandomNumber(0, 255)}, ${Utils.getRandomNumber(0, 255)}, ${Utils.getRandomNumber(0, 255)}, ${a})`;
  }

  /**
   * Generates and returns a random integer in the range of the given numbers.
   *
   * The parameter values are inclusive.
   *
   * So, calling `Utils.getRandomNumber(1, 3)` returns either 1, 2 or 3.
   * @param {number} min - Minimum value of the range.
   * @param {number} max - Maximum value of the range.
   * @returns {number}
   * @static
   * @since 1.0.0
   */
  static getRandomNumber(min, max)
  {
    const low = Math.ceil(Math.min(min, max));
    const high = Math.floor(Math.max(min, max));
    return Math.floor(Math.random() * (high - low + 1)) + low;
  }

  /**
   * Generates and returns a random decimal number in the range of the given numbers.
   *
   * You can also define how many decimal places you want to keep. (Defaults to 2)
   *
   * The parameter values are inclusive, but possibly very unlikely to hit depending on the range and number of decimal places.
   * @param {number} min - Minimum value of the range.
   * @param {number} max - Maximum value of the range.
   * @param {number} [decimalPlaces=2] - The number of decimal places you want to keep in the result
   * @returns {number}
   * @static
   * @since 1.0.0
   */
  static getRandomDecimal(min, max, decimalPlaces = 2)
  {
    const low = Math.min(min, max);
    const high = Math.max(min, max);
    return parseFloat((Math.random() * (high - low) + low).toFixed(decimalPlaces));
  }

  /**
   * Returns what percentage the first parameter is of the second.
   *
   * If you pass 10 and 50 you would get 20, since 10 is 20% of 50.
   * @param {number} value
   * @param {number} percentageOf
   * @returns {number}
   * @static
   * @since 1.0.0
   */
  static getPercentageOf(value, percentageOf)
  {
    return (value > 0 && percentageOf > 0) ? (value / percentageOf * 100) : 0;
  }

  /**
   * Returns whether the first parameter (dividend) is divisible by the second parameter (divisor) without remainder.
   *
   * Uses a modulo calculation internally.
   * @param {number} dividend - Dividend
   * @param {number} divisor - Divisor
   * @returns {boolean}
   * @static
   * @since 1.0.0
   */
  static divisibleBy(dividend, divisor)
  {
    if (typeof dividend !== 'number' || typeof divisor !== 'number' || divisor === 0)
    {
      return false;
    }
    return (dividend % divisor) === 0;
  }

  /**
   * Returns either the counter value incremented by the given step value or starts over at 0 if the counter would exceed or has reached the max value.
   * @param {number} i - Current iterator value
   * @param {number} max - Maximum value the iterator should not exceed.
   * @param {number} [step=1] - The value you want to increment the counter by in each iteration.
   * @returns {number}
   * @static
   * @since 1.0.0
   */
  static nextIterator(i, max, step = 1)
  {
    const next = i + step;
    return (Math.abs(i) >= Math.abs(max) || Math.abs(next) > Math.abs(max)) ? 0 : next;
  }

  /**
   * Returns whether the current browser is Chromium-based.
   * @returns {boolean}
   * @static
   * @since 1.0.0
   */
  static isChrome()
  {
    if (typeof window === 'undefined') { return false; }
    return Utils.matchesRegex(window.navigator.userAgent, /Chrom(e|ium)/i);
  }

  /**
   * Returns the Chrome/Chromium major version as a number, or `0` if no version was found or the browser is not Chromium-based.
   * When `fullVersion` is `true`, returns the full version string (or `'0'`).
   * @param {boolean} [fullVersion=false] - If `true`, returns the full version string instead of the integer major version.
   * @returns {number | string}
   * @static
   * @since 1.0.0
   */
  static getChromeVersion(fullVersion = false)
  {
    if (typeof window === 'undefined') { return fullVersion ? '0' : 0; }
    const match = Utils.matchRegexGroups(window.navigator.userAgent, /Chrom(?:e|ium)\/(?<version>[0-9]+(?:\.[0-9]+)*)/i);
    const value = match?.version ?? '0';
    return fullVersion ? value : parseInt(value, 10);
  }

  /**
   * Returns whether the current window is inside an OBS-BrowserSource.
   * @returns {boolean}
   * @static
   * @since 1.0.0
   */
  static isBrowserSource()
  {
    return typeof window !== 'undefined' && Utils.isset(window.obsstudio);
  }

  /**
   * Converts a camel case string to kebab case. If no uppercase letter was found, this will just return the original string.
   *
   * E.g. the string "HelloWorld" becomes "hello-world", but "helloworld" remains unchanged.
   * @param {string} camelCase - The camel case string you want to convert.
   * @returns {string}
   * @static
   * @since 1.0.0
   */
  static camelCaseToKebabCase(camelCase)
  {
    if (!Utils.isString(camelCase)) { return ''; }
    return camelCase
      .replace(/([A-Z]+)([A-Z][a-z])/g, '$1-$2')
      .replace(/([a-z0-9])([A-Z])/g, '$1-$2')
      .toLowerCase();
  }

  /**
   * Converts a kebab case string to camel case. If no "-" character was found, this will just return the original string.
   *
   * E.g. the string "hello-world" becomes "helloWorld", but "helloworld" remains unchanged.
   * @param {string} kebabCase - The kebab case string you want to convert.
   * @returns {string}
   * @static
   * @since 1.0.0
   */
  static kebabCaseToCamelCase(kebabCase)
  {
    if (!Utils.isString(kebabCase)) { return ''; }
    return kebabCase
      .split('-')
      .map((part, index) => (index > 0 ? part.charAt(0).toUpperCase() + part.slice(1).toLowerCase() : part))
      .join('');
  }

  /**
   * Formats the given number as a localized currency string.
   *
   * Whole numbers are formatted without trailing decimal zeros (e.g., `20` -> `20 €`, while `4.2` -> `4,20 €`).
   * @param {number} amount - The numeric amount to format.
   * @param {string} currencyCode - An ISO 4217 currency code (e.g., `'USD'`, `'EUR'`, `'GBP'`).
   * @param {string | undefined} [locale=undefined] - A BCP 47 locale tag (e.g., `'en-US'`, `'de-DE'`). If omitted, the browser's default locale is used.
   * @returns {string}
   * @static
   * @since 1.0.0
   */
  static formatCurrency(amount, currencyCode, locale = undefined)
  {
    const minimumFractionDigits = Number.isInteger(amount) ? 0 : 2;
    return amount.toLocaleString(locale, { style: 'currency', minimumFractionDigits, currency: currencyCode });
  }

  /**
   * Returns whether the text contains the given snippet.
   *
   * If either text or snippet is not of type string, this will return null.
   * @param {string} text - The text to check.
   * @param {string} snippet - The snippet to search for.
   * @param {boolean} [caseSensitive=false] - Determines if the check should be case-sensitive.
   * @returns {boolean | null}
   * @static
   * @since 1.0.0
   */
  static containsText(text, snippet, caseSensitive = false)
  {
    if (!Utils.isString(text) || !Utils.isString(snippet)) { return null; }
    if (!Utils.allset(text, snippet)) { return false; }
    return caseSensitive
      ? text.includes(snippet)
      : text.toLocaleLowerCase().includes(snippet.toLocaleLowerCase());
  }

  /**
   * Returns whether the text matches the given regular expression.
   * @param {string} text - The text to perform the regular expression test on.
   * @param {RegExp} regex - The regular expression to check for. Can either be an instance of RegExp or in literal notation.
   * @returns {boolean}
   * @static
   * @since 1.0.0
   */
  static matchesRegex(text, regex)
  {
    if (!Utils.isString(text) || !(regex instanceof RegExp)) { return false; }
    if (regex.global || regex.sticky) { regex.lastIndex = 0; }
    return regex.test(text);
  }

  /**
   * Tries to match named capture groups in `regex` against `text` and returns the groups object.
   *
   * Returns `null` if no match was found or if the regex has no named groups.
   * @param {string} text - The text to match against.
   * @param {RegExp} regex - The regular expression containing named capture groups.
   * @returns {Record<string, string | undefined> | null}
   * @static
   * @since 1.0.0
   */
  static matchRegexGroups(text, regex)
  {
    if (!Utils.isString(text) || !(regex instanceof RegExp)) { return null; }
    if (regex.global || regex.sticky) { regex.lastIndex = 0; }
    const match = regex.exec(text);
    return match?.groups ? match.groups : null;
  }
}

if (typeof window !== 'undefined')
{
  window.Utils ??= Utils;
}

export default Utils;
