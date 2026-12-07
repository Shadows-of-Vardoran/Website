<script lang="ts">
  import { fetchContent } from '$lib/fetchContent';
  import { useMarked, type WikiLinkMap } from '$lib/useMarked';
  import { getTheme } from '$lib/codex/colorThemes';
  import { applyCommandHighlight } from '$lib/codex/highlight';
  import { resolveEntryRefs } from '$lib/codex/manifest';
  import Breadcrumbs from '$lib/codex/components/Breadcrumbs.svelte';
  import Toc, { extractTocHeadings, type TocHeading } from '$lib/codex/components/Toc.svelte';
  import Metabox from '$lib/codex/components/Metabox.svelte';
  import RelatedBox from '$lib/codex/components/RelatedBox.svelte';
  import type { CodexCollection, CodexEntry, CodexManifest } from '$lib/codex/types';

  // Single entry article. Stays mounted while the owner browses within the
  // collection, so the effect reloads the body whenever the entry changes.
  let {
    manifest,
    collection,
    entry,
    highlightQuery = '',
    wikiLinks,
    scrollElement,
    onhome,
    oncollection,
    onentry,
  }: {
    manifest: CodexManifest;
    collection: CodexCollection;
    entry: CodexEntry;
    // Search handoff from the global search modal, the ?q= param.
    highlightQuery?: string;
    wikiLinks?: WikiLinkMap;
    // The Codex content panel. It is the scroll container for the TOC.
    scrollElement: HTMLElement | null;
    onhome: () => void;
    oncollection: (c: CodexCollection) => void;
    onentry: (c: CodexCollection, e: CodexEntry) => void;
  } = $props();

  // A table of contents needs at least this many headings.
  const TOC_MIN_HEADINGS = 2;

  const { parse } = useMarked();
  let bodyHtml = $state('');
  let bodyEl = $state<HTMLDivElement | null>(null);
  let tocHeadings = $state<TocHeading[]>([]);

  // Runs after the body renders. An empty query removes all marks.
  $effect(() => {
    const el = bodyEl;
    const query = highlightQuery;
    if (!el || !bodyHtml) return;
    applyCommandHighlight(el, query);
  });

  // Reads the headings once the body is in the DOM.
  $effect(() => {
    const el = bodyEl;
    tocHeadings = el && bodyHtml ? extractTocHeadings(el) : [];
  });

  let fileMissing = $state(false);
  let theme = $derived(getTheme(entry.colorKey ?? 'slate'));
  let related = $derived(resolveEntryRefs(manifest, entry.related, `The entry '${collection.id}/${entry.slug}'`));
  let showToc = $derived(tocHeadings.length >= TOC_MIN_HEADINGS);

  let entryIndex = $derived(collection.entries.findIndex((e) => e.slug === entry.slug));
  let prevEntry = $derived(entryIndex > 0 ? collection.entries[entryIndex - 1] : null);
  let nextEntry = $derived(entryIndex >= 0 && entryIndex < collection.entries.length - 1 ? collection.entries[entryIndex + 1] : null);

  let bodyToken = 0;
  $effect(() => {
    const c = collection;
    const e = entry;
    const links = wikiLinks;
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
      const html = await parse(await res.text(), { wikiLinks: links });
      if (token !== bodyToken) return;
      bodyHtml = html;
    })();
  });
</script>

<section class="scroll-mt-8">
  <div class="flex gap-6 items-start">
    <div class="fade-background-up p-4 rounded-lg flex-1 min-w-0">
      <Breadcrumbs {collection} {entry} {onhome} {oncollection} />
      <h1 class="text-4xl max-md:text-2xl font-cinzel font-bold {theme.accent} mb-1">{entry.name}</h1>
      {#if entry.tagline}
        <div class="text-lg text-tprimary-400 italic mb-6">{entry.tagline}</div>
      {/if}

      <!-- Narrow screens. The TOC is a drawer button and the metabox sits above the body. -->
      <div class="min-[1340px]:hidden flex flex-col items-start gap-3 mb-6">
        {#if showToc}
          <Toc headings={tocHeadings} {scrollElement} variant="drawer" />
        {/if}
        <div class="w-full max-w-md">
          <Metabox {collection} {entry} {related} {oncollection} {onentry} />
        </div>
      </div>

      <!-- Keyed so a new entry replaces the whole body element. The search
           highlight edits the text nodes inside, and Svelte must not update an
           {@html} block in place after that. -->
      {#key `${collection.id}/${entry.slug}:${bodyHtml ? 'ready' : 'loading'}`}
        {#if bodyHtml}
          <div bind:this={bodyEl} class="entry-body text-tprimary-200 leading-relaxed" style="--dot-color: {theme.accentDotVar}">{@html bodyHtml}</div>
        {:else if fileMissing}
          <div class="text-tprimary-500 italic">This entry has no written content yet.</div>
        {:else}
          <div class="text-tprimary-500 italic animate-pulse">Loading entry...</div>
        {/if}
      {/key}

      <RelatedBox {related} {onentry} />

      {#if prevEntry || nextEntry}
        <nav aria-label="Previous and next entries" class="grid grid-cols-2 gap-4 mt-10 pt-4 border-t border-tprimary-900/30">
          <div>
            {#if prevEntry}
              {@const prev = prevEntry}
              <button onclick={() => onentry(collection, prev)} class="group flex flex-col items-start text-left w-full cursor-pointer">
                <span class="text-xs font-cinzel uppercase tracking-wider text-tprimary-600"><i class="mdi mdi-chevron-left"></i> Previous</span>
                <span class="font-cinzel text-tprimary-300 group-hover:text-tprimary transition-colors">{prev.name}</span>
              </button>
            {/if}
          </div>
          <div>
            {#if nextEntry}
              {@const next = nextEntry}
              <button onclick={() => onentry(collection, next)} class="group flex flex-col items-end text-right w-full cursor-pointer">
                <span class="text-xs font-cinzel uppercase tracking-wider text-tprimary-600">Next <i class="mdi mdi-chevron-right"></i></span>
                <span class="font-cinzel text-tprimary-300 group-hover:text-tprimary transition-colors">{next.name}</span>
              </button>
            {/if}
          </div>
        </nav>
      {/if}
    </div>

    <!-- Wide screens. Sticky right column inside the content panel. -->
    <div class="hidden min-[1340px]:flex flex-col gap-4 w-64 shrink-0 sticky top-4 max-h-[calc(100vh-8rem)] overflow-y-auto scrollbar-hidden">
      <Metabox {collection} {entry} {related} {oncollection} {onentry} />
      {#if showToc}
        <Toc headings={tocHeadings} {scrollElement} variant="sidebar" />
      {/if}
    </div>
  </div>
</section>

<style>
  /* Caps the line length of running text for readability. Only text elements
     get the cap, so tables, card grids, and other blocks keep the full width.
     The ch unit follows each element's own font size. */
  .entry-body :global(:is(p, li, blockquote)) {
    max-width: 75ch;
  }

  /* Quotes and sayings take the entry's own color, from --dot-color (red on
     Blood Magic, cyan on Frost Magic). A tinted bar on the left, a faint wash
     behind, and italic text in a lighter shade of the same color. */
  .entry-body :global(blockquote) {
    margin: 1.25rem 0;
    padding: 0.35rem 1rem;
    border-left: 3px solid color-mix(in srgb, var(--dot-color) 75%, transparent);
    border-radius: 0 0.25rem 0.25rem 0;
    background: color-mix(in srgb, var(--dot-color) 8%, transparent);
  }

  .entry-body :global(blockquote p) {
    margin: 0;
    padding: 0;
    font-style: italic;
    color: color-mix(in srgb, var(--dot-color) 70%, white);
  }

  .fade-background-up {
    background: linear-gradient(to top, var(--color-background-900), transparent 100%);
    border-radius: 20px;
  }
</style>
