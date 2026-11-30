<script lang="ts">
  import { onMount } from 'svelte';
  import { fetchContent } from '$lib/fetchContent';
  import { useMarked, type WikiLinkMap } from '$lib/useMarked';
  import EntryCard from '$lib/codex/components/EntryCard.svelte';
  import { groupEntries } from '$lib/codex/manifest';
  import type { CodexCollection, CodexEntry } from '$lib/codex/types';

  // Collection landing view. Shows the description, the optional _intro.md
  // block, and the entry cards, under entry group headings when the
  // collection has entryGroups. The parent remounts this component when the
  // collection changes, so onMount handles the loading.
  let {
    collection,
    wikiLinks,
    onentry,
  }: {
    collection: CodexCollection;
    wikiLinks?: WikiLinkMap;
    onentry: (c: CodexCollection, e: CodexEntry) => void;
  } = $props();

  const { parse } = useMarked();
  let descriptionHtml = $state('');
  let introHtml = $state('');

  onMount(async () => {
    const [description, introRes] = await Promise.all([
      collection.description ? parse(collection.description, { wikiLinks }) : Promise.resolve(''),
      fetchContent(`codex/${collection.id}/_intro.md`),
    ]);
    descriptionHtml = description;
    if (introRes.ok) introHtml = await parse(await introRes.text(), { wikiLinks });
  });
</script>

<!-- Featured cards first, then the two column grid, then the wide cards. -->
{#snippet cards(entries: CodexEntry[])}
  {@const rest = entries.filter((e) => !e.featured && !e.wide)}
  {#each entries.filter((e) => e.featured) as entry (entry.slug)}
    <EntryCard {entry} featured onclick={() => onentry(collection, entry)} />
  {/each}
  {#if rest.length > 0}
    <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
      {#each rest as entry (entry.slug)}
        <EntryCard {entry} onclick={() => onentry(collection, entry)} />
      {/each}
    </div>
  {/if}
  {#each entries.filter((e) => e.wide) as entry (entry.slug)}
    <div class="mt-4">
      <EntryCard {entry} onclick={() => onentry(collection, entry)} />
    </div>
  {/each}
{/snippet}

<section class="scroll-mt-8">
  <div class="fade-background-up p-4 rounded-lg">
    <h1 class="text-3xl max-md:text-2xl font-cinzel font-bold text-tprimary mb-4">{collection.name}</h1>
    {#if descriptionHtml}
      <div class="mb-6">{@html descriptionHtml}</div>
    {/if}
    {#if introHtml}
      <div class="mb-6">{@html introHtml}</div>
    {/if}

    {#each groupEntries(collection) as g (g.group?.id ?? '')}
      {#if g.group}
        <h2 class="text-xl font-cinzel font-bold uppercase tracking-wider text-tprimary-400 mt-8 mb-3 first:mt-0">{g.group.name}</h2>
      {/if}
      {@render cards(g.entries)}
    {/each}
    {#if collection.entries.length === 0}
      <div class="flex items-center gap-3 p-4 rounded-lg border border-dashed border-tprimary-900/40 text-tprimary-500 italic">
        <i class="mdi mdi-feather text-2xl not-italic text-tprimary-700"></i>
        <span>The scribes are still at work on this collection. Check back soon.</span>
      </div>
    {/if}
  </div>
</section>

<style>
  .fade-background-up {
    background: linear-gradient(to top, var(--color-background-900), transparent 100%);
    border-radius: 20px;
  }
</style>
