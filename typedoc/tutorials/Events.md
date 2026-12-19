---
title: Event Handling
group: Tutorials
summary: Handle StreamElements, Twitch, and ECH0 events with plug-and-play providers and zero boilerplate.
---

Event handling in **se-tools v2** is split into two plug-and-play layers:

1. **StreamElements Base Events (`modules/Events.mjs` / `dist/Events.min.js` → `window.Events`)** — the central event dispatcher that manages the single `onWidgetLoad`, `onSessionUpdate`, and `onEventReceived` listeners and dispatches platform-agnostic StreamElements events (`onTip`, `onBotCounter`, `onWidgetButton`, `onKVStoreUpdate`, `onEventSkip`, `onToggleSound`, `onStoreRedemption`).
2. **Platform & Integration Provider Plugins (`modules/twitch/Events.mjs` → `window.TwitchEvents`, `modules/ECH0/Events.mjs` → `window.ECH0Events`)** — modular plugins for platform-specific and custom events (like Twitch subscriptions, cheers, follows, raids, chat messages, and ECH0 messages).

# Plug-and-Play Loading (Initialized Only Once)

You never need to manually wire providers together or worry about duplicate listeners:

- **Combined bundle (`dist/se-tools.min.js`)**: Automatically loads `window.Events` and registers `window.TwitchEvents` and `window.ECH0Events`.
- **StreamElements-only (`dist/Events.min.js`)**: Loads only the StreamElements base events without any provider-specific code.
- **Provider standalone (`dist/twitch/Events.min.js`, `dist/ECH0/Events.min.js`, or any future provider such as YouTube/Kick)**: Importing or loading a provider **automatically loads and initializes the StreamElements base `Events` dispatcher on `window.Events` — and guarantees it is initialized only once**.
- **Multiple scripts in any order**: If you load `dist/Events.min.js` alongside `dist/twitch/Events.min.js` and/or `dist/ECH0/Events.min.js`, whichever script runs first creates the single `window.Events` singleton and every subsequent provider attaches to that same instance—preventing duplicate `window` listeners and `SE_API.resumeQueue()` conflicts.

```html
<!-- Option 1: All-in-one bundle (SE + Twitch + ECH0 + DOM + Queue + Utils + Core) -->
<script defer src="https://cdn.jsdelivr.net/gh/reboot0-de/se-tools@2/dist/se-tools.min.js"></script>

<!-- Option 2: StreamElements base events only -->
<script defer src="https://cdn.jsdelivr.net/gh/reboot0-de/se-tools@2/dist/Events.min.js"></script>

<!-- Option 3: Twitch provider standalone (automatically loads SE base events once) -->
<script defer src="https://cdn.jsdelivr.net/gh/reboot0-de/se-tools@2/dist/twitch/Events.min.js"></script>

<!-- Option 4: ECH0 events standalone (automatically loads SE base events once) -->
<script defer src="https://cdn.jsdelivr.net/gh/reboot0-de/se-tools@2/dist/ECH0/Events.min.js"></script>
```

# Listening For Events

Instead of manually branching through nested `onEventReceived` checks, define global handler functions using the `on<EventName>(data)` convention:

```javascript
function onResub(data)
{
  console.log(`${data.name} resubscribed for ${data.amount} months!`);
}
```

> **Note:** Make sure your `<script defer ...>` tag uses `defer` (or loads after your widget script defines the `on<EventName>` functions) so `Events` can discover your handlers on startup. If you add or remove `window.on*` functions dynamically at runtime, call `window.Events.refresh()`.

## StreamElements Base Events (window.Events)

Available whenever `Events.min.js`, `se-tools.min.js`, or any provider script (such as `twitch/Events.min.js`) is loaded.

### onWidgetLoad
Triggered once the widget and document finish loading.

```javascript
function onWidgetLoad(obj)
{
  const { fieldData, channel, currency } = obj.detail;
  console.log(`Widget loaded for ${channel.username}!`, fieldData, currency);
}
```

### onSessionUpdate
Triggered whenever an event updates your session data (`obj.detail.session`).

```javascript
function onSessionUpdate(obj)
{
  const session = obj.detail.session;
  console.log("Session updated!", session);
}
```

### onEventReceived
Optional raw passthrough handler. If you define `window.onEventReceived(obj)`, it receives every incoming StreamElements `onEventReceived` event before specific handlers run.

### onTip
Triggered when someone tips through your StreamElements tipping page.

```javascript
function onTip(data)
{
  console.log(`${data.name} tipped ${Utils.formatCurrency(data.amount, "USD", "en-US")}!`);
}
```

### onBotCounter
Triggered when a StreamElements Bot Counter value changes.

```javascript
function onBotCounter(data)
{
  console.log(`Counter "${data.counter}" is now ${data.value}`);
}
```

### onWidgetButton
Triggered when a custom button defined in your widget fields is clicked in the Overlay Editor.

```javascript
function onWidgetButton(data)
{
  console.log(`Button "${data.field}" clicked with value: ${data.value}`);
}
```

### onKVStoreUpdate
Triggered when a StreamElements Key-Value Store entry is updated (including across widgets).

```javascript
function onKVStoreUpdate(data)
{
  console.log(`KVStore key "${data.key}" updated:`, data.value);
}
```

### onEventSkip, onToggleSound & onStoreRedemption

```javascript
function onEventSkip()
{
  console.log("Alert skipped!");
}

function onToggleSound(data)
{
  console.log(`Alerts are now ${data.muted ? "muted" : "unmuted"}`);
}

function onStoreRedemption(data)
{
  console.log("Store redemption received:", data);
}
```

## Twitch Provider Events (window.TwitchEvents)

Available when `twitch/Events.min.js` or `se-tools.min.js` is loaded.

### onNewSubscription
Triggered when someone subscribes for the first time (month 1, non-gifted).

```javascript
function onNewSubscription(data)
{
  console.log(`${data.name} is our newest subscriber!`);
}
```

### onResub
Triggered when a viewer continues their subscription for more than 1 month.

```javascript
function onResub(data)
{
  console.log(`${data.name} resubscribed for ${data.amount} months!`);
}
```

### onSubscription
Triggered for **both** new subscriptions and resubs—useful when you don't need to handle them separately.

```javascript
function onSubscription(data)
{
  console.log(`${data.name} subscribed (${data.amount} month(s))!`);
}
```

### onSubGift
Triggered for a targeted gifted subscription to a specific recipient.

```javascript
function onSubGift(data)
{
  console.log(`${data.sender} just gifted a subscription to ${data.name}!`);
}
```

### onSubBomb
Triggered on the initial announcement of a community sub gift (SubBomb) before individual recipients are known.

```javascript
function onSubBomb(data)
{
  console.log(`${data.sender} just gifted ${data.amount} subs to the community!`);
}
```

### onSubBombComplete
Triggered **after** all individual subs in a SubBomb have been received. Passes an array of recipient usernames as the second parameter.

```javascript
function onSubBombComplete(data, recipients)
{
  console.log(`${data.sender} gifted ${data.amount} subs to: ${recipients.join(", ")}`);
}
```

### onCommunityGift
Triggered for each individual gifted sub within a SubBomb.

```javascript
function onCommunityGift(data)
{
  console.log(`${data.sender} gifted a sub to ${data.name} as part of a SubBomb!`);
}
```

### onRaid
Triggered when another channel raids yours.

```javascript
function onRaid(data)
{
  console.log(`${data.name} raided with ${data.amount} viewers!`);
}
```

### onCheer
Triggered when someone cheers Bits in your channel.

```javascript
function onCheer(data)
{
  console.log(`${data.name} cheered ${data.amount} Bits!`);
}
```

### onFollow
Triggered when someone follows your channel.

```javascript
function onFollow(data)
{
  console.log(`${data.name} just followed!`);
}
```

### onChatMessage
Triggered when someone sends a message in your chat. In v2, the raw StreamElements message event is passed directly so you can wrap it with [TwitchChatMessage](./ChatMessage.md) whenever you need the helper methods:

```javascript
function onChatMessage(event)
{
  const message = new TwitchChatMessage(event);
  console.log(`${message.getDisplayName()} wrote: ${message.getText()}`);
}
```

### onDeleteMessage & onDeleteMessages
Triggered when a single message is deleted or a user's messages are cleared due to a ban or timeout. See the "Message Deletion" section in [Twitch Chat Messages](./ChatMessage.md#message-deletion).

```javascript
function onDeleteMessage(data)
{
  console.log(`Message ${data.msgId} was deleted!`);
}

function onDeleteMessages(data)
{
  console.log(`Messages from user ${data.userId} were cleared!`);
}
```

## ECH0 Provider Events (window.ECH0Events)

Available when `ECH0/Events.min.js` or `se-tools.min.js` is loaded.

### onECH0
Bridges `postMessage` payloads from StreamElements overlays into custom window events, automatically parses any JSON object string in `event.detail.data` (defaulting to `{}` when empty), and passes `(name, data)` directly to `onECH0`:

```javascript
function onECH0(name, data)
{
  if (name === "update-theme")
  {
    if (data.theme)
    {
      setTheme(data.theme);
    }
    if (data.background)
    {
      setBackground(data.background);
    }
  }
}
```

# Destructuring Parameters

You can use JavaScript destructuring ([MDN](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Operators/Destructuring_assignment)) to pull out only the fields you need:

```javascript
function onResub({ name, amount })
{
  console.log(`${name} resubscribed for ${amount} months!`);
}

function onSubBombComplete({ sender, amount }, [firstRecipient])
{
  console.log(`${sender} gifted ${amount} subs (first recipient: ${firstRecipient})!`);
}
```

# Writing Custom Event Providers

You can plug your own event provider into `window.Events` at runtime using `Events.register(provider)`:

```javascript
const customProvider = {
  name: "my-platform",
  events: {
    SuperChat: "superchat-latest",
  },
  handle(listener, event, manager)
  {
    if (manager.expectsEventName("SuperChat") && listener === "superchat-latest")
    {
      Core.callFunc("onSuperChat", event);
      return true;
    }
    return false;
  },
};

window.Events.register(customProvider);
```

# Debugging, Listener Control & Sender Correction

- **Debug logging**: Call `window.Events.debugEvents()` (or `window.Events.debugEvents(false)` to disable) to log all incoming raw event payloads to the console.
- **Dynamic handler refresh**: Call `window.Events.refresh()` if you attach new `window.on<EventName>` functions dynamically after page load.
- **Unregistering listeners / providers**: Call `unregisterOnWidgetLoad()`, `unregisterOnSessionUpdate()`, `unregisterOnEventReceived()`, `unregister("twitch")`, or `unregister("ech0")` on `window.Events` to detach listeners dynamically.
- **Sender correction (Twitch)**: Emulated events in the Overlay Editor sometimes populate `sender` on non-gift subscriptions. `TwitchEvents` corrects this automatically for test events. To disable it, call `window.TwitchEvents.disableSenderCorrection()` inside `onWidgetLoad`.
