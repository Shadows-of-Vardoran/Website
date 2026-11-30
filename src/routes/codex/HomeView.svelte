<script lang="ts">
  import WorldMap from '$lib/codex/components/WorldMap.svelte';
  import { getTheme } from '$lib/codex/colorThemes';
  import { collectionsByGroup } from '$lib/codex/manifest';
  import type { CodexCollection, CodexManifest } from '$lib/codex/types';

  // Home view of the Codex. Banner, hub intro, world map, and collection tiles.
  let {
    manifest,
    hubHtml,
    oncollection,
  }: {
    manifest: CodexManifest;
    hubHtml: string;
    oncollection: (c: CodexCollection) => void;
  } = $props();

  // Collection descriptions are short markdown blocks. Tiles show them as
  // plain text so the HTML does not fight the card layout. Wiki links show
  // their display text.
  function tileDescription(collection: CodexCollection): string {
    if (!collection.description) return '';
    return collection.description
      .replace(/\[\[([^[\]|\n]+?)(?:\|([^[\]\n]+?))?\]\]/g, (_m, target: string, display?: string) => (display ?? target).trim())
      .replace(/<[^>]+>/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();
  }
</script>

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
    {#if hubHtml}
      {@html hubHtml}
    {:else}
      <div class="text-tprimary-500 italic">Codex introduction coming soon.</div>
    {/if}
  </div>
</section>

<WorldMap collapsedHeight={200} />

<section class="mb-12 scroll-mt-8">
  <div class="fade-background-up p-4 rounded-lg">
    <h2 class="text-3xl max-md:text-2xl font-cinzel font-bold text-tprimary mb-4">Collections</h2>
    {#each collectionsByGroup(manifest) as section (section.group.id)}
      <h3 class="text-sm font-cinzel font-bold uppercase tracking-[0.2em] text-tprimary-600 mt-6 mb-3">{section.group.name}</h3>
      <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
        {#each section.collections as collection (collection.id)}
          {@const theme = getTheme(collection.colorKey ?? 'slate')}
          {@const description = tileDescription(collection)}
          <button
            onclick={() => oncollection(collection)}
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
                  <span class="text-xs text-tprimary-600">{collection.entries.length > 0 ? `${collection.entries.length} entries` : 'Coming soon'}</span>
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
    {/each}
  </div>
</section>

<style>
  .fade-background-up {
    background: linear-gradient(to top, var(--color-background-900), transparent 100%);
    border-radius: 20px;
  }
</style>
