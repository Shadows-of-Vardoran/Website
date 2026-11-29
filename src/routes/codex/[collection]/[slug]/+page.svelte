<script lang="ts">
  import { onMount } from 'svelte';
  import { goto } from '$app/navigation';
  import { resolve } from '$app/paths';
  import { page } from '$app/state';
  import ScrollIndicator from '$lib/components/ScrollIndicator.svelte';
  import { fetchContent } from '$lib/fetchContent';
  import { useMarked } from '$lib/useMarked';
  import { findCollection, findEntry, loadManifest } from '$lib/codex/manifest';
  import { getTheme } from '$lib/codex/colorThemes';
  import type { CodexCollection, CodexEntry, CodexManifest } from '$lib/codex/types';

  const { parse } = useMarked();

  let loading = $state(true);
  let manifest = $state<CodexManifest | null>(null);
  let bodyHtml = $state('');
  let fileMissing = $state(false);
  let redirecting = $state(false);
  let scrollElement = $state<HTMLElement | null>(null);

  let collection = $derived.by<CodexCollection | null>(() => {
    if (!manifest) return null;
    const id = page.params.collection;
    return (id ? findCollection(manifest, id) : undefined) ?? null;
  });

  let entry = $derived.by<CodexEntry | null>(() => {
    if (!collection) return null;
    const slug = page.params.slug;
    return (slug ? findEntry(collection, slug) : undefined) ?? null;
  });

  let layout = $derived(collection?.layout ?? 'grid');
  let theme = $derived(getTheme(entry?.colorKey ?? 'slate'));
  let loadFailed = $derived(!loading && manifest === null);

  // Picker and tabs collections have no entry pages. Their entries live on the
  // browse page behind a query param, so redirect there (plan section 4.1).
  $effect(() => {
    if (loading || !collection || !entry) return;
    const basePath = resolve('/codex/[collection]', { collection: collection.id });
    if (layout === 'picker') {
      redirecting = true;
      goto(`${basePath}?spec=${entry.slug}`, { replaceState: true });
    } else if (layout === 'tabs') {
      redirecting = true;
      goto(`${basePath}?tab=${entry.slug}`, { replaceState: true });
    }
  });

  // Load the entry body whenever the resolved entry changes.
  let bodyToken = 0;
  $effect(() => {
    const c = collection;
    const e = entry;
    const token = ++bodyToken;
    bodyHtml = '';
    fileMissing = false;
    if (!c || !e || redirecting) return;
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

  onMount(async () => {
    manifest = await loadManifest();
    loading = false;
  });
</script>

<div class="flex w-full h-full bg-background-900/50 overflow-hidden">
  <main class="flex flex-col relative w-full">
    {#if scrollElement}
      <ScrollIndicator {scrollElement} direction="up" />
    {/if}

    <div bind:this={scrollElement} class="flex flex-col overflow-y-auto p-8 max-md:p-4 scrollbar-hidden marked">
      {#if loading || redirecting}
        <div class="flex items-center justify-center h-64">
          <div class="text-tprimary-500 font-cinzel text-lg animate-pulse">Loading Codex...</div>
        </div>
      {:else if collection && entry}
        {@const col = collection}
        {@const ent = entry}
        <section class="mb-12 scroll-mt-8">
          <div class="fade-background-up p-4 rounded-lg">
            <div class="flex items-center gap-2 text-sm text-tprimary-600 mb-4 flex-wrap">
              <button onclick={() => goto(resolve('/codex'))} class="font-cinzel uppercase tracking-wider hover:text-tprimary transition-colors cursor-pointer">Codex</button>
              <i class="mdi mdi-chevron-right text-xs"></i>
              <button
                onclick={() => goto(resolve('/codex/[collection]', { collection: col.id }))}
                class="font-cinzel uppercase tracking-wider hover:text-tprimary transition-colors cursor-pointer">{col.name}</button
              >
            </div>
            <h1 class="text-4xl max-md:text-2xl font-cinzel font-bold {theme.accent} mb-1">{ent.name}</h1>
            {#if ent.tagline}
              <div class="text-lg text-tprimary-400 italic mb-6">{ent.tagline}</div>
            {/if}
            {#if bodyHtml}
              <div class="text-tprimary-200 leading-relaxed" style="--dot-color: {theme.accentDotVar}">{@html bodyHtml}</div>
            {:else if fileMissing}
              <div class="text-tprimary-500 italic">This entry has no written content yet.</div>
            {:else}
              <div class="text-tprimary-500 italic animate-pulse">Loading entry...</div>
            {/if}
          </div>
        </section>
      {:else if loadFailed}
        <div class="flex items-center justify-center h-64">
          <div class="text-tprimary-500 italic">The Codex could not load. Check the console for details.</div>
        </div>
      {:else}
        <div class="flex flex-col items-center justify-center h-64 gap-4">
          <i class="mdi mdi-book-open-page-variant text-4xl text-tprimary-700"></i>
          <div class="text-tprimary-500 italic">No Codex entry lives at this address.</div>
          <button
            onclick={() => goto(resolve('/codex'))}
            class="px-4 py-2 rounded-lg border border-tprimary-900/40 bg-background-800/60 text-tprimary-300 font-cinzel uppercase tracking-wider text-sm hover:bg-background-700/60 transition-colors cursor-pointer"
          >
            Back to the Codex
          </button>
        </div>
      {/if}
    </div>

    {#if scrollElement}
      <ScrollIndicator {scrollElement} direction="down" />
    {/if}
  </main>
</div>

<style>
  .fade-background-up {
    background: linear-gradient(to top, var(--color-background-900), transparent 100%);
    border-radius: 20px;
  }
</style>
