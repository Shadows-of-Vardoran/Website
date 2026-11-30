<script lang="ts" module>
  export interface TocHeading {
    text: string;
    level: number;
    el: HTMLElement;
  }

  // Reads the headings with an id from rendered markdown. useMarked gives every
  // markdown heading an id, so raw HTML headings without one stay out of the list.
  export function extractTocHeadings(root: HTMLElement): TocHeading[] {
    const result: TocHeading[] = [];
    root.querySelectorAll<HTMLElement>('h1[id], h2[id], h3[id], h4[id]').forEach((el) => {
      const text = el.textContent?.trim() ?? '';
      if (!text) return;
      result.push({ text, level: Number(el.tagName.slice(1)), el });
    });
    return result;
  }
</script>

<script lang="ts">
  // Table of contents for one Codex article. The 'sidebar' variant is the
  // sticky right column on wide screens. The 'drawer' variant is a button that
  // opens a side drawer on narrow screens. The Codex content panel is its own
  // scroll container, so both variants scroll scrollElement, not the window.
  let {
    headings,
    scrollElement,
    variant,
  }: {
    headings: TocHeading[];
    scrollElement: HTMLElement | null;
    variant: 'sidebar' | 'drawer';
  } = $props();

  const SCROLL_OFFSET = 16;

  let active = $state<HTMLElement | null>(null);
  let drawerOpen = $state(false);

  let minLevel = $derived(headings.reduce((min, h) => Math.min(min, h.level), 6));

  function offsetInContainer(container: HTMLElement, el: HTMLElement): number {
    return el.getBoundingClientRect().top - container.getBoundingClientRect().top + container.scrollTop;
  }

  function scrollToHeading(h: TocHeading) {
    const container = scrollElement;
    if (!container) return;
    active = h.el;
    container.scrollTo({ top: Math.max(0, offsetInContainer(container, h.el) - SCROLL_OFFSET), behavior: 'smooth' });
    drawerOpen = false;
  }

  function updateActive() {
    const container = scrollElement;
    if (!container) return;
    let current: HTMLElement | null = headings[0]?.el ?? null;
    for (const h of headings) {
      if (offsetInContainer(container, h.el) <= container.scrollTop + 100) current = h.el;
    }
    // At the bottom of the panel, the last headings cannot reach the top, so the last one is active.
    if (headings.length > 0 && container.scrollTop + container.clientHeight >= container.scrollHeight - 2) current = headings[headings.length - 1].el;
    active = current;
  }

  $effect(() => {
    const container = scrollElement;
    void headings;
    if (!container) return;
    updateActive();
    container.addEventListener('scroll', updateActive, { passive: true });
    return () => container.removeEventListener('scroll', updateActive);
  });

  function onkeydown(e: KeyboardEvent) {
    if (e.key === 'Escape' && drawerOpen) drawerOpen = false;
  }
</script>

<svelte:window {onkeydown} />

{#snippet list()}
  <!-- Divs, not a list, because the .marked panel styles every ul and li. -->
  <div class="flex flex-col gap-0.5">
    {#each headings as h, i (i)}
      <div style="margin-left: {(h.level - minLevel) * 12}px;">
        <button
          onclick={() => scrollToHeading(h)}
          class="block w-full text-left py-1 px-2 rounded text-sm leading-snug transition-colors cursor-pointer {active === h.el
            ? 'text-tprimary bg-background-800/40'
            : 'text-tprimary-600 hover:text-tprimary hover:bg-background-800/20'}"
        >
          {h.text}
        </button>
      </div>
    {/each}
  </div>
{/snippet}

{#if variant === 'sidebar'}
  <nav aria-label="Contents" class="rounded-lg border border-tprimary-900/30 bg-background-900/50 p-3">
    <div class="text-xs font-cinzel uppercase tracking-wider text-tprimary-500 mb-2 px-2">Contents</div>
    {@render list()}
  </nav>
{:else}
  <button
    type="button"
    onclick={() => (drawerOpen = true)}
    class="flex items-center gap-1.5 px-2.5 py-1.5 rounded border border-tprimary-900/40 bg-background-900/70 hover:bg-tprimary-900/50 text-tprimary-300 text-sm font-cinzel uppercase tracking-wider hover:text-tprimary transition-colors cursor-pointer"
    aria-expanded={drawerOpen}
  >
    <i class="mdi mdi-format-list-bulleted text-base"></i>
    <span>Contents</span>
  </button>

  {#if drawerOpen}
    <button class="fixed inset-0 z-40 bg-black/70 cursor-pointer" onclick={() => (drawerOpen = false)} aria-label="Close contents"></button>
    <nav aria-label="Contents" class="fixed top-0 right-0 bottom-0 z-50 w-72 max-w-[85vw] overflow-y-auto bg-background-900 border-l border-tprimary-900/40 p-4 shadow-xl">
      <div class="flex items-center justify-between mb-3 px-2">
        <div class="text-sm font-cinzel uppercase tracking-wider text-tprimary-500">Contents</div>
        <button type="button" onclick={() => (drawerOpen = false)} class="text-tprimary-500 hover:text-tprimary cursor-pointer" aria-label="Close contents">
          <i class="mdi mdi-close text-xl"></i>
        </button>
      </div>
      {@render list()}
    </nav>
  {/if}
{/if}
