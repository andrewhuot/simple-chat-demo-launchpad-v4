export const CHAT_MESSENGER_SCRIPT_SRC =
  'https://www.gstatic.com/ces-console/fast/chat-messenger/prod/v1/chat-messenger.js';

export const CHAT_MESSENGER_THEME_CSS_SRC =
  'https://www.gstatic.com/ces-console/fast/chat-messenger/prod/v1/themes/chat-messenger-default.css';

const CHAT_MESSENGER_BRIDGE_ATTRIBUTES = [
  'service',
  'language-code',
  'max-query-length',
  'url-allowlist',
  'render-mode',
  'chat-title',
  'chat-title-icon',
];

/**
 * Why: Google's current script path can expose `df-messenger` without a native
 * `chat-messenger` element. This shim maps `<chat-messenger>` to `<df-messenger>`
 * so the launchpad markup keeps working across runtime variants.
 */
export const CHAT_MESSENGER_SHIM_SOURCE = `
(() => {
  const CHAT_TAG = 'chat-messenger';
  const CONTAINER_TAG = 'chat-messenger-container';
  const DF_TAG = 'df-messenger';
  const BRIDGE_ATTRIBUTES = ${JSON.stringify(CHAT_MESSENGER_BRIDGE_ATTRIBUTES)};

  const defineShim = () => {
    if (window.customElements.get(CHAT_TAG)) {
      return true;
    }

    if (!window.customElements.get(DF_TAG)) {
      return false;
    }

    if (!window.customElements.get(CONTAINER_TAG)) {
      window.customElements.define(CONTAINER_TAG, class extends HTMLElement {});
    }

    class ChatMessengerShimElement extends HTMLElement {
      static get observedAttributes() {
        return BRIDGE_ATTRIBUTES;
      }

      connectedCallback() {
        this._mountInner();
        this._syncInnerAttributes();
        this._startContainerObserver();
      }

      disconnectedCallback() {
        if (this._observer) {
          this._observer.disconnect();
          this._observer = null;
        }
      }

      attributeChangedCallback() {
        this._syncInnerAttributes();
      }

      _mountInner() {
        if (this._inner) {
          return;
        }

        const inner = document.createElement(DF_TAG);
        inner.style.display = 'block';
        inner.style.width = '100%';
        inner.style.height = '100%';

        this.style.display = this.style.display || 'block';
        this.style.width = this.style.width || '100%';
        this.style.height = this.style.height || '100%';

        this._inner = inner;
        this.appendChild(inner);
      }

      _startContainerObserver() {
        if (this._observer) {
          return;
        }

        this._observer = new MutationObserver(() => {
          this._syncInnerAttributes();
        });

        this._observer.observe(this, {
          childList: true,
          subtree: false,
          attributes: true,
          attributeFilter: ['chat-title', 'chat-title-icon'],
        });
      }

      _syncInnerAttributes() {
        if (!this._inner) {
          return;
        }

        BRIDGE_ATTRIBUTES.forEach((attr) => {
          const value = this.getAttribute(attr);
          if (value === null) {
            this._inner.removeAttribute(attr);
          } else {
            this._inner.setAttribute(attr, value);
          }
        });

        const container = this.querySelector(':scope > ' + CONTAINER_TAG);
        const chatTitle = container?.getAttribute('chat-title');
        const chatTitleIcon = container?.getAttribute('chat-title-icon');

        if (chatTitle) {
          this._inner.setAttribute('chat-title', chatTitle);
        }
        if (chatTitleIcon) {
          this._inner.setAttribute('chat-title-icon', chatTitleIcon);
        }
      }

      sendQuery(...args) {
        return this._inner?.sendQuery?.(...args);
      }

      sendRequest(...args) {
        return this._inner?.sendRequest?.(...args);
      }

      renderCustomText(...args) {
        return this._inner?.renderCustomText?.(...args);
      }

      renderCustomCard(...args) {
        return this._inner?.renderCustomCard?.(...args);
      }

      startNewSession(...args) {
        return this._inner?.startNewSession?.(...args);
      }

      openChat() {
        if (typeof this._inner?.openChat === 'function') {
          return this._inner.openChat();
        }

        const bubble = this._inner?.shadowRoot?.querySelector('df-messenger-chat-bubble');
        if (bubble && typeof bubble.openChat === 'function') {
          return bubble.openChat();
        }
      }
    }

    window.customElements.define(CHAT_TAG, ChatMessengerShimElement);
    return true;
  };

  if (defineShim()) {
    return;
  }

  let attempts = 0;
  const timer = window.setInterval(() => {
    attempts += 1;
    if (defineShim() || attempts > 200) {
      window.clearInterval(timer);
    }
  }, 50);
})();
`.trim();

export type MessengerElement = HTMLElement & {
  openChat?: () => void;
  sendQuery?: (message: string) => Promise<unknown> | unknown;
  sendRequest?: (kind: string, payload: string) => Promise<unknown> | unknown;
  sendMessage?: (message: string) => Promise<unknown> | unknown;
  renderCustomText?: (message: string, isBot?: boolean) => void;
  renderCustomEvent?: (payload: { message: string }) => void;
  shadowRoot?: ShadowRoot | null;
};

/**
 * Why: In embedded demo layouts we should expose the conversation panel immediately
 * so customers see a live session, not a collapsed launcher bubble.
 */
export function openMessengerPanel(messenger: MessengerElement | null | undefined): void {
  if (!messenger) {
    return;
  }

  if (typeof messenger.openChat === 'function') {
    messenger.openChat();
    return;
  }

  const bubble = messenger.shadowRoot?.querySelector('df-messenger-chat-bubble') as
    | (Element & { openChat?: () => void })
    | null;
  if (bubble && typeof bubble.openChat === 'function') {
    bubble.openChat();
  }
}

/**
 * Why: Trigger chips should behave like a user query regardless of whether runtime
 * exposes modern (`sendQuery`) or legacy (`sendRequest`) methods.
 */
export function sendMessageToMessenger(
  messenger: MessengerElement | null | undefined,
  rawMessage: string
): boolean {
  if (!messenger) {
    return false;
  }

  const message = rawMessage.trim();
  if (!message) {
    return false;
  }

  openMessengerPanel(messenger);

  if (typeof messenger.renderCustomText === 'function') {
    messenger.renderCustomText(message, false);
  }

  if (typeof messenger.sendQuery === 'function') {
    messenger.sendQuery(message);
    return true;
  }

  if (typeof messenger.sendRequest === 'function') {
    messenger.sendRequest('query', message);
    return true;
  }

  if (typeof messenger.sendMessage === 'function') {
    messenger.sendMessage(message);
    return true;
  }

  if (typeof messenger.renderCustomEvent === 'function') {
    messenger.renderCustomEvent({ message });
    return true;
  }

  return false;
}
