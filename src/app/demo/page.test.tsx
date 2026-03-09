import { render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import type { LaunchpadConfig } from '@/lib/types';
import { encodeShareConfig } from '@/lib/share';

const useSearchParamsMock = vi.fn();

vi.mock('next/navigation', () => ({
  useSearchParams: () => useSearchParamsMock(),
}));

import DemoPage from '@/app/demo/page';

const validConfig: LaunchpadConfig = {
  deploymentId: 'projects/demo/locations/us-central1/apps/acme/deployments/dep-abc',
  companyUrl: 'https://acme.com',
  companyName: 'Acme',
  agentName: 'Ava',
  overrides: {
    primaryColor: '#1f5eff',
  },
};

describe('DemoPage', () => {
  beforeEach(() => {
    useSearchParamsMock.mockReset();
  });

  it('shows error state for missing config token', () => {
    useSearchParamsMock.mockReturnValue(new URLSearchParams());

    render(<DemoPage />);

    expect(screen.getByText(/invalid or missing demo config/i)).toBeInTheDocument();
  });

  it('shows error state for malformed config token', () => {
    useSearchParamsMock.mockReturnValue(new URLSearchParams('config=bad-token'));

    render(<DemoPage />);

    expect(screen.getByText(/invalid or missing demo config/i)).toBeInTheDocument();
  });

  it('renders branded page and chat-messenger element for valid token', () => {
    const token = encodeShareConfig(validConfig);
    useSearchParamsMock.mockReturnValue(new URLSearchParams(`config=${token}`));

    const { container } = render(<DemoPage />);

    expect(screen.getByText(/Talk to Ava/i)).toBeInTheDocument();
    expect(container.querySelector('chat-messenger')).not.toBeNull();
  });
});
