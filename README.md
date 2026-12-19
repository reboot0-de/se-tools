<img style="margin: auto; display: block; width: 100%; max-width: 600px;" src="https://reboot0-de.github.io/se-tools/images/logo_wide_purple.png" alt="StreamElements Logo" />
<div style="text-align: center; font-size: 26px; font-weight: bold;">Reboot0's Widget Tools</div>
<hr />
<p style="text-align: center; font-style: italic;">Supercharge your custom widgets and focus on the fun parts.</p>
<p style="text-align: center;"><a href="https://github.com/reboot0-de/se-tools">GitHub Repo</a> | <a href="https://reboot0-de.github.io/se-tools/">Documentation</a></p>
<p style="text-align: center; font-size: 18px; font-weight: bold;">This is a community-driven resource and no official product by StreamElements. <sup style="font-size: 10px;">Yet. <sub><img style="height: 18px;" src="https://static-cdn.jtvnw.net/emoticons/v1/2868/1.0" alt="MiniK" /></sub></sup></p>
<hr />

## Introduction
Nobody likes to copy and paste the same boilerplate code over and over every time they want to experiment with StreamElements custom widgets.

Or maybe you come from a more artistic background and feel overwhelmed by the required coding knowledge to start building widgets.

That's where this library comes in handy. Just include it and let it do the heavy lifting, while you focus on the fun parts.

## Installation
You can include the full bundle directly from jsDelivr in your HTML markup:

```html
<!-- Recommended: tracks all v2.x bug fixes without breaking on v3 -->
<script defer src="https://cdn.jsdelivr.net/gh/reboot0-de/se-tools@2/dist/se-tools.min.js"></script>
```

If you prefer pinning an exact release version, replace `@2` with the full tag (for example `@2.0.0`).

You can also include individual standalone module builds from `dist/` if you only need specific functionality:

```html
<!-- Only import SE event-handling (without Twitch) -->
<script defer src="https://cdn.jsdelivr.net/gh/reboot0-de/se-tools@2/dist/Events.min.js"></script>
```
```html
<!-- Import SE event-handling + Twitch events -->
<script defer src="https://cdn.jsdelivr.net/gh/reboot0-de/se-tools@2/dist/twitch/Events.min.js"></script>
```
```html
<!-- Only import DOM utilities -->
<script defer src="https://cdn.jsdelivr.net/gh/reboot0-de/se-tools@2/dist/DOM.min.js"></script>
```

Available standalone modules: `Core.min.js`, `DOM.min.js`, `Utils.min.js`, `Queue.min.js`, `Events.min.js`, `twitch/Events.min.js`, `twitch/ChatMessage.min.js`, and `ECH0/Events.min.js`.

> **Plug-and-play events:** Importing or loading a platform provider such as `twitch/Events.min.js` or `ECH0/Events.min.js` (or any future provider) **automatically includes and initializes the StreamElements base events (`window.Events`) — and only once**. Even if you include `Events.min.js` together with one or more provider scripts in any order, they share the same single `window.Events` dispatcher without duplicate listeners.

Make sure to set the `defer` attribute on the script tag or the script will not work properly.

If you find any bugs or have general improvements, feel free to contribute or report those.

## Usage
Just include the script, and you'll have access to all the functions and classes (`Core`, `DOM`, `Events`, `Queue`, `Utils`, `TwitchEvents`, `TwitchChatMessage`, and `ECH0Events`).

The script will register itself on the `window` instance and auto-initialize its components.

The listener functions for events start with `"on"` followed by the event name in PascalCase syntax: `onEventName`.

Handling new subscriptions is shortened to just this:

```javascript
function onNewSubscription(event)
{
  DOM.setText("#myAlertText", `${event.name} has subscribed!`);
}
```

Handle returning subscribers (resubs) separately with `onResub`:

```javascript
function onResub({ name, amount })
{
  DOM.setText("#myAlertText", `${name} has resubscribed for ${amount} months!`);
}
```

Or handle both new subscriptions and resubs together with `onSubscription`:

```javascript
function onSubscription({ name, amount })
{
  DOM.setText("#myAlertText", `${name} subscribed for ${amount} month(s)!`);
}
```


Learn more about Events in the tutorial section: [`Event Handling`](./typedoc/tutorials/Events.md)
  

For Twitch chat messages, wrap the incoming event with `TwitchChatMessage`:

```javascript
function onChatMessage(event)
{
  const msg = new TwitchChatMessage(event);
  if (msg.isCommand("hello"))
  {
    console.log(`${msg.getDisplayName()} said hello!`);
  }
}
```

A more in-depth explanation of all modules and events can be found in the docs.

## Upgrading from v1
Version 2.0.0 introduces breaking changes to global names, event listener names, `TwitchChatMessage`, `DOM.setCSS`, and `Utils`. See [CHANGELOG.md](./CHANGELOG.md) for the complete list of breaking changes and before/after migration examples.

## Support
If you want to report a bug or have technical questions regarding this library, you can open a new issue on [GitHub](https://github.com/reboot0-de/se-tools/issues).

For general support questions you can use the official [StreamElements Discord](https://discord.com/invite/se) server.

If you find a critical or urgent bug, you can also reach me on Discord at `@reboot0`.

## Building & Development
In most cases, you just want to include the already compiled file without needing to build anything.

If you modified or added some code and want to recompile or verify the project, you can use the following npm scripts (or alternatively use yarn):

- `npm run build` - Compiles and minifies each module into its own browser-compatible file (`dist/[module].min.js`) and bundles all of them into the combined `dist/se-tools.min.js`.
- `npm run build:modules` - Compiles and minifies each module into its own browser-compatible file only.
- `npm run build:bundle` - Compiles and minifies only the all-in-one `dist/se-tools.min.js` bundle.
- `npm run build -- --env module=<ModuleName>` - Compiles a specific module (e.g. `DOM`, `twitch/Events`, `Queue`).
- `npm run docs` - Generates & updates the documentation pages with TypeDoc (`docs/`).
- `npm run test` - Runs the unit test suite.
- `npm run typecheck` - Validates JavaScript JSDoc types with TypeScript.
