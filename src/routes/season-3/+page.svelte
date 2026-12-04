<script lang="ts">
  import { onMount } from 'svelte';
  import { goto } from '$app/navigation';
  import { resolve } from '$app/paths';
  import { CODEX_PUBLIC } from '$lib/codex/launch';
  import Season3Page from './Season3Page.svelte';

  // Before the Codex launch, this route shows the old Season 3 page. After the
  // launch, the page is retired and old links redirect to the Codex. Old links
  // used a section hash, so each hash goes to the matching Codex page.
  const HASH_TO_PAGE: Record<string, string> = {
    nations: 'nations',
    religions: 'religions',
    organizations: 'organizations',
    'playable-races': 'races',
    citizenship: 'systems/citizenship',
    specialties: 'specialties',
    magic: 'systems/magic',
    'mortality-contract': 'systems/mortality-contract',
    'magic-tech-ceiling': 'systems/rp-limitations',
    'world-particulars': 'systems/world-particulars',
    commands: 'commands',
    faq: 'systems/faq',
  };

  onMount(() => {
    if (!CODEX_PUBLIC) return;
    const target = HASH_TO_PAGE[window.location.hash.slice(1)];
    const codex = resolve('/codex');
    goto(target ? `${codex}?page=${target}` : codex, { replaceState: true });
  });
</script>

{#if CODEX_PUBLIC}
  <div class="flex items-center justify-center h-64">
    <div class="text-tprimary-500 font-cinzel text-lg animate-pulse">The Season 3 page has moved to the Codex...</div>
  </div>
{:else}
  <Season3Page />
{/if}
