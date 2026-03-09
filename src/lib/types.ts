export type WidgetMode = 'chat-messenger' | 'df-messenger';

export type DemoTrigger = {
  id: string;
  label: string;
  message: string;
};

export type ColorMode = 'light' | 'dark';

export type WidgetThemeSettings = {
  colorMode: ColorMode;
  fontFamily?: string;
  cornerRadiusScale?: number; // 0..2 multiplier (1 = default)
  elevationIntensity?: number; // 0..2 multiplier (1 = default)
};

export type LaunchpadOverrides = {
  primaryColor?: string;
  accentColor?: string;
  logoUrl?: string;
  tagline?: string;
  backgroundImage?: string;
};

export type LaunchpadConfig = {
  deploymentId: string;
  companyUrl: string;
  companyName: string;
  agentName: string;
  widgetMode: WidgetMode;
  overrides: LaunchpadOverrides;
  triggers: DemoTrigger[];
  backgroundImageUrl?: string;
  themeSettings?: WidgetThemeSettings;
};

export type BrandExtractionResult = {
  companyName: string;
  logoUrl: string;
  faviconUrl: string;
  colors: {
    primary: string;
    secondary: string;
    accent: string;
  };
  fontFamily: string;
  tagline?: string;
  industry?: string;
  confidence: Record<string, number>;
};

export type BrandProfile = {
  companyName: string;
  logoUrl: string;
  primaryColor: string;
  accentColor: string;
  fontFamily: string;
  tagline?: string;
  backgroundImage?: string;
};
