---
title: Async Queue
group: Tutorials
summary: Process custom widget alerts and animations sequentially with delays and SE queue sync.
---

The `Queue` class helps you manage *your own* sequential queue (for example, pacing animations or widget notifications). It is independent of StreamElements' internal alert queue, though it can optionally resume the StreamElements queue after each item completes.

When loaded in the browser, a default instance is automatically created on `window.Queue` so you can call `Queue.add(...)`, `Queue.processEach(...)`, and other methods directly. If you need multiple independent queues (for example, one for alerts and another for chat animations), call `Queue.create()`:

```javascript
const chatQueue = Queue.create();
```

# Adding Elements

You can add any value (strings, numbers, objects, arrays) to the end of the queue:

```javascript
Queue.add("My string element");
Queue.add(10);
Queue.add(["My", "Array"]);
Queue.add({ name: "Alice", amount: 5 });
```

# Counting Elements

Use `Queue.length()` for the total number of queued items, `Queue.indexLength()` for the last valid zero-based index, `Queue.empty()` to check whether the queue is empty, and `Queue.ready()` to check whether the queue is currently idle:

```javascript
Queue.add("element");
Queue.add(10);
Queue.add(["My", "Array"]);
Queue.add({ my: "object" });

Queue.length();      // 4
Queue.indexLength(); // 3
Queue.empty();       // false
Queue.ready();       // true
```

# Getting Elements

Use `Queue.get(index)` to read an element by zero-based index. Negative indices count from the end (`-1` is the last element). You can also use the `Queue.first()` and `Queue.last()` shortcuts. Out-of-bounds indices or an empty queue return `null`.

```javascript
Queue.add("element");
Queue.add(10);
Queue.add({ my: "object" });

Queue.first();  // "element"
Queue.get(1);   // 10
Queue.get(-1);  // { my: "object" }
Queue.last();   // { my: "object" }
Queue.get(100); // null
```

# Removing Elements

Use `Queue.remove(index, deleteCount)` to remove items at a specific index (defaults to removing 1 item), or use `Queue.removeFirst()` and `Queue.removeLast()`:

```javascript
Queue.add("element");
Queue.add(10);
Queue.add(["My", "Array"]);
Queue.add({ my: "object" });

Queue.removeFirst(); // removes "element"
Queue.removeLast();  // removes { my: "object" }
Queue.remove(0, 2);  // removes 10 and ["My", "Array"]

Queue.empty();       // true
```

# Processing Elements Asynchronously

Use `Queue.processFirst(promiseFunc, delayAfter, funcBeforeResolve)` to process a single item, or `Queue.processEach(promiseFunc, delayBetween, funcBeforeResolve)` to drain the entire queue sequentially.

- `promiseFunc(element)` receives the first queued item and should return a [Promise](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Promise) (or be an `async` function).
- `delayAfter` / `delayBetween` *(optional, default `0`)* waits the given number of milliseconds after `promiseFunc` finishes before removing the item and moving on.
- `funcBeforeResolve` *(optional, default `false`)* accepts either:
  - `true` to automatically call `SE_API.resumeQueue()` after each item finishes, or
  - a custom callback function `() => { ... }` to run cleanup logic before resolving.

If `promiseFunc` throws or rejects, the failing item is still removed and the queue unlocks so subsequent items are never deadlocked.

Calling `Queue.processEach()` while the queue is already processing safely returns immediately—the active loop will automatically pick up newly added items.

```javascript
// Queue incoming resub events and animate them one by one
function onResub(data)
{
  Queue.add(data);
  // Wait 1 second between alerts and resume the StreamElements queue after each
  Queue.processEach(showAlert, 1000, true);
}

function showAlert(data)
{
  return new Promise((resolve) =>
  {
    DOM.setText("#alertText", `${data.name} resubscribed for ${data.amount} months!`);
    DOM.addClass("#alertBox", "visible");

    setTimeout(() =>
    {
      DOM.removeClass("#alertBox", "visible");
      resolve();
    }, 3000);
  });
}
```
