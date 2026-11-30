<script lang="ts">
  import { getTheme } from '$lib/codex/colorThemes';
  import type { CodexCollection, CodexEntry, CodexManifest } from '$lib/codex/types';

  // Left navigation. Collections expand to list their entries. The header
  // navigates to the collection view, the chevron only toggles the group.
  // Below the lg breakpoint the sidebar renders as a fixed drawer and the
  // parent controls visibility through the open prop.
  let {
    manifest,
    activeCollection,
    activeEntry,
    open = false,
    onhome,
    oncollection,
    onentry,
  }: {
    manifest: CodexManifest;
    activeCollection: CodexCollection | null;
    activeEntry: CodexEntry | null;
    open?: boolean;
    onhome: () => void;
    oncollection: (c: CodexCollection) => void;
    onentry: (c: CodexCollection, e: CodexEntry) => void;
  } = $props();

  let expanded = $state<Record<string, boolean>>({});

  $effect(() => {
    if (activeCollection) expanded[activeCollection.id] = true;
  });

  function toggle(id: string) {
    expanded[id] = !expanded[id];
  }
</script>

<aside
  class="{open
    ? 'flex'
    : 'hidden'} lg:flex flex-col w-60 shrink-0 border-r border-tprimary-900/30 bg-background-900/40 max-lg:fixed max-lg:inset-y-0 max-lg:left-0 max-lg:z-50 max-lg:w-72 max-lg:border-r-2 max-lg:bg-background-900 max-lg:shadow-2xl"
>
  <nav class="flex-1 min-h-0 overflow-y-auto p-3 pt-4 scrollbar-hidden">
    <button
      onclick={onhome}
      class="flex items-center gap-2 w-full px-2 py-1.5 rounded text-left text-sm font-cinzel uppercase tracking-wider transition-colors cursor-pointer {!activeCollection
        ? 'text-tprimary bg-background-800/40'
        : 'text-tprimary-500 hover:text-tprimary hover:bg-background-800/20'}"
    >
      <i class="mdi mdi-home-outline text-base"></i>
      <span>Codex Home</span>
    </button>

    <div class="mt-3 flex flex-col gap-0.5">
      {#each manifest.collections as c (c.id)}
        {@const theme = getTheme(c.colorKey ?? 'slate')}
        {@const isActive = activeCollection?.id === c.id}
        <div class="flex items-center rounded transition-colors {isActive ? 'bg-background-800/40' : 'hover:bg-background-800/20'}">
          <button onclick={() => oncollection(c)} class="flex items-center gap-2 flex-1 min-w-0 px-2 py-1.5 text-left cursor-pointer">
            {#if c.icon}
              <i class="mdi mdi-{c.icon} text-base {isActive ? theme.accent : 'text-tprimary-600'}"></i>
            {/if}
            <span class="text-sm font-cinzel uppercase tracking-wider truncate {isActive ? 'text-tprimary' : 'text-tprimary-400 hover:text-tprimary-100'}">{c.name}</span>
          </button>
          <button
            onclick={() => toggle(c.id)}
            aria-label={expanded[c.id] ? `Collapse ${c.name}` : `Expand ${c.name}`}
            class="px-2 py-1.5 cursor-pointer text-tprimary-600 hover:text-tprimary transition-colors"
          >
            <i class="mdi {expanded[c.id] ? 'mdi-chevron-down' : 'mdi-chevron-right'} text-base"></i>
          </button>
        </div>
        {#if expanded[c.id]}
          <div class="flex flex-col gap-0.5 pl-4 ml-2 my-0.5 border-l border-tprimary-900/30">
            {#each c.entries as e (e.slug)}
              {@const entryActive = isActive && activeEntry?.slug === e.slug}
              <button
                onclick={() => onentry(c, e)}
                class="block w-full text-left px-2 py-0.5 rounded text-sm transition-colors cursor-pointer truncate {entryActive
                  ? 'text-tprimary bg-background-700/60 font-semibold'
                  : 'text-tprimary-500 hover:text-tprimary-100 hover:bg-background-800/30'}"
              >
                {e.name}
              </button>
            {/each}
          </div>
        {/if}
      {/each}
    </div>
  </nav>
</aside>
