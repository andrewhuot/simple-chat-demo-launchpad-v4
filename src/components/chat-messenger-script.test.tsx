import { render } from '@testing-library/react';

import { ChatMessengerScript } from '@/components/chat-messenger-script';
import { CHAT_MESSENGER_SCRIPT_SRC } from '@/lib/chat-messenger-runtime';

describe('ChatMessengerScript', () => {
  it('uses the expected gstatic runtime URL', () => {
    render(<ChatMessengerScript />);
    expect(CHAT_MESSENGER_SCRIPT_SRC).toBe(
      'https://www.gstatic.com/ces-console/fast/chat-messenger/prod/v1/chat-messenger.js'
    );
  });

  it('registers a compatibility shim for chat-messenger when needed', () => {
    render(<ChatMessengerScript />);
    const shimScript = document.querySelector('script[data-chat-messenger-shim="true"]');
    expect(shimScript).not.toBeNull();
    expect(shimScript?.textContent).toContain('window.customElements.define(CHAT_TAG');
  });
});
