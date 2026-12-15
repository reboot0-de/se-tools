---
title: Core Helpers
group: Tutorials
summary: Check for and safely invoke global window functions.
---

The `Core` class is a lightweight static module that handles checking for and invoking global functions defined on `window`.

It is used internally by `Events` (and provider plugins such as `TwitchEvents`) to discover and call your `on<EventName>` handlers, and you can also use it in your own widget code whenever you want to call optional global hooks safely.

# Checking for Global Functions

`Core.funcExists(funcName)` returns `true` only if `window[funcName]` exists **and** is a callable function. (Unlike a simple `!== undefined` check, this avoids false positives from DOM elements whose `id` attributes are attached to `window`.)

```javascript
function onCustomHook(payload)
{
  console.log("Custom hook ran:", payload);
}

Core.funcExists("onCustomHook"); // true
Core.funcExists("doesNotExist"); // false
```

# Invoking Global Functions Safely

`Core.callFunc(funcName, ...params)` checks whether `window[funcName]` is a callable function, invokes it with any arguments you pass, and returns its return value (or `undefined` if the function does not exist).

```javascript
function formatGreeting(name, months)
{
  return `Welcome ${name} (${months} months)!`;
}

// Calls window.formatGreeting("Alice", 6) and returns the result
const message = Core.callFunc("formatGreeting", "Alice", 6);
// "Welcome Alice (6 months)!"

// Safely does nothing and returns undefined when the function is not defined
Core.callFunc("optionalCleanupHook");
```

> **Note:** `Core.funcExists` and `Core.callFunc` only look up top-level properties directly on `window`. Nested paths such as `"myNamespace.myFunc"` are not supported.
