export interface CptTaxonomyInfo {
  name: string;
  label: string;
}

export interface CptInfo {
  name: string;
  label: string;
  hasArchive: boolean;
  taxonomies: CptTaxonomyInfo[];
}

export interface CustomFieldInfo {
  key: string;
  label: string;
  source: 'acf' | 'meta';
}

export interface CptSchemaState {
  postTypes: CptInfo[];
  customFields: CustomFieldInfo[];
}

export const EMPTY_CPT_SCHEMA: CptSchemaState = {
  postTypes: [],
  customFields: [],
};
