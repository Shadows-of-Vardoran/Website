<script lang="ts">
  import { fetchContent } from '$lib/fetchContent';
  import { useMarked } from '$lib/useMarked';
  import { getTheme } from '$lib/codex/colorThemes';
  import { applyCommandHighlight } from '$lib/codex/highlight';
  import type { CodexCollection, CodexEntry } from '$lib/codex/types';

  // Single entry article. Stays mounted while the owner browses within the
  // collection, so the effect reloads the body whenever the entry changes.
  let {
    collection,
    entry,
    highlightQuery = '',
    onhome,
    oncollection,
  }: {
    collection: CodexCollection;
    entry: CodexEntry;
    // Search handoff from the global search modal, the ?q= param.
    highlightQuery?: string;
    onhome: () => void;
    oncollection: (c: CodexCollection) => void;
  } = $props();

  const { parse } = useMarked();
  let bodyHtml = $state('');
  let bodyEl = $state<HTMLDivElement | null>(null);

  // Runs after the body renders. An empty query removes all marks.
  $effect(() => {
    const el = bodyEl;
    const query = highlightQuery;
    if (!el || !bodyHtml) return;
    applyCommandHighlight(el, query);
  });
  let fileMissing = $state(false);
  let theme = $derived(getTheme(entry.colorKey ?? 'slate'));

  let bodyToken = 0;
  $effect(() => {
    const c = collection;
    const e = entry;
    const token = ++bodyToken;
    bodyHtml = '';
    fileMissing = false;
    (async () => {
      const res = await fetchContent(`codex/${c.id}/${e.slug}.md`);
      if (token !== bodyToken) return;
      if (!res.ok) {
        fileMissing = true;
        return;
      }
      bodyHtml = await parse(await res.text());
    })();
  });
</script>

<section class="scroll-mt-8">
  <div class="fade-background-up p-4 rounded-lg">
    <div class="flex items-center gap-2 text-sm text-tprimary-600 mb-4 flex-wrap">
      <button onclick={onhome} class="font-cinzel uppercase tracking-wider hover:text-tprimary transition-colors cursor-pointer">Codex</button>
      <i class="mdi mdi-chevron-right text-xs"></i>
      <button onclick={() => oncollection(collection)} class="font-cinzel uppercase tracking-wider hover:text-tprimary transition-colors cursor-pointer">{collection.name}</button>
    </div>
    <h1 class="text-4xl max-md:text-2xl font-cinzel font-bold {theme.accent} mb-1">{entry.name}</h1>
    {#if entry.tagline}
      <div class="text-lg text-tprimary-400 italic mb-6">{entry.tagline}</div>
    {/if}
    {#if bodyHtml}
      <div bind:this={bodyEl} class="text-tprimary-200 leading-relaxed" style="--dot-color: {theme.accentDotVar}">{@html bodyHtml}</div>
    {:else if fileMissing}
      <div class="text-tprimary-500 italic">This entry has no written content yet.</div>
    {:else}
      <div class="text-tprimary-500 italic animate-pulse">Loading entry...</div>
    {/if}
  </div>
</section>

<style>
  .fade-background-up {
    background: linear-gradient(to top, var(--color-background-900), transparent 100%);
    border-radius: 20px;
  }
</style>
