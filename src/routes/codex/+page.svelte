<script lang="ts">
  import { onMount } from 'svelte';
  import { goto } from '$app/navigation';
  import { resolve } from '$app/paths';
  import ScrollIndicator from '$lib/components/ScrollIndicator.svelte';
  import { fetchContent } from '$lib/fetchContent';
  import { useMarked } from '$lib/useMarked';
  import { loadManifest } from '$lib/codex/manifest';
  import { getTheme } from '$lib/codex/colorThemes';
  import WorldMap from '$lib/codex/components/WorldMap.svelte';
  import type { CodexCollection, CodexManifest } from '$lib/codex/types';

  const { parse } = useMarked();

  let loading = $state(true);
  let manifest = $state<CodexManifest | null>(null);
  let introHtml = $state('');
  let scrollElement = $state<HTMLElement | null>(null);

  // Collection descriptions are short markdown blocks. Tiles show them as plain
  // text so the HTML does not fight the card layout.
  function tileDescription(collection: CodexCollection): string {
    if (!collection.description) return '';
    return collection.description
      .replace(/<[^>]+>/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();
  }

  onMount(async () => {
    const [m, hubRes] = await Promise.all([loadManifest(), fetchContent('codex/_hub.md')]);
    manifest = m;
    if (hubRes.ok) introHtml = await parse(await hubRes.text());
    loading = false;
  });
</script>

<div class="flex w-full h-full bg-background-900/50 overflow-hidden">
  <main class="flex flex-col relative w-full">
    {#if scrollElement}
      <ScrollIndicator {scrollElement} direction="up" />
    {/if}

    <div bind:this={scrollElement} class="flex flex-col overflow-y-auto p-8 max-md:p-4 scrollbar-hidden marked">
      {#if loading}
        <div class="flex items-center justify-center h-64">
          <div class="text-tprimary-500 font-cinzel text-lg animate-pulse">Loading Codex...</div>
        </div>
      {:else if manifest === null}
        <div class="flex items-center justify-center h-64">
          <div class="text-tprimary-500 italic">The Codex could not load. Check the console for details.</div>
        </div>
      {:else}
        <div class="text-center mb-8 max-md:mb-4 mt-4 max-md:mt-2">
          <h1 class="text-5xl max-md:text-3xl font-cinzel font-bold text-tprimary tracking-wide">Codex</h1>
          {#if manifest.statusNote}
            <div class="mt-4 mx-auto max-w-3xl px-4 py-3 rounded-lg border border-gold-700/30 bg-background-900/50 text-tprimary-200 text-base leading-relaxed">
              {manifest.statusNote}
            </div>
          {/if}
        </div>

        <section class="mb-12 scroll-mt-8">
          <div class="fade-background-up p-4 rounded-lg">
            <h2 class="text-3xl max-md:text-2xl font-cinzel font-bold text-tprimary mb-3">The World Has Changed</h2>
            {#if introHtml}
              {@html introHtml}
            {:else}
              <div class="text-tprimary-500 italic">Codex introduction coming soon.</div>
            {/if}
          </div>
        </section>

        <!-- Phase 2 wires this stub into the global search modal. It is disabled on purpose. -->
        <div class="mb-12 max-w-2xl mx-auto w-full">
          <div class="relative">
            <i class="mdi mdi-magnify absolute left-3 top-1/2 -translate-y-1/2 text-tprimary-600 pointer-events-none text-lg"></i>
            <input
              type="text"
              disabled
              placeholder="Search the Codex (coming soon)"
              class="w-full pl-10 pr-4 py-2.5 rounded-lg bg-background-800/70 border border-tprimary-900/40 text-tprimary placeholder:text-tprimary-800 cursor-not-allowed opacity-70 focus:outline-none"
            />
          </div>
        </div>

        <WorldMap collapsedHeight={200} />

        <section class="mb-12 scroll-mt-8">
          <div class="fade-background-up p-4 rounded-lg">
            <h2 class="text-3xl max-md:text-2xl font-cinzel font-bold text-tprimary mb-4">Collections</h2>
            <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
              {#each manifest.collections as collection (collection.id)}
                {@const theme = getTheme(collection.colorKey ?? 'slate')}
                {@const description = tileDescription(collection)}
                <button
                  onclick={() => goto(resolve('/codex/[collection]', { collection: collection.id }))}
                  class="w-full h-full rounded-lg border-2 overflow-hidden cursor-pointer group text-left {theme.border} hover:brightness-125 transition-all"
                >
                  <div class="bg-linear-to-r {theme.gradient} h-full p-4 flex items-center gap-4 transition-all group-hover:brightness-125">
                    <div class="min-w-12 h-12 rounded-full bg-background-900/50 flex items-center justify-center {theme.accent}">
                      {#if collection.icon}
                        <i class="mdi mdi-{collection.icon} text-2xl"></i>
                      {:else}
                        <span class="text-xl font-cinzel font-bold">{collection.name.charAt(0)}</span>
                      {/if}
                    </div>
                    <div class="flex-1 min-w-0">
                      <div class="flex items-baseline gap-2 flex-wrap">
                        <span class="text-xl font-cinzel font-bold text-tprimary">{collection.name}</span>
                        <span class="text-xs text-tprimary-600">{collection.entries.length} entries</span>
                      </div>
                      {#if description}
                        <div class="text-sm text-tprimary-400 mt-1 leading-snug">{description}</div>
                      {/if}
                    </div>
                    <div class="text-tprimary-500 text-lg">
                      <i class="mdi mdi-chevron-right text-xl"></i>
                    </div>
                  </div>
                </button>
              {/each}
            </div>
          </div>
        </section>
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
