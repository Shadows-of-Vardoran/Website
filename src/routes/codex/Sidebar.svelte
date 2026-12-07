<script lang="ts">
  import { slide } from 'svelte/transition';
  import { getTheme } from '$lib/codex/colorThemes';
  import { collectionsByGroup, groupEntries } from '$lib/codex/manifest';
  import type { CodexCollection, CodexEntry, CodexManifest } from '$lib/codex/types';

  // Left navigation. Collections sit under group headings and expand to list
  // their entries, with entry group subheadings when the collection has them.
  // Only the active collection opens by default. The whole header toggles
  // the dropdown. The first item in each dropdown, Overview, opens the
  // collection view.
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

  let sections = $derived(collectionsByGroup(manifest));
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
    : 'hidden'} lg:flex relative flex-col w-60 shrink-0 border-r border-tprimary-900/30 bg-background-900/40 max-lg:fixed max-lg:inset-y-0 max-lg:left-0 max-lg:z-50 max-lg:w-72 max-lg:border-r-2 max-lg:bg-background-900 max-lg:shadow-2xl"
>
  <nav class="flex-1 min-h-0 overflow-y-auto p-3 pt-4 scrollbar-hidden">
    <button
      onclick={onhome}
      class="flex items-center gap-2.5 w-full px-2 py-1.5 rounded text-left text-sm font-cinzel uppercase tracking-wider transition-colors cursor-pointer {!activeCollection
        ? 'text-tprimary bg-background-800/40'
        : 'text-tprimary-500 hover:text-tprimary hover:bg-background-800/20'}"
    >
      <span class="flex items-center justify-center w-6 h-6 rounded-md bg-background-700/50 shrink-0 transition-colors {!activeCollection ? 'text-tprimary' : 'text-tprimary-600'}">
        <i class="mdi mdi-home-outline text-sm"></i>
      </span>
      <span>Codex Home</span>
    </button>

    {#each sections as section (section.group.id)}
      <div class="mt-5 mb-1.5 px-2 text-[0.7rem] font-cinzel font-bold uppercase tracking-[0.2em] text-tprimary-700 select-none">{section.group.name}</div>
      <div class="flex flex-col gap-1">
        {#each section.collections as c (c.id)}
          {@const theme = getTheme(c.colorKey ?? 'slate')}
          {@const isActive = activeCollection?.id === c.id}
          {@const overviewActive = isActive && !activeEntry}
          <div>
            <!-- The whole header toggles the dropdown. The collection page
                 itself opens from the Overview item inside the dropdown. -->
            <button
              onclick={() => toggle(c.id)}
              aria-expanded={!!expanded[c.id]}
              class="group/col flex items-center gap-2.5 w-full px-2 py-1.5 rounded text-left cursor-pointer transition-colors {isActive
                ? 'bg-background-800/40'
                : 'hover:bg-background-800/20'}"
            >
              <span class="flex items-center justify-center w-6 h-6 rounded-md bg-background-700/50 shrink-0 {theme.accent}">
                <i class="mdi mdi-{c.icon ?? 'book-outline'} text-sm"></i>
              </span>
              <span
                class="flex-1 min-w-0 text-sm font-cinzel uppercase tracking-wider truncate {isActive ? 'text-tprimary' : 'text-tprimary-400 group-hover/col:text-tprimary-100'}"
                >{c.name}</span
              >
              <!-- inline-block, because a rotate has no effect on an inline element. -->
              <i
                class="mdi mdi-chevron-right inline-block text-base leading-none text-tprimary-600 group-hover/col:text-tprimary transition-transform duration-200 {expanded[c.id]
                  ? 'rotate-90'
                  : ''}"
                aria-hidden="true"
              ></i>
            </button>
            {#if expanded[c.id]}
              <div class="flex flex-col gap-0.5 pl-4 ml-2 my-0.5 border-l border-tprimary-900/30" transition:slide|local={{ duration: 180 }}>
                <!-- Dropdown items pull back over the list's left padding, so the
                     highlight runs flush to the bar on the left and covers the
                     icon. The extra left padding keeps the names aligned with the
                     subgroup headings. The accent sits on the right edge. -->
                <button
                  onclick={() => oncollection(c)}
                  class="block -ml-4 w-[calc(100%+1rem)] text-left pl-[1.625rem] pr-2.5 py-1 rounded-r text-sm transition-all cursor-pointer truncate {overviewActive
                    ? 'text-tprimary bg-background-700/60 font-semibold'
                    : 'text-tprimary-500 hover:text-tprimary-100 hover:bg-background-800/30'}"
                  style={overviewActive ? `box-shadow: inset -2px 0 0 0 ${theme.accentDotVar}` : ''}
                >
                  Overview
                </button>
                {#each groupEntries(c) as g (g.group?.id ?? '')}
                  {#if g.group}
                    <div class="px-2.5 pt-2 pb-0.5 text-[0.65rem] font-cinzel uppercase tracking-wider text-tprimary-700 select-none">{g.group.name}</div>
                  {/if}
                  {#each g.entries as e (e.slug)}
                    {@const entryActive = isActive && activeEntry?.slug === e.slug}
                    {@const showIcon = c.sidebarIcons && e.icon}
                    {@const entryTheme = showIcon ? getTheme(e.colorKey ?? c.colorKey ?? 'slate') : theme}
                    <!-- The icon is drawn over the button's left padding, outside
                         its truncation, so entry names stay aligned with the
                         subgroup heading above them. -->
                    <div class="relative group/entry -ml-4">
                      {#if showIcon}
                        <i
                          class="mdi mdi-{e.icon} absolute left-1.5 top-1/2 -translate-y-1/2 text-sm leading-none pointer-events-none transition-opacity {entryTheme.accent} {entryActive
                            ? 'opacity-100'
                            : 'opacity-70 group-hover/entry:opacity-100'}"
                          aria-hidden="true"
                        ></i>
                      {/if}
                      <button
                        onclick={() => onentry(c, e)}
                        class="block w-full text-left pl-[1.625rem] pr-2.5 py-1 rounded-r text-sm transition-all cursor-pointer truncate {entryActive
                          ? 'text-tprimary bg-background-700/60 font-semibold'
                          : 'text-tprimary-500 hover:text-tprimary-100 hover:bg-background-800/30'}"
                        style={entryActive ? `box-shadow: inset -2px 0 0 0 ${entryTheme.accentDotVar}` : ''}
                      >
                        {e.name}
                      </button>
                    </div>
                  {/each}
                {/each}
              </div>
            {/if}
          </div>
        {/each}
      </div>
    {/each}
  </nav>

  <div class="pointer-events-none absolute inset-x-0 bottom-0 h-16 z-10 fade-bottom"></div>
</aside>

<style>
  .fade-bottom {
    background: linear-gradient(to bottom, transparent, var(--color-background-900));
  }
</style>
