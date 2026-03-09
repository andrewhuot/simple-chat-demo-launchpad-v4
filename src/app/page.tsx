'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  AlertCircle,
  Check,
  CheckCircle,
  ChevronDown,
  Copy,
  ExternalLink,
  ImagePlus,
  Loader2,
  Plus,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react';
import { ZodError } from 'zod';

import { BrandedDemoPage } from '@/components/branded-demo-page';
import { WidgetThemePreview } from '@/components/widget-theme-preview';
import { buildBrandProfile } from '@/lib/brand-profile';
import { buildShareUrl } from '@/lib/share';
import type { BrandExtractionResult, LaunchpadConfig, WidgetThemeSettings } from '@/lib/types';
import { createDefaultDemoTriggers, parseLaunchpadInput, validateLaunchpadInput } from '@/lib/validation';
import { ALL_FONT_OPTIONS, generateWidgetTheme } from '@/lib/widget-theme';

const initialDraft: LaunchpadConfig = {
  deploymentId: '',
  companyUrl: '',
  companyName: '',
  agentName: '',
  widgetMode: 'chat-messenger',
  overrides: {},
  triggers: createDefaultDemoTriggers(),
};

type StatusKind = 'success' | 'error' | null;

export default function HomePage() {
  const [draft, setDraft] = useState<LaunchpadConfig>(initialDraft);
  const [extractedBrand, setExtractedBrand] = useState<BrandExtractionResult | null>(null);
  const [statusMessage, setStatusMessage] = useState('');
  const [statusKind, setStatusKind] = useState<StatusKind>(null);
  const [origin, setOrigin] = useState('');
  const [ingesting, setIngesting] = useState(false);
  const [copySuccess, setCopySuccess] = useState(false);
  const [customizationOpen, setCustomizationOpen] = useState(false);
  const [triggersOpen, setTriggersOpen] = useState(false);
  const [themeOpen, setThemeOpen] = useState(false);
  const statusTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const lastIngestedUrlRef = useRef<string>('');
  const bgFileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    setOrigin(window.location.origin);
  }, []);

  const showStatus = useCallback((msg: string, kind: StatusKind) => {
    if (statusTimerRef.current) {
      clearTimeout(statusTimerRef.current);
    }

    setStatusMessage(msg);
    setStatusKind(kind);

    if (kind === 'success') {
      statusTimerRef.current = setTimeout(() => {
        setStatusMessage('');
        setStatusKind(null);
      }, 4000);
    }
  }, []);

  useEffect(() => {
    return () => {
      if (statusTimerRef.current) {
        clearTimeout(statusTimerRef.current);
      }
    };
  }, []);

  const filledRequiredCount = useMemo(() => {
    let count = 0;
    if (draft.deploymentId.trim()) count += 1;
    if (draft.companyUrl.trim()) count += 1;
    if (draft.companyName.trim()) count += 1;
    if (draft.agentName.trim()) count += 1;
    return count;
  }, [draft.deploymentId, draft.companyUrl, draft.companyName, draft.agentName]);

  const normalizedDraft = useMemo<LaunchpadConfig>(() => {
    return {
      ...draft,
      overrides: normalizeOverrides(draft.overrides),
    };
  }, [draft]);

  const validationResult = useMemo(() => validateLaunchpadInput(normalizedDraft), [normalizedDraft]);

  const shareUrl = useMemo(() => {
    if (!validationResult.success || !origin) {
      return '';
    }

    return buildShareUrl(validationResult.data, origin, '/demo');
  }, [validationResult, origin]);

  const previewConfig = useMemo<LaunchpadConfig>(() => {
    const baseCompanyName = draft.companyName.trim() || extractedBrand?.companyName || 'Example Company';

    return {
      deploymentId: draft.deploymentId.trim(),
      companyUrl: draft.companyUrl.trim() || 'https://example.com',
      companyName: baseCompanyName,
      agentName: draft.agentName.trim() || 'Customer Concierge',
      widgetMode: draft.widgetMode || 'chat-messenger',
      triggers: draft.triggers.length > 0 ? draft.triggers : createDefaultDemoTriggers(),
      overrides: normalizeOverrides({
        ...draft.overrides,
        logoUrl: draft.overrides.logoUrl || extractedBrand?.logoUrl,
        tagline: draft.overrides.tagline || extractedBrand?.tagline,
        primaryColor: draft.overrides.primaryColor || extractedBrand?.colors.primary,
        accentColor: draft.overrides.accentColor || extractedBrand?.colors.accent,
      }),
      themeSettings: draft.themeSettings,
    };
  }, [draft, extractedBrand]);

  const previewBrand = useMemo(() => buildBrandProfile(previewConfig, extractedBrand), [previewConfig, extractedBrand]);

  const updateField = (
    field: 'deploymentId' | 'companyUrl' | 'companyName' | 'agentName',
    value: string
  ) => {
    setDraft((current) => ({ ...current, [field]: value }));
  };

  const updateOverride = (field: keyof LaunchpadConfig['overrides'], value: string) => {
    setDraft((current) => {
      const nextOverrides = { ...current.overrides };
      const trimmed = value.trim();

      if (!trimmed) {
        delete nextOverrides[field];
      } else {
        nextOverrides[field] = value;
      }

      return {
        ...current,
        overrides: nextOverrides,
      };
    });
  };

  const updateThemeSetting = <K extends keyof WidgetThemeSettings>(key: K, value: WidgetThemeSettings[K]) => {
    setDraft((current) => ({
      ...current,
      themeSettings: {
        ...current.themeSettings,
        colorMode: current.themeSettings?.colorMode ?? 'light',
        [key]: value,
      },
    }));
  };

  const previewWidgetTokens = useMemo(() => {
    const primary = resolveColorInput(
      draft.overrides.primaryColor,
      extractedBrand?.colors.primary,
      '#2563eb'
    );
    const accent = resolveColorInput(
      draft.overrides.accentColor,
      extractedBrand?.colors.accent,
      '#f97316'
    );
    return generateWidgetTheme(primary, accent, {
      colorMode: draft.themeSettings?.colorMode ?? 'light',
      fontFamily: draft.themeSettings?.fontFamily ?? extractedBrand?.fontFamily,
      cornerRadiusScale: draft.themeSettings?.cornerRadiusScale ?? 1,
      elevationIntensity: draft.themeSettings?.elevationIntensity ?? 1,
    });
  }, [draft.overrides.primaryColor, draft.overrides.accentColor, draft.themeSettings, extractedBrand]);

  const handleBackgroundUpload = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) {
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        updateOverride('backgroundImage', reader.result);
      }
    };
    reader.readAsDataURL(file);
    event.target.value = '';
  };

  const updateTrigger = (index: number, field: 'label' | 'message', value: string) => {
    setDraft((current) => {
      const next = [...current.triggers];
      next[index] = { ...next[index], [field]: value };
      if (field === 'label') {
        next[index].id = toSlug(value || `trigger-${index + 1}`);
      }
      return { ...current, triggers: next };
    });
  };

  const addTrigger = () => {
    setDraft((current) => {
      const nextId = createTriggerId(current.triggers.length + 1, current.triggers);
      return {
        ...current,
        triggers: [
          ...current.triggers,
          {
            id: nextId,
            label: `Ask demo prompt ${current.triggers.length + 1}`,
            message: 'Can you walk me through this scenario?',
          },
        ],
      };
    });
  };

  const removeTrigger = (index: number) => {
    setDraft((current) => ({
      ...current,
      triggers: current.triggers.filter((_, idx) => idx !== index),
    }));
  };

  const ingestBrand = async () => {
    if (!draft.companyUrl.trim()) {
      showStatus('Enter a company URL before running brand auto-fill.', 'error');
      return;
    }

    setIngesting(true);
    try {
      const response = await fetch('/api/brand/extract', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ url: draft.companyUrl.trim() }),
      });

      if (!response.ok) {
        const data = (await response.json().catch(() => ({ error: 'Brand ingestion failed' }))) as {
          error?: string;
        };
        throw new Error(data.error || 'Brand ingestion failed');
      }

      const result = (await response.json()) as BrandExtractionResult;
      setExtractedBrand(result);

      setDraft((current) => ({
        ...current,
        companyName: current.companyName.trim() || result.companyName,
        overrides: {
          ...current.overrides,
          ...(result.tagline && !current.overrides.tagline ? { tagline: result.tagline } : {}),
          ...(result.logoUrl && !current.overrides.logoUrl ? { logoUrl: result.logoUrl } : {}),
          ...(result.colors.primary && !current.overrides.primaryColor
            ? { primaryColor: result.colors.primary }
            : {}),
          ...(result.colors.accent && !current.overrides.accentColor ? { accentColor: result.colors.accent } : {}),
        },
      }));

      lastIngestedUrlRef.current = draft.companyUrl.trim();
      showStatus('Brand details pulled successfully and merged into your draft.', 'success');
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : 'Failed to ingest brand details';
      showStatus(message, 'error');
    } finally {
      setIngesting(false);
    }
  };

  const resolveShareUrlOrError = () => {
    const activeOrigin = origin || window.location.origin;

    try {
      const parsed = parseLaunchpadInput({
        ...draft,
        overrides: normalizeOverrides(draft.overrides),
      });
      return buildShareUrl(parsed, activeOrigin, '/demo');
    } catch (error: unknown) {
      if (error instanceof ZodError) {
        const issue = error.issues[0];
        if (issue) {
          const path = issue.path.join('.') || 'form';
          showStatus(`Fix ${path}: ${issue.message}`, 'error');
          return '';
        }

        showStatus('Complete all required fields with valid values before launching.', 'error');
        return '';
      }

      showStatus(error instanceof Error ? error.message : 'Unable to build a share URL', 'error');
      return '';
    }
  };

  const launchDemo = () => {
    const url = resolveShareUrlOrError();
    if (!url) {
      return;
    }

    window.open(url, '_blank', 'noopener,noreferrer');
    showStatus('Demo launched in a new tab.', 'success');
  };

  const copyShareLink = async () => {
    const url = resolveShareUrlOrError();
    if (!url) {
      return;
    }

    const copyText = async (text: string) => {
      if (navigator.clipboard) {
        try {
          await navigator.clipboard.writeText(text);
          return true;
        } catch {
          // Continue to fallback copy path.
        }
      }

      const element = document.createElement('textarea');
      element.value = text;
      element.style.position = 'fixed';
      element.style.opacity = '0';
      document.body.appendChild(element);
      element.select();
      const ok = document.execCommand('copy');
      document.body.removeChild(element);
      return ok;
    };

    const copied = await copyText(url);
    if (!copied) {
      showStatus('Unable to copy automatically. Copy the share URL field manually.', 'error');
      return;
    }

    setCopySuccess(true);
    showStatus('Share link copied to clipboard.', 'success');
    setTimeout(() => setCopySuccess(false), 1800);
  };

  const primaryColorValue = resolveColorInput(
    draft.overrides.primaryColor,
    extractedBrand?.colors.primary,
    '#2563eb'
  );
  const accentColorValue = resolveColorInput(
    draft.overrides.accentColor,
    extractedBrand?.colors.accent,
    '#f97316'
  );

  return (
    <div className="min-h-screen bg-[radial-gradient(circle_at_8%_10%,rgba(56,189,248,0.25),transparent_35%),radial-gradient(circle_at_92%_0%,rgba(251,146,60,0.24),transparent_38%),linear-gradient(160deg,#f8fafc_0%,#f1f5f9_45%,#e2e8f0_100%)] text-slate-900">
      <main className="mx-auto max-w-[1450px] px-4 py-6 md:px-8 md:py-10">
        <motion.section
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.35 }}
          className="mb-6 rounded-3xl border border-white/70 bg-white/80 p-6 shadow-[0_20px_70px_rgba(15,23,42,0.14)] backdrop-blur-xl"
        >
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <p className="mb-2 inline-flex items-center gap-1.5 rounded-full border border-sky-200 bg-sky-50 px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.14em] text-sky-700">
                <Sparkles size={11} />
                Simple Chat Demo Launchpad v2
              </p>
              <h1 className="font-display text-3xl leading-tight text-slate-900 md:text-5xl">
                Build a live branded demo in two clicks.
              </h1>
              <p className="mt-3 max-w-2xl text-sm text-slate-600 md:text-base">
                Enter deployment details, add optional branding, then launch a full-screen demo page with a real
                CX Agent Studio <code className="rounded bg-slate-100 px-1.5 py-0.5 text-xs">chat-messenger</code>{' '}
                widget.
              </p>
              <p className="mt-4 text-[11px] font-medium uppercase tracking-[0.18em] text-slate-500">
                built by andrewhuot@
              </p>
            </div>

            <div className="rounded-2xl border border-slate-200 bg-white/90 px-4 py-3 shadow-sm">
              <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-slate-500">Required Fields</p>
              <div className="mt-2 flex items-center gap-2">
                <div className="flex gap-1.5">
                  {[0, 1, 2, 3].map((index) => (
                    <motion.span
                      key={index}
                      animate={{
                        backgroundColor: index < filledRequiredCount ? '#0ea5e9' : '#e2e8f0',
                        scale: index < filledRequiredCount ? 1 : 0.86,
                      }}
                      transition={{ duration: 0.22 }}
                      className="h-2.5 w-2.5 rounded-full"
                    />
                  ))}
                </div>
                <span className="text-xs font-semibold text-slate-600">{filledRequiredCount}/4 complete</span>
              </div>
            </div>
          </div>
        </motion.section>

        <div className="grid gap-6 xl:grid-cols-[440px_1fr]">
          <motion.section
            initial={{ opacity: 0, x: -16 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.4, delay: 0.03 }}
            className="space-y-4 rounded-3xl border border-white/70 bg-white/88 p-5 shadow-[0_24px_70px_rgba(15,23,42,0.13)] backdrop-blur-xl"
          >
            <h2 className="font-display text-xl text-slate-900">Demo Setup</h2>

            <Field label="CX Agent Studio Deployment ID" required>
              <input
                value={draft.deploymentId}
                onChange={(event) => updateField('deploymentId', event.target.value)}
                placeholder="projects/PROJECT/locations/REGION/apps/APP/deployments/DEPLOYMENT"
                className={inputClass}
                aria-label="CX Agent Studio Deployment ID"
              />
            </Field>

            <Field label="Company URL" required>
              <div className="flex gap-2">
                <input
                  value={draft.companyUrl}
                  onChange={(event) => updateField('companyUrl', event.target.value)}
                  onBlur={() => {
                    const trimmed = draft.companyUrl.trim();
                    if (!trimmed || ingesting || trimmed === lastIngestedUrlRef.current) {
                      return;
                    }
                    void ingestBrand();
                  }}
                  placeholder="https://company.com"
                  className={`${inputClass} flex-1`}
                  aria-label="Company URL"
                />
                <button
                  type="button"
                  onClick={() => void ingestBrand()}
                  disabled={ingesting || !draft.companyUrl.trim()}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-sky-600 px-3 py-2 text-xs font-semibold text-white transition hover:bg-sky-700 disabled:cursor-wait disabled:bg-sky-400"
                >
                  {ingesting ? (
                    <>
                      <Loader2 size={12} className="animate-spin" />
                      Pulling
                    </>
                  ) : (
                    <>
                      <Sparkles size={12} />
                      Auto-fill
                    </>
                  )}
                </button>
              </div>
            </Field>

            <Field label="Company Name" required>
              <input
                value={draft.companyName}
                onChange={(event) => updateField('companyName', event.target.value)}
                placeholder="Acme"
                className={inputClass}
                aria-label="Company Name"
              />
            </Field>

            <Field label="Agent Name" required>
              <input
                value={draft.agentName}
                onChange={(event) => updateField('agentName', event.target.value)}
                placeholder="Ava Concierge"
                className={inputClass}
                aria-label="Agent Name"
              />
            </Field>

            {/* Widget Mode */}
            <Field label="Widget Mode">
              <select
                value={draft.widgetMode}
                onChange={(e) => setDraft((c) => ({ ...c, widgetMode: e.target.value as 'chat-messenger' | 'df-messenger' }))}
                className={inputClass}
                aria-label="Widget mode"
              >
                <option value="chat-messenger">chat-messenger (default)</option>
                <option value="df-messenger">df-messenger (legacy)</option>
              </select>
            </Field>

            {/* Interactive Demo Triggers */}
            <div className="rounded-2xl border border-slate-200 bg-slate-50/80">
              <button
                type="button"
                onClick={() => setTriggersOpen((open) => !open)}
                className="flex w-full items-center justify-between px-4 py-3 text-sm font-semibold text-slate-700"
                aria-expanded={triggersOpen}
              >
                <span>Demo Triggers ({draft.triggers.length})</span>
                <motion.span animate={{ rotate: triggersOpen ? 180 : 0 }} transition={{ duration: 0.2 }}>
                  <ChevronDown size={16} className="text-slate-400" />
                </motion.span>
              </button>

              <AnimatePresence initial={false}>
                {triggersOpen && (
                  <motion.div
                    initial={{ height: 0, opacity: 0 }}
                    animate={{ height: 'auto', opacity: 1 }}
                    exit={{ height: 0, opacity: 0 }}
                    transition={{ duration: 0.22 }}
                    className="overflow-hidden"
                  >
                    <div className="space-y-2.5 px-4 pb-4 pt-1">
                      <AnimatePresence initial={false}>
                        {draft.triggers.map((trigger, index) => (
                          <motion.div
                            key={trigger.id}
                            initial={{ opacity: 0, y: -8 }}
                            animate={{ opacity: 1, y: 0 }}
                            exit={{ opacity: 0, height: 0 }}
                            transition={{ duration: 0.2 }}
                            className="rounded-xl border border-slate-200 bg-white p-3"
                          >
                            <div className="mb-2 flex items-center justify-between">
                              <span className="rounded-md bg-slate-200 px-2 py-0.5 text-[10px] font-bold uppercase tracking-[0.12em] text-slate-600">
                                Trigger {index + 1}
                              </span>
                              <button
                                type="button"
                                onClick={() => removeTrigger(index)}
                                className="rounded-md p-1 text-slate-400 transition hover:bg-rose-50 hover:text-rose-600"
                                aria-label={`Remove trigger ${index + 1}`}
                              >
                                <Trash2 size={14} />
                              </button>
                            </div>
                            <input
                              value={trigger.label}
                              onChange={(event) => updateTrigger(index, 'label', event.target.value)}
                              className={`${inputClass} mb-2`}
                              placeholder="Button label"
                              aria-label={`Trigger ${index + 1} button label`}
                            />
                            <textarea
                              value={trigger.message}
                              onChange={(event) => updateTrigger(index, 'message', event.target.value)}
                              className={`${inputClass} min-h-[60px] resize-y`}
                              placeholder="Message sent to widget"
                              aria-label={`Trigger ${index + 1} message`}
                            />
                          </motion.div>
                        ))}
                      </AnimatePresence>
                      <button
                        type="button"
                        onClick={addTrigger}
                        className="flex w-full items-center justify-center gap-1.5 rounded-xl border border-dashed border-slate-300 py-2 text-xs font-semibold text-slate-600 transition hover:border-sky-400 hover:text-sky-600"
                      >
                        <Plus size={12} />
                        Add trigger
                      </button>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            <div className="rounded-2xl border border-slate-200 bg-slate-50/80">
              <button
                type="button"
                onClick={() => setCustomizationOpen((open) => !open)}
                className="flex w-full items-center justify-between px-4 py-3 text-sm font-semibold text-slate-700"
                aria-expanded={customizationOpen}
              >
                <span>Brand Customization (Optional)</span>
                <motion.span animate={{ rotate: customizationOpen ? 180 : 0 }} transition={{ duration: 0.2 }}>
                  <ChevronDown size={16} className="text-slate-400" />
                </motion.span>
              </button>

              <AnimatePresence initial={false}>
                {customizationOpen && (
                  <motion.div
                    initial={{ height: 0, opacity: 0 }}
                    animate={{ height: 'auto', opacity: 1 }}
                    exit={{ height: 0, opacity: 0 }}
                    transition={{ duration: 0.22 }}
                    className="overflow-hidden"
                  >
                    <div className="space-y-3 px-4 pb-4 pt-1">
                      <Field label="Primary Color">
                        <div className="flex items-center gap-2">
                          <input
                            type="color"
                            value={primaryColorValue}
                            onChange={(event) => updateOverride('primaryColor', event.target.value)}
                            className="h-10 w-12 cursor-pointer rounded-lg border border-slate-200 bg-white p-1"
                            aria-label="Primary color picker"
                          />
                          <input
                            value={draft.overrides.primaryColor || ''}
                            onChange={(event) => updateOverride('primaryColor', event.target.value)}
                            placeholder="#2563eb"
                            className={`${inputClass} flex-1 font-mono text-sm`}
                            aria-label="Primary color"
                          />
                        </div>
                      </Field>

                      <Field label="Accent Color">
                        <div className="flex items-center gap-2">
                          <input
                            type="color"
                            value={accentColorValue}
                            onChange={(event) => updateOverride('accentColor', event.target.value)}
                            className="h-10 w-12 cursor-pointer rounded-lg border border-slate-200 bg-white p-1"
                            aria-label="Accent color picker"
                          />
                          <input
                            value={draft.overrides.accentColor || ''}
                            onChange={(event) => updateOverride('accentColor', event.target.value)}
                            placeholder="#f97316"
                            className={`${inputClass} flex-1 font-mono text-sm`}
                            aria-label="Accent color"
                          />
                        </div>
                      </Field>

                      <Field label="Logo URL">
                        <input
                          value={draft.overrides.logoUrl || ''}
                          onChange={(event) => updateOverride('logoUrl', event.target.value)}
                          placeholder="https://cdn.company.com/logo.svg"
                          className={inputClass}
                          aria-label="Logo URL"
                        />
                      </Field>

                      <Field label="Tagline">
                        <input
                          value={draft.overrides.tagline || ''}
                          onChange={(event) => updateOverride('tagline', event.target.value)}
                          placeholder="Support that scales with every conversation"
                          className={inputClass}
                          aria-label="Tagline"
                        />
                      </Field>

                      <Field label="Background Image">
                        <div className="flex gap-2">
                          <input
                            value={
                              draft.overrides.backgroundImage?.startsWith('data:image/')
                                ? ''
                                : draft.overrides.backgroundImage || ''
                            }
                            onChange={(event) => updateOverride('backgroundImage', event.target.value)}
                            placeholder="https://images.company.com/hero.jpg"
                            className={`${inputClass} flex-1`}
                            aria-label="Background image URL"
                          />
                          <input
                            ref={bgFileInputRef}
                            type="file"
                            accept="image/*"
                            className="hidden"
                            onChange={handleBackgroundUpload}
                            aria-label="Upload background image"
                          />
                          <button
                            type="button"
                            onClick={() => bgFileInputRef.current?.click()}
                            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-50"
                          >
                            <ImagePlus size={12} />
                            Upload
                          </button>
                          {draft.overrides.backgroundImage ? (
                            <button
                              type="button"
                              onClick={() => updateOverride('backgroundImage', '')}
                              className="inline-flex items-center rounded-xl border border-rose-200 bg-rose-50 px-2.5 text-rose-600 transition hover:bg-rose-100"
                              aria-label="Clear background image"
                            >
                              <X size={13} />
                            </button>
                          ) : null}
                        </div>
                        {draft.overrides.backgroundImage?.startsWith('data:image/') ? (
                          <p className="text-xs text-slate-500">Uploaded image embedded as data URL.</p>
                        ) : null}
                      </Field>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            {/* Widget Theme Settings */}
            <div className="rounded-2xl border border-slate-200 bg-slate-50/80">
              <button
                type="button"
                onClick={() => setThemeOpen((open) => !open)}
                className="flex w-full items-center justify-between px-4 py-3 text-sm font-semibold text-slate-700"
                aria-expanded={themeOpen}
              >
                <span>Widget Theme Settings</span>
                <motion.span animate={{ rotate: themeOpen ? 180 : 0 }} transition={{ duration: 0.2 }}>
                  <ChevronDown size={16} className="text-slate-400" />
                </motion.span>
              </button>

              <AnimatePresence initial={false}>
                {themeOpen && (
                  <motion.div
                    initial={{ height: 0, opacity: 0 }}
                    animate={{ height: 'auto', opacity: 1 }}
                    exit={{ height: 0, opacity: 0 }}
                    transition={{ duration: 0.22 }}
                    className="overflow-hidden"
                  >
                    <div className="space-y-3 px-4 pb-4 pt-1">
                      {/* Light / Dark Mode */}
                      <Field label="Color Mode">
                        <div className="flex gap-2">
                          {(['light', 'dark'] as const).map((mode) => (
                            <button
                              key={mode}
                              type="button"
                              onClick={() => updateThemeSetting('colorMode', mode)}
                              className={`flex-1 rounded-xl border px-3 py-2 text-xs font-semibold capitalize transition ${
                                (draft.themeSettings?.colorMode ?? 'light') === mode
                                  ? 'border-sky-400 bg-sky-50 text-sky-700'
                                  : 'border-slate-200 bg-white text-slate-600 hover:border-slate-300'
                              }`}
                              aria-label={`${mode} mode`}
                            >
                              {mode === 'light' ? '\u2600\uFE0F' : '\uD83C\uDF19'} {mode}
                            </button>
                          ))}
                        </div>
                      </Field>

                      {/* Typography */}
                      <Field label="Font Family">
                        <select
                          value={draft.themeSettings?.fontFamily || ''}
                          onChange={(e) =>
                            updateThemeSetting('fontFamily', e.target.value || undefined)
                          }
                          className={inputClass}
                          aria-label="Widget font family"
                        >
                          <option value="">Default (Google Sans)</option>
                          {ALL_FONT_OPTIONS.map((font) => (
                            <option key={font} value={font}>
                              {font}
                            </option>
                          ))}
                        </select>
                      </Field>

                      {/* Corner Radius */}
                      <Field label={`Corner Radius: ${((draft.themeSettings?.cornerRadiusScale ?? 1) * 100).toFixed(0)}%`}>
                        <input
                          type="range"
                          min="0"
                          max="2"
                          step="0.1"
                          value={draft.themeSettings?.cornerRadiusScale ?? 1}
                          onChange={(e) => updateThemeSetting('cornerRadiusScale', Number(e.target.value))}
                          className="w-full accent-sky-600"
                          aria-label="Corner radius scale"
                        />
                      </Field>

                      {/* Elevation */}
                      <Field label={`Shadow Intensity: ${((draft.themeSettings?.elevationIntensity ?? 1) * 100).toFixed(0)}%`}>
                        <input
                          type="range"
                          min="0"
                          max="2"
                          step="0.1"
                          value={draft.themeSettings?.elevationIntensity ?? 1}
                          onChange={(e) => updateThemeSetting('elevationIntensity', Number(e.target.value))}
                          className="w-full accent-sky-600"
                          aria-label="Shadow intensity"
                        />
                      </Field>

                      {/* Live Widget Theme Preview */}
                      <div className="pt-2">
                        <p className="mb-2 text-[11px] font-semibold uppercase tracking-[0.12em] text-slate-500">
                          Widget Theme Preview
                        </p>
                        <WidgetThemePreview
                          tokens={previewWidgetTokens}
                          agentName={draft.agentName || 'AI Assistant'}
                        />
                      </div>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            <div className="grid gap-2 md:grid-cols-2">
              <button
                type="button"
                onClick={launchDemo}
                className="group inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-br from-sky-600 to-cyan-600 px-4 py-3 text-sm font-semibold text-white shadow-[0_10px_26px_rgba(14,165,233,0.35)] transition hover:from-sky-500 hover:to-cyan-500"
              >
                <ExternalLink size={15} className="transition group-hover:-translate-y-0.5" />
                Launch Demo
              </button>

              <button
                type="button"
                onClick={() => void copyShareLink()}
                className={`inline-flex items-center justify-center gap-2 rounded-xl border px-4 py-3 text-sm font-semibold transition ${
                  copySuccess
                    ? 'border-emerald-300 bg-emerald-50 text-emerald-700'
                    : 'border-slate-300 bg-white text-slate-700 hover:bg-slate-100'
                }`}
              >
                {copySuccess ? <Check size={15} /> : <Copy size={15} />}
                {copySuccess ? 'Copied' : 'Copy Share Link'}
              </button>
            </div>

            <div className="rounded-2xl border border-slate-200 bg-slate-50 p-3">
              <p className="mb-2 text-[11px] font-semibold uppercase tracking-[0.12em] text-slate-500">Share URL</p>
              <input
                readOnly
                value={shareUrl}
                placeholder="Complete required fields to generate a share link"
                className={`${inputClass} bg-white font-mono text-xs`}
                aria-label="Generated share URL"
              />
              {shareUrl.length > 4000 ? (
                <p className="mt-1.5 flex items-center gap-1.5 text-xs font-medium text-amber-700">
                  <AlertCircle size={12} />
                  URL is {shareUrl.length} chars — too long for some browsers. Reduce triggers or use a hosted image URL.
                </p>
              ) : shareUrl.length > 1900 ? (
                <p className="mt-1.5 text-xs text-amber-700">
                  This link is getting long. Prefer a hosted background image URL over large uploads.
                </p>
              ) : null}
            </div>

            <AnimatePresence>
              {extractedBrand ? (
                <motion.div
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -6 }}
                  className="rounded-2xl border border-emerald-200 bg-emerald-50/75 p-3"
                >
                  <p className="mb-1 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-[0.12em] text-emerald-700">
                    <CheckCircle size={12} />
                    Brand Signals Applied
                  </p>
                  <p className="text-xs text-emerald-700">
                    {extractedBrand.companyName || 'Company'} · {extractedBrand.colors.primary} · {extractedBrand.fontFamily}
                    {extractedBrand.industry ? ` · ${extractedBrand.industry}` : ''}
                  </p>
                </motion.div>
              ) : null}
            </AnimatePresence>

            <div role="status" aria-live="polite" aria-atomic="true">
              <AnimatePresence>
                {statusMessage ? (
                  <motion.div
                    initial={{ opacity: 0, y: 4, scale: 0.98 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: -4, scale: 0.98 }}
                    transition={{ duration: 0.18 }}
                    className={`flex items-start gap-2 rounded-xl border px-3 py-2 text-xs font-medium ${
                      statusKind === 'error'
                        ? 'border-rose-200 bg-rose-50 text-rose-700'
                        : 'border-emerald-200 bg-emerald-50 text-emerald-700'
                    }`}
                  >
                    {statusKind === 'error' ? <AlertCircle size={13} /> : <CheckCircle size={13} />}
                    <span>{statusMessage}</span>
                  </motion.div>
                ) : null}
              </AnimatePresence>
            </div>
          </motion.section>

          <motion.section
            initial={{ opacity: 0, x: 16 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.4, delay: 0.06 }}
            className="rounded-3xl border border-white/70 bg-white/85 p-4 shadow-[0_24px_70px_rgba(15,23,42,0.12)] backdrop-blur-xl"
          >
            <div className="mb-3 flex items-center justify-between gap-2">
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-slate-500">Live Preview</p>
                <h2 className="font-display text-xl text-slate-900">Demo page rendering</h2>
              </div>
              {validationResult.success ? (
                <span className="rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-700">
                  Ready to launch
                </span>
              ) : (
                <span className="rounded-full border border-amber-200 bg-amber-50 px-3 py-1 text-xs font-semibold text-amber-700">
                  Waiting for valid setup
                </span>
              )}
            </div>

            <div className="h-[780px] overflow-hidden rounded-3xl border border-slate-200">
              <BrandedDemoPage
                config={previewConfig}
                brand={previewBrand}
                mode="preview"
                showSetupHint
              />
            </div>
          </motion.section>
        </div>
      </main>
    </div>
  );
}

function normalizeOverrides(overrides: LaunchpadConfig['overrides']): LaunchpadConfig['overrides'] {
  const normalized: LaunchpadConfig['overrides'] = {};

  const apply = (key: keyof LaunchpadConfig['overrides']) => {
    const raw = overrides[key];
    if (!raw) {
      return;
    }

    const trimmed = raw.trim();
    if (trimmed) {
      normalized[key] = trimmed;
    }
  };

  apply('primaryColor');
  apply('accentColor');
  apply('logoUrl');
  apply('tagline');
  apply('backgroundImage');

  return normalized;
}

function resolveColorInput(override: string | undefined, extracted: string | undefined, fallback: string) {
  if (override && /^#[0-9a-fA-F]{6}$/.test(override.trim())) {
    return override.trim();
  }

  if (extracted && /^#[0-9a-fA-F]{6}$/.test(extracted.trim())) {
    return extracted.trim();
  }

  return fallback;
}

function toSlug(value: string): string {
  return (
    value
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/(^-|-$)/g, '')
      .slice(0, 64) || 'trigger'
  );
}

function createTriggerId(index: number, existing: LaunchpadConfig['triggers']): string {
  const base = `trigger-${index}`;
  if (!existing.some((item) => item.id === base)) return base;

  let candidate = `${base}-2`;
  let iteration = 2;
  while (existing.some((item) => item.id === candidate)) {
    iteration += 1;
    candidate = `${base}-${iteration}`;
  }
  return candidate;
}

function Field({
  children,
  label,
  required,
}: {
  children: React.ReactNode;
  label: string;
  required?: boolean;
}) {
  return (
    <label className="block space-y-1.5">
      <span className="text-sm font-semibold text-slate-700">
        {label}
        {required ? <span className="ml-1 text-rose-500" aria-label="required">*</span> : null}
      </span>
      {children}
    </label>
  );
}

const inputClass =
  'w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-sky-400 focus:ring-3 focus:ring-sky-100 hover:border-slate-300';
