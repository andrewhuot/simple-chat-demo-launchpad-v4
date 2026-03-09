import { z } from 'zod';

import {
  createDefaultDemoTriggers,
  parseLaunchpadInput,
  triggerSchema,
  validateLaunchpadInput,
} from '@/lib/validation';

const validBase = {
  deploymentId: 'projects/demo/locations/us-central1/apps/my-app/deployments/dep-123',
  companyUrl: 'https://example.com',
  companyName: 'Example Corp',
  agentName: 'Ava',
};

describe('validateLaunchpadInput', () => {
  it('accepts minimal valid input', () => {
    const result = validateLaunchpadInput(validBase);
    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.companyName).toBe('Example Corp');
      expect(result.data.widgetMode).toBe('chat-messenger');
      expect(result.data.overrides).toEqual({});
    }
  });

  it('trims string fields', () => {
    const result = validateLaunchpadInput({
      ...validBase,
      deploymentId: `  ${validBase.deploymentId}  `,
      companyUrl: '  https://example.com/pricing  ',
      companyName: '  Example Corp  ',
      agentName: '  Ava Concierge  ',
    });

    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.deploymentId).toBe(validBase.deploymentId);
      expect(result.data.companyUrl).toBe('https://example.com/pricing');
      expect(result.data.companyName).toBe('Example Corp');
      expect(result.data.agentName).toBe('Ava Concierge');
    }
  });

  it.each([
    ['deploymentId', ''],
    ['companyUrl', ''],
    ['companyName', ''],
    ['agentName', ''],
    ['deploymentId', '   '],
    ['companyUrl', '   '],
    ['companyName', '   '],
    ['agentName', '   '],
  ])('rejects empty required field %s', (field, value) => {
    const payload = { ...validBase, [field]: value };
    const result = validateLaunchpadInput(payload);
    expect(result.success).toBe(false);
  });

  it.each([
    'not-a-url',
    'ftp://example.com',
    'file:///tmp/demo',
    'javascript:alert(1)',
    'http://localhost:3000',
    'https://127.0.0.1',
    'https://192.168.1.10',
    'https://10.0.0.1',
    'https://[::1]',
  ])('rejects invalid or private company URL: %s', (companyUrl) => {
    const result = validateLaunchpadInput({ ...validBase, companyUrl });
    expect(result.success).toBe(false);
  });

  it.each([
    'https://acme.com',
    'http://acme.com',
    'https://www.acme.com',
    'https://acme.com/path',
    'https://acme.com/path?q=1',
    'https://sub.domain.acme.com',
  ])('accepts public company URL: %s', (companyUrl) => {
    const result = validateLaunchpadInput({ ...validBase, companyUrl });
    expect(result.success).toBe(true);
  });

  it.each([
    'dep-123',
    'deployment_123',
    'projects/a/locations/us/apps/b/deployments/c',
    'my-deployment-id-42',
    'demo/dep-1',
    'projects/acme.ops/locations/us-central1/apps/sales.v2/deployments/prod.release-2026.03.09',
    'projects/demo/locations/us-central1/apps/app/deployments/dep:preview',
    'projects/demo/locations/us-central1/apps/app/deployments/dep$with#symbols',
  ])('accepts deployment id format: %s', (deploymentId) => {
    const result = validateLaunchpadInput({ ...validBase, deploymentId });
    expect(result.success).toBe(true);
  });

  it.each([
    'dep 123',
    'dep\t123',
    'dep\n123',
  ])('rejects unsafe deployment id format: %s', (deploymentId) => {
    const result = validateLaunchpadInput({ ...validBase, deploymentId });
    expect(result.success).toBe(false);
  });

  it.each([
    [{ primaryColor: '#1f5eff' }, true],
    [{ primaryColor: '#ABC' }, true],
    [{ accentColor: '#ff6b6b' }, true],
    [{ accentColor: '#fff' }, true],
    [{ logoUrl: 'https://cdn.example.com/logo.svg' }, true],
    [{ tagline: 'Support that scales with your team' }, true],
    [{ primaryColor: 'blue' }, false],
    [{ accentColor: '#12' }, false],
    [{ logoUrl: 'javascript:alert(1)' }, false],
    [{ logoUrl: 'ftp://example.com/logo.png' }, false],
    [{ tagline: 'x'.repeat(141) }, false],
    [{ unsupportedField: 'something-else' }, false],
  ])('validates overrides %#', (override, success) => {
    const result = validateLaunchpadInput({ ...validBase, overrides: override } as never);
    expect(result.success).toBe(success);
  });

  it('normalizes override hex casing and shorthand', () => {
    const result = validateLaunchpadInput({
      ...validBase,
      overrides: {
        primaryColor: '#ABC',
        accentColor: ' #09F ',
      },
    });

    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.overrides.primaryColor).toBe('#aabbcc');
      expect(result.data.overrides.accentColor).toBe('#0099ff');
    }
  });

  it('defaults widgetMode to chat-messenger', () => {
    const result = validateLaunchpadInput(validBase);
    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.widgetMode).toBe('chat-messenger');
    }
  });

  it.each([
    ['chat-messenger', true],
    ['df-messenger', true],
    ['legacy-widget', false],
  ])('validates top-level widgetMode %s', (widgetMode, success) => {
    const result = validateLaunchpadInput({ ...validBase, widgetMode } as never);
    expect(result.success).toBe(success);
  });

  it('accepts custom triggers when valid', () => {
    const result = validateLaunchpadInput({
      ...validBase,
      triggers: [
        { id: 't1', label: 'Ask pricing', message: 'Tell me about pricing tiers' },
        { id: 't2', label: 'Ask returns', message: 'What is your return policy?' },
      ],
    });

    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.triggers).toHaveLength(2);
    }
  });

  it.each([
    [{ id: '', label: 'Ask', message: 'Hello' }],
    [{ id: 't1', label: '', message: 'Hello' }],
    [{ id: 't1', label: 'Ask', message: '' }],
    [{ id: 't1', label: 'x'.repeat(41), message: 'Hello' }],
    [{ id: 't1', label: 'Ask', message: 'x'.repeat(241) }],
    [{ id: 'bad id', label: 'Ask', message: 'Hello' }],
    [{ id: 't1', label: 'Ask', message: '<script>alert(1)</script>' }],
  ])('rejects invalid trigger set %#', (triggers) => {
    const result = validateLaunchpadInput({ ...validBase, triggers: triggers as never } as never);
    expect(result.success).toBe(false);
  });

  it('requires unique trigger ids', () => {
    const result = validateLaunchpadInput({
      ...validBase,
      triggers: [
        { id: 'same', label: 'Ask one', message: 'One' },
        { id: 'same', label: 'Ask two', message: 'Two' },
      ],
    });

    expect(result.success).toBe(false);
  });
});

describe('parseLaunchpadInput', () => {
  it('returns parsed object for valid payload', () => {
    const parsed = parseLaunchpadInput(validBase);
    expect(parsed.companyUrl).toBe('https://example.com');
  });

  it('throws zod error for invalid payload', () => {
    expect(() => parseLaunchpadInput({ ...validBase, companyUrl: 'bad' })).toThrow(z.ZodError);
  });
});

describe('triggerSchema', () => {
  it.each([
    [{ id: 'ask-pricing', label: 'Ask pricing', message: 'Tell me pricing options' }, true],
    [{ id: 'ask_returns', label: 'Ask returns', message: 'What is return policy?' }, true],
    [{ id: 'ask123', label: 'Ask support', message: 'How do I contact support?' }, true],
    [{ id: 'ask pricing', label: 'Ask pricing', message: 'Tell me pricing options' }, false],
    [{ id: 'ask-pricing', label: ' ', message: 'Tell me pricing options' }, false],
    [{ id: 'ask-pricing', label: 'Ask pricing', message: ' ' }, false],
  ])('validates trigger payload %#', (payload, success) => {
    const result = triggerSchema.safeParse(payload);
    expect(result.success).toBe(success);
  });
});

describe('createDefaultDemoTriggers', () => {
  it('returns starter triggers with stable ids and messages', () => {
    const triggers = createDefaultDemoTriggers();

    expect(triggers).toHaveLength(3);
    expect(triggers[0]).toEqual({
      id: 'ask-pricing',
      label: 'Ask about pricing',
      message: 'Can you walk me through your pricing options?',
    });
    expect(triggers[1].id).toBe('ask-features');
    expect(triggers[2].id).toBe('ask-support');
  });

  it('returns fresh arrays on each call', () => {
    const first = createDefaultDemoTriggers();
    const second = createDefaultDemoTriggers();

    first[0].label = 'Mutated';
    expect(second[0].label).toBe('Ask about pricing');
  });
});
