# Changelog

All notable changes and breaking changes between **v1.x** and **v2.0.0** are documented here, along with migration examples.

---

## [2.0.0] — Breaking Changes & Migration Guide

### 1. Global Names, Modular Events & Provider Plugins

In v2, events are split into a **StreamElements core dispatcher** (`modules/Events.mjs` → `window.Events`) and **plug-and-play platform provider plugins** (starting with `modules/twitch/Events.mjs` → `window.TwitchEvents`). All source files use `.mjs` (ES modules), and individual modules can be loaded standalone from `dist/` in addition to the combined `dist/se-tools.min.js` bundle.

> **Auto-loading base events:** Importing `modules/twitch/Events.mjs` (or loading `dist/twitch/Events.min.js`, or any future provider such as YouTube/Kick) automatically bundles and initializes the StreamElements base `Events` dispatcher **once** on `window.Events`. Loading both `dist/Events.min.js` and one or more provider scripts in any order shares the same single `window.Events` instance without duplicate listeners.

| v1.x | v2.0.0 | Notes |
|---|---|---|
| `window.Events` *(SE + Twitch combined)* | `window.Events` *(SE core)* + `window.TwitchEvents` *(Twitch plugin)* | Twitch-specific options like `disableSenderCorrection()` moved to `window.TwitchEvents`; debug mode & listener lifecycle remain on `window.Events` |
| *(internal only)* | `window.TwitchChatMessage` | Now exposed globally for explicit instantiation |
| *(new)* | `window.ECH0Events` | ECH0 / OBS custom event provider (`modules/ECH0/Events.mjs` → `dist/ECH0/Events.min.js`) |
| *(new)* | `window.Core` | Houses `funcExists` and `callFunc` (moved from `Utils`) |
| `modules/Events.js` | `modules/Events.mjs` + `modules/twitch/Events.mjs` | Emitted as `dist/Events.min.js` and `dist/twitch/Events.min.js` |
| `modules/ChatMessage.js` | `modules/twitch/ChatMessage.mjs` | Emitted as `dist/twitch/ChatMessage.min.js` |
| `modules/*.js` | `modules/*.mjs` | Also emitted individually as `dist/*.min.js` |

**Before (v1):**
```javascript
window.Events.disableSenderCorrection();
```

**After (v2):**
```javascript
// Twitch-specific option moved to window.TwitchEvents
window.TwitchEvents.disableSenderCorrection();

// Core dispatcher options (debug logging, unregistering listeners, registering custom providers) live on window.Events
window.Events.debugEvents();
```

---

### 2. Event Handler Renames (Events to TwitchEvents)

#### Subscription Handler Split (onSubscriber)
- **`onSubscriber(data)` has been removed.**
  - Use **`onNewSubscription(data)`** for first-time (month 1, non-gifted) subscriptions only.
  - Use **`onSubscription(data)`** for both new subscriptions and resubs together.

**Before (v1):**
```javascript
function onSubscriber(data)
{
  DOM.setText("#alert", `${data.name} subscribed!`);
}
```

**After (v2):**
```javascript
function onNewSubscription(data)
{
  DOM.setText("#alert", `${data.name} subscribed for the first time!`);
}

// Or handle both new subs and resubs in one function:
function onSubscription(data)
{
  DOM.setText("#alert", `${data.name} subscribed (${data.amount} month(s))!`);
}
```

#### Chat Message Handler Rename (onMessage to onChatMessage)
- **`onMessage(chatMessage)` has been renamed to `onChatMessage(event)`.**
- For better flexibility and lower overhead, incoming chat messages are **no longer automatically wrapped** in a `ChatMessage` instance. Wrap the raw event explicitly with `new TwitchChatMessage(event)` when needed.

**Before (v1):**
```javascript
function onMessage(message)
{
  if (message.isBroadcaster())
  {
    console.log(`${message.username}: ${message.text}`);
  }
}
```

**After (v2):**
```javascript
function onChatMessage(event)
{
  const message = new TwitchChatMessage(event);
  if (message.isBroadcaster())
  {
    console.log(`${message.getDisplayName()}: ${message.getText()}`);
  }
}
```

#### New event handlers
- Added **`onStoreRedemption(data)`** for StreamElements store redemptions.
- Added **`onECH0(name, data)`** (via `ECH0Events`) for ECH0 / OBS custom events (`obs-message` → `obsCustomEvent`), with `data` automatically parsed from JSON strings.

---

### 3. TwitchChatMessage Redesign

`TwitchChatMessage` no longer copies event fields onto instance properties in the constructor. Instead, it stores only `this.event` and exposes getter methods.

#### Replaced instance properties

| v1 Property | v2 Getter Replacement |
|---|---|
| `msg.username` | `msg.getDisplayName()` *(display name)* or `msg.getUsername()` *(lowercase login `nick`)* |
| `msg.userId` | `msg.getUserId()` |
| `msg.channel` | `msg.getChannel()` |
| `msg.text` | `msg.getText()` |
| `msg.renderedText` | `msg.getRenderedText()` |
| `msg.badges` | `msg.getBadges()` |
| `msg.badgeInfo` | `msg.getBadgeInfo()` |
| `msg.customRewardId` | `msg.getCustomRewardId()` |
| `msg.emotes` | `msg.getEmotes()` |
| `msg.msgId` | `msg.getMessageId()` |
| `msg.time` | `msg.getTimestamp()` |
| `msg.raw` | `msg.getRawEvent()` *(or `msg.event`)* |
| `msg.stats` | `msg.getStats()` |
| `msg.roles` | `msg.getRoles()` *(or direct checks: `isBroadcaster()`, `isModerator()`, `isLeadModerator()`, `isVIP()`, `isSubscriber()`, `isBot()`)* |

#### Removed / renamed methods

| v1 Method | v2 Replacement |
|---|---|
| `msg.hasRole(role)` | Direct role checks (`isBroadcaster()`, `isModerator()`, etc.), `msg.getRoles()`, or `msg.hasBadge(type)` |
| `msg.isStaff()` | `msg.hasBadge("staff")` *(or `msg.getRoles().staff`)* |
| `msg.getCommand(withArgs)` | `msg.getCommandArgs(cmdPrefix = "!")` *(always returns `{ command, args } \| null`)* |

#### Behavioral changes
- **Username comparisons**: `usernameOnList()`, `hasUsername()`, `usernameContains()`, and `usernameContainsRegex()` now match against `getUsername()` (lowercase Twitch login `nick`) instead of `displayName`.
- **Command matching**: `isCommand(cmdName, cmdPrefix)` is now case-insensitive and matches exact command words (e.g., `isCommand("so")` no longer falsely matches `!song`). `getCommandArgs(cmdPrefix)` supports custom prefixes and preserves `@mentions`, URLs, punctuation, and Unicode characters.
- **Stats**: `getStats()` now accurately counts uppercase letters and special characters, excludes whitespace from character percentages, and returns percentages in the `0–100` range (matching `Utils.getPercentageOf`).
- **Founder badges**: `isSubscriber()`, `getTierBadge()`, and `getMonthsSubscribed()` now recognize Twitch Channel Founder badges (`founder/<months>`).

#### New methods
- `getMessageId()`, `getRawEvent()`, `getBadgeInfo()`, `getCustomRewardId()`, `getEmotes()`, `getBadgesAsHTML(className)`, `hasBadge(type)`, `hasBadgeRegex(regex)`, `hasFoundersBadge()`, `isLeadModerator()`, `isBot()`, `getTags()`, `getTag(key)`, `hasTag(key)`, `hasBoolTag(key)`, `isFirstTimeChatter()`, `isReply()`, `getRoomId()`, `isSharedChatMessage()`.

---

### 4. DOM Breaking Changes

#### DOM.setCSS Overwrites Inline Styles
- In v1, `DOM.setCSS(selector, cssObj)` merged properties into existing inline styles.
- In v2, **`DOM.setCSS(selector, cssObj)` clears all existing inline styles first** and applies only the provided declarations.
- Use **`DOM.mergeCSS(selector, cssObj)`** if you want the v1 merging behavior.

**Before (v1):**
```javascript
// Merged into existing inline styles
DOM.setCSS("#box", { color: "red", fontSize: "16px" });
```

**After (v2):**
```javascript
// Merge into existing inline styles
DOM.mergeCSS("#box", { color: "red", fontSize: "16px" });

// Or overwrite all inline styles intentionally
DOM.setCSS("#box", { color: "red", fontSize: "16px" });
```

#### Behavioral improvements
- `DOM.setCSSProp`, `DOM.mergeCSS`, `DOM.setCSS`, and `DOM.getCSS` now support CSS custom properties (`--my-var`) as well as both camelCase and kebab-case property names.
- `DOM.hasDataAttr`, `DOM.getDataAttr`, `DOM.setDataAttr`, and `DOM.remDataAttr` now accept camelCase (`"msgId"`), kebab-case (`"msg-id"`), or `"data-msg-id"`.
- `DOM.onEach`, `DOM.setVolume`, `DOM.setDataAttr`, and `DOM.remDataAttr` now consistently operate on single `Element` instances as well as all elements matching a selector.
- `DOM.updateSrc` now automatically calls `.load()` on `<audio>` and `<video>` elements when updating their source.

---

### 5. Utils Breaking Changes

| v1 Method | v2 Status / Replacement |
|---|---|
| `Utils.funcExists(funcName)` | Moved to **`Core.funcExists(funcName)`** *(now checks `typeof === 'function'`)* |
| `Utils.callFunc(funcName, ...params)` | Moved to **`Core.callFunc(funcName, ...params)`** |
| `Utils.resumeSEQueue()` | **Removed** — call `window.SE_API?.resumeQueue()` directly |
| `Utils.resolves(path, item)` | **Removed** — use native optional chaining (`item?.a?.b !== undefined`) |
| `Utils.parseTier(value, primeAsTier1)` | **Removed** — use `TwitchChatMessage.getTierBadge()` for chat badges or check `event.tier` directly |
| `Utils.isWholeNumber(value)` | **Removed** — use native `Number.isInteger(value)` |
| `Utils.formatTimerValue(number)` | **Removed** — use `String(number).padStart(2, '0')` |

---

### 6. Queue Changes

- **`Queue.create()`** creates additional independent `Queue` instances (useful in browser widgets where `window.Queue` is already an initialized default instance).
- **`processFirst(promiseFunc, delayAfter, funcBeforeResolve)`** now immediately resolves to `false` when the queue is empty or busy (instead of returning a permanently pending `Promise`), resolves to `true` after processing an item, and always removes the item and unlocks the queue if `promiseFunc` throws or rejects.
- **`processEach(promiseFunc, delayBetween, funcBeforeResolve)`** now returns a `Promise<void>` that resolves once the queue drains, and accepts either `true` (calls `SE_API.resumeQueue()`) or a custom callback function as the third parameter.

---

### 7. Build, Browser Support & Tooling

- **Minimum browser target**: Updated Babel target to **Chromium 103+** (compatible with OBS Studio 30+ Browser Source and all modern browsers).
- **Modular builds**: `npm run build` now outputs both the combined `dist/se-tools.min.js` and standalone per-module bundles (`dist/Core.min.js`, `dist/DOM.min.js`, `dist/Events.min.js`, `dist/Queue.min.js`, `dist/Utils.min.js`, `dist/twitch/Events.min.js`, `dist/twitch/ChatMessage.min.js`, `dist/ECH0/Events.min.js`).
- **CDN hosting (jsDelivr)**: Releases tagged on GitHub (`v2.x.x`) are served automatically via jsDelivr (`https://cdn.jsdelivr.net/gh/reboot0-de/se-tools@2/dist/se-tools.min.js`) without manual hosting.
- **Documentation**: Migrated from JSDoc to **TypeDoc** (`npm run docs`).
