/**
 * Twitch event provider plugin module for the StreamElements {@link Events} dispatcher.
 * @module TwitchEvents
 * @since 2.0.0
 */
import Core from '../Core.mjs';
import Events from '../Events.mjs';

/** Milliseconds before an unfinished SubBomb entry is considered stale when a new SubBomb starts. */
const SUB_BOMB_TTL_MS = 30_000;

/**
 * Twitch event provider plugin for the StreamElements {@link Events} dispatcher.
 *
 * Handles Twitch-specific events (`onNewSubscription`, `onResub`, `onSubscription`, `onSubGift`,
 * `onCommunityGift`, `onSubBomb`, `onSubBombComplete`, `onCheer`, `onFollow`, `onRaid`,
 * `onChatMessage`, `onDeleteMessage`, and `onDeleteMessages`).
 *
 * Importing this module (or loading `dist/twitch/Events.min.js`) automatically ensures the
 * base StreamElements {@link Events} dispatcher is loaded and initialized **once** on `window.Events`,
 * then registers `window.TwitchEvents` as a provider on it.
 * @since 2.0.0
 */
export class TwitchEvents
{
  /**
   * @param {Events | null} [eventsManager=null] - Optional {@link Events} dispatcher instance to register with immediately.
   */
  constructor(eventsManager = null)
  {
    this.name = 'twitch';
    /** @type {Record<string, Array<{ amount: number, recipients: string[], updatedAt: number }>>} */
    this.giftCollection      = {};
    this.useSenderCorrection = true;

    /** @type {Record<string, string>} */
    this.events = {
      'NewSubscription': 'subscriber-latest',
      'Resub':           'subscriber-latest',
      'Subscription':    'subscriber-latest',
      'SubGift':         'subscriber-latest',
      'CommunityGift':   'subscriber-latest',
      'SubBomb':         'subscriber-latest',
      'SubBombComplete': 'subscriber-latest',
      'Cheer':           'cheer-latest',
      'Follow':          'follower-latest',
      'Raid':            'raid-latest',
      'ChatMessage':     'message',
      'DeleteMessage':   'delete-message',
      'DeleteMessages':  'delete-messages',
    };

    if (eventsManager)
    {
      eventsManager.register(this);
    }
  }

  /**
   * Disables the sender correction for emulated Twitch subscription test events.
   *
   * You can call this via `window.TwitchEvents.disableSenderCorrection()`.
   * @since 1.0.0
   */
  disableSenderCorrection()
  {
    this.useSenderCorrection = false;
  }

  /**
   * Handles incoming Twitch events routed from the central {@link Events} dispatcher.
   * @param {string} l - The StreamElements listener key.
   * @param {any} e - The event payload.
   * @param {Events} manager - The central {@link Events} dispatcher instance.
   * @returns {boolean} `true` if at least one Twitch handler ran, `false` otherwise.
   * @since 2.0.0
   */
  handle(l, e, manager)
  {
    // Chat message
    if (manager.expectsEventName('ChatMessage') && l === this.events['ChatMessage'])
    {
      this.onChatMessageHandler(e);
      return true;
    }
    // Single message deleted
    if (manager.expectsEventName('DeleteMessage') && l === this.events['DeleteMessage'])
    {
      this.onDeleteMessageHandler(e);
      return true;
    }
    // Multiple messages deleted (User Timeout / Ban)
    if (manager.expectsEventName('DeleteMessages') && l === this.events['DeleteMessages'])
    {
      this.onDeleteMessagesHandler(e);
      return true;
    }
    // Subscriptions & Gifts
    if (l === 'subscriber-latest')
    {
      let handled = false;

      // Correct sender on test alerts without mutating the shared incoming event object
      const payload = (this.useSenderCorrection && e.isTest && !(e.gifted && e.isCommunityGift) && !e.bulkGifted && e.sender !== undefined)
        ? { ...e, sender: undefined }
        : e;

      // New Sub
      if (!payload.gifted && payload.amount === 1 && payload.sender === undefined)
      {
        if (manager.expectsEventName('NewSubscription'))
        {
          this.onNewSubscriptionHandler(payload);
          handled = true;
        }
        if (manager.expectsEventName('Subscription'))
        {
          this.onSubscriptionHandler(payload);
          handled = true;
        }
      }
      // Resub
      else if (!payload.gifted && payload.amount > 1 && payload.sender === undefined)
      {
        if (manager.expectsEventName('Resub'))
        {
          this.onResubHandler(payload);
          handled = true;
        }
        if (manager.expectsEventName('Subscription'))
        {
          this.onSubscriptionHandler(payload);
          handled = true;
        }
      }
      // Targeted Gift
      else if (payload.gifted && !payload.isCommunityGift)
      {
        if (manager.expectsEventName('SubGift'))
        {
          this.onSubGiftHandler(payload);
          handled = true;
        }
      }
      // SubBomb - Initial Announcement
      else if (payload.bulkGifted && !payload.isCommunityGift)
      {
        if (manager.expectsEventName('SubBombComplete'))
        {
          const g = payload?.sender?.toLowerCase();
          const amount = Number(payload?.amount ?? payload?.count ?? 0);
          if (g && amount > 0)
          {
            const now = Date.now();
            const active = (this.giftCollection[g] ?? []).filter((entry) => (now - entry.updatedAt) <= SUB_BOMB_TTL_MS);
            active.push({ amount, recipients: [], updatedAt: now });
            this.giftCollection[g] = active;
          }
        }

        if (manager.expectsEventName('SubBomb'))
        {
          this.onSubBombHandler(payload);
          handled = true;
        }
      }
      // SubBomb - Individual Community Gift
      else if (payload.gifted && payload.isCommunityGift)
      {
        if (manager.expectsEventName('CommunityGift'))
        {
          this.onCommunityGiftHandler(payload);
          handled = true;
        }

        if (manager.expectsEventName('SubBombComplete'))
        {
          const g = payload?.sender?.toLowerCase();
          const queue = g ? this.giftCollection[g] : undefined;

          if (g && Array.isArray(queue) && queue.length > 0)
          {
            const now = Date.now();
            while (queue.length > 1 && (now - queue[0].updatedAt) > SUB_BOMB_TTL_MS)
            {
              queue.shift();
            }

            const current = queue[0];
            current.updatedAt = now;
            current.recipients.push(payload.name);

            if (current.recipients.length >= current.amount)
            {
              queue.shift();
              if (queue.length === 0)
              {
                delete this.giftCollection[g];
              }

              this.onSubBombCompleteHandler({ ...payload, amount: current.amount }, current.recipients);
              handled = true;
            }
          }
        }
      }

      return handled;
    }
    // Cheer
    if (manager.expectsEventName('Cheer') && l === this.events['Cheer'])
    {
      this.onCheerHandler(e);
      return true;
    }
    // Raid
    if (manager.expectsEventName('Raid') && l === this.events['Raid'])
    {
      this.onRaidHandler(e);
      return true;
    }
    // Follow
    if (manager.expectsEventName('Follow') && l === this.events['Follow'])
    {
      this.onFollowHandler(e);
      return true;
    }

    return false;
  }

  /**
   * Calls `window.onSubscription` when someone subscribes for the first time OR resubscribes.
   * Useful when you don't need to handle them separately.
   * @param {SubscriberEvent | ResubEvent} e - The event data object.
   * @since 2.0.0
   */
  onSubscriptionHandler(e)
  {
    Core.callFunc('onSubscription', e);
  }

  /**
   * Calls `window.onNewSubscription` when someone subscribes for the first time (month 1) on your channel.
   * @param {SubscriberEvent} e - The event data object.
   * @since 2.0.0
   */
  onNewSubscriptionHandler(e)
  {
    Core.callFunc('onNewSubscription', e);
  }

  /**
   * Calls `window.onResub` when someone resubscribes on your channel (month 2+).
   * @param {ResubEvent} e - The event data object.
   * @since 1.0.0
   */
  onResubHandler(e)
  {
    Core.callFunc('onResub', e);
  }

  /**
   * Calls `window.onSubGift` when someone gifts a subscription to a specific recipient.
   * @param {SubGiftEvent} e - The event data object.
   * @since 1.0.0
   */
  onSubGiftHandler(e)
  {
    Core.callFunc('onSubGift', e);
  }

  /**
   * Calls `window.onCommunityGift` for each gifted sub in a SubBomb.
   * @param {CommunityGiftEvent} e - The event data object.
   * @since 1.0.0
   */
  onCommunityGiftHandler(e)
  {
    Core.callFunc('onCommunityGift', e);
  }

  /**
   * Calls `window.onSubBomb` on the initial SubBomb announcement (before individual recipients are known).
   * @param {SubBombEvent} e - The event data object.
   * @since 1.0.0
   */
  onSubBombHandler(e)
  {
    Core.callFunc('onSubBomb', e);
  }

  /**
   * Calls `window.onSubBombComplete` after all recipients of a SubBomb have been received.
   * Passes an array of recipient usernames as the second parameter.
   * @param {SubBombEvent} e - The event data object.
   * @param {string[]} recipients - An array of recipient names.
   * @since 1.0.0
   */
  onSubBombCompleteHandler(e, recipients)
  {
    Core.callFunc('onSubBombComplete', e, recipients);
  }

  /**
   * Calls `window.onCheer` when someone cheers (uses Bits) in your channel.
   * @param {CheerEvent} e - The event data object.
   * @since 1.0.0
   */
  onCheerHandler(e)
  {
    Core.callFunc('onCheer', e);
  }

  /**
   * Calls `window.onRaid` when someone raids your channel.
   * @param {RaidEvent} e - The event data object.
   * @since 1.0.0
   */
  onRaidHandler(e)
  {
    Core.callFunc('onRaid', e);
  }

  /**
   * Calls `window.onFollow` when someone follows your channel.
   * @param {FollowEvent} e - The event data object.
   * @since 1.0.0
   */
  onFollowHandler(e)
  {
    Core.callFunc('onFollow', e);
  }

  /**
   * Calls `window.onChatMessage` when someone sends a message in your chat.
   * For flexibility, the raw message event is passed directly instead of auto-wrapping into `TwitchChatMessage`.
   * @param {MessageEvent} e - The event data object.
   * @since 2.0.0
   */
  onChatMessageHandler(e)
  {
    Core.callFunc('onChatMessage', e);
  }

  /**
   * Calls `window.onDeleteMessage` when a single message is deleted by a moderator.
   * @param {DeleteMessageEvent} e - The event data object.
   * @since 1.0.0
   */
  onDeleteMessageHandler(e)
  {
    Core.callFunc('onDeleteMessage', e);
  }

  /**
   * Calls `window.onDeleteMessages` when multiple messages are deleted by a moderator (timeout/ban).
   * @param {DeleteMessagesEvent} e - The event data object.
   * @since 1.0.0
   */
  onDeleteMessagesHandler(e)
  {
    Core.callFunc('onDeleteMessages', e);
  }
}

if (typeof window !== 'undefined')
{
  const manager = (window.Events ??= new Events());
  window.TwitchEvents ??= new TwitchEvents();
  manager.register(window.TwitchEvents);
}

export default TwitchEvents;

/**
 * @typedef {object} SubscriberEvent
 * @property {string} _id
 * @property {string} name
 * @property {number} amount
 * @property {string} tier
 * @property {boolean} sessionTop
 * @property {string} type
 * @property {string} originalEventName
 */

/**
 * @typedef {object} ResubEvent
 * @property {string} _id
 * @property {string} name
 * @property {number} amount
 * @property {string} tier
 * @property {string} message
 * @property {boolean} sessionTop
 * @property {string} type
 * @property {string} originalEventName
 */

/**
 * @typedef {object} SubGiftEvent
 * @property {string} _id
 * @property {string} name
 * @property {number} amount
 * @property {string} tier
 * @property {string} message
 * @property {string} sender
 * @property {boolean} gifted
 * @property {boolean} sessionTop
 * @property {string} type
 * @property {string} originalEventName
 */

/**
 * @typedef {object} SubBombEvent
 * @property {string} _id
 * @property {string} name
 * @property {number} amount
 * @property {number} count
 * @property {string} tier
 * @property {string} message
 * @property {string} sender
 * @property {boolean} bulkGifted
 * @property {boolean} sessionTop
 * @property {string} type
 * @property {string} originalEventName
 */

/**
 * @typedef {object} CommunityGiftEvent
 * @property {string} _id
 * @property {string} name
 * @property {number} amount
 * @property {number} count
 * @property {string} tier
 * @property {string} message
 * @property {string} sender
 * @property {boolean} gifted
 * @property {boolean} isCommunityGift
 * @property {boolean} playedAsCommunityGift
 * @property {boolean} sessionTop
 * @property {string} type
 * @property {string} originalEventName
 */

/**
 * @typedef {object} FollowEvent
 * @property {string} _id
 * @property {string} name
 * @property {boolean} sessionTop
 * @property {string} type
 * @property {string} originalEventName
 */

/**
 * @typedef {object} CheerEvent
 * @property {string} _id
 * @property {string} name
 * @property {number} amount
 * @property {string} message
 * @property {boolean} sessionTop
 * @property {string} type
 * @property {string} originalEventName
 */

/**
 * @typedef {object} RaidEvent
 * @property {string} _id
 * @property {string} name
 * @property {number} amount
 * @property {boolean} sessionTop
 * @property {string} type
 * @property {string} originalEventName
 */

/**
 * @typedef {object} MessageTags
 * @property {string} [badge-info]
 * @property {string} [badges]
 * @property {string} [client-nonce]
 * @property {string} [color]
 * @property {string} [custom-reward-id]
 * @property {string} [display-name]
 * @property {string} [emotes]
 * @property {string} [first-msg]
 * @property {string} [flags]
 * @property {string} [id]
 * @property {string} [mod]
 * @property {string} [reply-parent-msg-id]
 * @property {string} [reply-thread-parent-msg-id]
 * @property {string} [room-id]
 * @property {string} [source-id]
 * @property {string} [source-room-id]
 * @property {string} [subscriber]
 * @property {number | string} [tmi-sent-ts]
 * @property {string} [turbo]
 * @property {string} [user-id]
 * @property {string} [user-type]
 * @property {string} [vip]
 */

/**
 * @typedef {object} MessageEvent
 * @property {string} service
 * @property {string} renderedText
 * @property {object} data
 * @property {number} data.time
 * @property {MessageTags} data.tags
 * @property {string} data.nick
 * @property {string} data.userId
 * @property {string} data.displayName
 * @property {string} data.displayColor
 * @property {Array<object>} data.badges
 * @property {string} data.channel
 * @property {string} data.text
 * @property {boolean} data.isAction
 * @property {Array<object>} data.emotes
 * @property {string} data.msgId
 */

/**
 * @typedef {object} DeleteMessageEvent
 * @property {string} msgId
 */

/**
 * @typedef {object} DeleteMessagesEvent
 * @property {string} userId
 */
