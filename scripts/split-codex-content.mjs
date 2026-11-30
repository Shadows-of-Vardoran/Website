// Splits the Season 3 content into the Codex content tree.
//
// Reads only from static/content/season-3/ and writes only to static/content/codex/.
// It never modifies or deletes anything under static/content/season-3/.
// Idempotent: rerunning overwrites its own output.
//
// Run with: node scripts/split-codex-content.mjs
//
// Plan reference: C:\Users\Fryke\.opencode\plan\sov-codex-overhaul.md (sections 4.2, 4.3, 5.1 to 5.4)

import { promises as fs } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const CONTENT_ROOT = path.resolve(__dirname, '../static/content');
const SRC = path.join(CONTENT_ROOT, 'season-3');
const OUT = path.join(CONTENT_ROOT, 'codex');

// Season status banner text, copied verbatim from src/routes/season-3/+page.svelte.
const STATUS_NOTE = 'Season 3 has concluded. This lore carries forward into Season 4, which begins January to February. Whitelists are closed for now.';

// Rendered below the race cards on the season 3 page. Appended to the races intro.
const RACES_HYBRIDS_NOTE = 'Hybrids between the races are not allowed this season.';

// UI filler joke entry. Its section stays in the order array because the source
// still holds it, but no file is written and it is kept out of the manifest.
// Owner decision, 2026-11-29: keep it out of the Codex and do not write its file.
const FILLER_NATION_SLUG = 'i-dont-like-empty-ui-spaces';

// Slug plus the source JSON record name used to look up card metadata.
// Slugs and order come from these arrays, never from name transforms.
// Owner decision, 2026-11-29: include ranger, mutant, and corrupted (22 specialties total).
const NATIONS = [
  ['vardoran', 'Vardoran'],
  ['aetheria', 'Aetheria'],
  ['ajania', 'Ajania'],
  ['alinar', 'Alinar'],
  ['frankleburg', 'Frankleburg'],
  ['hafjallheim', 'Hafjallheim'],
  ['the-hallowed-mountains', 'The Hallowed Mountains'],
  ['lakkrah', 'Lakkrah'],
  ['norus', 'Norus'],
  ['nova-franka', 'Nova Franka'],
  ['novosvet', 'Novosvet'],
  ['omen-plateau', 'Omen Plateau'],
  ['pisciv-vol', 'Pisciv Vol'],
  ['qalidran', 'Qalidran'],
  ['suluun', "Sul'uun"],
  ['welronz', 'Welronz'],
  ['miscellaneous-regions', 'Miscellaneous Regions'],
  ['i-dont-like-empty-ui-spaces', "I don't like empty UI spaces"],
];

const RELIGIONS = [
  ['the-great-temple-of-qalidran', 'The Great Temple of Qalidran'],
  ['luntoll', 'Luntoll'],
  ['the-faith-of-the-fish', 'The Faith of the Fish'],
  ['the-drift', 'The Drift'],
  ['aetherian-tenets', 'Aetherian Tenets'],
  ['faith-of-shifting-eons', 'Faith of Shifting Eons'],
];

const ORGANIZATIONS = [
  ['church-of-luminance', 'Church of Luminance'],
  ['the-archivum', 'The Archivum'],
  ['trancendum', 'Trancendum'],
  ['noctum', 'Noctum'],
  ['vampire-hunters-guild', "Vampire Hunters' Guild"],
  ['farbane-bandits', 'Farbane Bandits'],
  ['dunley-militia', 'Dunley Militia'],
  ['venomblades', 'Venomblades'],
];

const RACES = [
  ['vampire', 'Vampire'],
  ['human', 'Human'],
  ['werewolf', 'Werewolf'],
  ['mytt', 'Mytt'],
  ['talam', 'Talam'],
];

const SPECIALTIES_MAGICAL = [
  ['blood-magic', 'Blood Magic'],
  ['unholy-magic', 'Unholy Magic'],
  ['storm-magic', 'Storm Magic'],
  ['frost-magic', 'Frost Magic'],
  ['illusion-magic', 'Illusion Magic'],
  ['chaos-magic', 'Chaos Magic'],
  ['light-magic', 'Light Magic'],
  ['shadow-magic', 'Shadow Magic'],
  ['elemental-magic', 'Elemental Magic'],
  ['druidic-magic', 'Druidic Magic'],
];

const SPECIALTIES_PROFESSION = [
  ['architect', 'Architect'],
  ['blacksmith', 'Blacksmith'],
  ['tailor', 'Tailor'],
  ['alchemy', 'Alchemy'],
  ['ritualism', 'Ritualism'],
  ['martial-arts', 'Martial Arts'],
  ['doctor', 'Doctor'],
  ['engineer', 'Engineer'],
  ['rancher', 'Rancher'],
  ['ranger', 'Ranger'],
  ['mutant', 'Mutant'],
  ['corrupted', 'Corrupted'],
];

// Tab id plus display label, from COMMAND_TABS in src/routes/season-3/+page.svelte.
const COMMAND_TABS = [
  ['onboarding', 'Onboarding'],
  ['character', 'Character'],
  ['locate', 'Locate'],
  ['abilities', 'Spells'],
  ['forms', 'Forms'],
  ['crafting', 'Crafting'],
  ['vblood', 'VBlood'],
  ['anonymity', 'Anonymity'],
  ['emotes', 'Emotes & Misc'],
  ['mortality', 'Mortality'],
  ['mytt-blood', 'Mytt Blood'],
  ['ritualism', 'Ritualism'],
  ['blacksmithing', 'Blacksmithing'],
  ['tailoring', 'Tailoring'],
  ['rancher', 'Rancher'],
  ['architect', 'Architect'],
  ['doctor', 'Doctor'],
  ['keys', 'Keys'],
  ['signs', 'Signs'],
  ['stashes', 'Stashes'],
];

// page.md section key to systems entry. Display names from plan section 5.1.
// colorKeys are placeholders that match each article's dominant accent. The owner can edit them.
const SYSTEMS = [
  ['magic', 'magic', 'Magic', 'teal'],
  ['citizenship', 'citizenship', 'Citizenship', 'sky'],
  ['mortality-contract', 'mortality-contract', 'Mortality Contract', 'red'],
  ['magic-tech-ceiling', 'rp-limitations', 'RP Limitations', 'orange'],
  ['world-particulars', 'world-particulars', 'World Particulars', 'stone'],
  ['faq', 'faq', 'Frequently Asked Questions', 'violet'],
];

const hardErrors = [];
const warnings = [];
const rewrites = [];

function splitSections(md) {
  const result = {};
  const parts = md.split(/<!--\s*section:([a-z0-9-]+)\s*-->/g);
  for (let i = 1; i < parts.length; i += 2) {
    const key = parts[i];
    const content = (parts[i + 1] || '').trim();
    if (key in result) hardErrors.push(`duplicate section key '${key}'`);
    result[key] = content;
  }
  return result;
}

function checkSections(fileName, sections, expectedKeys) {
  const expected = new Set(expectedKeys);
  const actual = new Set(Object.keys(sections));
  const missing = [...expected].filter((k) => !actual.has(k));
  const unexpected = [...actual].filter((k) => !expected.has(k));
  if (missing.length > 0) hardErrors.push(`${fileName}: missing section keys [${missing.join(', ')}]`);
  if (unexpected.length > 0) hardErrors.push(`${fileName}: unexpected section keys [${unexpected.join(', ')}]`);
}

function readJsonByName(records, fileName, name) {
  const rec = records.find((r) => r && r.name === name);
  if (!rec) throw new Error(`${fileName}: no record named '${name}'`);
  return rec;
}

// Rewrites #cmd-<tab> anchors to /codex?page=commands/<tab> and warns about any
// other internal anchor, which is left as-is for the owner to decide. Plan section 5.4.
function rewriteLinks(relPath, md) {
  let out = md;
  const commandTabIds = new Set(COMMAND_TABS.map(([id]) => id));

  // Markdown links: [text](#anchor)
  const mdLink = /\[([^\]]*)\]\(([^)]+)\)/g;
  let m;
  while ((m = mdLink.exec(md))) {
    const target = m[2].trim();
    if (target.startsWith('#cmd-')) {
      const tab = target.slice('#cmd-'.length);
      if (!commandTabIds.has(tab)) {
        warnings.push(`${relPath}: unknown command anchor '${target}' (link text '${m[1]}') left as-is`);
      }
    } else if (target.startsWith('#')) {
      warnings.push(`${relPath}: internal anchor '${target}' (link text '${m[1]}') left as-is`);
    }
  }

  // HTML hrefs: <a href="#anchor">
  const hrefLink = /href="#([^"]*)"/g;
  while ((m = hrefLink.exec(md))) {
    if (m[1].startsWith('cmd-')) {
      const tab = m[1].slice('cmd-'.length);
      if (!commandTabIds.has(tab)) {
        warnings.push(`${relPath}: unknown command anchor '#${m[1]}' in an href left as-is`);
      }
    } else {
      warnings.push(`${relPath}: internal anchor '#${m[1]}' in an href left as-is`);
    }
  }

  for (const [id] of COMMAND_TABS) {
    const occurrences = out.split(`(#cmd-${id})`).length - 1 + (out.split(`href="#cmd-${id}"`).length - 1);
    if (occurrences === 0) continue;
    out = out.split(`(#cmd-${id})`).join(`(/codex?page=commands/${id})`);
    out = out.split(`href="#cmd-${id}"`).join(`href="/codex?page=commands/${id}"`);
    rewrites.push(`${relPath}: #cmd-${id} -> /codex?page=commands/${id} (${occurrences}x)`);
  }

  return out;
}

function entryBase(slug, record, order) {
  const entry = { slug, name: record.name, order };
  if (typeof record.tagline === 'string') entry.tagline = record.tagline;
  if (typeof record.colorKey === 'string') entry.colorKey = record.colorKey;
  return entry;
}

async function readSource(name) {
  return fs.readFile(path.join(SRC, name), 'utf-8');
}

async function main() {
  const outputs = new Map(); // relative path under codex/ -> content

  // ---- Read and split every source file -------------------------------------

  const pageSections = splitSections(await readSource('page.md'));
  checkSections('page.md', pageSections, [
    'landing',
    'nations-intro',
    'religions-intro',
    'organizations-intro',
    'races-intro',
    'specialties-intro',
    'specialties-tech-details',
    'catch-up-mechanic',
    'dropping-a-specialty',
    'magic',
    'citizenship',
    'mortality-contract',
    'magic-tech-ceiling',
    'world-particulars',
    'faq',
  ]);

  const nationSections = splitSections(await readSource('nations.md'));
  checkSections(
    'nations.md',
    nationSections,
    NATIONS.map(([slug]) => slug)
  );

  const religionSections = splitSections(await readSource('religions.md'));
  checkSections(
    'religions.md',
    religionSections,
    RELIGIONS.map(([slug]) => slug)
  );

  const orgSections = splitSections(await readSource('organizations.md'));
  checkSections(
    'organizations.md',
    orgSections,
    ORGANIZATIONS.map(([slug]) => slug)
  );

  const raceSections = splitSections(await readSource('races.md'));
  checkSections(
    'races.md',
    raceSections,
    RACES.map(([slug]) => slug)
  );

  const specSections = splitSections(await readSource('specialties.md'));
  const specExpected = [];
  for (const [slug] of SPECIALTIES_MAGICAL) specExpected.push(slug, `${slug}-leveling`);
  for (const [slug] of SPECIALTIES_PROFESSION) specExpected.push(slug, `${slug}-leveling`);
  checkSections('specialties.md', specSections, specExpected);

  const commandSections = splitSections(await readSource('commands.md'));
  checkSections(
    'commands.md',
    commandSections,
    COMMAND_TABS.map(([slug]) => slug)
  );

  // ---- Read the metadata JSON -----------------------------------------------

  const nationsJson = JSON.parse(await readSource('nations.json'));
  const religionsJson = JSON.parse(await readSource('religions.json'));
  const orgsJson = JSON.parse(await readSource('organizations.json'));
  const racesJson = JSON.parse(await readSource('races.json'));
  const specialtiesJson = JSON.parse(await readSource('specialties.json'));

  // ---- Fail fast on structural problems before writing anything ------------

  if (hardErrors.length > 0) {
    console.error('Hard errors, nothing written. Fix the sources or the order arrays first:');
    for (const e of hardErrors) console.error(`  ERROR: ${e}`);
    process.exit(1);
  }

  // ---- Queue the content files ----------------------------------------------

  const queue = (relPath, content) => {
    if (outputs.has(relPath)) hardErrors.push(`duplicate output file '${relPath}'`);
    outputs.set(relPath, rewriteLinks(relPath, content) + '\n');
  };

  queue('_hub.md', pageSections['landing']);

  queue('races/_intro.md', `${pageSections['races-intro']}\n\n${RACES_HYBRIDS_NOTE}`);

  queue('specialties/_intro.md', pageSections['specialties-intro']);
  queue('specialties/_tech-details.md', pageSections['specialties-tech-details']);
  queue('specialties/_advancement-pool.md', pageSections['catch-up-mechanic']);
  queue('specialties/_dropping.md', pageSections['dropping-a-specialty']);

  for (const [sectionKey, slug] of SYSTEMS) {
    queue(`systems/${slug}.md`, pageSections[sectionKey]);
  }

  const nationEntries = [];
  for (let i = 0; i < NATIONS.length; i++) {
    const [slug, name] = NATIONS[i];
    const record = readJsonByName(nationsJson, 'nations.json', name);
    if (slug === FILLER_NATION_SLUG) continue;
    queue(`nations/${slug}.md`, nationSections[slug]);
    const entry = entryBase(slug, record, i + 1);
    if (slug === 'vardoran') entry.featured = true;
    if (slug === 'miscellaneous-regions') entry.wide = true;
    nationEntries.push(entry);
  }

  const religionEntries = RELIGIONS.map(([slug, name], i) => {
    const record = readJsonByName(religionsJson, 'religions.json', name);
    queue(`religions/${slug}.md`, religionSections[slug]);
    return entryBase(slug, record, i + 1);
  });

  const orgEntries = ORGANIZATIONS.map(([slug, name], i) => {
    const record = readJsonByName(orgsJson, 'organizations.json', name);
    queue(`organizations/${slug}.md`, orgSections[slug]);
    const entry = entryBase(slug, record, i + 1);
    // Key into the custom org SVG map in src/lib/codex/orgSvgs.ts, keyed by slug.
    entry.icon = slug;
    return entry;
  });

  const raceEntries = RACES.map(([slug, name], i) => {
    const record = readJsonByName(racesJson, 'races.json', name);
    queue(`races/${slug}.md`, raceSections[slug]);
    const entry = entryBase(slug, record, i + 1);
    if (typeof record.blurb === 'string') entry.blurb = record.blurb;
    return entry;
  });

  const specialtyEntries = [];
  let specOrder = 0;
  for (const [slug, name] of SPECIALTIES_MAGICAL) {
    const record = readJsonByName(specialtiesJson, 'specialties.json', name);
    specOrder++;
    queue(`specialties/${slug}.md`, specSections[slug]);
    queue(`specialties/${slug}.leveling.md`, specSections[`${slug}-leveling`]);
    specialtyEntries.push({ slug, name: record.name, icon: record.icon, colorKey: record.colorKey, category: record.category, order: specOrder });
  }
  for (const [slug, name] of SPECIALTIES_PROFESSION) {
    const record = readJsonByName(specialtiesJson, 'specialties.json', name);
    specOrder++;
    queue(`specialties/${slug}.md`, specSections[slug]);
    queue(`specialties/${slug}.leveling.md`, specSections[`${slug}-leveling`]);
    specialtyEntries.push({ slug, name: record.name, icon: record.icon, colorKey: record.colorKey, category: record.category, order: specOrder });
  }

  const commandEntries = COMMAND_TABS.map(([slug, label], i) => {
    queue(`commands/${slug}.md`, commandSections[slug]);
    return { slug, name: label, order: i + 1 };
  });

  const systemEntries = SYSTEMS.map(([, slug, name, colorKey], i) => ({ slug, name, colorKey, order: i + 1 }));

  // ---- Build the manifest ----------------------------------------------------

  const manifest = {
    statusNote: STATUS_NOTE,
    collections: [
      {
        id: 'nations',
        name: 'Nations and Regions',
        icon: 'flag',
        colorKey: 'gold',
        description: pageSections['nations-intro'],
        layout: 'grid',
        entries: nationEntries,
      },
      {
        id: 'religions',
        name: 'Religions',
        icon: 'hands-pray',
        colorKey: 'violet',
        description: pageSections['religions-intro'],
        layout: 'grid',
        entries: religionEntries,
      },
      {
        id: 'organizations',
        name: 'Organizations',
        icon: 'account-group',
        colorKey: 'teal',
        description: pageSections['organizations-intro'],
        layout: 'grid',
        entries: orgEntries,
      },
      {
        id: 'races',
        name: 'Playable Races',
        icon: 'human',
        colorKey: 'sky',
        layout: 'grid',
        entries: raceEntries,
      },
      {
        id: 'specialties',
        name: 'Specialties',
        icon: 'auto-fix',
        colorKey: 'amber',
        layout: 'picker',
        entries: specialtyEntries,
      },
      {
        id: 'commands',
        name: 'Commands',
        icon: 'console',
        colorKey: 'slate',
        layout: 'tabs',
        entries: commandEntries,
      },
      {
        id: 'systems',
        name: 'Systems and Rules',
        icon: 'cog',
        colorKey: 'stone',
        layout: 'grid',
        entries: systemEntries,
      },
    ],
  };

  if (hardErrors.length > 0) {
    console.error('Hard errors, nothing written:');
    for (const e of hardErrors) console.error(`  ERROR: ${e}`);
    process.exit(1);
  }

  // ---- Write everything ------------------------------------------------------

  outputs.set('collections.json', JSON.stringify(manifest, null, 2) + '\n');

  for (const [relPath, content] of outputs) {
    const full = path.join(OUT, relPath);
    await fs.mkdir(path.dirname(full), { recursive: true });
    await fs.writeFile(full, content, 'utf-8');
  }

  // ---- Report -----------------------------------------------------------------

  const files = [...outputs.keys()].sort();
  console.log(`Wrote ${files.length} files under static/content/codex/:`);
  for (const f of files) console.log(`  ${f}`);

  console.log('\nManifest entries:');
  let total = 0;
  for (const c of manifest.collections) {
    console.log(`  ${c.id}: ${c.entries.length} entries (${c.layout})`);
    total += c.entries.length;
  }
  console.log(`  total: ${total}`);
  console.log(`  excluded from manifest: nations/${FILLER_NATION_SLUG} (no file written, owner decision 2026-11-29)`);

  console.log(`\nLink rewrites (${rewrites.length}):`);
  for (const r of rewrites) console.log(`  ${r}`);

  console.log(`\nWarnings (${warnings.length}):`);
  if (warnings.length === 0) console.log('  none');
  else for (const w of warnings) console.log(`  ${w}`);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
