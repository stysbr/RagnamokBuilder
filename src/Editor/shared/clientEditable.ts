import type { ElementNode } from '@shared/element';
import type { ReusableComponent } from '@shared/component';

export const CLIENT_INLINE_TEXT_TYPES = new Set(['heading', 'text']);

export const CLIENT_EDITABLE_TYPES = new Set([
  'heading',
  'text',
  'button',
  'text-link',
  'rich-text',
  'image',
  'site-logo',
  'image-gallery',
  'video',
  'icon-box',
  'list',
  'component',
]);

export function hasEditableBgImage(node: ElementNode): boolean {
  return (
    (node.name === 'section' || node.name === 'container' || node.name === 'div') &&
    typeof node.settings._backgroundImage === 'string' &&
    node.settings._backgroundImage.trim() !== ''
  );
}

export function isClientEditable(node: ElementNode, components: ReusableComponent[] = []): boolean {
  if (node.settings._clientLocked || node.settings._hidden) {
    return false;
  }
  if (node.name === 'component') {
    const cid = typeof node.settings.component_id === 'string'
      ? node.settings.component_id
      : typeof node.settings.componentId === 'string'
        ? node.settings.componentId
        : '';
    const master = components.find((c) => c.id === cid);
    return Boolean(master && Array.isArray(master.properties) && master.properties.length > 0);
  }
  if (CLIENT_EDITABLE_TYPES.has(node.name)) {
    return true;
  }
  return hasEditableBgImage(node);
}

export function getClientEditHint(node: ElementNode): string {
  switch (node.name) {
    case 'heading':
    case 'text':
      return 'Click to edit text';
    case 'button':
    case 'text-link':
      return 'Click to edit label & link';
    case 'rich-text':
      return 'Click to edit content';
    case 'image':
    case 'site-logo':
      return 'Click to change image';
    case 'image-gallery':
      return 'Click to edit gallery';
    case 'video':
      return 'Click to change video';
    case 'icon-box':
      return 'Click to edit box';
    case 'list':
      return 'Click to edit list';
    case 'component':
      return 'Click to edit card content';
    default:
      return hasEditableBgImage(node) ? 'Click to change background image' : '';
  }
}

export function getClientFriendlyType(node: ElementNode): string {
  switch (node.name) {
    case 'heading': return 'Heading';
    case 'text': return 'Text';
    case 'button': return 'Button';
    case 'text-link': return 'Link';
    case 'rich-text': return 'Rich Text';
    case 'image': return 'Image';
    case 'site-logo': return 'Logo';
    case 'image-gallery': return 'Gallery';
    case 'video': return 'Video';
    case 'icon-box': return 'Icon Box';
    case 'list': return 'List';
    case 'component': return 'Component';
    default: return hasEditableBgImage(node) ? 'Background' : node.name;
  }
}

export function getClientContentPreview(node: ElementNode): string {
  if (node.name === 'image' || node.name === 'site-logo') {
    const alt = typeof node.settings.alt === 'string' ? node.settings.alt.trim() : '';
    const src = typeof node.settings.src === 'string' ? node.settings.src.trim() : '';
    return alt || (src ? src.split('/').pop() ?? src : 'No image set');
  }
  if (node.name === 'icon-box') {
    return typeof node.settings.title === 'string' && node.settings.title.trim()
      ? node.settings.title.trim()
      : 'Icon Box';
  }
  if (node.name === 'rich-text') {
    const raw = typeof node.settings.content === 'string' ? node.settings.content : '';
    return raw.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 64) || 'Rich text block';
  }
  if (node.name === 'list') {
    const first = (typeof node.settings.items === 'string' ? node.settings.items : '').split(/\r?\n/)[0]?.trim();
    return first || 'List items';
  }
  if (node.name === 'image-gallery') {
    const count = (typeof node.settings.images === 'string' ? node.settings.images : '')
      .split(/\r?\n/)
      .filter((l) => l.trim() !== '').length;
    return `${count} image(s)`;
  }
  if (node.name === 'video') {
    const src = typeof node.settings.src === 'string' ? node.settings.src.trim() : '';
    return src ? src.split('/').pop() ?? src : 'No video set';
  }
  if (hasEditableBgImage(node)) {
    const bg = String(node.settings._backgroundImage ?? '');
    return bg.split('/').pop() || 'Background image';
  }
  const text = typeof node.settings.text === 'string' ? node.settings.text.trim() : '';
  return text.slice(0, 64) || (node.label || node.name);
}

export function openWpMediaPicker(
  onSelect: (selected: { url: string; alt?: string }) => void,
  title = 'Select Media',
): boolean {
  const mediaFactory = window.wp?.media;
  if (!mediaFactory) return false;
  const frame = mediaFactory({ title, button: { text: 'Use Media' }, multiple: false });
  frame.on('select', () => {
    const first = frame.state().get('selection').first();
    const selected = first ? first.toJSON() : null;
    if (selected?.url) {
      onSelect({ url: selected.url, alt: selected.alt });
    }
  });
  frame.open();
  return true;
}
