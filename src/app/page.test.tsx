import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';

import HomePage from '@/app/page';

describe('HomePage', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('renders required launchpad inputs', () => {
    render(<HomePage />);

    expect(screen.getByLabelText(/CX Agent Studio Deployment ID/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/Company URL/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/Company Name/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/Agent Name/i)).toBeInTheDocument();
  });

  it('renders live preview section and primary actions', () => {
    render(<HomePage />);

    expect(screen.getByText(/Live Preview/i)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Launch Demo/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Copy Share Link/i })).toBeInTheDocument();
  });

  it('shows subtle creator branding', () => {
    render(<HomePage />);

    expect(screen.getByText(/built by andrewhuot@/i)).toBeInTheDocument();
  });

  it('shows validation error when launching with incomplete form', async () => {
    const user = userEvent.setup();
    render(<HomePage />);

    await user.click(screen.getByRole('button', { name: /Launch Demo/i }));

    expect(screen.getByText(/Fix deploymentId/i)).toBeInTheDocument();
  });

  it('derives a share URL once required fields are valid', async () => {
    const user = userEvent.setup();
    render(<HomePage />);

    await user.type(
      screen.getByLabelText(/CX Agent Studio Deployment ID/i),
      'projects/demo/locations/us-central1/apps/acme/deployments/dep-abc'
    );
    await user.type(screen.getByLabelText(/Company URL/i), 'https://acme.com');
    await user.type(screen.getByLabelText(/Company Name/i), 'Acme');
    await user.type(screen.getByLabelText(/Agent Name/i), 'Ava');

    await waitFor(() => {
      const input = screen.getByLabelText(/Generated share URL/i) as HTMLInputElement;
      expect(input.value).toMatch(/\/demo\?config=/);
    });
  });

  it('opens a new tab when Launch Demo is clicked with valid config', async () => {
    const user = userEvent.setup();
    const openSpy = vi.spyOn(window, 'open').mockImplementation(() => null);

    render(<HomePage />);

    await user.type(
      screen.getByLabelText(/CX Agent Studio Deployment ID/i),
      'projects/demo/locations/us-central1/apps/acme/deployments/dep-abc'
    );
    await user.type(screen.getByLabelText(/Company URL/i), 'https://acme.com');
    await user.type(screen.getByLabelText(/Company Name/i), 'Acme');
    await user.type(screen.getByLabelText(/Agent Name/i), 'Ava');

    await user.click(screen.getByRole('button', { name: /Launch Demo/i }));

    await waitFor(() => {
      expect(openSpy).toHaveBeenCalledTimes(1);
      const [url] = openSpy.mock.calls[0] ?? [];
      expect(String(url)).toContain('/demo?config=');
    });
  });
});
