import { z } from 'zod';

import { normalizeHexColor } from '@/lib/color';
import type { DemoTrigger, LaunchpadConfig } from '@/lib/types';

const privateHostPatterns = [
  /^localhost$/i,
  /^127\./,
  /^10\./,
  /^172\.(1[6-9]|2\d|3[01])\./,
  /^192\.168\./,
  /^0\./,
  /^169\.254\./,
  /^::1$/,
  /^fc00:/i,
  /^fd/i,
  /^fe80:/i,
];

const deploymentIdPattern = /^\S+$/;
const safeMessagePattern = /^[^<>]+$/;

function isPrivateHost(hostname: string): boolean {
  const normalized = hostname.trim().replace(/^\[|\]$/g, '').toLowerCase();
  return privateHostPatterns.some((pattern) => pattern.test(normalized));
}

function trimString(value: unknown): unknown {
  return typeof value === 'string' ? value.trim() : value;
}

function trimStringOrUndefined(value: unknown): unknown {
  if (typeof value !== 'string') {
    return value;
  }

  const trimmed = value.trim();
  return trimmed ? trimmed : undefined;
}

const safeUrlSchema = z
  .preprocess(trimString, z.string().url())
  .refine((value) => value.startsWith('http://') || value.startsWith('https://'), {
    message: 'URL must be HTTP or HTTPS',
  })
  .refine((value) => {
    try {
      const parsed = new URL(value);
      return !isPrivateHost(parsed.hostname);
    } catch {
      return false;
    }
  }, 'URL cannot point to private or local addresses');

const hexColorSchema = z
  .preprocess(trimString, z.string())
  .refine((value) => /^#([0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/.test(value), 'Invalid hex color')
  .transform((value) => normalizeHexColor(value));

const widgetThemeSettingsSchema = z
  .object({
    colorMode: z.enum(['light', 'dark']).default('light'),
    fontFamily: z.preprocess(trimStringOrUndefined, z.string().min(1).max(100).optional()),
    cornerRadiusScale: z.number().min(0).max(2).optional(),
    elevationIntensity: z.number().min(0).max(2).optional(),
  })
  .strict();

const backgroundImageSchema = z
  .preprocess(trimString, z.string().max(250_000))
  .refine(
    (value) =>
      value.startsWith('http://') ||
      value.startsWith('https://') ||
      value.startsWith('data:image/'),
    {
      message: 'Background image must be HTTP(S) or a data:image URI',
    }
  )
  .refine((value) => !value.includes('<') && !value.includes('>'), {
    message: 'Background image contains invalid characters',
  });

export const triggerSchema = z.object({
  id: z
    .preprocess(trimString, z.string().min(1).max(64))
    .refine((value) => /^[a-zA-Z0-9_-]+$/.test(value), 'Trigger id may only include letters, numbers, _ and -'),
  label: z.preprocess(trimString, z.string().min(1).max(40)),
  message: z
    .preprocess(trimString, z.string().min(1).max(240))
    .refine((value) => safeMessagePattern.test(value), 'Trigger message contains disallowed characters'),
});

const launchpadSchema = z
  .object({
    deploymentId: z
      .preprocess(trimString, z.string().min(1).max(180))
      .refine((value) => deploymentIdPattern.test(value), 'Deployment ID contains invalid characters'),
    companyUrl: safeUrlSchema,
    companyName: z.preprocess(trimString, z.string().min(1).max(120)),
    agentName: z.preprocess(trimString, z.string().min(1).max(120)),
    widgetMode: z.enum(['chat-messenger', 'df-messenger']).default('chat-messenger'),
    backgroundImageUrl: safeUrlSchema.optional(),
    overrides: z
      .object({
        primaryColor: z.preprocess(trimStringOrUndefined, hexColorSchema.optional()),
        accentColor: z.preprocess(trimStringOrUndefined, hexColorSchema.optional()),
        logoUrl: z.preprocess(trimStringOrUndefined, safeUrlSchema.optional()),
        tagline: z.preprocess(trimStringOrUndefined, z.string().min(1).max(140).optional()),
        backgroundImage: z.preprocess(trimStringOrUndefined, backgroundImageSchema.optional()),
      })
      .strict()
      .default({}),
    triggers: z.array(triggerSchema).max(12).default([]),
    themeSettings: widgetThemeSettingsSchema.optional(),
  })
  .superRefine((payload, ctx) => {
    const ids = new Set<string>();
    for (const trigger of payload.triggers) {
      if (ids.has(trigger.id)) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['triggers'],
          message: 'Trigger ids must be unique',
        });
        break;
      }
      ids.add(trigger.id);
    }
  });

export type LaunchpadInput = unknown;

/**
 * Why: The UI should never start empty; starter prompts showcase how click-to-chat demos work.
 */
export function createDefaultDemoTriggers(): DemoTrigger[] {
  return [
    {
      id: 'ask-pricing',
      label: 'Ask about pricing',
      message: 'Can you walk me through your pricing options?',
    },
    {
      id: 'ask-features',
      label: 'Ask about features',
      message: 'What are the top features we should highlight for a buyer demo?',
    },
    {
      id: 'ask-support',
      label: 'Ask about support',
      message: 'What support channels and SLAs are available after purchase?',
    },
  ];
}

/**
 * Why: Most callers need structured success/error results instead of thrown exceptions.
 */
export function validateLaunchpadInput(input: LaunchpadInput) {
  const result = launchpadSchema.safeParse(input);
  if (!result.success) {
    return result;
  }

  return {
    success: true as const,
    data: {
      ...result.data,
      overrides: result.data.overrides ?? {},
      triggers: result.data.triggers ?? [],
    } satisfies LaunchpadConfig,
  };
}

/**
 * Why: Server route handlers and export logic need strict data guarantees and can fail fast.
 */
export function parseLaunchpadInput(input: LaunchpadInput): LaunchpadConfig {
  const parsed = launchpadSchema.parse(input);
  return {
    ...parsed,
    overrides: parsed.overrides ?? {},
    triggers: parsed.triggers ?? [],
  };
}
