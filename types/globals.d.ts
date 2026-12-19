import type Core from '../modules/Core.mjs';
import type DOM from '../modules/DOM.mjs';
import type Events from '../modules/Events.mjs';
import type Queue from '../modules/Queue.mjs';
import type Utils from '../modules/Utils.mjs';
import type TwitchChatMessage from '../modules/twitch/ChatMessage.mjs';
import type TwitchEvents from '../modules/twitch/Events.mjs';
import type ECH0Events from '../modules/ECH0/Events.mjs';

export {};

declare global {
  interface Window {
    Core?: typeof Core;
    DOM?: typeof DOM;
    Events?: Events;
    Queue?: Queue;
    Utils?: typeof Utils;
    TwitchEvents?: TwitchEvents;
    TwitchChatMessage?: typeof TwitchChatMessage;
    ECH0Events?: ECH0Events;
    SE_API?: {
      resumeQueue: () => void;
    };
    obsstudio?: Record<string, unknown>;
    [key: string]: any;
  }
}
