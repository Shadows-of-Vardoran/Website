// Manifest types for the Codex. The schema lives in the plan, section 4.3.
// The manifest file is static/content/codex/collections.json.

export type CollectionLayout = 'grid' | 'picker' | 'tabs';

export interface CodexEntry {
  slug: string;
  name: string;
  order: number;
  tagline?: string;
  colorKey?: string;
  icon?: string;
  blurb?: string;
  category?: 'magical' | 'profession';
  aliases?: string[];
  related?: string[];
  featured?: boolean;
  wide?: boolean;
  // Reserved for phase 4. Omit in phases 1 to 3.
  knowledge?: 'common' | 'researchable' | 'discovered';
}

export interface CodexCollection {
  id: string;
  name: string;
  icon?: string;
  colorKey?: string;
  description?: string;
  // Defaults to 'grid' when omitted.
  layout?: CollectionLayout;
  entries: CodexEntry[];
}

export interface CodexManifest {
  statusNote?: string;
  collections: CodexCollection[];
}
