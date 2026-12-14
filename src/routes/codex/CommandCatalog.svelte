<script lang="ts">
  import { onMount } from 'svelte';
  import { resolve } from '$app/paths';
  import { getMod } from '$lib/command-catalog';
  import { getTheme } from '$lib/codex/colorThemes';
  import { loadPlayerCommands, searchable, type PlayerCommand } from '$lib/codex/player-commands';
  import type { CodexEntry } from '$lib/codex/types';
  import { useMarked } from '$lib/useMarked';
  import CommandBuilder from './CommandBuilder.svelte';

  let {
    entry,
    commandId,
    onall,
    scrollElement,
  }: {
    entry: CodexEntry | null;
    commandId: string | null;
    onall: () => void;
    scrollElement: HTMLElement | null;
  } = $props();

  const storageKey = 'sov.codex.savedCommands';
  let catalog = $state.raw<Awaited<ReturnType<typeof loadPlayerCommands>>>();
  let failed = $state(false);
  let notes = $state('');
  const theme = $derived(getTheme(entry?.colorKey ?? 'slate'));
  let guideOpen = $state(false);
  let query = $state('');
  let modId = $state('');
  let category = $state('');
  let alphabetical = $state(false);
  let withParams = $state(false);
  let savedOnly = $state(false);
  let saved = $state<string[]>([]);
  let expanded = $state<Record<string, boolean>>({});
  let copied = $state('');
  let notice = $state('');
  let timer: ReturnType<typeof setTimeout>;
  let toolbar = $state<HTMLDivElement>();

  async function load() {
    failed = false;
    try {
      const data = await loadPlayerCommands();
      if (entry) {
        notes = await useMarked().parse(data.notes[entry.slug] ?? '');
        guideOpen = entry.slug === 'onboarding';
      }
      if (commandId) expanded[commandId] = true;
      catalog = data;
    } catch {
      failed = true;
    }
  }

  onMount(() => {
    try {
      const stored = JSON.parse(localStorage.getItem(storageKey) ?? '[]');
      if (Array.isArray(stored)) saved = stored.filter((id) => typeof id === 'string');
    } catch {
      // Storage is optional. The list still works for this visit.
    }
    void load();
    return () => clearTimeout(timer);
  });

  const rows = $derived.by(() => {
    if (!catalog) return [];
    const data = catalog;
    return data.commands
      .filter((c) => (!entry || c.topics.includes(entry.slug)) && (!commandId || c.id === commandId))
      .map((command) => {
        const mod = getMod(data, command.mod)!;
        return { command, mod, name: `.${mod.prefix} ${command.name}`, search: searchable(command, mod) };
      });
  });
  const mods = $derived(catalog?.mods.filter((m) => rows.some((row) => row.mod.id === m.id)) ?? []);
  const categories = $derived([...new Set(rows.filter((row) => !modId || row.mod.id === modId).map((row) => row.command.category))].sort());
  const tokens = $derived(query.toLowerCase().split(/\s+/).filter(Boolean));
  const filtered = $derived(
    rows.filter(
      ({ command, search }) =>
        (!modId || command.mod === modId) &&
        (!category || command.category === category) &&
        (!savedOnly || saved.includes(command.id)) &&
        (!withParams || command.variants.some((v) => v.params.length)) &&
        tokens.every((token) => search.includes(token))
    )
  );
  const groups = $derived.by(() => {
    const result = new Map<string, typeof rows>();
    for (const row of [...filtered].sort((a, b) => a.command.name.localeCompare(b.command.name))) {
      const group = alphabetical ? '' : row.command.category;
      if (!result.has(group)) result.set(group, []);
      result.get(group)!.push(row);
    }
    return [...result].sort(([a], [b]) => a.localeCompare(b));
  });
  const active = $derived(!!(query || category || modId || savedOnly || withParams));

  function top() {
    if (scrollElement && toolbar && toolbar.getBoundingClientRect().top <= scrollElement.getBoundingClientRect().top + 1) {
      toolbar.parentElement?.scrollIntoView({ block: 'start' });
    }
  }

  function clear() {
    query = category = modId = '';
    savedOnly = withParams = false;
    top();
  }

  function save(id: string) {
    saved = saved.includes(id) ? saved.filter((item) => item !== id) : [...saved, id];
    try {
      localStorage.setItem(storageKey, JSON.stringify(saved));
    } catch {
      feedback('Saved for this visit only.');
    }
  }

  function feedback(message: string, key = '') {
    notice = message;
    copied = key;
    clearTimeout(timer);
    timer = setTimeout(() => {
      notice = copied = '';
    }, 2000);
  }

  async function copy(text: string, key: string) {
    try {
      await navigator.clipboard.writeText(text);
      feedback('Copied to clipboard.', key);
    } catch {
      feedback('Copy failed. Select the text and copy it manually.');
    }
  }

  function share(command: PlayerCommand) {
    const url = new URL(resolve('/codex'), location.origin);
    url.searchParams.set('page', 'commands');
    url.searchParams.set('cmd', command.id);
    void copy(url.href, 'link:' + command.id);
  }
</script>

<div>
  {#if entry}
    <h1 class="text-4xl max-md:text-2xl font-cinzel font-bold {theme.accent} mb-1">{entry.name}</h1>
  {:else}
    <h1 class="text-3xl max-md:text-2xl font-cinzel font-bold text-tprimary mb-4">Command Catalog</h1>
  {/if}
  <div class="mb-4 flex flex-wrap items-center gap-3">
    {#if notes}
      <button class="tool" aria-expanded={guideOpen} onclick={() => (guideOpen = !guideOpen)}>
        <i class="mdi {guideOpen ? 'mdi-chevron-up' : 'mdi-chevron-down'}"></i>
        {guideOpen ? 'Hide guide' : 'Show guide'}
      </button>
    {:else if !entry}
      <div class="text-sm text-tprimary-400">Choose a command, fill in its fields, then copy it into game chat.</div>
    {/if}
    <div class="flex-1"></div>
    {#if entry || commandId}
      <button class="tool" onclick={onall}><i class="mdi mdi-view-list"></i> All commands</button>
    {:else}
      <a class="tool" href={`${resolve('/codex')}?page=commands/onboarding`}><i class="mdi mdi-account-plus-outline"></i> Onboarding</a>
    {/if}
  </div>

  {#if failed}
    <div role="alert">Could not load the commands. <button class="tool" onclick={load}>Try again</button></div>
  {:else if !catalog}
    <div class="animate-pulse text-tprimary-400" role="status">Loading commands...</div>
  {:else}
    {#if notes && guideOpen}
      <div class="entry-body mb-6 text-tprimary-200 leading-relaxed [overflow-wrap:anywhere]" style="--dot-color: {theme.accentDotVar}">{@html notes}</div>
    {/if}
    <div>
      <div bind:this={toolbar} class="sticky top-0 z-10 rounded-lg border border-tprimary-900/30 bg-background-900 p-2 shadow-lg" class:hidden={!!commandId && !notice}>
        {#if !commandId}
          <div class="flex flex-wrap gap-2">
            <label class="flex min-w-0 flex-[1_1_16rem] items-center gap-2 rounded border border-tprimary-900/60 bg-black/25 px-2.5 focus-within:border-gold-500">
              <i class="mdi mdi-magnify text-xl text-tprimary-400"></i>
              <input
                class="w-full min-w-0 bg-transparent py-2 text-sm text-tprimary outline-none"
                type="search"
                aria-label="Search commands"
                placeholder="Search commands, aliases, or parameters"
                bind:value={query}
                oninput={top}
              />
            </label>
            {#if mods.length > 1}
              <select
                class="tool min-w-0 max-sm:flex-1"
                aria-label="Mod"
                bind:value={modId}
                onchange={() => {
                  category = '';
                  top();
                }}
              >
                <option value="">All mods</option>
                {#each mods as m}<option value={m.id}>{m.name}</option>{/each}
              </select>
            {/if}
            {#if categories.length > 1}
              <select class="tool min-w-0 max-sm:flex-1" aria-label="Category" bind:value={category} onchange={top}>
                <option value="">All categories</option>
                {#each categories as name}<option value={name}>{name}</option>{/each}
              </select>
            {/if}
          </div>
          <div class="mt-2 flex flex-wrap items-center gap-1 text-xs">
            <button
              class="chip"
              aria-pressed={savedOnly}
              onclick={() => {
                savedOnly = !savedOnly;
                top();
              }}><i class="mdi mdi-star-outline"></i> Saved</button
            >
            <button
              class="chip"
              aria-pressed={withParams}
              onclick={() => {
                withParams = !withParams;
                top();
              }}><i class="mdi mdi-tune-variant"></i> With fields</button
            >
            <button
              class="chip"
              aria-pressed={alphabetical}
              onclick={() => {
                alphabetical = !alphabetical;
                top();
              }}><i class="mdi mdi-sort-alphabetical-ascending"></i> A to Z</button
            >
            {#if active}<button class="chip" onclick={clear}>Clear filters</button>{/if}
            <span class="ml-auto pr-1 text-tprimary-300 tabular-nums" aria-live="polite">{filtered.length} of {rows.length}</span>
          </div>
        {/if}
        <div role="status" class="text-center text-sm text-gold-200">{notice}</div>
      </div>
      {#each groups as [group, items] (group)}
        {#if group}
          <div class="mb-1.5 mt-5 flex items-center gap-2 px-1">
            <span class="font-cinzel text-sm font-semibold tracking-wider text-gold-300">{group}</span>
            <span class="text-xs tabular-nums text-tprimary-400">{items.length}</span>
            <span class="h-px flex-1 bg-tprimary-900/30"></span>
          </div>
        {/if}
        <div class="mt-2 divide-y divide-tprimary-900/30 rounded-lg border border-tprimary-900/40 bg-background-800/40">
          {#each items as { command, mod, name } (command.id)}
            {@const open = !!expanded[command.id]}
            {@const instant = command.variants.length === 1 && !command.variants[0].params.length}
            <div class="command" class:open>
              <div class="flex items-center gap-1 px-1.5">
                <button class="icon" aria-label={`Save ${name}`} aria-pressed={saved.includes(command.id)} onclick={() => save(command.id)}>
                  <i class="mdi {saved.includes(command.id) ? 'mdi-star text-gold-300' : 'mdi-star-outline'}"></i>
                </button>
                <button
                  class="grid min-w-0 flex-1 cursor-pointer items-center gap-x-4 gap-y-1 py-2.5 text-left lg:grid-cols-[minmax(13rem,35%)_1fr]"
                  aria-expanded={open}
                  onclick={() => (expanded[command.id] = !open)}
                >
                  <span class="flex flex-wrap items-center gap-x-2">
                    <span class="font-mono text-sm font-semibold text-tprimary-50 [overflow-wrap:anywhere]"><span class="text-gold-300">.{mod.prefix}</span> {command.name}</span>
                    {#if command.alias}<span class="font-mono text-xs text-tprimary-400">.{mod.prefix} {command.alias}</span>{/if}
                  </span>
                  <span class="text-[0.85rem] leading-snug text-tprimary-300 [overflow-wrap:anywhere]">{command.description}</span>
                </button>
                {#if instant}
                  <button class="icon" title="Copy command" aria-label={`Copy ${name}`} onclick={() => copy(name, command.id)}>
                    <i class="mdi {copied === command.id ? 'mdi-check text-green-400' : 'mdi-content-copy'}"></i>
                  </button>
                {/if}
                <button class="icon" aria-label={`${open ? 'Close' : 'Open'} ${name}`} aria-expanded={open} onclick={() => (expanded[command.id] = !open)}>
                  <i class="mdi {open ? 'mdi-chevron-up' : 'mdi-chevron-down'}"></i>
                </button>
              </div>
              {#if open}
                <div class="px-3 pb-3 md:pl-11 md:pr-5">
                  <div class="flex flex-wrap items-center gap-x-3 border-t border-tprimary-900/30 pt-2 text-xs text-tprimary-400">
                    <span>{mod.name}</span><span>{command.category}</span>
                    {#if mod.shorthands.length}<span>Prefix {mod.shorthands.map((s) => `.${s}`).join(', ')}</span>{/if}
                    <button class="chip ml-auto" onclick={() => share(command)}><i class="mdi mdi-link-variant"></i> Copy link</button>
                  </div>
                  <div class="divide-y divide-tprimary-900/40">
                    {#each command.variants as variant (variant.index)}
                      <CommandBuilder {command} {mod} {variant} {copy} {copied} />
                    {/each}
                  </div>
                  {#if command.examples.length}
                    <div class="mb-1 text-xs font-semibold uppercase tracking-wider text-tprimary-400">Examples</div>
                    {#each command.examples as example}
                      <button
                        class="flex w-full cursor-pointer items-center justify-between gap-3 py-1 text-left font-mono text-xs text-tprimary-300 hover:text-gold-200"
                        aria-label={`Copy example ${example}`}
                        onclick={() => copy(example, example)}
                      >
                        <span class="break-all">{example}</span><i class="mdi {copied === example ? 'mdi-check' : 'mdi-content-copy'}"></i>
                      </button>
                    {/each}
                  {/if}
                </div>
              {/if}
            </div>
          {/each}
        </div>
      {:else}
        <div class="flex flex-col items-center gap-3 py-12 text-sm text-tprimary-300">
          {commandId ? 'This command is unavailable.' : savedOnly ? 'No saved commands match. Use the star to save a command.' : 'No commands match these filters.'}
          <button class="tool" onclick={commandId ? onall : clear}>{commandId ? 'Browse commands' : 'Clear filters'}</button>
        </div>
      {/each}
    </div>
  {/if}
</div>

<style>
  .tool,
  .chip,
  .icon {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    gap: 0.4rem;
    cursor: pointer;
    border-radius: 0.35rem;
    color: var(--color-tprimary-300);
    text-decoration: none;
  }
  .tool {
    padding: 0.45rem 0.65rem;
    border: 1px solid color-mix(in srgb, var(--color-tprimary-900) 40%, transparent);
    background: var(--color-background-800);
    font-size: 0.85rem;
  }
  .chip {
    padding: 0.25rem 0.5rem;
  }
  .icon {
    width: 2rem;
    height: 2rem;
    color: var(--color-tprimary-500);
  }
  .tool:hover,
  .chip:hover,
  .icon:hover,
  .chip[aria-pressed='true'] {
    color: var(--color-gold-200);
    background: var(--color-background-700);
  }
  .command {
    border-left: 2px solid transparent;
  }
  .command:hover,
  .open {
    background: color-mix(in srgb, var(--color-gold-500) 4%, transparent);
  }
  .open {
    border-left-color: var(--color-gold-400);
  }
</style>
