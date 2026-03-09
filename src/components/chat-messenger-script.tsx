'use client';

import {
  CHAT_MESSENGER_SCRIPT_SRC,
  CHAT_MESSENGER_SHIM_SOURCE,
  CHAT_MESSENGER_THEME_CSS_SRC,
} from '@/lib/chat-messenger-runtime';

/**
 * Why: The chat widget is a custom element delivered by Google's hosted script.
 * Loading it once at runtime keeps both preview and shared demo pages functional.
 */
export function ChatMessengerScript() {
  return (
    <>
      <link rel="stylesheet" href={CHAT_MESSENGER_THEME_CSS_SRC} />
      <script src={CHAT_MESSENGER_SCRIPT_SRC} async />
      <script
        data-chat-messenger-shim="true"
        dangerouslySetInnerHTML={{ __html: CHAT_MESSENGER_SHIM_SOURCE }}
      />
    </>
  );
}
