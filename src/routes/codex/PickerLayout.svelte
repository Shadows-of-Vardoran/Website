<script lang="ts">
  import { onMount } from 'svelte';
  import { fetchContent } from '$lib/fetchContent';
  import { useMarked, type WikiLinkMap } from '$lib/useMarked';
  import { getTheme } from '$lib/codex/colorThemes';
  import { applyCommandHighlight } from '$lib/codex/highlight';
  import AdvancementPoolCounter from '$lib/codex/components/AdvancementPoolCounter.svelte';
  import { groupEntries } from '$lib/codex/manifest';
  import type { CodexCollection, CodexEntry } from '$lib/codex/types';

  // Specialties style two panel layout. The entry list groups by entry group,
  // the detail panel reads {slug}.md and {slug}.leveling.md lazily. The parent
  // owns the URL, so all selection changes flow out through onnavigate.
  const { parse } = useMarked();

  let {
    collection,
    selectedSlug,
    tab,
    highlightQuery = '',
    wikiLinks,
    onnavigate,
  }: {
    collection: CodexCollection;
    selectedSlug: string | undefined;
    tab: 'description' | 'leveling';
    // Search handoff from the global search modal, the ?q= param.
    highlightQuery?: string;
    wikiLinks?: WikiLinkMap;
    onnavigate: (slug: string, tab: 'description' | 'leveling') => void;
  } = $props();

  let detailBodyEl = $state<HTMLDivElement | null>(null);
  let detailPanel = $state<HTMLDivElement>();
  let overviewReady = $state(false);

  let introHtml = $state('');
  let techHtml = $state('');
  let poolHtml = $state('');
  let dropHtml = $state('');

  interface SpecContent {
    description: string;
    leveling: string;
    hasLeveling: boolean;
  }
  let content = $state<Record<string, SpecContent | undefined>>({});

  let groups = $derived(groupEntries(collection));

  let selected = $derived(collection.entries.find((e) => e.slug === selectedSlug) ?? collection.entries[0]);
  let selectedTheme = $derived(getTheme(selected?.colorKey ?? 'slate'));
  let selectedContent = $derived(selected ? content[selected.slug] : undefined);
  let selectedGroup = $derived(collection.entryGroups?.find((g) => g.id === selected?.group));

  function groupBadge(groupId: string): string {
    if (groupId === 'magical') return 'bg-cyan-900/40 text-cyan-300';
    if (groupId === 'profession') return 'bg-amber-900/40 text-amber-300';
    return 'bg-background-700/60 text-tprimary-400';
  }

  export function scrollToDetails() {
    detailPanel?.scrollIntoView({ block: 'start' });
  }

  // The overview changes the panel position, and short loading states can
  // limit how far the page can scroll. Leave the collection landing page at the top.
  $effect(() => {
    if (selectedSlug && overviewReady && selectedContent) scrollToDetails();
  });

  function selectSpec(spec: CodexEntry) {
    if (spec.slug === selectedSlug) scrollToDetails();
    onnavigate(spec.slug, 'description');
  }

  function selectTab(nextTab: 'description' | 'leveling') {
    if (!selected) return;
    onnavigate(selected.slug, nextTab);
  }

  // Highlight the search handoff terms in the active specialty panel. The keyed
  // body element is new for each specialty, tab, and load state, so the effect
  // runs again once the new body is in the DOM. An empty query removes all marks.
  $effect(() => {
    const el = detailBodyEl;
    const query = highlightQuery;
    if (!el) return;
    applyCommandHighlight(el, query);
  });

  // Load the four collection level blocks once.
  onMount(async () => {
    const paths = [
      fetchContent(`codex/${collection.id}/_intro.md`),
      fetchContent(`codex/${collection.id}/_tech-details.md`),
      fetchContent(`codex/${collection.id}/_advancement-pool.md`),
      fetchContent(`codex/${collection.id}/_dropping.md`),
    ];
    const responses = await Promise.all(paths);
    const html = await Promise.all(responses.map((r) => (r.ok ? r.text().then((md) => parse(md, { wikiLinks })) : Promise.resolve(''))));
    [introHtml, techHtml, poolHtml, dropHtml] = html;
    overviewReady = true;
  });

  // Load the selected specialty's files on demand and cache them.
  $effect(() => {
    const slug = selected?.slug;
    if (!slug) return;
    if (content[slug]) return;
    (async () => {
      const [descRes, lvlRes] = await Promise.all([fetchContent(`codex/${collection.id}/${slug}.md`), fetchContent(`codex/${collection.id}/${slug}.leveling.md`)]);
      const [description, leveling] = await Promise.all([
        descRes.ok ? parse(await descRes.text(), { wikiLinks }) : Promise.resolve(''),
        lvlRes.ok ? parse(await lvlRes.text(), { wikiLinks }) : Promise.resolve(''),
      ]);
      content[slug] = { description, leveling, hasLeveling: lvlRes.ok };
    })();
  });
</script>

<div class="grid grid-cols-1 md:grid-cols-[1fr_380px] gap-4">
  <div>
    {#if introHtml}
      {@html introHtml}
    {/if}
  </div>
  <div class="p-5 rounded border border-tprimary-900/30 bg-background-800/60 self-start">
    <div class="text-lg font-cinzel uppercase tracking-wider text-tprimary-500 mb-3">Technical Details</div>
    {#if techHtml}
      <div class="marked text-[1.05rem]" style="--dot-color: var(--color-tprimary-500)">{@html techHtml}</div>
    {:else}
      <div class="text-tprimary-500 italic">Technical details coming soon.</div>
    {/if}
  </div>
</div>

<hr class="border-tprimary-900/30 my-6" />

<div class="p-5 rounded-lg border border-gold-700/40 bg-linear-to-br from-gold-900/15 via-background-800/40 to-background-800/40 mb-6">
  <div class="flex items-center gap-2 mb-3">
    <i class="mdi mdi-timer-sand text-2xl text-gold-300"></i>
    <div class="text-lg font-cinzel uppercase tracking-wider text-gold-300">The Advancement Pool</div>
  </div>
  {#if poolHtml}
    <div class="marked mb-4" style="--dot-color: var(--color-gold-300)">{@html poolHtml}</div>
  {:else}
    <div class="text-tprimary-500 italic mb-4">Catch-up mechanic details coming soon.</div>
  {/if}
  <AdvancementPoolCounter />
</div>

<div class="p-5 rounded-lg border border-slate-700/40 bg-linear-to-br from-slate-900/15 via-background-800/40 to-background-800/40 mb-6">
  <div class="flex items-center gap-2 mb-3">
    <i class="mdi mdi-restart text-2xl text-slate-400"></i>
    <div class="text-lg font-cinzel uppercase tracking-wider text-slate-400">Dropping a Specialty</div>
  </div>
  {#if dropHtml}
    <div class="marked" style="--dot-color: var(--color-slate-400)">{@html dropHtml}</div>
  {:else}
    <div class="text-tprimary-500 italic">Dropping a specialty details coming soon.</div>
  {/if}
</div>

<hr class="border-tprimary-900/30 my-6" />

{#if collection.entries.length > 0 && selected}
  <div class="grid grid-cols-1 md:grid-cols-[220px_minmax(0,1fr)] gap-4">
    <!-- Left: entry group lists -->
    <div class="flex flex-col gap-3">
      {#each groups as group (group.group?.id ?? '')}
        <div>
          {#if group.group}
            <div class="text-xs font-cinzel text-tprimary-500 uppercase tracking-wider mb-1.5">{group.group.name}</div>
          {/if}
          <div class="flex flex-col gap-0.5">
            {#each group.entries as spec (spec.slug)}
              {@const theme = getTheme(spec.colorKey ?? 'slate')}
              <button
                onclick={() => selectSpec(spec)}
                class="flex items-center gap-2 px-2 py-0.5 rounded text-left transition-colors cursor-pointer {selected.slug === spec.slug
                  ? 'bg-background-700/60 ' + theme.accent
                  : 'hover:bg-background-800/40'}"
              >
                {#if spec.icon}
                  <i class="mdi mdi-{spec.icon} text-lg {selected.slug !== spec.slug ? theme.accent : ''}"></i>
                {/if}
                <span class="text-base font-cinzel {selected.slug !== spec.slug ? 'text-tprimary-400 hover:text-tprimary-100' : ''}">{spec.name}</span>
              </button>
            {/each}
          </div>
        </div>
      {/each}
    </div>

    <!-- Right: Detail panel -->
    <div
      bind:this={detailPanel}
      class="marked min-w-0 scroll-mt-4 rounded-lg border {selectedTheme.border} bg-background-900/60 text-[1.125rem]"
      style="--dot-color: {selectedTheme.accentDotVar}"
    >
      <div class="flex flex-wrap items-center gap-3 px-5 pt-5 pb-0">
        {#if selected.icon}
          <i class="mdi mdi-{selected.icon} text-3xl leading-none {selectedTheme.accent}"></i>
        {/if}
        <span class="text-xl font-cinzel font-bold leading-none {selectedTheme.accent}">{selected.name}</span>
        {#if selectedGroup}
          <span class="text-xs font-cinzel uppercase tracking-wider px-2 py-0.5 rounded leading-none {groupBadge(selectedGroup.id)}">{selectedGroup.name}</span>
        {/if}
      </div>

      <div class="flex gap-0 px-5 mt-3 border-b border-tprimary-900/30" style="--tab-accent: {selectedTheme.accentDotVar}">
        <button
          onclick={() => selectTab('description')}
          class="tab-btn px-3 py-2 text-xs font-cinzel uppercase tracking-wider cursor-pointer transition-all rounded-t border border-b-0 {tab !== 'leveling'
            ? selectedTheme.border + ' text-tprimary font-bold bg-background-800/60 -mb-px'
            : 'border-transparent text-tprimary-500'}"
        >
          Description
        </button>
        {#if selectedContent?.hasLeveling}
          <button
            onclick={() => selectTab('leveling')}
            class="tab-btn px-3 py-2 text-xs font-cinzel uppercase tracking-wider cursor-pointer transition-all rounded-t border border-b-0 {tab === 'leveling'
              ? selectedTheme.border + ' text-tprimary font-bold bg-background-800/60 -mb-px'
              : 'border-transparent text-tprimary-500'}"
          >
            Leveling
          </button>
        {/if}
      </div>

      <!-- Keyed so a content change replaces the whole body element. The search
           highlight edits the text nodes inside, and Svelte must not update an
           {@html} block in place after that. -->
      {#key `${selected.slug}:${tab}:${selectedContent ? 'ready' : 'loading'}`}
        <div bind:this={detailBodyEl} class="p-5 [overflow-wrap:anywhere]">
          {#if tab === 'leveling' && selectedContent && selectedContent.hasLeveling}
            {#if selectedContent.leveling}
              {@html selectedContent.leveling}
            {:else}
              <div class="text-tprimary-500 italic">Leveling requirements coming soon.</div>
            {/if}
          {:else if selectedContent === undefined}
            <div class="text-tprimary-500 italic animate-pulse">Loading specialty...</div>
          {:else if selectedContent.description}
            {@html selectedContent.description}
          {:else}
            <div class="text-tprimary-500 italic">Specialty details coming soon.</div>
          {/if}
        </div>
      {/key}
    </div>
  </div>
{:else}
  <div class="text-tprimary-500 italic p-4">Specialty information coming soon.</div>
{/if}

<style>
  .tab-btn:hover {
    color: var(--tab-accent);
    background-color: color-mix(in srgb, var(--color-background-800) 50%, transparent);
  }
</style>
