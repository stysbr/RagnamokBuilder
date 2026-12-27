export interface PageSeoSettings {
  document_title: string;
  meta_description: string;
  meta_keywords: string;
  canonical_url: string;
  meta_robots: string[];
  og_title: string;
  og_description: string;
  og_image: string;
  schema_json_ld: string;
  page_head_code: string;
  body_classes: string;
  disable_lazy_load: boolean;
}

export const EMPTY_PAGE_SETTINGS: PageSeoSettings = {
  document_title: '',
  meta_description: '',
  meta_keywords: '',
  canonical_url: '',
  meta_robots: [],
  og_title: '',
  og_description: '',
  og_image: '',
  schema_json_ld: '',
  page_head_code: '',
  body_classes: '',
  disable_lazy_load: false,
};

export function normalizePageSettings(raw?: Partial<PageSeoSettings> | null): PageSeoSettings {
  if (!raw || typeof raw !== 'object') return { ...EMPTY_PAGE_SETTINGS };
  return {
    document_title: typeof raw.document_title === 'string' ? raw.document_title : '',
    meta_description: typeof raw.meta_description === 'string' ? raw.meta_description : '',
    meta_keywords: typeof raw.meta_keywords === 'string' ? raw.meta_keywords : '',
    canonical_url: typeof raw.canonical_url === 'string' ? raw.canonical_url : '',
    meta_robots: Array.isArray(raw.meta_robots) ? raw.meta_robots.filter((r): r is string => typeof r === 'string') : [],
    og_title: typeof raw.og_title === 'string' ? raw.og_title : '',
    og_description: typeof raw.og_description === 'string' ? raw.og_description : '',
    og_image: typeof raw.og_image === 'string' ? raw.og_image : '',
    schema_json_ld: typeof raw.schema_json_ld === 'string' ? raw.schema_json_ld : '',
    page_head_code: typeof raw.page_head_code === 'string' ? raw.page_head_code : '',
    body_classes: typeof raw.body_classes === 'string' ? raw.body_classes : '',
    disable_lazy_load: Boolean(raw.disable_lazy_load),
  };
}
