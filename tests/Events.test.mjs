import { describe, it, beforeEach, afterEach } from 'node:test';
import assert from 'node:assert/strict';
import Events from '../modules/Events.mjs';
import TwitchEvents from '../modules/twitch/Events.mjs';
import { createMockWindow } from './helpers/mockDom.mjs';

describe('Events (StreamElements core) & TwitchEvents (provider plugin)', () =>
{
  let prevWindow;

  beforeEach(() =>
  {
    prevWindow = globalThis.window;
    globalThis.window = createMockWindow().window;
  });

  afterEach(() =>
  {
    globalThis.window = prevWindow;
  });

  it('dispatches core StreamElements events standalone without TwitchEvents', () =>
  {
    const tips = [];
    const buttons = [];
    const kvUpdates = [];
    window.onTip = (e) => tips.push(e);
    window.onWidgetButton = (e) => buttons.push(e.field);
    window.onKVStoreUpdate = (e) => kvUpdates.push(e);

    const events = new Events();
    assert.equal(events.hasProvider('twitch'), false);

    window.dispatchEvent('onEventReceived', {
      detail: { listener: 'tip-latest', event: { name: 'Donor', amount: 10 } },
    });
    window.dispatchEvent('onEventReceived', {
      detail: {
        listener: 'event:test',
        event: { listener: 'widget-button', field: 'testBtn', value: 'click' },
      },
    });
    window.dispatchEvent('onEventReceived', {
      detail: {
        listener: 'kvstore:update',
        event: { data: { key: 'counter', value: 42 } },
      },
    });

    assert.deepEqual(tips, [{ name: 'Donor', amount: 10 }]);
    assert.deepEqual(buttons, ['testBtn']);
    assert.deepEqual(kvUpdates, [{ key: 'counter', value: 42 }]);
    events.unregisterOnEventReceived();
  });

  it('dispatches Twitch handlers when TwitchEvents is registered without requiring window.onEventReceived', () =>
  {
    const follows = [];
    window.onFollow = (e) => follows.push(e);

    const events = new Events();
    const twitch = new TwitchEvents(events);

    assert.equal(events.hasProvider('twitch'), true);
    assert.equal(window.getListenerCount('onEventReceived'), 1);

    window.dispatchEvent('onEventReceived', {
      detail: {
        listener: 'follower-latest',
        event: { name: 'Alice' },
      },
    });

    assert.deepEqual(follows, [{ name: 'Alice' }]);
    assert.equal(twitch.name, 'twitch');
    events.unregisterOnEventReceived();
  });

  it('fires onSubscription on its own without requiring onNewSubscription or onResub', () =>
  {
    const subs = [];
    window.onSubscription = (e) => subs.push(e.name);

    const events = new Events();
    new TwitchEvents(events);

    window.dispatchEvent('onEventReceived', {
      detail: { listener: 'subscriber-latest', event: { name: 'NewUser', amount: 1 } },
    });
    window.dispatchEvent('onEventReceived', {
      detail: { listener: 'subscriber-latest', event: { name: 'ResubUser', amount: 6 } },
    });

    assert.deepEqual(subs, ['NewUser', 'ResubUser']);
    events.unregisterOnEventReceived();
  });

  it('collects SubBomb recipients and fires onSubBombComplete', () =>
  {
    let completed = null;
    window.onSubBombComplete = (e, recipients) => { completed = { amount: e.amount, recipients }; };

    const events = new Events();
    new TwitchEvents(events);

    window.dispatchEvent('onEventReceived', {
      detail: {
        listener: 'subscriber-latest',
        event: { sender: 'Gifter', amount: 2, bulkGifted: true, isCommunityGift: false },
      },
    });
    window.dispatchEvent('onEventReceived', {
      detail: {
        listener: 'subscriber-latest',
        event: { sender: 'Gifter', name: 'Recip1', gifted: true, isCommunityGift: true },
      },
    });
    assert.equal(completed, null);

    window.dispatchEvent('onEventReceived', {
      detail: {
        listener: 'subscriber-latest',
        event: { sender: 'Gifter', name: 'Recip2', gifted: true, isCommunityGift: true },
      },
    });

    assert.deepEqual(completed, { amount: 2, recipients: ['Recip1', 'Recip2'] });
    events.unregisterOnEventReceived();
  });

  it('handles back-to-back SubBombs from the same gifter without mutating CommunityGift payloads', () =>
  {
    const communityAmounts = [];
    const completedBombs = [];
    window.onCommunityGift = (e) => communityAmounts.push(e.amount);
    window.onSubBombComplete = (e, recipients) => completedBombs.push({ amount: e.amount, recipients });

    const events = new Events();
    new TwitchEvents(events);

    // Gifter drops a 2-bomb and a 1-bomb back-to-back
    window.dispatchEvent('onEventReceived', {
      detail: { listener: 'subscriber-latest', event: { sender: 'Gifter', amount: 2, bulkGifted: true, isCommunityGift: false } },
    });
    window.dispatchEvent('onEventReceived', {
      detail: { listener: 'subscriber-latest', event: { sender: 'Gifter', count: 1, bulkGifted: true, isCommunityGift: false } },
    });

    const recip2Payload = { sender: 'Gifter', name: 'R2', amount: 12, gifted: true, isCommunityGift: true };
    window.dispatchEvent('onEventReceived', {
      detail: { listener: 'subscriber-latest', event: { sender: 'Gifter', name: 'R1', amount: 6, gifted: true, isCommunityGift: true } },
    });
    window.dispatchEvent('onEventReceived', {
      detail: { listener: 'subscriber-latest', event: recip2Payload },
    });
    window.dispatchEvent('onEventReceived', {
      detail: { listener: 'subscriber-latest', event: { sender: 'Gifter', name: 'R3', amount: 3, gifted: true, isCommunityGift: true } },
    });

    // Original CommunityGift payload amount (recipient months = 12) must remain unmutated
    assert.equal(recip2Payload.amount, 12);
    assert.deepEqual(communityAmounts, [6, 12, 3]);
    assert.deepEqual(completedBombs, [
      { amount: 2, recipients: ['R1', 'R2'] },
      { amount: 1, recipients: ['R3'] },
    ]);
    events.unregisterOnEventReceived();
  });

  it('discovers or detaches handlers dynamically when refresh() is called manually', () =>
  {
    const events = new Events();
    new TwitchEvents(events);

    assert.equal(window.getListenerCount('onEventReceived'), 0);

    const follows = [];
    const tips = [];
    window.onFollow = (e) => follows.push(e.name);
    window.onTip = (e) => tips.push(e.amount);

    events.refresh();
    assert.equal(window.getListenerCount('onEventReceived'), 1);

    window.dispatchEvent('onEventReceived', {
      detail: { listener: 'follower-latest', event: { name: 'LateFollower' } },
    });
    window.dispatchEvent('onEventReceived', {
      detail: { listener: 'tip-latest', event: { amount: 25 } },
    });

    assert.deepEqual(follows, ['LateFollower']);
    assert.deepEqual(tips, [25]);

    delete window.onFollow;
    delete window.onTip;
    events.refresh();
    assert.equal(window.getListenerCount('onEventReceived'), 0);
  });

  it('resumes SE queue for unhandled subscriber-latest subtypes', () =>
  {
    let resumed = 0;
    window.SE_API = { resumeQueue: () => { resumed += 1; } };
    window.onNewSubscription = () => {};

    const events = new Events();
    new TwitchEvents(events);

    window.dispatchEvent('onEventReceived', {
      detail: {
        listener: 'subscriber-latest',
        event: { name: 'Recip', sender: 'Gifter', gifted: true, isCommunityGift: false, amount: 1 },
      },
    });

    assert.equal(resumed, 1);
    events.unregisterOnEventReceived();
  });

  it('supports multiple providers on one Events instance without duplicate listeners or premature resumeQueue()', () =>
  {
    let resumed = 0;
    window.SE_API = { resumeQueue: () => { resumed += 1; } };

    const received = [];
    window.onTip = (e) => received.push(['tip', e.name]);
    window.onFollow = (e) => received.push(['follow', e.name]);
    window.onSuperChat = (e) => received.push(['superchat', e.name]);

    const events = new Events();
    const twitch = new TwitchEvents();

    const youtubeProvider = {
      name: 'youtube',
      events: { SuperChat: 'superchat-latest' },
      handle(listener, event, manager)
      {
        if (manager.expectsEventName('SuperChat') && listener === 'superchat-latest')
        {
          window.onSuperChat(event);
          return true;
        }
        return false;
      },
    };

    // Registering the same provider twice is safely ignored
    assert.equal(events.register(twitch), true);
    assert.equal(events.register(twitch), false);
    assert.equal(events.register(youtubeProvider), true);

    // Only ONE window 'onEventReceived' listener is registered across core + all providers
    assert.equal(window.getListenerCount('onEventReceived'), 1);

    window.dispatchEvent('onEventReceived', {
      detail: { listener: 'tip-latest', event: { name: 'Tipper' } },
    });
    window.dispatchEvent('onEventReceived', {
      detail: { listener: 'follower-latest', event: { name: 'Follower' } },
    });
    window.dispatchEvent('onEventReceived', {
      detail: { listener: 'superchat-latest', event: { name: 'YTViewer' } },
    });

    assert.deepEqual(received, [
      ['tip', 'Tipper'],
      ['follow', 'Follower'],
      ['superchat', 'YTViewer'],
    ]);
    assert.equal(resumed, 0);

    // Unregistering providers cleans up expected events and detaches listener when none remain
    events.unregister('twitch');
    assert.equal(events.hasProvider('twitch'), false);
    assert.equal(events.expectsEventName('Follow'), false);
    assert.equal(events.expectsEventName('SuperChat'), true);

    events.unregisterOnEventReceived();
  });

  it('debugEvents() is callable and does not collide with a property', () =>
  {
    const events = new Events();
    assert.equal(typeof events.debugEvents, 'function');
    assert.equal(events.debug, false);
    events.debugEvents();
    assert.equal(events.debug, true);
    events.debugEvents(false);
    assert.equal(events.debug, false);
  });

  it('unregister* methods actually remove registered listeners', () =>
  {
    window.onWidgetLoad = () => {};
    window.onSessionUpdate = () => {};
    window.onFollow = () => {};

    const events = new Events();
    new TwitchEvents(events);

    assert.equal(window.getListenerCount('onWidgetLoad'), 1);
    assert.equal(window.getListenerCount('onSessionUpdate'), 1);
    assert.equal(window.getListenerCount('onEventReceived'), 1);

    events.unregisterOnWidgetLoad();
    events.unregisterOnSessionUpdate();
    events.unregisterOnEventReceived();

    assert.equal(window.getListenerCount('onWidgetLoad'), 0);
    assert.equal(window.getListenerCount('onSessionUpdate'), 0);
    assert.equal(window.getListenerCount('onEventReceived'), 0);
  });
});
