export interface BreakpointConfig {
  key: string;
  label: string;
  width: number;
  isBase: boolean;
  icon: string;
}

export interface CssVariableItem {
  id: string;
  name: string;
  value: string;
  category: string;
}

export interface ColorSwatch {
  id: string;
  name: string;
  raw: string;
}

export interface ColorPalette {
  id: string;
  name: string;
  colors: ColorSwatch[];
}

export interface GlobalClassItem {
  id: string;
  name: string;
  category: string;
  locked: boolean;
  settings: Record<string, unknown>;
}

export interface CustomFontItem {
  id: string;
  family: string;
  weight: string;
  style: string;
  src: string;
  format: string;
  source?: 'google' | 'local';
  weights?: string[];
}

export interface GlobalStylesState {
  breakpoints: BreakpointConfig[];
  variables: CssVariableItem[];
  palettes: ColorPalette[];
  globalClasses: GlobalClassItem[];
  themeStyles: Record<string, Record<string, unknown>>;
  fonts: CustomFontItem[];
}
