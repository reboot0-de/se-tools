---
title: Twitch Chat Messages
group: Tutorials
summary: Inspect roles, badges, chat commands, text filters, and message statistics.
---

The `TwitchChatMessage` class is a helper wrapper designed to simplify working with Twitch chat messages in StreamElements widgets—handling roles, badges, commands, text matching, and message stats.

In v2, `onChatMessage` passes the raw StreamElements message event so you can wrap it explicitly when needed:

```javascript
function onChatMessage(event)
{
  const message = new TwitchChatMessage(event);
  console.log(message.getDisplayName(), message.getText());
  console.log(message.isBroadcaster());
}
```

# Core Getters

| Method | Return Type | Description |
|---|---|---|
| `getUsername()` | `string` | Lowercase login name (`nick`) of the sender — best for comparisons and blocklists |
| `getDisplayName()` | `string` | Capitalized/localized display name of the sender — best for rendering |
| `getUserId()` | `string` | Unique Twitch user ID of the sender |
| `getMessageId()` | `string` | Unique ID of the message (useful for handling `onDeleteMessage`) |
| `getChannel()` | `string` | Channel name where the message was sent |
| `getRoomId()` | `string \| undefined` | Twitch room ID (`room-id` tag) |
| `getText()` | `string` | Plain-text content of the message (whitespace normalized) |
| `getRenderedText()` | `string` | Pre-rendered HTML string including Twitch emotes and cheermotes |
| `getEmotes()` | `Emotes` | Array of emote objects used in the message |
| `getWordList()` | `string[]` | Array of words in the message |
| `getDisplayColor()` | `string` | Sender's chat color, or a random 6-digit hex color fallback |
| `getTimestamp()` | `Date` | `Date` instance representing when the message was sent |
| `getBadges()` | `Badges` | Array of badge objects displayed on the message |
| `getBadgeInfo()` | `string` | Raw `badge-info` IRC tag string (e.g., `"subscriber/35"`) |
| `getBadgesAsHTML(className)` | `string[]` | Array of escaped `<img>` strings for each badge |
| `getCustomRewardId()` | `string \| null` | Twitch Channel Points custom reward ID, or `null` if not a redemption |
| `getRoles()` | `object` | Object with boolean flags (`broadcaster`, `leadModerator`, `moderator`, `vip`, `subscriber`, `bot`, `staff`) |
| `getRawEvent()` | `any` | Unprocessed StreamElements message event object |
| `getTags()` / `getTag(key)` | `object` / `any` | Raw IRC tag object or an individual tag value |
| `hasTag(key)` / `hasBoolTag(key)` | `boolean` | Check whether a tag exists or a Twitch `"0"`/`"1"` boolean tag is enabled |

# Text Operations

Use `getText()` for plain text or `getRenderedText()` when you want StreamElements' pre-rendered HTML with emotes.

To inspect message contents, use `contains(text, caseSensitive)` for simple text searches or `containsRegex(regex)` for regular expressions:

```javascript
// Assuming message text is: "haHAA you're so funny"

// Case-insensitive match (default) -> true
message.contains("haha");

// Case-sensitive match -> true for "haHAA", false for "haha"
message.contains("haHAA", true);

// Regular expression match -> true (matches "funny")
message.containsRegex(/\bf[a-z]+\b/i);
```

# Chat Commands

Use `isCommand(cmdName, cmdPrefix)` and `getCommandArgs(cmdPrefix)` to detect and parse commands:

- `isCommand()` with no arguments returns `true` for any command starting with `!` (or your custom `cmdPrefix`).
- `isCommand("so")` matches `!so` (or `!SO`) as an exact command word—it will **not** falsely match `!song`.
- `getCommandArgs(cmdPrefix)` returns `{ command, args }` (without the prefix), or `null` if the message is not a command. Arguments preserve `@mentions`, URLs, punctuation, and Unicode characters.

```javascript
// Message: "!so @reboot0 check out https://twitch.tv/reboot0"
message.isCommand();        // true
message.isCommand("so");    // true
message.isCommand("!so");   // true
message.isCommand("song");  // false

message.getCommandArgs();
// { command: "so", args: ["@reboot0", "check", "out", "https://twitch.tv/reboot0"] }

// Custom command prefix (e.g. "?ping 123")
message.isCommand("ping", "?"); // true
message.getCommandArgs("?");    // { command: "ping", args: ["123"] }
```

# Roles & Message Flags

Direct boolean checks are provided for Twitch roles and message flags:

- `isBroadcaster()` — channel owner
- `isLeadModerator()` — channel lead moderator
- `isModerator()` — moderator (includes lead moderators)
- `isVIP()` — channel VIP
- `isSubscriber()` — active channel subscriber
- `isBot()` — user has the Twitch bot badge
- `isAction()` — `/me` action message
- `isCustomReward()` — Twitch Channel Points redemption (`message.getCustomRewardId()` returns the reward ID)
- `isFirstTimeChatter()` — sender's first message in the channel
- `isReply()` — message is a reply to another chat message
- `isSharedChatMessage()` — message originated during a shared chat session

# Badges

Use the badge helpers to inspect displayed badges or render them directly into your chat widget:

- `hasBadge(badgeType)` / `hasBadgeRegex(badgeRegex)`
- `hasPrimeBadge()` / `hasFoundersBadge()` / `hasTurboBadge()`
- `getTierBadge()` — returns `1`, `2`, `3`, or `0` (Prime and Founder subs count as tier 1)
- `getMonthsSubscribed()` — total subscribed months from `badge-info` (supports both `subscriber` and `founder`)
- `getBitsBadge()` — displayed bits badge milestone level
- `getGiftsBadge()` — displayed sub-gifter badge milestone level
- `getBadgesAsHTML(className = 'twitch-chat-badge')` — array of escaped HTML `<img>` tags with `data-badge-type`

```javascript
const badgeMarkup = message.getBadgesAsHTML("chat-badge").join("");
DOM.setHTML("#latestBadges", badgeMarkup);
```

Keep in mind that badge milestones only reflect badges the user has chosen to display in chat.

# Stats

`message.getStats()` returns message statistics useful for spam filtering:

```javascript
// Example message: "PogChamp WOW PogChamp WOW" (with 2 Twitch emotes)
const stats = message.getStats();
/*
{
  wordCount: 4,
  emoteCount: 2,
  emotePercentage: 50,
  capsCount: 10,
  capsPercentage: 45.45454545454545,
  specialCharsCount: 0,
  specialCharsPercentage: 0
}
*/

if (stats.emotePercentage > 75) { console.log("Stop spamming emotes"); }
else if (stats.capsPercentage > 75) { console.log("Stop spamming caps"); }
```

Percentages range from `0` (0%) to `100` (100%), and whitespace characters are excluded from character percentage calculations.

# Message Deletion

Store `message.getMessageId()` and `message.getUserId()` as data attributes on rendered messages so you can hide them when `onDeleteMessage` or `onDeleteMessages` triggers:

```html
<div class="message" data-msg-id="myMessageId" data-user-id="myUserId">
  <!-- Message markup -->
</div>
```

```javascript
function onDeleteMessage({ msgId })
{
  DOM.setCSSProp(`.message[data-msg-id="${msgId}"]`, "display", "none");
}

function onDeleteMessages({ userId })
{
  DOM.setCSSProp(`.message[data-user-id="${userId}"]`, "display", "none");
}
```

# Username Helpers

All username helpers compare against `getUsername()` (the lowercase login `nick`):

- `usernameOnList(list)` — case-insensitive match against an array of usernames
- `hasUsername(name)` — case-insensitive exact username check
- `hasUserId(id)` — exact user ID check
- `usernameContains(text, caseSensitive)` / `usernameContainsRegex(regex)`

```javascript
const ignoredBots = ["Nightbot", "StreamElements", "Moobot"];
if (message.usernameOnList(ignoredBots))
{
  return;
}
```
