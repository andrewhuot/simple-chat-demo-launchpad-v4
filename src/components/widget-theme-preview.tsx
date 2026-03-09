'use client';

import type { CSSProperties } from 'react';

import type { WidgetThemeTokens } from '@/lib/widget-theme';

type WidgetThemePreviewProps = {
  tokens: WidgetThemeTokens;
  agentName?: string;
  className?: string;
};

/**
 * Why: Sales engineers need to see how the themed widget will look BEFORE deploying.
 * This renders a static visual mockup using the exact CSS tokens the real widget would use.
 */
export function WidgetThemePreview({
  tokens,
  agentName = 'AI Assistant',
  className,
}: WidgetThemePreviewProps) {
  const t = tokens;

  const containerStyle: CSSProperties = {
    fontFamily: t['--chat-messenger-font-family'],
    borderRadius: t['--chat-messenger-shape--corner-value-extra-large'],
    boxShadow: t['--chat-messenger-elevation'],
    background: t['--chat-messenger-color--surface'],
    color: t['--chat-messenger-color--on-surface'],
    overflow: 'hidden',
    border: `1px solid ${t['--chat-messenger-color--outline']}`,
    width: '100%',
    maxWidth: '380px',
  };

  const headerStyle: CSSProperties = {
    background: t['--chat-messenger-color--primary'],
    color: t['--chat-messenger-color--on-primary'],
    padding: '14px 16px',
    fontWeight: 600,
    fontSize: '14px',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
  };

  const bodyStyle: CSSProperties = {
    background: t['--chat-messenger-color--surface'],
    padding: '16px',
    display: 'flex',
    flexDirection: 'column',
    gap: '12px',
    minHeight: '200px',
  };

  const botBubbleStyle: CSSProperties = {
    background: t['--chat-messenger-color--surface-container'],
    color: t['--chat-messenger-color--on-surface'],
    padding: '10px 14px',
    borderRadius: t['--chat-messenger-shape--corner-value-large'],
    fontSize: '13px',
    lineHeight: '1.5',
    maxWidth: '80%',
    border: `1px solid ${t['--chat-messenger-color--outline-variant']}`,
  };

  const userBubbleStyle: CSSProperties = {
    background: t['--chat-messenger-color--primary-container'],
    color: t['--chat-messenger-color--on-primary-container'],
    padding: '10px 14px',
    borderRadius: t['--chat-messenger-shape--corner-value-large'],
    fontSize: '13px',
    lineHeight: '1.5',
    maxWidth: '80%',
    alignSelf: 'flex-end',
  };

  const inputAreaStyle: CSSProperties = {
    background: t['--chat-messenger-color--surface-container-high'],
    padding: '12px 16px',
    display: 'flex',
    alignItems: 'center',
    gap: '8px',
    borderTop: `1px solid ${t['--chat-messenger-color--outline-variant']}`,
  };

  const inputStyle: CSSProperties = {
    flex: 1,
    background: 'transparent',
    border: `1px solid ${t['--chat-messenger-color--outline-active']}`,
    borderRadius: t['--chat-messenger-shape--corner-fully-rounded'],
    padding: '8px 14px',
    fontSize: '13px',
    color: t['--chat-messenger-color--on-surface'],
    outline: 'none',
  };

  const sendBtnStyle: CSSProperties = {
    background: t['--chat-messenger-color--secondary'],
    color: t['--chat-messenger-color--on-secondary'],
    border: 'none',
    borderRadius: t['--chat-messenger-shape--corner-fully-rounded'],
    width: '36px',
    height: '36px',
    display: 'grid',
    placeItems: 'center',
    cursor: 'pointer',
    fontSize: '14px',
    fontWeight: 700,
  };

  const linkStyle: CSSProperties = {
    color: t['--chat-messenger-color--link'],
    textDecoration: 'underline',
    fontSize: '12px',
  };

  const errorStyle: CSSProperties = {
    background: t['--chat-messenger-color--error-container'],
    color: t['--chat-messenger-color--on-error-container'],
    padding: '6px 10px',
    borderRadius: t['--chat-messenger-shape--corner-value-small'],
    fontSize: '11px',
    maxWidth: '80%',
  };

  return (
    <div className={className} data-testid="widget-theme-preview" style={{ display: 'flex', justifyContent: 'center' }}>
      <div style={containerStyle}>
        {/* Header */}
        <div style={headerStyle} data-testid="preview-header">
          <span>{agentName}</span>
          <span style={{ opacity: 0.7, fontSize: '12px' }}>&#x2715;</span>
        </div>

        {/* Message body */}
        <div style={bodyStyle} data-testid="preview-body">
          <div style={botBubbleStyle} data-testid="preview-bot-bubble">
            Hi! How can I help you today?
          </div>
          <div style={userBubbleStyle} data-testid="preview-user-bubble">
            Tell me about your pricing plans
          </div>
          <div style={botBubbleStyle}>
            Sure! Here are our options. <span style={linkStyle}>View details</span>
          </div>
          <div style={errorStyle} data-testid="preview-error-sample">
            Sample error message
          </div>
        </div>

        {/* Input area */}
        <div style={inputAreaStyle} data-testid="preview-input-area">
          <div style={inputStyle}>Type a message...</div>
          <div style={sendBtnStyle} data-testid="preview-send-btn">&#x279C;</div>
        </div>
      </div>
    </div>
  );
}
