import type { ElementNode } from './element';

const uid = () => `rgmx_${Math.random().toString(16).slice(2, 8)}`;

/**
 * Build a Bricks-style ready-to-edit element tree (parent-first order).
 * Interactive/nested widgets never land as confusing empty boxes.
 */
export function buildDefaultElementTree(name: string, label: string, parentId = '0'): ElementNode[] {
  const rootId = uid();

  const make = (
    elName: string,
    elLabel: string,
    parent: string,
    settings: Record<string, unknown> = {},
    id = uid(),
  ): ElementNode => ({
    id,
    name: elName,
    parent,
    children: [],
    label: elLabel,
    settings,
  });

  if (name === 'offcanvas') {
    const contentId = uid();
    const closeId = uid();
    return [
      make('offcanvas', label || 'Offcanvas', parentId, { direction: 'right' }, rootId),
      make('block', 'Content', rootId, {
        _display: 'flex',
        _direction: 'column',
        _gap: '16px',
        _padding: { top: '24px', right: '24px', bottom: '24px', left: '24px' },
      }, contentId),
      make('heading', 'Drawer Title', contentId, { tag: 'h3', text: 'Menu' }),
      make('text', 'Description', contentId, { text: 'Add your offcanvas links or content here.' }),
      make('nav-menu', 'Nav Menu', contentId, { direction: 'column' }),
      make('toggle', 'Toggle (Close)', contentId, {
        text: 'Close Menu',
        _interactions: [{ id: uid(), trigger: 'click', action: 'toggle_class', target: `#${rootId}`, value: 'is-open' }],
      }, closeId),
    ];
  }

  if (name === 'dropdown') {
    const menuId = uid();
    return [
      make('dropdown', label || 'Dropdown', parentId, { label: 'Dropdown Menu' }, rootId),
      make('block', 'Dropdown Content', rootId, {
        _display: 'flex',
        _direction: 'column',
        _gap: '8px',
        _padding: { top: '12px', right: '14px', bottom: '12px', left: '14px' },
      }, menuId),
      make('text-link', 'Link 1', menuId, { text: 'Overview', href: '#' }),
      make('text-link', 'Link 2', menuId, { text: 'Features', href: '#' }),
      make('text-link', 'Link 3', menuId, { text: 'Pricing', href: '#' }),
    ];
  }

  if (name === 'accordion-nested') {
    const item1 = uid();
    const item2 = uid();
    return [
      make('accordion-nested', label || 'Accordion', parentId, {}, rootId),
      make('block', 'Accordion Item 1', rootId, {
        _display: 'flex',
        _direction: 'column',
        _gap: '6px',
        _padding: { top: '14px', right: '16px', bottom: '14px', left: '16px' },
      }, item1),
      make('heading', 'Title 1', item1, { tag: 'h4', text: 'Accordion Item 1' }),
      make('text', 'Body 1', item1, { text: 'Click to expand and edit this answer.' }),
      make('block', 'Accordion Item 2', rootId, {
        _display: 'flex',
        _direction: 'column',
        _gap: '6px',
        _padding: { top: '14px', right: '16px', bottom: '14px', left: '16px' },
      }, item2),
      make('heading', 'Title 2', item2, { tag: 'h4', text: 'Accordion Item 2' }),
      make('text', 'Body 2', item2, { text: 'Add any elements inside each accordion item.' }),
    ];
  }

  if (name === 'tabs-nested') {
    const menuId = uid();
    const contentId = uid();
    const pane1 = uid();
    const pane2 = uid();
    return [
      make('tabs-nested', label || 'Tabs', parentId, {}, rootId),
      make('block', 'Tab Menu', rootId, { _display: 'flex', _direction: 'row', _gap: '8px' }, menuId),
      make('button', 'Tab 1', menuId, { text: 'Tab 1', href: '#' }),
      make('button', 'Tab 2', menuId, { text: 'Tab 2', href: '#' }),
      make('block', 'Tab Content', rootId, { _display: 'flex', _direction: 'column', _gap: '12px' }, contentId),
      make('block', 'Pane 1', contentId, { _padding: { top: '12px', right: '0px', bottom: '12px', left: '0px' } }, pane1),
      make('text', 'Pane 1 Text', pane1, { text: 'Content for Tab 1.' }),
      make('block', 'Pane 2', contentId, { _padding: { top: '12px', right: '0px', bottom: '12px', left: '0px' } }, pane2),
      make('text', 'Pane 2 Text', pane2, { text: 'Content for Tab 2.' }),
    ];
  }

  if (name === 'nav-nested') {
    return [
      make('nav-nested', label || 'Nav (Nested)', parentId, { _display: 'flex', _direction: 'row', _gap: '18px' }, rootId),
      make('text-link', 'Home', rootId, { text: 'Home', href: '#' }),
      make('text-link', 'About', rootId, { text: 'About', href: '#' }),
      make('text-link', 'Services', rootId, { text: 'Services', href: '#' }),
      make('text-link', 'Contact', rootId, { text: 'Contact', href: '#' }),
    ];
  }

  if (name === 'section') {
    const containerId = uid();
    return [
      make('section', label || 'Section', parentId, { _padding: { top: '64px', right: '20px', bottom: '64px', left: '20px' } }, rootId),
      make('container', 'Container', rootId, { _display: 'flex', _direction: 'column', _gap: '16px' }, containerId),
    ];
  }

  if (name === 'form') {
    const rowId = uid();
    return [
      make('form', label || 'Form', parentId, { save_db: true, success_message: 'Thanks! Your message has been sent.' }, rootId),
      make('form-field-group', 'Name & Email Row', rootId, {}, rowId),
      make('form-input', 'Name', rowId, { field_name: 'name', label: 'Full Name', placeholder: 'Your name', input_type: 'text', required: true }),
      make('form-input', 'Email', rowId, { field_name: 'email', label: 'Email', placeholder: 'you@example.com', input_type: 'email', required: true }),
      make('form-textarea', 'Message', rootId, { field_name: 'message', label: 'Message', placeholder: 'How can we help?', rows: 4, required: true }),
      make('form-submit', 'Submit Button', rootId, { text: 'Send Message' }),
    ];
  }

  const defaultSettings: Record<string, Record<string, unknown>> = {
    heading: { tag: 'h2', text: 'Your Heading Here' },
    text: { text: 'Write your paragraph text here. Double-click to edit inline.' },
    button: { text: 'Click Here', href: '#' },
    'text-link': { text: 'Learn more →', href: '#' },
    toggle: { text: 'Toggle Menu' },
    'icon-box': { icon: '★', title: 'Feature Title', text: 'Short description for this feature.' },
    list: { items: 'First item\nSecond item\nThird item', list_type: 'ul' },
  };

  return [make(name, label || name, parentId, defaultSettings[name] ?? {}, rootId)];
}

/**
 * Insert a complete default element tree using the store's addElement action.
 * Returns the root node ID so callers can move/select it cleanly.
 */
export function insertDefaultElementTree(
  name: string,
  label: string,
  parentId: string,
  addElement: (element: ElementNode, parentId?: string) => void,
): string {
  const nodes = buildDefaultElementTree(name, label, parentId);
  for (const node of nodes) {
    addElement(node, node.parent);
  }
  return nodes[0]!.id;
}
