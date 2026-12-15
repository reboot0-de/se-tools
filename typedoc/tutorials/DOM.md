---
title: DOM Manipulation
group: Tutorials
summary: Query elements, toggle classes, update inline/computed styles, media sources, and attributes.
---

The `DOM` class is static and called via `DOM.functionName(parameters)`.

Its main purpose is to simplify querying and updating elements, styles, classes, media sources, and attributes in custom widgets without needing third-party libraries like jQuery.

If you are new to DOM manipulation, see the [MDN Introduction to the DOM](https://developer.mozilla.org/en-US/docs/Web/API/Document_Object_Model/Introduction) first.

# Querying Selectors

Use `DOM.find(selector)` and `DOM.findAll(selector)` to query elements with any valid CSS selector:

- `DOM.find("#myId")` wraps `document.querySelector()` ([MDN](https://developer.mozilla.org/en-US/docs/Web/API/Document/querySelector)) and returns the first matching [Element](https://developer.mozilla.org/en-US/docs/Web/API/Element), or `null` if none matched.
- `DOM.findAll(".myClass")` wraps `document.querySelectorAll()` ([MDN](https://developer.mozilla.org/en-US/docs/Web/API/Document/querySelectorAll)) and always returns a [NodeList](https://developer.mozilla.org/en-US/docs/Web/API/NodeList) (empty if no elements matched).
- `DOM.findAllOrNull(".myClass")` returns a non-empty `NodeList`, or `null` when nothing matched.

All three query helpers accept an optional second parameter (`inElement`) to scope the search to a container element instead of the entire document:

```javascript
// Returns a NodeList of all elements with the "red" class in the document
DOM.findAll(".red");

// Searches only inside #myContainer (falls back to document if #myContainer is null)
DOM.findAll(".red", DOM.find("#myContainer"));
```

Most setter and helper methods in `DOM` accept either a CSS selector string or a DOM `Element` directly as their first parameter.

# Working With Query Results

Use `DOM.onEach(selector, exec)` to run a callback sequentially on every matching element (or on a single `Element` or `NodeList`):

```javascript
DOM.onEach(".red", (elem) =>
{
  DOM.swapClass(elem, "red", "green");
});
```

Use `DOM.onFirst(selector, exec)` to run a callback only on the first matching element:

```javascript
DOM.onFirst(".red", (elem) =>
{
  DOM.swapClass(elem, "red", "green");
});
```

# Altering Text & HTML Content

`DOM.setText(selector, text)` updates `innerText` on all matching elements and safely does nothing if no element matches:

```javascript
DOM.setText("#myElement, .myClass", "Updated text");
```

Use `DOM.setHTML(selector, htmlString)` only when you need to render trusted HTML markup (such as StreamElements' pre-rendered emotes). For plain usernames and user-generated text, prefer `DOM.setText()` to avoid XSS issues.

# Changing Styles

## Classes

Prefer toggling CSS classes whenever possible so your layout and animations stay clean in CSS:

```javascript
// Add one or multiple classes
DOM.addClass("#myElement", "visible");
DOM.addClass("#myElement", ["fade-in", "highlight"]);

// Remove one or multiple classes
DOM.removeClass("#myElement", "visible");
DOM.removeClass("#myElement", ["fade-in", "highlight"]);

// Remove classes and add replacements in one call (string or array for either parameter)
DOM.swapClass("#myElement", "oldClass", "newClass");
DOM.swapClass("#myElement", ["old1", "old2"], "active");
```

## Inline Styles

When you need dynamic inline styles (for example, per-user chat colors, calculated positions, or CSS custom properties), use `DOM.setCSSProp`, `DOM.mergeCSS`, or `DOM.setCSS`:

```javascript
// Set a single CSS property (supports camelCase, kebab-case, and CSS custom properties)
DOM.setCSSProp("#chatMessage100", "color", "red");
DOM.setCSSProp("#chatMessage100", "background-color", "#1a1a22");
DOM.setCSSProp("#chatMessage100", "--accent-color", "#9146ff");

// Merge multiple properties into existing inline styles
DOM.mergeCSS("#myElement", { top: "100px", left: "123px", "max-width": "50%" });

// Overwrite ALL existing inline styles on the element
DOM.setCSS("#myElement", { top: "100px", left: "123px", maxWidth: "50%" });
```

> **Note:** `DOM.setCSS()` clears existing inline styles before applying the new ones. Use `DOM.mergeCSS()` if you want to keep previously set inline styles intact.

## Computed CSS

Read computed style values (the browser's resolved values with units) using `DOM.getCSS()`, `DOM.getCSSInt()`, and `DOM.getCSSFloat()`:

```javascript
// Returns the computed value as a string (e.g. "100px"); accepts kebab-case, camelCase, or --vars
DOM.getCSS("#myElement", "width");
DOM.getCSS("#myElement", "background-color");
DOM.getCSS("#myElement", "--accent-color");

// Query pseudo-elements with the third parameter
DOM.getCSS("#myElement", "content", ":before");

// Pass "*" (or omit the second parameter) to get the entire CSSStyleDeclaration object
const styles = DOM.getCSS("#myElement", "*");
if (styles)
{
  console.log(styles.getPropertyValue("width"));
  console.log(styles.getPropertyValue("height"));
}

// Parse numeric computed values directly (returns null if element is missing or value is not numeric)
const widthPx = DOM.getCSSInt("#myElement", "width");
const opacity = DOM.getCSSFloat("#myElement", "opacity");
```

# Media Elements & Sources

`DOM` provides type guards (`isImgElement`, `isPictureElement`, `isImageElement`, `isAudioElement`, `isVideoElement`, `isMediaElement`) along with `DOM.setVolume()` and `DOM.updateSrc()`.

```javascript
const video = DOM.find("#myVideo");
if (DOM.isVideoElement(video))
{
  video.play();
  video.pause();
}

// setVolume accepts 0–100 (clamped automatically) and updates all matching audio/video elements
DOM.setVolume("#myAudio, #myVideo", 50);
```

`DOM.updateSrc(selector, newSrc, type)` works for `<img>`, `<picture>`, `<audio>`, and `<video>` elements, supporting both direct `src` attributes and nested `<source>` tags (and automatically calling `.load()` on `<audio>`/`<video>` after a source change):

```html
<!-- Image -->
<img id="myImage" src="path/to/source.jpg" alt="" />

<!-- Responsive picture -->
<picture id="myPicture">
  <source srcset="path/to/small.jpg" media="(min-width: 640px)">
  <source srcset="path/to/large.jpg" media="(min-width: 1280px)">
  <img src="path/to/fallback.jpg" alt="" />
</picture>

<!-- Audio with <source> tags -->
<audio id="myAudio">
  <source src="path/to/source.mp3" type="audio/mpeg">
  <source src="path/to/source.ogg" type="audio/ogg">
</audio>

<!-- Direct <audio> src -->
<audio id="myDirectAudio" src="path/to/source.mp3"></audio>
```

```javascript
// Update the <source> matching type="audio/mpeg"
DOM.updateSrc("#myAudio", "path/to/new/source.mp3", "audio/mpeg");

// Update a direct <audio src="..."> attribute (or the first <source> child if present)
DOM.updateSrc("#myDirectAudio", "path/to/new/source.mp3");

// Update a specific <picture> media source
DOM.updateSrc("#myPicture", "path/to/new/large.jpg", "min-width: 1280px");
```

# Attributes & Data Attributes

Use `hasAttr`, `getAttr`, `setAttr`, and `remAttr` for standard HTML attributes:

```html
<a id="myLink" href="https://example.com" title="Default title text">My cool link</a>
```

```javascript
DOM.hasAttr("#myLink", "title"); // true (also true for empty boolean attributes like disabled)
DOM.getAttr("#myLink", "title"); // "Default title text"

DOM.setAttr("#myLink", "title", "New title text");
DOM.remAttr("#myLink", "title");
```

For `data-*` attributes, use `hasDataAttr`, `getDataAttr`, `setDataAttr`, and `remDataAttr`. You can pass attribute names in camelCase (`"msgId"`), kebab-case (`"msg-id"`), or with the `"data-"` prefix (`"data-msg-id"`):

```html
<div id="example1" data-color="red" data-object='{"a": 1, "b": 2}'></div>
<div id="example2" data-color="red" data-amount="42"></div>
```

```javascript
// Updates data-color on ALL matching elements
DOM.setDataAttr('div[data-color="red"]', "color", "green");

// Read and parse stored values (data attributes are always stored as strings)
const obj = JSON.parse(DOM.getDataAttr("#example1", "object")); // { a: 1, b: 2 }
const amount = parseInt(DOM.getDataAttr("#example2", "amount"), 10); // 42

// Remove data-color from all matching elements
DOM.remDataAttr('div[data-color="green"]', "color");
```
