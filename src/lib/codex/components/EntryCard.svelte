<script lang="ts">
  import type { CodexEntry } from '$lib/codex/types';
  import { getTheme } from '$lib/codex/colorThemes';
  import { orgSvgs } from '$lib/codex/orgSvgs';

  let {
    entry,
    featured = false,
    onclick,
  }: {
    entry: CodexEntry;
    featured?: boolean;
    onclick?: () => void;
  } = $props();

  let theme = $derived(getTheme(entry.colorKey ?? 'slate'));
  // entry.icon is either a key into the org SVG map or an mdi icon name.
  let orgSvg = $derived(entry.icon ? orgSvgs[entry.icon] : undefined);
</script>

{#if featured}
  <!-- Wide hero card, ported from the featured nation block on the season 3 page. -->
  <div class="mb-6" style="filter: drop-shadow(0 0 1.5px #92400e) drop-shadow(0 0 1.5px #92400e);">
    <button
      {onclick}
      class="w-full cursor-pointer group text-left"
      style="clip-path: polygon(0% 0%, 21% 0%, 26% 16px, 74% 16px, 79% 0%, 100% 0%, 100% 100%, 79% 100%, 74% calc(100% - 16px), 26% calc(100% - 16px), 21% 100%, 0% 100%);"
    >
      <div class="bg-linear-to-r from-black/80 via-gold-700/50 to-black/80 p-6 flex items-center gap-6 transition-all group-hover:brightness-125">
        <div class="min-w-16 h-16 rounded-full bg-background-900/50 flex items-center justify-center text-2xl font-cinzel font-bold {theme.accent} ring-2 {theme.border}">
          <span style="font-family: 'Eagle Lake', serif; font-size: 2em;">{entry.name.charAt(0)}</span>
        </div>
        <div class="flex-1 text-center">
          <div class="text-2xl font-cinzel font-bold text-tprimary">{entry.name}</div>
          {#if entry.tagline}
            <div class="text-base text-tprimary-400 italic">{entry.tagline}</div>
          {/if}
        </div>
        <div class="min-w-16 h-16 rounded-full bg-background-900/50 flex items-center justify-center text-2xl font-cinzel font-bold {theme.accent} ring-2 {theme.border}">
          <span style="font-family: 'Eagle Lake', serif; font-size: 2em;">{entry.name.charAt(0)}</span>
        </div>
      </div>
    </button>
  </div>
{:else}
  <button {onclick} class="w-full h-full rounded-lg border-2 overflow-hidden cursor-pointer group text-left {theme.border} hover:brightness-125 transition-all">
    <div class="bg-linear-to-r {theme.gradient} h-full p-4 flex items-center gap-4 transition-all group-hover:brightness-125">
      <div class="org-icon min-w-12 h-12 rounded-full bg-background-900/50 flex items-center justify-center {theme.accent}">
        {#if orgSvg}
          {@html orgSvg}
        {:else if entry.icon}
          <i class="mdi mdi-{entry.icon} text-2xl"></i>
        {:else}
          <span class="text-xl font-cinzel font-bold">{entry.name.charAt(0)}</span>
        {/if}
      </div>
      <div class="flex-1">
        <div class="text-xl font-cinzel font-bold text-tprimary">{entry.name}</div>
        {#if entry.tagline}
          <div class="text-base text-tprimary-400 italic">{entry.tagline}</div>
        {/if}
        {#if entry.blurb}
          <div class="text-sm text-tprimary-500 mt-1 leading-snug">{entry.blurb}</div>
        {/if}
      </div>
      <div class="text-tprimary-500 text-lg">
        <i class="mdi mdi-chevron-right text-xl"></i>
      </div>
    </div>
  </button>
{/if}

<style>
  .org-icon :global(svg) {
    width: 36px;
    height: 36px;
  }

  .org-icon :global(svg [fill='#ffffff']) {
    fill: currentColor;
  }

  .org-icon :global(svg [stroke='#ffffff']) {
    stroke: currentColor;
  }
</style>
