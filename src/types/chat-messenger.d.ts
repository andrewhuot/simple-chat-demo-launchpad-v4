import type * as React from 'react';

type MessengerRuntimeMethods = {
  sendQuery?: (message: string) => Promise<unknown> | unknown;
  sendRequest?: (kind: string, payload: string) => Promise<unknown> | unknown;
  sendMessage?: (message: string) => Promise<unknown> | unknown;
  renderCustomText?: (message: string, isBot?: boolean) => void;
  renderCustomEvent?: (payload: { message: string }) => void;
  openChat?: () => void;
};

declare module 'react' {
  namespace JSX {
    interface IntrinsicElements {
      'chat-messenger': React.DetailedHTMLProps<
        React.HTMLAttributes<HTMLElement>,
        HTMLElement & MessengerRuntimeMethods
      > & {
        service?: string;
        'language-code'?: string;
        'max-query-length'?: string;
        'url-allowlist'?: string;
        'render-mode'?: string;
      };
      'chat-messenger-container': React.DetailedHTMLProps<
        React.HTMLAttributes<HTMLElement>,
        HTMLElement
      > & {
        'chat-title'?: string;
        'chat-title-icon'?: string;
      };
      'df-messenger': React.DetailedHTMLProps<
        React.HTMLAttributes<HTMLElement>,
        HTMLElement & MessengerRuntimeMethods
      > & {
        'project-id'?: string;
        'agent-id'?: string;
        location?: string;
        'language-code'?: string;
        'chat-title'?: string;
      };
    }
  }
}

export {};
