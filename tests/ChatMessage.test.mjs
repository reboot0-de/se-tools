import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import TwitchChatMessage from '../modules/twitch/ChatMessage.mjs';

function makeEvent(overrides = {})
{
  const dataOverrides = overrides.data ?? {};
  const tagOverrides = dataOverrides.tags ?? {};
  return {
    service: 'twitch',
    renderedText: overrides.renderedText ?? 'Hello world',
    data: {
      time: 1700000000000,
      nick: 'testuser',
      userId: '12345',
      displayName: 'TestUser',
      displayColor: '#9146ff',
      channel: 'reboot0',
      text: 'Hello world',
      isAction: false,
      badges: [
        { type: 'subscriber', version: '12', url: 'https://example.com/sub.png', description: '1-Year Subscriber' },
      ],
      emotes: [],
      msgId: 'msg-1',
      ...dataOverrides,
      tags: {
        mod: '0',
        subscriber: '0',
        turbo: '0',
        'first-msg': '0',
        badges: '',
        'badge-info': '',
        'room-id': '999',
        ...tagOverrides,
      },
    },
  };
}

describe('TwitchChatMessage', () =>
{
  it('getBadgesAsHTML interpolates attributes properly and escapes HTML', () =>
  {
    const msg = new TwitchChatMessage(makeEvent({
      data: {
        badges: [{ type: 'moderator', version: '1', url: 'https://cdn.test/mod.png', description: 'Mod "A"' }],
      },
    }));

    const html = msg.getBadgesAsHTML('custom-badge');
    assert.deepEqual(html, [
      '<img class="custom-badge" src="https://cdn.test/mod.png" alt="Mod &quot;A&quot;" data-badge-type="moderator" />',
    ]);
  });

  it('boolean IRC tags distinguish "0" from "1"', () =>
  {
    const regular = new TwitchChatMessage(makeEvent());
    assert.equal(regular.isModerator(), false);
    assert.equal(regular.isSubscriber(), false);
    assert.equal(regular.hasTurboBadge(), false);
    assert.equal(regular.isFirstTimeChatter(), false);
    assert.equal(regular.isVIP(), false);

    const privileged = new TwitchChatMessage(makeEvent({
      data: {
        tags: { mod: '1', subscriber: '1', turbo: '1', 'first-msg': '1', vip: '1' },
      },
    }));
    assert.equal(privileged.isModerator(), true);
    assert.equal(privileged.isSubscriber(), true);
    assert.equal(privileged.hasTurboBadge(), true);
    assert.equal(privileged.isFirstTimeChatter(), true);
    assert.equal(privileged.isVIP(), true);
  });

  it('getTierBadge returns 0, 1, 2, or 3 accurately including 100+ month badges', () =>
  {
    assert.equal(new TwitchChatMessage(makeEvent({ data: { tags: { badges: '' } } })).getTierBadge(), 0);
    assert.equal(new TwitchChatMessage(makeEvent({ data: { tags: { badges: 'subscriber/0' } } })).getTierBadge(), 1);
    assert.equal(new TwitchChatMessage(makeEvent({ data: { tags: { badges: 'subscriber/12' } } })).getTierBadge(), 1);
    assert.equal(new TwitchChatMessage(makeEvent({ data: { tags: { badges: 'subscriber/2003' } } })).getTierBadge(), 2);
    assert.equal(new TwitchChatMessage(makeEvent({ data: { tags: { badges: 'subscriber/2108' } } })).getTierBadge(), 2);
    assert.equal(new TwitchChatMessage(makeEvent({ data: { tags: { badges: 'subscriber/3006' } } })).getTierBadge(), 3);
    assert.equal(new TwitchChatMessage(makeEvent({ data: { tags: { badges: 'subscriber/3120' } } })).getTierBadge(), 3);
  });

  it('supports Twitch Channel Founders and Turbo badges accurately', () =>
  {
    const regular = new TwitchChatMessage(makeEvent());
    assert.equal(regular.hasFoundersBadge(), false);

    // Twitch IRC sets subscriber="0" when a Founder equips their founder/0 badge
    const founder = new TwitchChatMessage(makeEvent({
      data: {
        badges: [{ type: 'founder', version: '0', url: 'https://cdn.test/founder.png', description: 'Founder' }],
        tags: {
          subscriber: '0',
          badges: 'founder/0',
          'badge-info': 'founder/36',
        },
      },
    }));

    assert.equal(founder.hasFoundersBadge(), true);
    assert.equal(founder.isSubscriber(), true);
    assert.equal(founder.getTierBadge(), 1);
    assert.equal(founder.getMonthsSubscribed(), 36);

    const turboBadgeOnly = new TwitchChatMessage(makeEvent({
      data: {
        badges: [{ type: 'turbo', version: '1', url: 'https://cdn.test/turbo.png', description: 'Turbo' }],
        tags: { turbo: '0' },
      },
    }));
    assert.equal(turboBadgeOnly.hasTurboBadge(), true);
  });

  it('getStats counts uppercase, special chars, and emotes accurately', () =>
  {
    const msg = new TwitchChatMessage(makeEvent({
      data: {
        text: 'HI! test?',
        emotes: [{ id: '1', name: 'HI!' }],
      },
    }));

    const stats = msg.getStats();
    assert.equal(stats.wordCount, 2);
    assert.equal(stats.emoteCount, 1);
    assert.equal(stats.emotePercentage, 50);
    assert.equal(stats.capsCount, 2);
    assert.equal(stats.specialCharsCount, 2);
    // 8 non-space chars: H, I, !, t, e, s, t, ? -> 2/8 = 25%
    assert.equal(stats.capsPercentage, 25);
    assert.equal(stats.specialCharsPercentage, 25);
  });

  it('isCommand and getCommandArgs prevent prefix collisions and preserve symbols/URLs', () =>
  {
    const msg = new TwitchChatMessage(makeEvent({
      data: { text: '!SO @user-name https://twitch.tv/test' },
    }));

    assert.equal(msg.isCommand(), true);
    assert.equal(msg.isCommand('so'), true);
    assert.equal(msg.isCommand('!so'), true);
    assert.equal(msg.isCommand('s'), false);
    assert.equal(msg.isCommand('song'), false);

    assert.deepEqual(msg.getCommandArgs(), {
      command: 'SO',
      args: ['@user-name', 'https://twitch.tv/test'],
    });

    const custom = new TwitchChatMessage(makeEvent({ data: { text: '?ping 123' } }));
    assert.equal(custom.isCommand('ping', '?'), true);
    assert.deepEqual(custom.getCommandArgs('?'), { command: 'ping', args: ['123'] });

    const notCmd = new TwitchChatMessage(makeEvent({ data: { text: '! hello' } }));
    assert.equal(notCmd.isCommand(), false);
    assert.equal(notCmd.getCommandArgs(), null);
  });

  it('exposes getters for every v1 ChatMessage property', () =>
  {
    const raw = makeEvent({
      data: {
        msgId: 'msg-999',
        emotes: [{ type: 'twitch', name: 'Kappa', id: '25', gif: false, animated: false, urls: {}, start: 0, end: 4 }],
        badges: [
          { type: 'broadcaster', version: '1', url: 'https://cdn.test/bc.png', description: 'Broadcaster' },
          { type: 'staff', version: '1', url: 'https://cdn.test/staff.png', description: 'Staff' },
        ],
        tags: {
          'badge-info': 'subscriber/24',
          'custom-reward-id': 'reward-abc-123',
          mod: '1',
          subscriber: '1',
          vip: '0',
        },
      },
    });

    const msg = new TwitchChatMessage(raw);
    assert.equal(msg.getMessageId(), 'msg-999');
    assert.strictEqual(msg.getRawEvent(), raw);
    assert.equal(msg.getBadgeInfo(), 'subscriber/24');
    assert.equal(msg.getCustomRewardId(), 'reward-abc-123');
    assert.equal(msg.getEmotes().length, 1);
    assert.equal(msg.getEmotes()[0].name, 'Kappa');
    assert.deepEqual(msg.getRoles(), {
      broadcaster: true,
      leadModerator: false,
      moderator: true,
      vip: false,
      subscriber: true,
      bot: false,
      staff: true,
    });

    // Defaults when optional fields are absent
    const emptyMsg = new TwitchChatMessage({});
    assert.equal(emptyMsg.getMessageId(), '');
    assert.equal(emptyMsg.getBadgeInfo(), '');
    assert.equal(emptyMsg.getCustomRewardId(), null);
    assert.deepEqual(emptyMsg.getEmotes(), []);
  });
});
