<script lang="ts">
  import EntryCard from '$lib/codex/components/EntryCard.svelte';
  import type { ResolvedEntry } from '$lib/codex/manifest';
  import type { CodexCollection, CodexEntry } from '$lib/codex/types';

  // Cards for an entry's related list. related holds references that already
  // resolved, see resolveEntryRefs in manifest.ts. Renders nothing when empty.
  let { related, onentry }: { related: ResolvedEntry[]; onentry: (c: CodexCollection, e: CodexEntry) => void } = $props();
</script>

{#if related.length > 0}
  <section class="mt-10">
    <div class="text-lg font-cinzel uppercase tracking-wider text-tprimary-500 mb-3">Related</div>
    <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
      {#each related as r (`${r.collection.id}/${r.entry.slug}`)}
        <EntryCard entry={r.entry} onclick={() => onentry(r.collection, r.entry)} />
      {/each}
    </div>
  </section>
{/if}
