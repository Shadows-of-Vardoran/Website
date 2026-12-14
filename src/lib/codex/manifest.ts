import { resolve } from '$app/paths';
import { fetchContent } from '$lib/fetchContent';
import type { WikiLinkMap } from '$lib/useMarked';
import type { CodexCollection, CodexEntry, CodexEntryGroup, CodexGroup, CodexManifest, GroupedEntries } from './types';

const MANIFEST_PATH = 'codex/collections.json';

const SLUG_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const LAYOUTS = ['grid', 'picker', 'tabs', 'catalog'] as const;

let cache: Promise<CodexManifest | null> | null = null;

// Loads and validates the manifest once, then serves it from a module level cache.
// Returns null when the manifest is malformed or cannot be fetched. The error is
// logged with the offending path in the manifest. A failed load is not cached so
// the next call can retry.
export function loadManifest(): Promise<CodexManifest | null> {
  if (!cache) {
    cache = load().then((manifest) => {
      if (manifest === null) cache = null;
      return manifest;
    });
  }
  return cache;
}

export function findCollection(manifest: CodexManifest, id: string): CodexCollection | undefined {
  return manifest.collections.find((c) => c.id === id);
}

export function findEntry(collection: CodexCollection, slug: string): CodexEntry | undefined {
  return collection.entries.find((e) => e.slug === slug);
}

// The collections of each sidebar group, in manifest order. Groups with no
// collections are left out.
export function collectionsByGroup(manifest: CodexManifest): { group: CodexGroup; collections: CodexCollection[] }[] {
  return manifest.groups.map((group) => ({ group, collections: manifest.collections.filter((c) => c.group === group.id) })).filter((g) => g.collections.length > 0);
}

// Splits a collection's entries into its entry groups, in entryGroups order.
// Empty groups are left out. Without entryGroups, all entries go in one group
// with a null heading.
export function groupEntries(collection: CodexCollection, entries: CodexEntry[] = collection.entries): GroupedEntries[] {
  if (!collection.entryGroups) return [{ group: null, entries }];
  return collection.entryGroups.map((group) => ({ group, entries: entries.filter((e) => e.group === group.id) })).filter((g) => g.entries.length > 0);
}

// The Codex URL of one entry. Every collection layout uses this form.
export function entryHref(collectionId: string, slug: string): string {
  return `${resolve('/codex')}?page=${collectionId}/${slug}`;
}

// Builds the wiki link map for parse(). Keys are lowercased. Each entry is
// reachable by its 'collection/slug' path, its name, and its aliases. When two
// entries share a name or alias, the first in manifest order wins, and entry
// names always win over aliases.
export function buildWikiRegistry(manifest: CodexManifest): WikiLinkMap {
  const registry: WikiLinkMap = new Map();
  const add = (key: string, href: string) => {
    const k = key.trim().toLowerCase();
    if (k && !registry.has(k)) registry.set(k, href);
  };
  for (const c of manifest.collections) {
    for (const e of c.entries) add(`${c.id}/${e.slug}`, entryHref(c.id, e.slug));
  }
  for (const c of manifest.collections) {
    for (const e of c.entries) add(e.name, entryHref(c.id, e.slug));
  }
  for (const c of manifest.collections) {
    for (const e of c.entries) for (const alias of e.aliases ?? []) add(alias, entryHref(c.id, e.slug));
  }
  return registry;
}

export interface ResolvedEntry {
  collection: CodexCollection;
  entry: CodexEntry;
}

// Resolves 'collection/slug' references, for example an entry's related list.
// A reference that does not resolve logs a warning and is skipped.
export function resolveEntryRefs(manifest: CodexManifest, refs: string[] | undefined, where: string): ResolvedEntry[] {
  const resolved: ResolvedEntry[] = [];
  for (const ref of refs ?? []) {
    const slash = ref.indexOf('/');
    const collection = slash > 0 ? findCollection(manifest, ref.slice(0, slash)) : undefined;
    const entry = collection ? findEntry(collection, ref.slice(slash + 1)) : undefined;
    if (!collection || !entry) {
      console.warn(`[codex] ${where} has an unknown reference '${ref}'. Use the form 'collection/slug'. Skipped.`);
      continue;
    }
    resolved.push({ collection, entry });
  }
  return resolved;
}

async function load(): Promise<CodexManifest | null> {
  let data: unknown;
  try {
    const res = await fetchContent(MANIFEST_PATH);
    if (!res.ok) {
      console.error(`[codex] Could not load the manifest. Fetching '${MANIFEST_PATH}' returned ${res.status}.`);
      return null;
    }
    data = await res.json();
  } catch (e) {
    console.error(`[codex] Could not load the manifest from '${MANIFEST_PATH}'.`, e);
    return null;
  }
  return validateManifest(data);
}

function malformed(where: string, message: string): void {
  console.error(`[codex] Malformed manifest '${MANIFEST_PATH}': ${where} ${message}.`);
}

function requireString(value: unknown, where: string): string | null {
  if (typeof value !== 'string' || value === '') {
    malformed(where, 'must be a non-empty string');
    return null;
  }
  return value;
}

// undefined means the field is absent, null means the field is present but invalid.
function optionalString(value: unknown, where: string): string | undefined | null {
  if (value === undefined) return undefined;
  if (typeof value === 'string') return value;
  malformed(where, 'must be a string');
  return null;
}

function optionalStringArray(value: unknown, where: string): string[] | undefined | null {
  if (value === undefined) return undefined;
  if (!Array.isArray(value) || value.some((v) => typeof v !== 'string')) {
    malformed(where, 'must be an array of strings');
    return null;
  }
  return value as string[];
}

function validateManifest(data: unknown): CodexManifest | null {
  if (typeof data !== 'object' || data === null || Array.isArray(data)) {
    malformed('the top level', 'must be a JSON object');
    return null;
  }
  const raw = data as Record<string, unknown>;
  const groups = validateGroupList(raw.groups, 'groups');
  if (!groups) return null;
  const groupIds = new Set(groups.map((g) => g.id));
  if (!Array.isArray(raw.collections)) {
    malformed('collections', 'must be an array');
    return null;
  }

  const collections: CodexCollection[] = [];
  const ids = new Set<string>();
  let valid = true;

  raw.collections.forEach((rawCollection, ci) => {
    const collection = validateCollection(rawCollection, `collections[${ci}]`);
    if (!collection) {
      valid = false;
      return;
    }
    if (!groupIds.has(collection.group)) {
      malformed(`collections[${ci}].group`, `must be the id of one of the groups, got '${collection.group}'`);
      valid = false;
      return;
    }
    if (ids.has(collection.id)) {
      malformed(`collections[${ci}].id`, `must be unique, '${collection.id}' is used twice`);
      valid = false;
      return;
    }
    ids.add(collection.id);
    collections.push(collection);
  });

  if (!valid) return null;

  const statusNote = optionalString(raw.statusNote, 'statusNote');
  if (statusNote === null) return null;

  const manifest: CodexManifest = { groups, collections };
  if (statusNote !== undefined) manifest.statusNote = statusNote;
  return manifest;
}

// Validates a list of { id, name } objects with unique slug ids. Used for the
// manifest groups and for a collection's entryGroups.
function validateGroupList(value: unknown, where: string): CodexGroup[] | CodexEntryGroup[] | null {
  if (!Array.isArray(value)) {
    malformed(where, 'must be an array');
    return null;
  }
  const list: CodexGroup[] = [];
  const ids = new Set<string>();
  for (let i = 0; i < value.length; i++) {
    const item = value[i];
    if (typeof item !== 'object' || item === null || Array.isArray(item)) {
      malformed(`${where}[${i}]`, 'must be an object');
      return null;
    }
    const g = item as Record<string, unknown>;
    const id = requireString(g.id, `${where}[${i}].id`);
    if (!id) return null;
    if (!SLUG_PATTERN.test(id)) {
      malformed(`${where}[${i}].id`, `must be lowercase and hyphenated, got '${id}'`);
      return null;
    }
    if (ids.has(id)) {
      malformed(`${where}[${i}].id`, `must be unique, '${id}' is used twice`);
      return null;
    }
    ids.add(id);
    const name = requireString(g.name, `${where}[${i}].name`);
    if (!name) return null;
    list.push({ id, name });
  }
  return list;
}

function validateCollection(raw: unknown, where: string): CodexCollection | null {
  if (typeof raw !== 'object' || raw === null || Array.isArray(raw)) {
    malformed(where, 'must be an object');
    return null;
  }
  const c = raw as Record<string, unknown>;

  const id = requireString(c.id, `${where}.id`);
  if (!id) return null;
  if (!SLUG_PATTERN.test(id)) {
    malformed(`${where}.id`, `must be lowercase and hyphenated, got '${id}'`);
    return null;
  }
  const name = requireString(c.name, `${where}.name`);
  if (!name) return null;
  const group = requireString(c.group, `${where}.group`);
  if (!group) return null;
  let entryGroups: CodexEntryGroup[] | undefined;
  if (c.entryGroups !== undefined) {
    const list = validateGroupList(c.entryGroups, `${where}.entryGroups`);
    if (!list) return null;
    entryGroups = list;
  }
  if (c.layout !== undefined && !LAYOUTS.includes(c.layout as (typeof LAYOUTS)[number])) {
    malformed(`${where}.layout`, `must be one of ${LAYOUTS.join(', ')}`);
    return null;
  }
  if (!Array.isArray(c.entries)) {
    malformed(`${where}.entries`, 'must be an array');
    return null;
  }

  const icon = optionalString(c.icon, `${where}.icon`);
  if (icon === null) return null;
  const colorKey = optionalString(c.colorKey, `${where}.colorKey`);
  if (colorKey === null) return null;
  const description = optionalString(c.description, `${where}.description`);
  if (description === null) return null;

  const entries: CodexEntry[] = [];
  const slugs = new Set<string>();
  let valid = true;

  c.entries.forEach((rawEntry, ei) => {
    const entry = validateEntry(rawEntry, `${where}.entries[${ei}]`);
    if (!entry) {
      valid = false;
      return;
    }
    if (slugs.has(entry.slug)) {
      malformed(`${where}.entries[${ei}].slug`, `must be unique within the collection, '${entry.slug}' is used twice`);
      valid = false;
      return;
    }
    // With entryGroups, every entry needs a known group, or it would not show.
    if (entryGroups && !entryGroups.some((g) => g.id === entry.group)) {
      malformed(`${where}.entries[${ei}].group`, `must be the id of one of the collection's entryGroups, got '${entry.group ?? ''}'`);
      valid = false;
      return;
    }
    if (!entryGroups && entry.group !== undefined) {
      malformed(`${where}.entries[${ei}].group`, 'needs entryGroups on the collection');
      valid = false;
      return;
    }
    slugs.add(entry.slug);
    entries.push(entry);
  });

  if (!valid) return null;

  // Stable sort, so entries with equal order keep their manifest order.
  entries.sort((a, b) => a.order - b.order);

  const collection: CodexCollection = { id, name, group, entries };
  if (entryGroups !== undefined) collection.entryGroups = entryGroups;
  if (c.sidebarIcons !== undefined) {
    if (typeof c.sidebarIcons !== 'boolean') {
      malformed(`${where}.sidebarIcons`, 'must be a boolean');
      return null;
    }
    collection.sidebarIcons = c.sidebarIcons;
  }
  if (icon !== undefined) collection.icon = icon;
  if (colorKey !== undefined) collection.colorKey = colorKey;
  if (description !== undefined) collection.description = description;
  if (c.layout !== undefined) collection.layout = c.layout as CodexCollection['layout'];
  return collection;
}

// Returns false when the field is present but invalid.
function setOptionalString(target: CodexEntry, field: 'tagline' | 'colorKey' | 'icon' | 'blurb' | 'group', value: unknown, where: string): boolean {
  const parsed = optionalString(value, `${where}.${field}`);
  if (parsed === undefined) return true;
  if (parsed === null) return false;
  target[field] = parsed;
  return true;
}

function validateEntry(raw: unknown, where: string): CodexEntry | null {
  if (typeof raw !== 'object' || raw === null || Array.isArray(raw)) {
    malformed(where, 'must be an object');
    return null;
  }
  const e = raw as Record<string, unknown>;

  const slug = requireString(e.slug, `${where}.slug`);
  if (!slug) return null;
  if (!SLUG_PATTERN.test(slug)) {
    malformed(`${where}.slug`, `must be lowercase and hyphenated, got '${slug}'`);
    return null;
  }
  const name = requireString(e.name, `${where}.name`);
  if (!name) return null;
  if (typeof e.order !== 'number' || !Number.isFinite(e.order)) {
    malformed(`${where}.order`, 'must be a number');
    return null;
  }

  const entry: CodexEntry = { slug, name, order: e.order };

  if (!setOptionalString(entry, 'tagline', e.tagline, where)) return null;
  if (!setOptionalString(entry, 'colorKey', e.colorKey, where)) return null;
  if (!setOptionalString(entry, 'icon', e.icon, where)) return null;
  if (!setOptionalString(entry, 'blurb', e.blurb, where)) return null;
  if (!setOptionalString(entry, 'group', e.group, where)) return null;

  const aliases = optionalStringArray(e.aliases, `${where}.aliases`);
  if (aliases === null) return null;
  if (aliases !== undefined) entry.aliases = aliases;

  const related = optionalStringArray(e.related, `${where}.related`);
  if (related === null) return null;
  if (related !== undefined) entry.related = related;

  if (e.featured !== undefined) {
    if (typeof e.featured !== 'boolean') {
      malformed(`${where}.featured`, 'must be a boolean');
      return null;
    }
    entry.featured = e.featured;
  }
  if (e.wide !== undefined) {
    if (typeof e.wide !== 'boolean') {
      malformed(`${where}.wide`, 'must be a boolean');
      return null;
    }
    entry.wide = e.wide;
  }
  if (e.knowledge !== undefined) {
    if (e.knowledge !== 'common' && e.knowledge !== 'researchable' && e.knowledge !== 'discovered') {
      malformed(`${where}.knowledge`, `must be 'common', 'researchable', or 'discovered', got '${String(e.knowledge)}'`);
      return null;
    }
    entry.knowledge = e.knowledge;
  }

  return entry;
}
