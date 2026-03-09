import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';

import { BrandedDemoPage } from '@/components/branded-demo-page';
import type { BrandProfile, LaunchpadConfig } from '@/lib/types';

const config: LaunchpadConfig = {
  deploymentId: 'projects/demo/locations/us-central1/apps/acme/deployments/dep-abc',
  companyUrl: 'https://acme.com',
  companyName: 'Acme',
  agentName: 'Ava',
  widgetMode: 'chat-messenger',
  overrides: {},
  triggers: [
    {
      id: 'ask-pricing',
      label: 'Ask pricing',
      message: 'Tell me about pricing tiers',
    },
  ],
};

const brand: BrandProfile = {
  companyName: 'Acme',
  logoUrl: 'https://cdn.acme.com/logo.svg',
  primaryColor: '#1f5eff',
  accentColor: '#f97316',
  fontFamily: 'Manrope',
  tagline: 'Always-on support for customer teams',
};

describe('BrandedDemoPage', () => {
  it('renders live chat-messenger with CES service payload', () => {
    const { container } = render(<BrandedDemoPage config={config} brand={brand} mode="preview" />);
    const widget = container.querySelector('chat-messenger');

    expect(widget).not.toBeNull();
    expect(widget?.getAttribute('service')).toBe(
      '{\"name\":\"ces\",\"deployment-id\":\"projects/demo/locations/us-central1/apps/acme/deployments/dep-abc\"}'
    );
  });

  it('shows setup hint when deployment id is missing', () => {
    render(
      <BrandedDemoPage
        config={{ ...config, deploymentId: '' }}
        brand={brand}
        mode="preview"
      />
    );

    expect(screen.getByText(/Enter a deployment ID to go live/i)).toBeInTheDocument();
  });

  it('sends trigger text to the messenger via query API', async () => {
    const user = userEvent.setup();
    const { container } = render(<BrandedDemoPage config={config} brand={brand} mode="preview" />);
    const widget = container.querySelector('chat-messenger') as
      | (HTMLElement & {
          sendQuery?: (message: string) => Promise<unknown> | unknown;
          renderCustomText?: (message: string, asBot?: boolean) => void;
        })
      | null;

    expect(widget).not.toBeNull();
    if (!widget) {
      return;
    }

    const renderCustomText = vi.fn();
    const sendQuery = vi.fn();
    widget.renderCustomText = renderCustomText;
    widget.sendQuery = sendQuery;

    await user.click(screen.getByRole('button', { name: /Ask pricing/i }));

    expect(renderCustomText).toHaveBeenCalledWith('Tell me about pricing tiers', false);
    expect(sendQuery).toHaveBeenCalledWith('Tell me about pricing tiers');
  });
});
