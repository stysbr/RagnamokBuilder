import { useEditorStore } from '../store/useEditorStore';
import { AccordionGroup } from './AccordionGroup';

interface FormQuickFieldsProps {
  formId: string;
}

const uid = () => `rgmx_${Math.random().toString(16).slice(2, 8)}`;

export function FormQuickFields({ formId }: FormQuickFieldsProps) {
  const addElement = useEditorStore((s) => s.addElement);

  const insert = (name: string, label: string, settings: Record<string, unknown> = {}) => {
    addElement({ id: uid(), name, parent: formId, children: [], label, settings }, formId);
  };

  const insertContactPreset = () => {
    const rowId = uid();
    addElement({ id: rowId, name: 'form-field-group', parent: formId, children: [], label: 'Name & Email Row', settings: {} }, formId);
    addElement({
      id: uid(),
      name: 'form-input',
      parent: rowId,
      children: [],
      label: 'Full Name',
      settings: { label: 'Full Name', field_name: 'name', input_type: 'text', placeholder: 'John Doe', required: true },
    }, rowId);
    addElement({
      id: uid(),
      name: 'form-input',
      parent: rowId,
      children: [],
      label: 'Email',
      settings: { label: 'Email Address', field_name: 'email', input_type: 'email', placeholder: 'john@example.com', required: true },
    }, rowId);
    addElement({
      id: uid(),
      name: 'form-textarea',
      parent: formId,
      children: [],
      label: 'Message',
      settings: { label: 'Message', field_name: 'message', placeholder: 'How can we help?', rows: 4, required: true },
    }, formId);
    addElement({
      id: uid(),
      name: 'form-submit',
      parent: formId,
      children: [],
      label: 'Submit Button',
      settings: { text: 'Send Message', loading_text: 'Sending...' },
    }, formId);
  };

  return (
    <AccordionGroup title="Atomic Form Fields" defaultOpen hasActive={false} scope="id">
      <button type="button" className="rgmx-ed-btn rgmx-ed-btn--primary" onClick={insertContactPreset} style={{ width: '100%' }}>
        + Insert Contact Form Preset
      </button>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', gap: 5 }}>
        <button type="button" className="rgmx-ed-btn" onClick={() => insert('form-input', 'Input Field', { label: 'Text Field', field_name: 'field', input_type: 'text', placeholder: 'Enter text...' })}>+ Input</button>
        <button type="button" className="rgmx-ed-btn" onClick={() => insert('form-input', 'Email Field', { label: 'Email', field_name: 'email', input_type: 'email', placeholder: 'you@company.com', required: true })}>+ Email</button>
        <button type="button" className="rgmx-ed-btn" onClick={() => insert('form-textarea', 'Textarea', { label: 'Message', field_name: 'message', placeholder: 'Write message...', rows: 4 })}>+ Textarea</button>
        <button type="button" className="rgmx-ed-btn" onClick={() => insert('form-select', 'Select', { label: 'Topic', field_name: 'topic', placeholder: 'Choose...', options: 'general|General\nsales|Sales\nsupport|Support' })}>+ Select</button>
        <button type="button" className="rgmx-ed-btn" onClick={() => insert('form-checkbox', 'Checkbox', { label: 'I agree to the terms', field_name: 'agree', required: true })}>+ Checkbox</button>
        <button type="button" className="rgmx-ed-btn" onClick={() => insert('form-radio', 'Radio Group', { label: 'Option', field_name: 'choice', options: 'a|Option A\nb|Option B' })}>+ Radio</button>
        <button type="button" className="rgmx-ed-btn" onClick={() => insert('form-field-group', 'Field Row', {})}>+ Row Group</button>
        <button type="button" className="rgmx-ed-btn" onClick={() => insert('form-submit', 'Submit Button', { text: 'Submit', loading_text: 'Sending...' })}>+ Submit</button>
      </div>
    </AccordionGroup>
  );
}
