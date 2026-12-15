/**
 * Wrapper module for StreamElements Twitch chat message events.
 * @module TwitchChatMessage
 * @since 2.0.0
 */
import Utils from '../Utils.mjs';

/**
 * Escapes HTML attribute special characters to prevent broken markup or injection.
 * @param {any} value
 * @returns {string}
 */
function escapeAttr(value)
{
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

/**
 * Wrapper class for StreamElements Twitch chat message events with helpers for roles, badges, commands, text matching, and message stats.
 * @since 2.0.0
 */
export class TwitchChatMessage
{
  /**
   * @param {any} event - The StreamElements chat message event object.
   */
  constructor(event)
  {
    this.event = event ?? {};
  }

  /**
   * Returns the username (nick) of the sender. This is useful for checking the name against custom logic.
   *
   * For display purposes in a widget, use `getDisplayName` instead.
   * @returns {string}
   */
  getUsername()
  {
    return this.event?.data?.nick ?? '';
  }

  /**
   * Returns the userId of the sender. This is useful for checking the user against custom logic.
   *
   * For display purposes in a widget, use `getDisplayName` instead.
   * @returns {string}
   */
  getUserId()
  {
    return this.event?.data?.userId ?? '';
  }

  /**
   * Returns the displayName of the sender. This value can be capitalized or use special characters.
   * @returns {string}
   */
  getDisplayName()
  {
    return this.event?.data?.displayName ?? '';
  }

  /**
   * Returns the unique ID of the chat message (useful for handling `onDeleteMessage`).
   * @returns {string}
   * @since 2.0.0
   */
  getMessageId()
  {
    return this.event?.data?.msgId ?? '';
  }

  /**
   * Returns the raw, unprocessed StreamElements message event object passed to the constructor.
   * @returns {any}
   * @since 2.0.0
   */
  getRawEvent()
  {
    return this.event;
  }

  /**
   * Returns the raw `badge-info` IRC tag string (e.g., `"subscriber/35"`), or an empty string if absent.
   * @returns {string}
   * @since 2.0.0
   */
  getBadgeInfo()
  {
    return this.getTag('badge-info') ?? '';
  }

  /**
   * Returns an array of all emotes used in the message.
   * @returns {Emotes}
   * @since 2.0.0
   */
  getEmotes()
  {
    return Array.isArray(this.event?.data?.emotes) ? this.event.data.emotes : [];
  }

  /**
   * Returns an array of all badges the sender has displayed in the message.
   * @returns {Badges}
   */
  getBadges()
  {
    return Array.isArray(this.event?.data?.badges) ? this.event.data.badges : [];
  }

  /**
   * Returns the sender's chat badges as an array of HTML `<img>` tags in their default size of 72px.
   * Use `className` to assign a custom CSS class (defaults to `twitch-chat-badge`).
   * Each image includes a `data-badge-type` attribute so you can target specific badges in CSS (e.g., `[data-badge-type="moderator"]`).
   * @param {string} [className='twitch-chat-badge']
   * @returns {string[]}
   */
  getBadgesAsHTML(className = 'twitch-chat-badge')
  {
    const safeClass = escapeAttr(className);
    return this.getBadges().map(
      (badge) => `<img class="${safeClass}" src="${escapeAttr(badge.url)}" alt="${escapeAttr(badge.description)}" data-badge-type="${escapeAttr(badge.type)}" />`
    );
  }

  /**
   * Returns whether the sender has a given badge-type or not.
   * @param {string} badgeType
   * @returns {boolean}
   */
  hasBadge(badgeType)
  {
    return this.getBadges().some((badge) => badge.type === badgeType);
  }

  /**
   * Returns whether the sender has a badge-type matching a given RegEx or not.
   * @param {RegExp} badgeRegex
   * @returns {boolean}
   */
  hasBadgeRegex(badgeRegex)
  {
    if (!(badgeRegex instanceof RegExp)) { return false; }
    return this.getBadges().some((badge) => badgeRegex.test(badge.type));
  }

  /**
   * Returns an object with boolean flags for each role of the sender.
   * @returns {{broadcaster: boolean, leadModerator: boolean, moderator: boolean, vip: boolean, subscriber: boolean, bot: boolean, staff: boolean}}
   * @since 2.0.0
   */
  getRoles()
  {
    return {
      broadcaster:   this.isBroadcaster(),
      leadModerator: this.isLeadModerator(),
      moderator:     this.isModerator(),
      vip:           this.isVIP(),
      subscriber:    this.isSubscriber(),
      bot:           this.isBot(),
      staff:         this.hasBadge('staff'),
    };
  }

  /**
   * Returns whether the sender is the broadcaster (channel owner).
   * @returns {boolean}
   * @since 1.0.0
   */
  isBroadcaster()
  {
    return this.hasBadge('broadcaster');
  }

  /**
   * Returns whether the sender is a lead-moderator in the channel.
   * @returns {boolean}
   */
  isLeadModerator()
  {
    return this.hasBadge('lead_moderator');
  }

  /**
   * Returns whether the sender is a moderator in the channel.
   * @returns {boolean}
   */
  isModerator()
  {
    return this.hasBoolTag('mod') || this.isLeadModerator();
  }

  /**
   * Returns whether the sender has a Bot badge.
   * @returns {boolean}
   */
  isBot()
  {
    return this.hasBadge('bot-badge');
  }

  /**
   * Returns whether the sender is a VIP in the channel.
   * @returns {boolean}
   */
  isVIP()
  {
    return this.hasBoolTag('vip') || this.hasBadge('vip');
  }

  /**
   * Returns whether the sender is a subscriber (including Channel Founders).
   * @returns {boolean}
   */
  isSubscriber()
  {
    return this.hasBoolTag('subscriber')
      || this.hasFoundersBadge()
      || (this.getTag('subscriber') === undefined && this.hasBadge('subscriber'));
  }

  /**
   * Returns whether the sender has a Prime Gaming badge.
   * @returns {boolean}
   */
  hasPrimeBadge()
  {
    return this.hasBadge('premium');
  }

  /**
   * Returns whether the sender has a Channel Founder badge.
   * @returns {boolean}
   * @since 2.0.0
   */
  hasFoundersBadge()
  {
    return this.hasBadge('founder') || /\bfounder\/\d+/i.test(this.getTag('badges') ?? '');
  }

  /**
   * Returns whether the sender has Twitch Turbo.
   * @returns {boolean}
   */
  hasTurboBadge()
  {
    return this.hasBoolTag('turbo') || this.hasBadge('turbo');
  }

  /**
   * Returns the sender's current subscription-tier as number (1 = tier 1, 2 = tier 2, 3 = tier 3, 0 = no sub).
   *
   * Prime and Founder subs count as tier 1, and non-subs return 0.
   * @returns {number}
   */
  getTierBadge()
  {
    const groups = Utils.matchRegexGroups(this.getTag('badges') ?? '', /subscriber\/(?<version>\d+)/i);
    if (!groups?.version)
    {
      return this.hasFoundersBadge() ? 1 : 0;
    }
    const version = parseInt(groups.version, 10);
    if (version >= 3000) { return 3; }
    if (version >= 2000) { return 2; }
    return 1;
  }

  /**
   * Returns the total number of months the sender has been subscribed to the channel (supports both `subscriber` and `founder` badge-info).
   * @returns {number}
   */
  getMonthsSubscribed()
  {
    const groups = Utils.matchRegexGroups(this.getTag('badge-info') ?? '', /(?:subscriber|founder)\/(?<months>[1-9][0-9]*)/i);
    return groups?.months ? parseInt(groups.months, 10) : 0;
  }

  /**
   * Returns the current bits badge level, if the sender chose to display it.
   *
   * This is not an accurate total amount and will only be upgraded on each reached bit milestone.
   * @returns {number}
   */
  getBitsBadge()
  {
    const groups = Utils.matchRegexGroups(this.getTag('badges') ?? '', /bits\/(?<bits>[1-9][0-9]*)/i);
    return groups?.bits ? parseInt(groups.bits, 10) : 0;
  }

  /**
   * Returns the current sub-gifts badge level, if the sender chose to display it.
   *
   * This is not an accurate total amount and will only reflect each reached sub-gift milestone.
   * @returns {number}
   */
  getGiftsBadge()
  {
    const groups = Utils.matchRegexGroups(this.getTag('badges') ?? '', /sub-gifter\/(?<gifts>[1-9][0-9]*)/i);
    return groups?.gifts ? parseInt(groups.gifts, 10) : 0;
  }

  /**
   * Returns the name of the channel where the message was sent.
   * @returns {string}
   */
  getChannel()
  {
    return this.event?.data?.channel ?? '';
  }

  /**
   * Returns the tag object associated with the message.
   *
   * The returned object changes based on the type and contents of the message.
   * @returns {Record<string, any>}
   */
  getTags()
  {
    return this.event?.data?.tags ?? {};
  }

  /**
   * Returns the value for a given tag key or undefined if it doesn't exist.
   * @param {string} key
   * @returns {any}
   */
  getTag(key)
  {
    return this.getTags()[key];
  }

  /**
   * Returns whether a tag with the given key exists and is non-empty on the message.
   * @param {string} key
   * @returns {boolean}
   */
  hasTag(key)
  {
    return Utils.isset(this.getTag(key));
  }

  /**
   * Returns whether a Twitch boolean IRC tag (e.g. `mod`, `subscriber`, `turbo`, `first-msg`) is truthy (`"1"`, `1`, or `true`).
   * @param {string} key
   * @returns {boolean}
   */
  hasBoolTag(key)
  {
    const value = this.getTag(key);
    return value === '1' || value === 1 || value === true;
  }

  /**
   * Returns a Date object for the timestamp of the message.
   * @returns {Date}
   */
  getTimestamp()
  {
    return new Date(this.event?.data?.time);
  }

  /**
   * Returns the message as plain text.
   * This includes emotes and bits without parsing.
   * @returns {string}
   */
  getText()
  {
    return Utils.trimSpaces(this.event?.data?.text ?? '');
  }

  /**
   * Returns a pre-rendered version of the message as a string with potential HTML contents for emotes and bits.
   * Useful if you don't want to do the parsing yourself.
   * @returns {string}
   */
  getRenderedText()
  {
    return this.event?.renderedText ?? '';
  }

  /**
   * Returns the stats object for the message. Can be used to filter out spam or special chars.
   *
   * Percentages range from 0 (0%) to 100 (100%). Whitespaces are excluded from character percentage calculations.
   * @returns {{wordCount: number, emoteCount: number, emotePercentage: number, capsCount: number, capsPercentage: number, specialCharsCount: number, specialCharsPercentage: number}}
   */
  getStats()
  {
    const text              = this.getText();
    const nonSpaceLen       = text.replace(/\s+/g, '').length;
    const emotes            = this.getEmotes();
    const wordCount         = text === '' ? 0 : this.getWordList().length;
    const emoteCount        = emotes.length;
    const capsCount         = (text.match(/[A-Z]/g) || []).length;
    const specialCharsCount = (text.match(/[^a-zA-Z0-9\s]/g) || []).length;

    return {
      wordCount,
      emoteCount,
      emotePercentage:        Utils.getPercentageOf(emoteCount, wordCount),
      capsCount,
      capsPercentage:         Utils.getPercentageOf(capsCount, nonSpaceLen),
      specialCharsCount,
      specialCharsPercentage: Utils.getPercentageOf(specialCharsCount, nonSpaceLen),
    };
  }

  /**
   * Returns the sender's `displayColor` or generates a new random hex-color string if they didn't set any themselves.
   * The random color will not persist between messages.
   * @returns {string}
   */
  getDisplayColor()
  {
    return Utils.isset(this.event?.data?.displayColor) ? this.event.data.displayColor : Utils.getRandomHexColor();
  }

  /**
   * Returns whether the message is an action (e.g., `/me`).
   * @returns {boolean}
   */
  isAction()
  {
    return this.event?.data?.isAction === true;
  }

  /**
   * Returns whether the message is a custom channel-points reward.
   * @returns {boolean}
   */
  isCustomReward()
  {
    return this.hasTag('custom-reward-id');
  }

  /**
   * Returns the Twitch Channel Points custom reward ID if the message is a redemption, or `null` otherwise.
   * @returns {string | null}
   * @since 2.0.0
   */
  getCustomRewardId()
  {
    return this.getTag('custom-reward-id') ?? null;
  }

  /**
   * Returns whether the message is a command.
   *
   * You can also check for specific commands using the `cmdName` parameter (case-insensitive, exact command word match).
   * @param {string} [cmdName=""] - The command name to check for
   * @param {string} [cmdPrefix="!"] - The command prefix. Commands usually start with an `!`
   * @returns {boolean}
   */
  isCommand(cmdName = '', cmdPrefix = '!')
  {
    const text = this.getText();
    if (!text.startsWith(cmdPrefix) || text.length <= cmdPrefix.length) { return false; }

    const firstWord = text.split(' ', 1)[0];
    if (firstWord.length <= cmdPrefix.length) { return false; }

    if (cmdName === '') { return true; }

    const expected = (cmdName.startsWith(cmdPrefix) ? cmdName : cmdPrefix + cmdName).toLocaleLowerCase();
    return firstWord.toLocaleLowerCase() === expected;
  }

  /**
   * Returns an object containing the name and arguments of a used command, or null if none was used.
   * @param {string} [cmdPrefix="!"] - The command prefix to strip. Defaults to `'!'`.
   * @returns {{args: string[], command: string} | null}
   */
  getCommandArgs(cmdPrefix = '!')
  {
    if (!this.isCommand('', cmdPrefix)) { return null; }

    const parts = Utils.createList(this.getText(), ' ', true);
    const command = parts[0].slice(cmdPrefix.length);
    if (!command) { return null; }

    return { command, args: parts.slice(1) };
  }

  /**
   * Returns an array with each word of the message as an element.
   * @returns {Array<string>}
   */
  getWordList()
  {
    return Utils.createList(this.getText(), ' ', true);
  }

  /**
   * Returns whether the message contains a given text.
   * @param {string} text - The text to check for.
   * @param {boolean} [caseSensitive=false] - Determines if the check should be case-sensitive.
   * @returns {boolean}
   */
  contains(text, caseSensitive = false)
  {
    return Utils.containsText(this.getText(), text, caseSensitive) === true;
  }

  /**
   * Returns whether the given regular expression matches the text of the message.
   * @param {RegExp} regex - The regular expression to check for. Can either be an instance of RegExp or in literal notation.
   * @returns {boolean}
   */
  containsRegex(regex)
  {
    return Utils.matchesRegex(this.getText(), regex);
  }

  /**
   * Returns whether the sender's username exists in a given array. This check is case-insensitive.
   * You could use this function to check against custom blocklists or filters.
   * @param {Array<string>} list - An array of names to look up the username in.
   * @returns {boolean}
   */
  usernameOnList(list)
  {
    if (Array.isArray(list) && list.length > 0)
    {
      const username = this.getUsername().toLocaleLowerCase();
      for (const entry of list)
      {
        if (entry?.toLocaleLowerCase() === username) { return true; }
      }
    }
    return false;
  }

  /**
   * Returns whether the sender's name matches a given username. This check is case-insensitive.
   * @param {string} name - The username to check for.
   * @returns {boolean}
   */
  hasUsername(name)
  {
    return this.getUsername().toLocaleLowerCase() === name?.toLocaleLowerCase();
  }

  /**
   * Returns whether the sender's userId matches a given userId.
   * @param {string} id - The userId to check for.
   * @returns {boolean}
   */
  hasUserId(id)
  {
    return this.getUserId() === id;
  }

  /**
   * Returns whether the sender's username contains a given text.
   * @param {string} text - The text to check for.
   * @param {boolean} [caseSensitive=false] - Determines if the check should be case-sensitive.
   * @returns {boolean}
   */
  usernameContains(text, caseSensitive = false)
  {
    return Utils.containsText(this.getUsername(), text, caseSensitive) === true;
  }

  /**
   * Returns whether the sender's username matches the given regular expression.
   * @param {RegExp} regex - The regular expression to check for. Can either be an instance of RegExp or in literal notation.
   * @returns {boolean}
   */
  usernameContainsRegex(regex)
  {
    return Utils.matchesRegex(this.getUsername(), regex);
  }

  /**
   * Returns whether this is the sender's first message in the channel.
   * @returns {boolean}
   */
  isFirstTimeChatter()
  {
    return this.hasBoolTag('first-msg');
  }

  /**
   * Returns whether the message is a reply to another message.
   * @returns {boolean}
   */
  isReply()
  {
    return this.hasTag('reply-parent-msg-id')
        || this.hasTag('reply-thread-parent-msg-id');
  }

  /**
   * Returns the Twitch room ID where the message was sent.
   * @returns {string | undefined}
   */
  getRoomId()
  {
    return this.getTag('room-id');
  }

  /**
   * Returns whether the message was sent during a shared chat with other streamers.
   * @returns {boolean}
   */
  isSharedChatMessage()
  {
    return this.hasTag('source-id')
        || this.hasTag('source-room-id');
  }
}

if (typeof window !== 'undefined')
{
  window.TwitchChatMessage ??= TwitchChatMessage;
}

export default TwitchChatMessage;

/**
 * @typedef {object} Badge
 * @property {string} type
 * @property {string} version
 * @property {string} url
 * @property {string} description
 */

/**
 * @typedef {Badge[]} Badges
 */

/**
 * @typedef {object} Emote
 * @property {string} type
 * @property {string} name
 * @property {string} id
 * @property {boolean} gif
 * @property {boolean} animated
 * @property {object} urls
 * @property {number} start
 * @property {number} end
 */

/**
 * @typedef {Emote[]} Emotes
 */
