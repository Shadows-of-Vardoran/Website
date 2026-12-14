import { applyOverrides } from '../src/lib/command-overrides.js';

// Guide URLs predate the mod categories. Some guides cover several categories
// and a command can be useful in more than one guide.
const topics = {
  onboarding: ['Onboarding'],
  character: ['Specialties', 'Followers', 'Tokens', 'race', 'onboard status', 'onboard info'],
  locate: ['Locate'],
  abilities: ['Spells', 'Abilities'],
  forms: ['Shapeshift'],
  crafting: ['Crafting'],
  vblood: ['VBlood', 'VBlood Sharing'],
  anonymity: ['Player Toggles'],
  emotes: ['Emotes and Misc', 'Entity', 'Teleport', 'Penumbra', 'weapon emote', 'hideweapons', 'showweapons', 'mirror', 'power reset', 'buff refresh'],
  mortality: ['Mortality', 'Blood'],
  'mytt-blood': ['Consume'],
  ritualism: ['Buffs'],
  doctor: ['Doctor', 'treat'],
};

// These commands check permissions inside the handler, after parsing arguments.
// Keep only the player syntax. In .sign list the first argument is positional.
function playerSyntax(command, variant) {
  const { params } = variant;
  switch (command.id) {
    case 'sovutilities:sov:onboard info':
      variant.description = command.description = 'Show your onboarding details.';
      variant.params = [];
      variant.usage = '.sov onboard info';
      break;
    case 'sovutilities:sov:vblood shareable':
      variant.params = params.filter((p) => p.name !== 'playerName');
      variant.usage = '.sov vblood shareable [page=1]';
      break;
    case 'keys:keys:list':
      variant.description = command.description = 'List your keys or the keys issued by your clan.';
      params[0].description = 'Use mine for your keys or clan if you own the clan.';
      params[0].values = ['mine', 'clan'];
      break;
    case 'signs:sign:list':
      params[0].description = 'Enter your name before the page number. Only your own signs are listed.';
      break;
    case 'sovutilities:sov:onboardspecialties':
      for (const param of params) param.values = param.values?.filter((v) => !['mutant', 'corruption'].includes(v));
      break;
  }
}

export function playerCatalog(source, overrides, guides) {
  applyOverrides(source, overrides);
  const commands = [];
  for (const command of source.commands) {
    // The generator marks the whole group adminOnly if ANY overload is admin.
    const variants = command.variants.filter((v) => v.adminOnly === false);
    if (!variants.length) continue;
    if (command.adminOnly !== false && !command.variants.some((v) => v.adminOnly === true)) continue;
    if (variants.length !== command.variants.length) {
      command.description = variants[0].description;
      command.examples = [];
    }
    command.adminOnly = false;
    command.variants = variants;
    command.topics = guides.filter((g) => (topics[g.slug] ?? [g.name]).some((key) => key === command.category || key === command.name)).map((g) => g.slug);
    for (const variant of variants) playerSyntax(command, variant);
    commands.push(command);
  }
  const mods = source.mods.filter((m) => commands.some((c) => c.mod === m.id));
  return { commands, mods, notes: {} };
}

// Keep the original guide sources while using the generated signatures instead
// of stale tables. Carry examples forward only for commands still in the catalog.
export function addGuide(catalog, slug, markdown) {
  const [body, examples = ''] = markdown.split(/^## Examples\s*$/m);
  const notes = body
    .replace(/^\|.*$/gm, '')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
  catalog.notes[slug] = notes;
  const commands = catalog.commands.filter((c) => c.topics.includes(slug));
  for (const command of commands) {
    const mod = catalog.mods.find((m) => m.id === command.mod);
    const name = `.${mod.prefix} ${command.name}`;
    if (!command.description) {
      const row = body.split('\n').find((line) => line.startsWith('| `' + name + '`') || line.startsWith('| `' + name + ' '));
      command.description = row?.split('|')[2]?.trim() || null;
    }
    for (const [, example] of examples.matchAll(/^\| `([^`]+)`/gm)) {
      if (example !== name && !example.startsWith(name + ' ')) continue;
      if (commands.some((other) => other.name.length > command.name.length && example.startsWith(`.${mod.prefix} ${other.name}`))) continue;
      if (!command.examples.includes(example)) command.examples.push(example);
    }
  }
  return notes;
}

export function commandEntries(catalog, collection) {
  return catalog.commands.map((c) => {
    const mod = catalog.mods.find((m) => m.id === c.mod);
    return {
      id: `command/${c.id}`,
      url: `/codex?page=${collection.id}&cmd=${encodeURIComponent(c.id)}`,
      title: `.${mod.prefix} ${c.name}`,
      aliases: c.alias ? [`.${mod.prefix} ${c.alias}`, c.alias] : [],
      tagline: c.description ?? '',
      collection: collection.id,
      collectionName: collection.name,
      headings: `${mod.name} ${c.category}`,
      text: [...c.variants.flatMap((v) => [v.usage, v.description, ...v.params.flatMap((p) => [p.description, ...(p.values ?? [])])]), ...c.examples].filter(Boolean).join(' '),
    };
  });
}
