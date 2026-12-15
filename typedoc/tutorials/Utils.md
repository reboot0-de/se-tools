---
title: Utility Helpers
group: Tutorials
summary: Helpers for validation, strings, lists, numbers, currency, random colors, regex, and OBS detection.
---

The `Utils` class is static and provides reusable helper methods for validation, strings, lists, numbers, colors, regular expressions, and browser/OBS detection.

All methods are called directly on the class: `Utils.functionName(parameters)`.

# Validation

Use `Utils.isset()` and `Utils.allset()` to check whether values are defined and non-empty:

```javascript
Utils.isset("hello");      // true
Utils.isset(0);            // true
Utils.isset("");           // false (empty strings are rejected by default)
Utils.isset("", false);    // true  (allow empty strings)
Utils.isset(null);         // false
Utils.isset(undefined);    // false

// Check multiple values at once (always disallows empty strings)
Utils.allset("Alice", 42, true); // true
Utils.allset("Alice", "", true); // false

Utils.isString("hello");   // true
Utils.isString(123);       // false
```

# Strings & Lists

Normalize messy input text, split comma-separated widget fields into clean arrays, search text, or convert between casing styles:

```javascript
// Collapse repeated whitespace (spaces, tabs, newlines) and trim ends
Utils.trimSpaces("  hello   world \t!  ");
// "hello world !"

// Split a string into trimmed entries (great for widget text fields like blocklists)
Utils.createList("Nightbot, StreamElements,  Moobot ");
// ["Nightbot", "StreamElements", "Moobot"]

// Remove empty entries with the third parameter
Utils.createList("a, , , b, c", ",", true);
// ["a", "b", "c"]

// Case conversion
Utils.camelCaseToKebabCase("backgroundColor"); // "background-color"
Utils.kebabCaseToCamelCase("background-color"); // "backgroundColor"

// Substring search (case-insensitive by default)
Utils.containsText("Hello World", "hello");       // true
Utils.containsText("Hello World", "hello", true); // false
```

# Numbers & Currency

Helpers for random ranges, percentages, divisibility, wrapping counters, and localized currency formatting:

```javascript
// Inclusive random integer between 1 and 3 (returns 1, 2, or 3)
Utils.getRandomNumber(1, 3);

// Random decimal rounded to 2 decimal places (default)
Utils.getRandomDecimal(0, 1, 2);

// Percentage calculation (10 is 20% of 50)
Utils.getPercentageOf(10, 50); // 20

// Divisibility check
Utils.divisibleBy(12, 4);    // true

// Looping index counter that wraps back to 0 once max is reached or exceeded
let index = 0;
index = Utils.nextIterator(index, 2); // 1
index = Utils.nextIterator(index, 2); // 2
index = Utils.nextIterator(index, 2); // 0

// Localized currency formatting (omits .00 for whole numbers)
Utils.formatCurrency(20, "USD", "en-US");   // "$20"
Utils.formatCurrency(4.2, "USD", "en-US");  // "$4.20"
Utils.formatCurrency(15.5, "EUR", "de-DE"); // "15,50 €"
```

# Random Colors

Generate valid CSS color strings in Hex, RGB, or RGBA format:

```javascript
Utils.getRandomHexColor();       // e.g. "#09af42" (always 6 hex digits)
Utils.getRandomRGBColor();       // e.g. "rgb(145, 70, 255)"
Utils.getRandomRGBAColor(0.5);   // e.g. "rgba(145, 70, 255, 0.5)"
```

# Regular Expressions

Test regex matches or extract named capture groups without boilerplate null checks:

```javascript
Utils.matchesRegex("Alert #42", /#\d+/); // true

const groups = Utils.matchRegexGroups(
  "!bet 500 blue",
  /^!(?<cmd>\w+)\s+(?<amount>\d+)\s+(?<team>\w+)/i
);
// { cmd: "bet", amount: "500", team: "blue" }
```

# Browser & OBS Detection

Detect Chromium versions or check whether your widget is running inside an OBS Browser Source:

```javascript
Utils.isChrome();              // true in Chromium / OBS Browser Source
Utils.getChromeVersion();      // e.g. 127 (major version number, or 0)
Utils.getChromeVersion(true);  // e.g. "127.0.6533.120" (full version string)
Utils.isBrowserSource();       // true when running inside OBS Studio
```
