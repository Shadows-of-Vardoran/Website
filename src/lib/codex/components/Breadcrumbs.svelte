<script lang="ts">
  import type { CodexCollection, CodexEntry } from '$lib/codex/types';

  // Codex > Collection > Entry. The entry is the current page, so it is plain text.
  let {
    collection,
    entry,
    onhome,
    oncollection,
  }: {
    collection: CodexCollection;
    entry?: CodexEntry | null;
    onhome: () => void;
    oncollection: (c: CodexCollection) => void;
  } = $props();
</script>

<nav aria-label="Breadcrumb" class="flex items-center gap-2 text-sm text-tprimary-600 mb-4 flex-wrap">
  <button onclick={onhome} class="font-cinzel uppercase tracking-wider hover:text-tprimary transition-colors cursor-pointer">Codex</button>
  <i class="mdi mdi-chevron-right text-xs"></i>
  {#if entry}
    <button onclick={() => oncollection(collection)} class="font-cinzel uppercase tracking-wider hover:text-tprimary transition-colors cursor-pointer">{collection.name}</button>
    <i class="mdi mdi-chevron-right text-xs"></i>
    <span class="font-cinzel uppercase tracking-wider text-tprimary-400" aria-current="page">{entry.name}</span>
  {:else}
    <span class="font-cinzel uppercase tracking-wider text-tprimary-400" aria-current="page">{collection.name}</span>
  {/if}
</nav>
