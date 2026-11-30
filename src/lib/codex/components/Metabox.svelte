<script lang="ts">
  import type { Snippet } from 'svelte';
  import { getTheme } from '$lib/codex/colorThemes';
  import type { ResolvedEntry } from '$lib/codex/manifest';
  import type { CodexCollection, CodexEntry } from '$lib/codex/types';

  // Summary box from manifest data. related holds references that already
  // resolved, see resolveEntryRefs in manifest.ts.
  let {
    collection,
    entry,
    related,
    oncollection,
    onentry,
    knowledge,
  }: {
    collection: CodexCollection;
    entry: CodexEntry;
    related: ResolvedEntry[];
    oncollection: (c: CodexCollection) => void;
    onentry: (c: CodexCollection, e: CodexEntry) => void;
    // Phase 4 slot for the knowledge badge. Renders only when the entry has a knowledge field.
    knowledge?: Snippet<[NonNullable<CodexEntry['knowledge']>]>;
  } = $props();

  let theme = $derived(getTheme(entry.colorKey ?? 'slate'));
</script>

<aside class="rounded-lg border {theme.border} bg-background-900/60 p-4 text-sm">
  <div class="text-xs font-cinzel uppercase tracking-wider text-tprimary-500">Collection</div>
  <button onclick={() => oncollection(collection)} class="font-cinzel text-tprimary-200 hover:text-tprimary transition-colors cursor-pointer text-left">{collection.name}</button>

  {#if entry.tagline}
    <div class="text-xs font-cinzel uppercase tracking-wider text-tprimary-500 mt-3">Summary</div>
    <div class="text-tprimary-300 italic leading-snug">{entry.tagline}</div>
  {/if}

  {#if entry.knowledge && knowledge}
    <div class="mt-3">{@render knowledge(entry.knowledge)}</div>
  {/if}

  {#if related.length > 0}
    <div class="text-xs font-cinzel uppercase tracking-wider text-tprimary-500 mt-3">Related</div>
    <div class="flex flex-col items-start">
      {#each related as r (`${r.collection.id}/${r.entry.slug}`)}
        <button onclick={() => onentry(r.collection, r.entry)} class="text-left text-tprimary-300 hover:text-tprimary transition-colors cursor-pointer leading-snug py-0.5">
          {r.entry.name}
        </button>
      {/each}
    </div>
  {/if}
</aside>
