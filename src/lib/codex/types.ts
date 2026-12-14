// Manifest types for the Codex. The schema lives in the plan, section 4.3.
// The manifest file is static/content/codex/collections.json.

export type CollectionLayout = 'grid' | 'picker' | 'tabs' | 'catalog';

// A top level sidebar section, for example The World. Collections point to
// their group through CodexCollection.group.
export interface CodexGroup {
  id: string;
  name: string;
}

// A subgroup of entries inside one collection, for example the Frameworks
// in Schools of Magic. Entries point to their subgroup through CodexEntry.group.
export interface CodexEntryGroup {
  id: string;
  name: string;
}

export interface CodexEntry {
  slug: string;
  name: string;
  order: number;
  tagline?: string;
  colorKey?: string;
  icon?: string;
  blurb?: string;
  // The id of one of the collection's entryGroups.
  group?: string;
  aliases?: string[];
  related?: string[];
  featured?: boolean;
  wide?: boolean;
  // Reserved for phase 6. Omit until then.
  knowledge?: 'common' | 'researchable' | 'discovered';
}

export interface CodexCollection {
  id: string;
  name: string;
  // The id of one of the manifest's groups.
  group: string;
  icon?: string;
  colorKey?: string;
  description?: string;
  // Defaults to 'grid' when omitted.
  layout?: CollectionLayout;
  // Display order and names of the entry subgroups.
  entryGroups?: CodexEntryGroup[];
  // Show each entry's mdi icon, in its theme color, beside its name in the
  // sidebar.
  sidebarIcons?: boolean;
  entries: CodexEntry[];
}

export interface CodexManifest {
  statusNote?: string;
  groups: CodexGroup[];
  collections: CodexCollection[];
}

// Entries split into their subgroups, in entryGroups order. A collection
// without entryGroups gives one group with a null heading.
export interface GroupedEntries {
  group: CodexEntryGroup | null;
  entries: CodexEntry[];
}
