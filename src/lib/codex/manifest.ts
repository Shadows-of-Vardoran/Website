import { resolve } from '$app/paths';
import { fetchContent } from '$lib/fetchContent';
import type { WikiLinkMap } from '$lib/useMarked';
import type { CodexCollection, CodexEntry, CodexManifest } from './types';

const MANIFEST_PATH = 'codex/collections.json';

const SLUG_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const LAYOUTS = ['grid', 'picker', 'tabs'] as const;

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

  const manifest: CodexManifest = { collections };
  if (statusNote !== undefined) manifest.statusNote = statusNote;
  return manifest;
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
    slugs.add(entry.slug);
    entries.push(entry);
  });

  if (!valid) return null;

  // Stable sort, so entries with equal order keep their manifest order.
  entries.sort((a, b) => a.order - b.order);

  const collection: CodexCollection = { id, name, entries };
  if (icon !== undefined) collection.icon = icon;
  if (colorKey !== undefined) collection.colorKey = colorKey;
  if (description !== undefined) collection.description = description;
  if (c.layout !== undefined) collection.layout = c.layout as CodexCollection['layout'];
  return collection;
}

// Returns false when the field is present but invalid.
function setOptionalString(target: CodexEntry, field: 'tagline' | 'colorKey' | 'icon' | 'blurb', value: unknown, where: string): boolean {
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

  const category = optionalString(e.category, `${where}.category`);
  if (category === null) return null;
  if (category !== undefined) {
    if (category !== 'magical' && category !== 'profession') {
      malformed(`${where}.category`, `must be 'magical' or 'profession', got '${category}'`);
      return null;
    }
    entry.category = category;
  }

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
