import { useEditorStore } from '../store/useEditorStore';

export const CSS_VARS_DATALIST_ID = 'rgmx-css-vars-list';

export function CssVarDatalist() {
  const variables = useEditorStore((s) => s.globalStyles.variables);
  return (
    <datalist id={CSS_VARS_DATALIST_ID}>
      {variables.map((v) => (
        <option key={v.name} value={`var(${v.name})`}>{v.value}</option>
      ))}
    </datalist>
  );
}
