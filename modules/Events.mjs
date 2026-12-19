/**
 * StreamElements core event dispatcher module.
 * @module Events
 * @since 2.0.0
 */
import Core from './Core.mjs';

/**
 * StreamElements core event dispatcher.
 *
 * Manages the single `onWidgetLoad`, `onSessionUpdate`, and `onEventReceived` window listeners,
 * dispatches platform-agnostic StreamElements events, and supports plug-and-play provider plugins
 * (such as {@link TwitchEvents}) via {@link Events.register}.
 *
 * When loaded in a browser, `window.Events` is automatically instantiated once as a singleton so
 * multiple provider scripts can share the same dispatcher regardless of script load order.
 * @since 2.0.0
 */
export class Events
{
  /** @type {(event: Event) => void} */
  #onWidgetLoadBound;
  /** @type {(event: Event) => void} */
  #onSessionUpdateBound;
  /** @type {(event: Event) => void} */
  #onEventReceivedBound;
  /** @type {boolean} */
  #widgetLoadRegistered = false;
  /** @type {boolean} */
  #sessionUpdateRegistered = false;
  /** @type {boolean} */
  #eventReceivedRegistered = false;

  constructor()
  {
    /** @type {Map<string, EventProvider>} */
    this.providers              = new Map();
    /** @type {string[]} */
    this.expectedEventListeners = [];
    /** @type {string[]} */
    this.expectedEventNames     = [];
    this.expectsOnWidgetLoad    = Core.funcExists('onWidgetLoad');
    this.expectsOnSessionUpdate = Core.funcExists('onSessionUpdate');
    this.expectsEventReceived   = Core.funcExists('onEventReceived');
    this.debug                  = false;

    /** @type {Record<string, string>} */
    this.events = {
      'Tip':             'tip-latest',
      'BotCounter':      'bot:counter',
      'WidgetButton':    'event:test',
      'KVStoreUpdate':   'kvstore:update',
      'EventSkip':       'event:skip',
      'ToggleSound':     'alertService:toggleSound',
      'StoreRedemption': 'event',
    };

    this.#onWidgetLoadBound    = this.onWidgetLoadHandler.bind(this);
    this.#onSessionUpdateBound = this.onSessionUpdateHandler.bind(this);
    this.#onEventReceivedBound = this.onEventReceivedHandler.bind(this);

    this.preflightEventListeners();
    this.registerOnWidgetLoad();
    this.registerOnSessionUpdate();
    this.registerOnEventReceived();
  }

  /**
   * Registers an event provider plugin (such as `TwitchEvents`) with this dispatcher.
   *
   * Automatically runs preflight discovery for the provider's events and attaches the shared
   * `onEventReceived` listener if needed. Registering a provider with a `name` that is already
   * registered is safely ignored.
   * @param {EventProvider} provider - The provider plugin instance to register.
   * @returns {boolean} `true` if the provider was registered, `false` if it was invalid or already registered.
   * @since 2.0.0
   * @example
   * ```js
   * window.Events.register(myCustomProvider);
   * ```
   */
  register(provider)
  {
    if (!provider || typeof provider.name !== 'string' || this.providers.has(provider.name))
    {
      return false;
    }

    this.providers.set(provider.name, provider);

    if (provider.events && typeof provider.events === 'object')
    {
      this.preflightEventListeners(provider.events);
    }

    if (typeof provider.onRegister === 'function')
    {
      provider.onRegister(this);
    }

    this.registerOnEventReceived();
    return true;
  }

  /**
   * Unregisters a previously registered event provider plugin by name or instance.
   * @param {string | EventProvider} providerOrName - Provider name or provider instance.
   * @returns {boolean} `true` if the provider was found and removed.
   * @since 2.0.0
   */
  unregister(providerOrName)
  {
    const name = typeof providerOrName === 'string' ? providerOrName : providerOrName?.name;
    if (!name || !this.providers.has(name)) { return false; }

    const provider = this.providers.get(name);
    this.providers.delete(name);
    this.#rebuildExpectedEvents();

    if (provider && typeof provider.onUnregister === 'function')
    {
      provider.onUnregister(this);
    }

    if (!this.expectsEvents())
    {
      this.unregisterOnEventReceived();
    }

    return true;
  }

  /**
   * Returns whether a provider plugin with the given name is currently registered.
   * @param {string} name - The provider name (e.g., `'twitch'`).
   * @returns {boolean}
   * @since 2.0.0
   */
  hasProvider(name)
  {
    return this.providers.has(name);
  }

  /**
   * Re-scans `window` for `onWidgetLoad`, `onSessionUpdate`, `onEventReceived`, and all core/provider
   * `on<EventName>` handlers, attaching or detaching window listeners as needed.
   *
   * Call this manually if you add or remove `window.on*` handler functions dynamically after startup.
   * @since 2.0.0
   */
  refresh()
  {
    this.expectsOnWidgetLoad    = Core.funcExists('onWidgetLoad');
    this.expectsOnSessionUpdate = Core.funcExists('onSessionUpdate');
    this.expectsEventReceived   = Core.funcExists('onEventReceived');

    this.#rebuildExpectedEvents();

    if (this.expectsOnWidgetLoad) { this.registerOnWidgetLoad(); }
    else { this.unregisterOnWidgetLoad(); }

    if (this.expectsOnSessionUpdate) { this.registerOnSessionUpdate(); }
    else { this.unregisterOnSessionUpdate(); }

    if (this.expectsEvents()) { this.registerOnEventReceived(); }
    else { this.unregisterOnEventReceived(); }

    for (const provider of this.providers.values())
    {
      if (typeof provider.onRefresh === 'function')
      {
        provider.onRefresh(this);
      }
    }
  }

  /**
   * Recomputes `expectedEventListeners` and `expectedEventNames` from core events and all active providers.
   */
  #rebuildExpectedEvents()
  {
    this.expectedEventListeners = [];
    this.expectedEventNames     = [];
    this.preflightEventListeners(this.events);

    for (const provider of this.providers.values())
    {
      if (provider.events && typeof provider.events === 'object')
      {
        this.preflightEventListeners(provider.events);
      }
    }
  }

  /**
   * Checks which `on<EventName>` listener functions exist on `window` for the given event map
   * and registers them for dispatch.
   * @param {Record<string, string>} [eventMap=this.events] - Map of event names to StreamElements listener keys.
   * @since 1.0.0
   */
  preflightEventListeners(eventMap = this.events)
  {
    for (const [name, listener] of Object.entries(eventMap))
    {
      if (Core.funcExists(`on${name}`))
      {
        if (listener && !this.expectsEventListener(listener))
        {
          this.expectedEventListeners.push(listener);
        }
        if (!this.expectsEventName(name))
        {
          this.expectedEventNames.push(name);
        }
      }
    }
  }

  /**
   * Returns whether the window expects any `onEventReceived` events (from core, any provider, or raw `onEventReceived`).
   * @returns {boolean}
   * @since 1.0.0
   */
  expectsEvents()
  {
    return this.expectedEventListeners.length > 0 || this.expectsEventReceived;
  }

  /**
   * Returns whether the window expects an event for the specified StreamElements listener key.
   * @param {string} listener - The event listener key to check for.
   * @returns {boolean}
   * @since 1.0.0
   */
  expectsEventListener(listener)
  {
    return this.expectedEventListeners.includes(listener);
  }

  /**
   * Returns whether the window expects an event for the specified event name.
   * @param {string} name - The event name (without `on` prefix) to check for.
   * @returns {boolean}
   * @since 1.0.0
   */
  expectsEventName(name)
  {
    return this.expectedEventNames.includes(name);
  }

  /**
   * Returns whether the given listener key is not queued by the StreamElements alert queue.
   * @param {string} event - The event listener key to check.
   * @returns {boolean}
   * @since 1.0.0
   */
  isSkippable(event)
  {
    return ['bot:counter', 'event:test', 'event:skip', 'message', 'kvstore:update', 'alertService:toggleSound'].includes(event);
  }

  /**
   * Enables or disables debug mode to log incoming event objects to the console.
   * @param {boolean} [enabled=true] - Whether debug logging should be enabled.
   * @since 1.0.2
   */
  debugEvents(enabled = true)
  {
    this.debug = Boolean(enabled);
  }

  /**
   * Registers the `onWidgetLoad` listener if `window.onWidgetLoad` is defined (idempotent).
   * @since 1.0.0
   */
  registerOnWidgetLoad()
  {
    if (this.expectsOnWidgetLoad && !this.#widgetLoadRegistered && typeof window !== 'undefined')
    {
      window.addEventListener('onWidgetLoad', this.#onWidgetLoadBound);
      this.#widgetLoadRegistered = true;
    }
  }

  /**
   * Unregisters the `onWidgetLoad` listener.
   * @since 1.0.0
   */
  unregisterOnWidgetLoad()
  {
    if (this.#widgetLoadRegistered && typeof window !== 'undefined')
    {
      window.removeEventListener('onWidgetLoad', this.#onWidgetLoadBound);
      this.#widgetLoadRegistered = false;
    }
  }

  /**
   * Registers the `onSessionUpdate` listener if `window.onSessionUpdate` is defined (idempotent).
   * @since 1.0.0
   */
  registerOnSessionUpdate()
  {
    if (this.expectsOnSessionUpdate && !this.#sessionUpdateRegistered && typeof window !== 'undefined')
    {
      window.addEventListener('onSessionUpdate', this.#onSessionUpdateBound);
      this.#sessionUpdateRegistered = true;
    }
  }

  /**
   * Unregisters the `onSessionUpdate` listener.
   * @since 1.0.0
   */
  unregisterOnSessionUpdate()
  {
    if (this.#sessionUpdateRegistered && typeof window !== 'undefined')
    {
      window.removeEventListener('onSessionUpdate', this.#onSessionUpdateBound);
      this.#sessionUpdateRegistered = false;
    }
  }

  /**
   * Registers the `onEventReceived` listener if any event is expected (idempotent).
   * @since 1.0.0
   */
  registerOnEventReceived()
  {
    if (this.expectsEvents() && !this.#eventReceivedRegistered && typeof window !== 'undefined')
    {
      window.addEventListener('onEventReceived', this.#onEventReceivedBound);
      this.#eventReceivedRegistered = true;
    }
  }

  /**
   * Unregisters the `onEventReceived` listener.
   * @since 1.0.0
   */
  unregisterOnEventReceived()
  {
    if (this.#eventReceivedRegistered && typeof window !== 'undefined')
    {
      window.removeEventListener('onEventReceived', this.#onEventReceivedBound);
      this.#eventReceivedRegistered = false;
    }
  }

  /**
   * Handles and forwards the `onWidgetLoad` event data to `window.onWidgetLoad`.
   * @param {any} p - The proxied obj parameter of the original `onWidgetLoad` event.
   * @since 1.0.0
   */
  onWidgetLoadHandler(p)
  {
    Core.callFunc('onWidgetLoad', p);
  }

  /**
   * Handles and forwards the `onSessionUpdate` event data to `window.onSessionUpdate`.
   * @param {any} p - The proxied obj parameter of the original `onSessionUpdate` event.
   * @since 1.0.0
   */
  onSessionUpdateHandler(p)
  {
    Core.callFunc('onSessionUpdate', p);
  }

  /**
   * Dispatches platform-agnostic StreamElements events.
   * @param {string} l - The StreamElements listener key.
   * @param {any} e - The event payload.
   * @returns {boolean} `true` if a core StreamElements handler matched and ran.
   */
  handleCoreEvent(l, e)
  {
    // Tip
    if (this.expectsEventName('Tip') && l === this.events['Tip'])
    {
      this.onTipHandler(e);
      return true;
    }
    // Bot-Counter updated
    if (this.expectsEventName('BotCounter') && l === this.events['BotCounter'])
    {
      this.onBotCounterHandler(e);
      return true;
    }
    // Event skipped
    if (this.expectsEventName('EventSkip') && l === this.events['EventSkip'])
    {
      this.onEventSkipHandler();
      return true;
    }
    // Widget-Button pressed
    if (this.expectsEventName('WidgetButton') && l === this.events['WidgetButton'] && e.listener === 'widget-button')
    {
      this.onWidgetButtonHandler(e);
      return true;
    }
    // Key-Value-Store updated
    if (this.expectsEventName('KVStoreUpdate') && l === this.events['KVStoreUpdate'])
    {
      this.onKVStoreUpdateHandler(e.data);
      return true;
    }
    // Alerts were (un)muted by the user
    if (this.expectsEventName('ToggleSound') && l === this.events['ToggleSound'])
    {
      this.onToggleSoundHandler(e);
      return true;
    }
    // SE-Store Redemption
    if (this.expectsEventName('StoreRedemption') && l === this.events['StoreRedemption'] && e.type === 'redemption')
    {
      this.onStoreRedemptionHandler(e);
      return true;
    }

    return false;
  }

  /**
   * Handles the `onEventReceived` event and routes it to core StreamElements handlers or registered providers.
   * Only calls `SE_API.resumeQueue()` if neither core nor any registered provider handled the event.
   * @param {any} p - The proxied obj parameter of the original `onEventReceived` event.
   * @since 1.0.0
   */
  onEventReceivedHandler(p)
  {
    if (this.debug) { console.log('SE-Tools - debug event: ', p?.detail); }

    if (this.expectsEventReceived) { Core.callFunc('onEventReceived', p); }

    const l = p?.detail?.listener;
    const e = p?.detail?.event;

    if (l === undefined || e === undefined || !this.expectsEventListener(l))
    {
      if (!this.expectsEventReceived && (l === undefined || !this.isSkippable(l)))
      {
        window?.SE_API?.resumeQueue();
      }
      return;
    }

    let handled = this.handleCoreEvent(l, e);

    if (!handled)
    {
      for (const provider of this.providers.values())
      {
        if (typeof provider.handle === 'function' && provider.handle(l, e, this) === true)
        {
          handled = true;
        }
      }
    }

    if (!handled && !this.expectsEventReceived && !this.isSkippable(l))
    {
      window?.SE_API?.resumeQueue();
    }
  }

  /**
   * Calls `window.onTip` when you receive a tip through StreamElements.
   * @param {TipEvent} e - The event data object.
   * @since 1.0.0
   */
  onTipHandler(e)
  {
    Core.callFunc('onTip', e);
  }

  /**
   * Calls `window.onEventSkip` when you skip an alert in your dashboard.
   * @since 1.0.0
   */
  onEventSkipHandler()
  {
    Core.callFunc('onEventSkip');
  }

  /**
   * Calls `window.onBotCounter` when a bot counter is updated (e.g., through chat commands).
   * @param {BotCounterEvent} e - The event data object.
   * @since 1.0.0
   */
  onBotCounterHandler(e)
  {
    Core.callFunc('onBotCounter', e);
  }

  /**
   * Calls `window.onWidgetButton` when you press a custom button (defined in your fields) via the Overlay Editor.
   * @param {WidgetButtonEvent} e - The event data object.
   * @since 1.0.0
   */
  onWidgetButtonHandler(e)
  {
    Core.callFunc('onWidgetButton', e);
  }

  /**
   * Calls `window.onKVStoreUpdate` when a stored value changes.
   * NOTE: This also triggers across widgets to communicate between them.
   * @param {KVStoreUpdateEvent} e - The event data object.
   * @since 1.0.0
   */
  onKVStoreUpdateHandler(e)
  {
    Core.callFunc('onKVStoreUpdate', e);
  }

  /**
   * Calls `window.onToggleSound` when the user toggles the sound for alerts.
   * @param {ToggleSoundEvent} e - The event data object.
   * @since 1.0.0
   */
  onToggleSoundHandler(e)
  {
    Core.callFunc('onToggleSound', e);
  }

  /**
   * Calls `window.onStoreRedemption` when a viewer redeems an item from your StreamElements store.
   * @param {StoreRedemptionEvent} e - The event data object.
   * @since 2.0.0
   */
  onStoreRedemptionHandler(e)
  {
    Core.callFunc('onStoreRedemption', e);
  }
}

if (typeof window !== 'undefined')
{
  window.Events ??= new Events();
}

export default Events;

/**
 * Contract for plug-and-play platform event providers registered with {@link Events}.
 * @typedef {object} EventProvider
 * @property {string} name - Unique provider identifier (e.g., `'twitch'`, `'ech0'`).
 * @property {Record<string, string>} events - Map of event names (without `on` prefix) to StreamElements listener keys (or `''` for custom window events).
 * @property {(listener: string, event: any, manager: Events) => boolean} [handle] - Dispatches matching `onEventReceived` events and returns `true` if handled.
 * @property {(manager: Events) => void} [onRegister] - Optional hook invoked when the provider is registered with {@link Events}.
 * @property {(manager: Events) => void} [onUnregister] - Optional hook invoked when the provider is unregistered from {@link Events}.
 * @property {(manager: Events) => void} [onRefresh] - Optional hook invoked when {@link Events.refresh} re-scans `window` handlers.
 */

/**
 * @typedef {object} TipEvent
 * @property {string} _id
 * @property {string} name
 * @property {number} amount
 * @property {string} message
 * @property {boolean} sessionTop
 * @property {string} type
 * @property {string} originalEventName
 */

/**
 * @typedef {object} BotCounterEvent
 * @property {string} counter
 * @property {number} value
 */

/**
 * @typedef {object} KVStoreUpdateEvent
 * @property {string} key
 * @property {any} value
 */

/**
 * @typedef {object} WidgetButtonEvent
 * @property {string} listener
 * @property {string} field
 * @property {string} value
 */

/**
 * @typedef {object} ToggleSoundEvent
 * @property {boolean} muted
 */

/**
 * @typedef {object} StoreRedemptionEvent
 * @property {string} type
 * @property {object} [data]
 * @property {string} [name]
 * @property {number} [amount]
 */
