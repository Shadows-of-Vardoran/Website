import { asset } from '$app/paths';
import { buildCommandString, commandSearchText, type CatalogCommand, type CatalogMod, type CommandParam, type CommandVariant } from '$lib/command-catalog';

export interface PlayerCommand extends CatalogCommand {
  topics: string[];
}

interface PlayerCatalog {
  mods: CatalogMod[];
  commands: PlayerCommand[];
  notes: Record<string, string>;
}

let cached: PlayerCatalog | undefined;

export async function loadPlayerCommands() {
  if (cached) return cached;
  const response = await fetch(asset('/content/codex/player-commands.json'));
  if (!response.ok) throw new Error('Command catalog unavailable');
  const catalog: PlayerCatalog = await response.json();
  catalog.commands = catalog.commands.filter((c) => c.adminOnly === false && c.variants.length && c.variants.every((v) => v.adminOnly === false));
  cached = catalog;
  return catalog;
}

export function searchable(command: PlayerCommand, mod: CatalogMod) {
  const names = [command.name, command.alias].filter(Boolean);
  const forms = [mod.prefix, ...mod.shorthands].flatMap((prefix) => names.map((name) => `.${prefix} ${name}`));
  return [commandSearchText(command), mod.name, ...forms, ...command.examples, ...command.variants.flatMap((v) => v.params.flatMap((p) => p.values ?? []))].join(' ').toLowerCase();
}

const blood = ['rogue', 'warrior', 'scholar', 'brute', 'worker'];
const raceOptions: Record<string, CommandParam[]> = {
  human: [{ name: 'bloodType', required: true, type: 'string', values: blood }],
  vampire: [],
  werewolf: [],
  talam: [
    { name: 'circle', required: true, type: 'string', values: ['sun', 'moon', 'twilight'] },
    { name: 'bloodType', required: true, type: 'string', values: blood },
  ],
  mytt: [
    { name: 'school1', required: true, type: 'string', values: ['light', 'shadow'] },
    { name: 'school2', required: true, type: 'string', values: ['storm', 'frost'] },
    { name: 'school3', required: true, type: 'string', values: ['illusion', 'chaos'] },
  ],
};

export function fields(command: CatalogCommand, variant: CommandVariant, race: string) {
  if (command.id !== 'sovutilities:sov:onboardrace') return variant.params;
  const params = [variant.params[0]];
  if (Object.hasOwn(raceOptions, race)) params.push(...raceOptions[race], { name: 'faction', type: 'string', required: false });
  return params;
}

// Chat arguments are positional. Never shift a later value into an empty slot.
export function preview(mod: CatalogMod, command: CatalogCommand, variant: CommandVariant, input: Record<string, string>) {
  const values: Record<string, string> = {};
  let problem = '';
  let laterValue = false;
  for (const param of [...variant.params].reverse()) {
    let value = input[param.name]?.trim() ?? '';
    if (!value && laterValue && param.defaultValue != null) value = String(param.defaultValue);
    if (!value) {
      if (param.required || laterValue) problem = `Enter ${param.name} first.`;
      continue;
    }
    laterValue = true;
    if (param.type === 'integer' && !/^-?\d+$/.test(value)) problem = `Use a whole number for ${param.name}.`;
    if (param.type === 'number' && !/^-?(?:\d+(?:\.\d*)?|\.\d+)$/.test(value)) problem = `Use a number for ${param.name}.`;
    if (value.includes('"') || /[\r\n]/.test(value)) problem = 'Enter plain text without quotes or line breaks.';
    values[param.name] = /\s/.test(value) ? `"${value}"` : value;
  }
  return { text: buildCommandString(mod, command, variant, values), problem };
}
