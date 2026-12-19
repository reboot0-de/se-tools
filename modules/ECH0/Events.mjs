/**
 * ECH0 / OBS custom event provider plugin module for the StreamElements {@link Events} dispatcher.
 * @module ECH0Events
 * @since 2.0.0
 */
import Core from '../Core.mjs';
import Events from '../Events.mjs';

/**
 * Safely parses an ECH0 event `data` payload (typically a JSON-serialized object string) into an object or value.
 * Returns `{}` when `rawData` is empty, missing, or invalid JSON.
 * @param {any} rawData
 * @returns {any}
 */
function parseECH0Data(rawData)
{
  if (rawData === undefined || rawData === null || rawData === '')
  {
    return {};
  }

  if (typeof rawData === 'string')
  {
    try
    {
      return JSON.parse(rawData) ?? {};
    }
    catch
    {
      return {};
    }
  }

  if (typeof rawData === 'object')
  {
    return rawData;
  }

  return {};
}

/**
 * ECH0 / OBS custom event provider plugin for the StreamElements {@link Events} dispatcher.
 *
 * Bridges StreamElements `postMessage` payloads (`listener === 'obs-message'`) into `obsCustomEvent`
 * window events, parses incoming JSON payloads, and invokes `window.onECH0(name, data)`.
 *
 * Importing this module (or loading `dist/ECH0/Events.min.js`) automatically ensures the
 * base StreamElements {@link Events} dispatcher is loaded and initialized **once** on `window.Events`,
 * then registers `window.ECH0Events` as a provider on it.
 * @since 2.0.0
 */
export class ECH0Events
{
  /** @type {(event: globalThis.MessageEvent) => void} */
  #onWindowMessageBound;
  /** @type {(event: Event) => void} */
  #onCustomEventBound;
  /** @type {boolean} */
  #listenersRegistered = false;
  /** @type {Events | null} */
  #manager = null;

  /**
   * @param {Events | null} [eventsManager=null] - Optional {@link Events} dispatcher instance to register with immediately.
   */
  constructor(eventsManager = null)
  {
    this.name            = 'ech0';
    this.customEventName = 'obsCustomEvent';

    /** @type {Record<string, string>} */
    this.events = {
      'ECH0': '',
    };

    this.#onWindowMessageBound = this.onWindowMessageHandler.bind(this);
    this.#onCustomEventBound   = this.onObsCustomEventHandler.bind(this);

    if (eventsManager)
    {
      eventsManager.register(this);
    }
  }

  /**
   * Lifecycle hook called when this provider is registered with {@link Events}.
   * @param {Events} manager - The central {@link Events} dispatcher instance.
   * @since 2.0.0
   */
  onRegister(manager)
  {
    this.#manager = manager;
    this.#syncListeners();
  }

  /**
   * Lifecycle hook called when this provider is unregistered from {@link Events}.
   * @since 2.0.0
   */
  onUnregister()
  {
    this.unregisterListeners();
    this.#manager = null;
  }

  /**
   * Lifecycle hook called when {@link Events.refresh} re-scans `window` handlers.
   * @param {Events} manager - The central {@link Events} dispatcher instance.
   * @since 2.0.0
   */
  onRefresh(manager)
  {
    this.#manager = manager;
    this.#syncListeners();
  }

  /**
   * Attaches or detaches the `message` and `obsCustomEvent` listeners depending on whether `window.onECH0` is defined.
   */
  #syncListeners()
  {
    const expectsECH0 = this.#manager
      ? this.#manager.expectsEventName('ECH0')
      : Core.funcExists('onECH0');

    if (expectsECH0)
    {
      this.registerListeners();
    }
    else
    {
      this.unregisterListeners();
    }
  }

  /**
   * Registers the `message` (`obs-message` bridge) and `obsCustomEvent` listeners on `window` (idempotent).
   * @since 2.0.0
   */
  registerListeners()
  {
    if (!this.#listenersRegistered && typeof window !== 'undefined')
    {
      window.addEventListener('message', this.#onWindowMessageBound);
      window.addEventListener(this.customEventName, this.#onCustomEventBound);
      this.#listenersRegistered = true;
    }
  }

  /**
   * Unregisters the `message` and `obsCustomEvent` listeners from `window`.
   * @since 2.0.0
   */
  unregisterListeners()
  {
    if (this.#listenersRegistered && typeof window !== 'undefined')
    {
      window.removeEventListener('message', this.#onWindowMessageBound);
      window.removeEventListener(this.customEventName, this.#onCustomEventBound);
      this.#listenersRegistered = false;
    }
  }

  /**
   * Listens for `window` `postMessage` events.
   * @param {any} event - The browser `MessageEvent` from `window`.
   * @since 2.0.0
   */
  onWindowMessageHandler(event)
  {
    if (event?.data?.listener === 'obs-message' && typeof window !== 'undefined')
    {
      const eventData   = event.data.event;
      const customEvent = new CustomEvent(this.customEventName, { detail: eventData });
      window.dispatchEvent(customEvent);
    }
  }

  /**
   * Handles `obsCustomEvent` events, parses the JSON `detail.data` payload, and forwards `(name, data)` to {@link ECH0Events.onECH0Handler}.
   * @param {any} event - The `CustomEvent` carrying `{ detail: { name, data } }`.
   * @since 2.0.0
   */
  onObsCustomEventHandler(event)
  {
    if (this.#manager?.debug)
    {
      console.log('SE-Tools - debug ECH0 event: ', event?.detail);
    }

    let detail = event?.detail;
    if (typeof detail === 'string')
    {
      detail = parseECH0Data(detail);
    }

    const name = detail?.name ?? '';
    const data = parseECH0Data(detail?.data);

    this.onECH0Handler(name, data);
  }

  /**
   * Calls `window.onECH0(name, data)` when an ECH0 event is received.
   * @param {string} name - The custom event name (`event.detail.name`).
   * @param {Record<string, any>} data - The parsed JSON data object (`event.detail.data`, or `{}` if empty).
   * @since 2.0.0
   */
  onECH0Handler(name, data)
  {
    Core.callFunc('onECH0', name, data);
  }
}

if (typeof window !== 'undefined')
{
  const manager = (window.Events ??= new Events());
  window.ECH0Events ??= new ECH0Events();
  manager.register(window.ECH0Events);
}

export default ECH0Events;

/**
 * Detail payload carried by an `CustomEvent`.
 * @typedef {object} ECH0EventDetail
 * @property {string} name - Identifier of the custom ECH0 (e.g., `'update-theme'`).
 * @property {string | Record<string, any>} [data] - JSON-serialized object string (or object) containing event parameters.
 */
