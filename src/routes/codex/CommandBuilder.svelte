<script lang="ts">
  import type { CatalogMod, CommandVariant } from '$lib/command-catalog';
  import { fields, preview, type PlayerCommand } from '$lib/codex/player-commands';

  let {
    command,
    mod,
    variant,
    copy,
    copied,
  }: {
    command: PlayerCommand;
    mod: CatalogMod;
    variant: CommandVariant;
    copy: (text: string, key: string) => void;
    copied: string;
  } = $props();

  let input = $state<Record<string, string>>({});
  const key = $derived(`${command.id}:${variant.index}`);
  const params = $derived(fields(command, variant, input.race));
  const result = $derived(preview(mod, command, { ...variant, params }, input));
</script>

<div class="grid gap-3 py-3">
  {#if command.variants.length > 1}
    <div class="text-sm text-tprimary-300">{variant.description || variant.usage}</div>
  {/if}
  {#if params.length}
    <div class="grid gap-3 [grid-template-columns:repeat(auto-fit,minmax(min(100%,12rem),1fr))]">
      {#each params as param (param.name)}
        <label class="flex min-w-0 flex-col gap-1">
          <span class="flex items-baseline justify-between gap-2">
            <span class="font-mono text-sm text-tprimary-100">{param.name}</span>
            <span class="text-xs text-tprimary-400">{param.required ? 'Required' : 'Optional'}</span>
          </span>
          {#if param.type === 'bool' || (command.id === 'sovutilities:sov:onboardrace' && param.values) || command.id === 'keys:keys:list'}
            <select
              class="field"
              value={input[param.name] ?? ''}
              onchange={(e) => {
                if (param.name === 'race') input = {};
                input[param.name] = e.currentTarget.value;
              }}
            >
              <option value="">Choose {param.name}</option>
              {#each param.values ?? ['true', 'false'] as value}
                <option {value}>{value}</option>
              {/each}
            </select>
          {:else}
            {@const list = `${key}:${param.name}`.replaceAll(' ', '-')}
            <input
              class="field"
              autocomplete="off"
              spellcheck="false"
              placeholder={param.placeholder ?? (param.defaultValue != null && param.defaultValue !== '' ? `Default ${param.defaultValue}` : param.type)}
              bind:value={input[param.name]}
              list={param.values?.length ? list : undefined}
            />
            {#if param.values?.length}
              <datalist id={list}>
                {#each param.values as value}
                  <option {value}></option>
                {/each}
              </datalist>
            {/if}
          {/if}
          {#if param.description}<span class="text-xs leading-relaxed text-tprimary-400">{param.description}</span>{/if}
        </label>
      {/each}
    </div>
  {/if}
  <div class="flex flex-wrap items-center gap-2 rounded border border-tprimary-900/40 bg-black/40 p-2">
    <output class="min-w-32 flex-1 break-all px-1 font-mono text-sm text-gold-200">{result.text}</output>
    {#if params.length}
      <button class="cursor-pointer px-2 text-xs text-tprimary-400 hover:text-tprimary" onclick={() => (input = {})}>Reset</button>
    {/if}
    <button
      disabled={!!result.problem}
      class="flex cursor-pointer items-center gap-1.5 rounded border border-gold-700/60 bg-gold-900/30 px-3 py-1.5 text-sm text-gold-200 hover:bg-gold-800/50 disabled:cursor-not-allowed disabled:opacity-40"
      onclick={() => copy(result.text, key)}
    >
      <i class="mdi {copied === key ? 'mdi-check' : 'mdi-content-copy'}"></i>
      {copied === key ? 'Copied' : 'Copy'}
    </button>
  </div>
  {#if result.problem}
    <span class="text-xs text-tprimary-300">{result.problem}</span>
  {/if}
</div>

<style>
  .field {
    border: 1px solid color-mix(in srgb, var(--color-tprimary-900) 40%, transparent);
    background: var(--color-background-900);
    color: var(--color-tprimary-100);
    padding: 0.45rem 0.65rem;
    border-radius: 0.3rem;
    font-size: 0.875rem;
    width: 100%;
  }
  .field:focus {
    outline: 1px solid var(--color-gold-500);
  }
</style>
