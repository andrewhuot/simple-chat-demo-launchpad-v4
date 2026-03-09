import { render, screen } from '@testing-library/react';

import { generateWidgetTheme } from '@/lib/widget-theme';

import { WidgetThemePreview } from './widget-theme-preview';

describe('WidgetThemePreview', () => {
  const defaultTokens = generateWidgetTheme('#2563eb', '#f97316');

  it('renders the preview container', () => {
    render(<WidgetThemePreview tokens={defaultTokens} />);
    expect(screen.getByTestId('widget-theme-preview')).toBeInTheDocument();
  });

  it('renders agent name in header', () => {
    render(<WidgetThemePreview tokens={defaultTokens} agentName="Ava" />);
    expect(screen.getByTestId('preview-header')).toHaveTextContent('Ava');
  });

  it('renders default agent name when not provided', () => {
    render(<WidgetThemePreview tokens={defaultTokens} />);
    expect(screen.getByTestId('preview-header')).toHaveTextContent('AI Assistant');
  });

  it('renders bot and user bubbles', () => {
    render(<WidgetThemePreview tokens={defaultTokens} />);
    expect(screen.getByTestId('preview-bot-bubble')).toBeInTheDocument();
    expect(screen.getByTestId('preview-user-bubble')).toBeInTheDocument();
  });

  it('renders input area and send button', () => {
    render(<WidgetThemePreview tokens={defaultTokens} />);
    expect(screen.getByTestId('preview-input-area')).toBeInTheDocument();
    expect(screen.getByTestId('preview-send-btn')).toBeInTheDocument();
  });

  it('renders error sample', () => {
    render(<WidgetThemePreview tokens={defaultTokens} />);
    expect(screen.getByTestId('preview-error-sample')).toBeInTheDocument();
  });

  it('applies primary color to header background', () => {
    const tokens = generateWidgetTheme('#cc0000', '#0000cc');
    render(<WidgetThemePreview tokens={tokens} />);
    const header = screen.getByTestId('preview-header');
    expect(header.style.background).toBe('rgb(204, 0, 0)');
  });

  it('applies dark mode tokens correctly', () => {
    const darkTokens = generateWidgetTheme('#2563eb', '#f97316', { colorMode: 'dark' });
    render(<WidgetThemePreview tokens={darkTokens} />);
    const body = screen.getByTestId('preview-body');
    expect(body.style.background).toBe('rgb(27, 27, 27)');
  });

  it('applies custom className', () => {
    render(<WidgetThemePreview tokens={defaultTokens} className="my-custom-class" />);
    expect(screen.getByTestId('widget-theme-preview')).toHaveClass('my-custom-class');
  });

  it('renders shape tokens as border-radius', () => {
    const tokens = generateWidgetTheme('#2563eb', '#f97316', {
      colorMode: 'light',
      cornerRadiusScale: 2,
    });
    render(<WidgetThemePreview tokens={tokens} />);
    const body = screen.getByTestId('preview-body');
    // Bot bubble should exist and be styled
    const botBubble = screen.getByTestId('preview-bot-bubble');
    expect(botBubble.style.borderRadius).toBe('40px'); // 20px * 2
  });
});
