export interface CustomAttributeItem {
  name: string;
  value: string;
}

export interface ElementSettings {
  tag?: string;
  text?: string;
  src?: string;
  alt?: string;
  href?: string;
  target?: '' | '_blank';
  loading?: 'lazy' | 'eager';
  html?: string;
  css?: string;
  js?: string;
  _cssId?: string;
  _cssClasses?: string;
  _cssGlobalClasses?: string[];
  _attributes?: CustomAttributeItem[];
  _hidden?: boolean;
  _locked?: boolean;
  [key: string]: unknown;
}

export interface ElementNode {
  id: string;
  name: string;
  parent: string;
  children: string[];
  label: string;
  settings: ElementSettings;
}

export interface ElementControlSchema {
  type: string;
  default?: unknown;
  options?: string[];
  language?: string;
}

export interface ElementSchema {
  name: string;
  label: string;
  category: string;
  nestable: boolean;
  controls: Record<string, ElementControlSchema>;
}

export function buildAiElementContext(pageId: number, node: ElementNode): string {
  const fromArray = Array.isArray(node.settings._cssGlobalClasses) ? node.settings._cssGlobalClasses : [];
  const fromString = typeof node.settings._cssClasses === 'string'
    ? node.settings._cssClasses.split(/\s+/).filter(Boolean)
    : [];
  const classes = Array.from(new Set([...fromArray, ...fromString]));
  return [
    `page_id: ${pageId}`,
    `element_id: ${node.id}`,
    `element_type: ${node.name}`,
    `parent_id: ${node.parent}`,
    ...(node.label ? [`label: ${node.label}`] : []),
    ...(classes.length > 0 ? [`global_classes: ${classes.join(', ')}`] : []),
  ].join('\n');
}
