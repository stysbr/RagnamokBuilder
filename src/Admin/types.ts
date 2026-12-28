export type AdminScreen = 'dashboard' | 'submissions' | 'settings' | 'tools';

export interface RagnamoxSettings {
  post_types: string[];
  css_output_mode: 'external' | 'inline';
  enable_cascade_layers: boolean;
  disable_emojis: boolean;
  disable_wp_embed: boolean;
  disable_jquery_migrate: boolean;
  disable_google_fonts: boolean;
  preload_custom_fonts: boolean;
  disable_lazy_load: boolean;
  enable_seo_meta: boolean;
  enable_open_graph: boolean;
  enable_skip_links: boolean;
  enable_dynamic_php: boolean;
  enable_mcp_server: boolean;
  mcp_token_configured: boolean;
  ai_provider: 'ragnamox_gateway' | 'openai' | 'openrouter' | 'custom';
  ai_base_url: string;
  ai_model: string;
  ai_api_key_configured: boolean;
  ai_api_key_hint: string;
  ai_auto_execute: boolean;
  maintenance_mode: boolean;
  client_mode_enabled: boolean;
  custom_head_code: string;
  custom_footer_code: string;
}

export interface SystemInfo {
  theme_name: string;
  theme_version: string;
  php_version: string;
  wordpress_version: string;
  woocommerce_active: boolean;
  memory_limit: string;
  debug_mode: boolean;
  external_license_calls: boolean;
}

export interface AdminStats {
  pages_built: number;
  templates_count: number;
  components_count: number;
  submissions_count: number;
  css_cache_files: number;
  css_cache_bytes: number;
  seo_plugin_active: string;
  uploads_writable: boolean;
  mcp_tools_count: number;
}

export interface AdminUrls {
  dashboard: string;
  templates: string;
  globalStyles: string;
  submissions: string;
  settings: string;
  tools: string;
  openBuilder: string;
  newPage: string;
  newTemplate: string;
}

export interface SelectablePostType {
  slug: string;
  label: string;
}

export interface SubmissionItem {
  id: number;
  form_id: string;
  post_id: number;
  payload: Record<string, unknown>;
  created_at: string;
}

export interface AdminBootData {
  screen?: AdminScreen;
  restUrl: string;
  nonce: string;
  settings: RagnamoxSettings;
  systemInfo: SystemInfo;
  availablePostTypes: SelectablePostType[];
  stats?: AdminStats;
  seoPlugin?: string;
  brandMarkUrl?: string;
  clientModeEnabled?: boolean;
  joke?: string;
  jokesNeedsRefresh?: boolean;
  adminUrls?: AdminUrls;
}

export type SettingsUpdatePayload = Partial<
  Omit<RagnamoxSettings, 'mcp_token_configured' | 'ai_api_key_configured' | 'ai_api_key_hint'>
> & {
  mcp_token?: string;
  mcp_token_revoke?: boolean;
  ai_api_key?: string;
  ai_api_key_revoke?: boolean;
};
