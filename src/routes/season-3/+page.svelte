<script lang="ts">
  import { onMount } from 'svelte';
  import { browser } from '$app/environment';

  import brBorderDecoration2 from '$lib/assets/br_border_decoration_2.png';
  import ScrollIndicator from '$lib/components/ScrollIndicator.svelte';
  import { useMarked } from '$lib/useMarked';
  import { splitSections, reconstructContent } from '$lib/split-sections';
  import EditableSection from '$lib/components/EditableSection.svelte';
  import { getCmsPat } from '$lib/stores/admin.svelte';
  import { saveContent, buildCommitMessage } from '$lib/github-save';
  import { fetchContent, bumpContentVersion } from '$lib/fetchContent';

  import RaceCard from './RaceCard.svelte';
  import RaceModal from './RaceModal.svelte';
  import { getTheme } from './colorThemes';
  import NationCard from './NationCard.svelte';
  import NationModal from './NationModal.svelte';
  import OrgCard from './OrgCard.svelte';
  import OrgModal from './OrgModal.svelte';
  import ReligionCard from './ReligionCard.svelte';
  import ReligionModal from './ReligionModal.svelte';
  import AdvancementPoolCounter from './AdvancementPoolCounter.svelte';
  import type { Race, Specialty, Nation, Organization, Religion } from './types';

  const { parse } = useMarked();

  const FILE_PATH = 'static/content/season-3/page.md';

  const sectionNavItems = [
    { id: 'landing', label: 'The World Has Changed' },
    { id: 'nations', label: 'Nations' },
    { id: 'religions', label: 'Religions' },
    { id: 'organizations', label: 'Organizations' },
    { id: 'playable-races', label: 'Playable Races' },
    { id: 'citizenship', label: 'Citizenship' },
    { id: 'specialties', label: 'Specialties' },
    { id: 'magic', label: 'Magic' },
    { id: 'mortality-contract', label: 'Mortality Contract' },
    { id: 'magic-tech-ceiling', label: 'RP Limitations' },
    { id: 'world-particulars', label: 'World Particulars' },
    { id: 'commands', label: 'Commands' },
    { id: 'faq', label: 'FAQ' },
  ];

  let loading = $state(true);
  let scrollElement = $state<HTMLElement | null>(null);
  let saveError = $state('');
  let activeSection = $state('');

  let sections = $state<Record<string, string>>({});
  let landingHtml = $state('');
  let citizenshipHtml = $state('');
  let mortalityHtml = $state('');
  let magicTechHtml = $state('');
  let nationsIntroHtml = $state('');
  let orgsIntroHtml = $state('');
  let religionsIntroHtml = $state('');
  let racesIntroHtml = $state('');
  let specsIntroHtml = $state('');
  let specsTechHtml = $state('');
  let catchUpHtml = $state('');
  let dropSpecialtyHtml = $state('');
  let magicHtml = $state('');
  let commandSections: Record<string, string> = $state({});
  let commandHtml: Record<string, string> = $state({});
  let activeCommandTab = $state('onboarding');
  let commandSearch = $state('');
  let commandContentEl: HTMLDivElement | undefined = $state();
  let commandMatchingTabs = $derived.by(() => {
    if (!commandSearch.trim()) return new Set<string>();
    const tokens = commandSearch
      .toLowerCase()
      .split(/\s+/)
      .filter((t) => t.length > 0);
    const matches = new Set<string>();
    for (const tab of COMMAND_TABS) {
      const haystack = ((commandSections[tab.id] || '') + ' ' + tab.label).toLowerCase();
      if (tokens.every((t) => haystack.includes(t))) {
        matches.add(tab.id);
      }
    }
    return matches;
  });
  let worldParticularsHtml = $state('');
  let faqHtml = $state('');

  let expandedRace: number | null = $state(null);
  let expandedNation: number | null = $state(null);
  let nationSections: Record<string, string> = $state({});
  let nationDescriptions: Record<string, string> = $state({});
  let expandedOrg: number | null = $state(null);
  let orgSections: Record<string, string> = $state({});
  let orgDescriptions: Record<string, string> = $state({});
  let expandedReligion: number | null = $state(null);
  let religionSections: Record<string, string> = $state({});
  let religionDescriptions: Record<string, string> = $state({});
  let specSections: Record<string, string> = $state({});
  let specDescriptions: Record<string, string> = $state({});
  let selectedSpecialty: number = $state(0);
  let selectedSpecHtml = $state('');
  let showLeveling = $state(false);
  let mapExpanded = $state(false);
  let expandedHeight = $state(200);
  let mapAspect = $state(0);
  let mapImgEl: HTMLImageElement | undefined = $state();
  let mapScale = $state(1);
  let mapX = $state(0);
  let mapY = $state(0);
  let mapPanning = $state(false);
  let mapPanStart = $state({ x: 0, y: 0, sx: 0, sy: 0 });

  function onMapImgLoad(e: Event) {
    const img = e.currentTarget as HTMLImageElement;
    mapAspect = img.naturalHeight / img.naturalWidth;
    if (mapExpanded && img.clientWidth) {
      expandedHeight = Math.round(img.clientWidth * mapAspect);
    }
  }

  function toggleMap() {
    if (!mapExpanded && mapAspect && mapImgEl) {
      expandedHeight = Math.round(mapImgEl.clientWidth * mapAspect);
    }
    mapExpanded = !mapExpanded;
    if (!mapExpanded) {
      mapScale = 1;
      mapX = 0;
      mapY = 0;
    }
  }

  function onMapWheel(e: WheelEvent) {
    if (!mapExpanded) return;
    if (!e.ctrlKey) return;
    e.preventDefault();
    const delta = e.deltaY > 0 ? -0.25 : 0.25;
    mapScale = Math.max(1, Math.min(8, mapScale + delta));
  }

  function onMapPointerDown(e: PointerEvent) {
    if (!mapExpanded) return;
    mapPanning = true;
    mapPanStart = { x: e.clientX, y: e.clientY, sx: mapX, sy: mapY };
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
  }

  function onMapPointerMove(e: PointerEvent) {
    if (!mapPanning) return;
    mapX = mapPanStart.sx + (e.clientX - mapPanStart.x);
    mapY = mapPanStart.sy + (e.clientY - mapPanStart.y);
  }

  function onMapPointerUp() {
    mapPanning = false;
  }
  let races: Race[] = $state([]);
  let raceDescriptions: Record<string, string> = $state({});
  let raceSections: Record<string, string> = $state({});
  let specialties: Specialty[] = $state([]);
  let nations: Nation[] = $state([]);
  let organizations: Organization[] = $state([]);
  let religions: Religion[] = $state([]);

  async function renderSection(key: string, md: string) {
    if (key === 'landing') landingHtml = await parse(md);
    else if (key === 'citizenship') citizenshipHtml = await parse(md);
    else if (key === 'mortality-contract') mortalityHtml = await parse(md);
    else if (key === 'magic-tech-ceiling') magicTechHtml = await parse(md);
    else if (key === 'nations-intro') nationsIntroHtml = await parse(md);
    else if (key === 'organizations-intro') orgsIntroHtml = await parse(md);
    else if (key === 'religions-intro') religionsIntroHtml = await parse(md);
    else if (key === 'races-intro') racesIntroHtml = await parse(md);
    else if (key === 'specialties-intro') specsIntroHtml = await parse(md);
    else if (key === 'specialties-tech-details') specsTechHtml = await parse(md);
    else if (key === 'catch-up-mechanic') catchUpHtml = await parse(md);
    else if (key === 'dropping-a-specialty') dropSpecialtyHtml = await parse(md);
    else if (key === 'magic') magicHtml = await parse(md);
    else if (key === 'world-particulars') worldParticularsHtml = await parse(md);
    else if (key === 'faq') faqHtml = await parse(md);
  }

  async function renderSpecHtml() {
    if (specialties.length > 0 && specialties[selectedSpecialty]) {
      const key = specKey(specialties[selectedSpecialty].name);
      selectedSpecHtml = specDescriptions[key] || '';
    }
  }

  function specKey(name: string): string {
    return name.toLowerCase().replace(/\s+/g, '-');
  }

  function orgKey(name: string): string {
    return name.toLowerCase().replace(/\s+/g, '-').replace(/'/g, '');
  }

  function religionKey(name: string): string {
    return name.toLowerCase().replace(/\s+/g, '-').replace(/'/g, '');
  }

  function nationKey(name: string): string {
    return name
      .toLowerCase()
      .replace(/\s*\(wip\)\s*/gi, '')
      .replace(/\s+/g, '-')
      .replace(/'/g, '');
  }

  async function loadContent() {
    try {
      const [pageRes, racesRes, racesMdRes, specsRes, specsMdRes, nationsRes, nationsMdRes, orgsRes, orgsMdRes, religionsRes, religionsMdRes, commandsMdRes] = await Promise.all([
        fetchContent('season-3/page.md'),
        fetchContent('season-3/races.json'),
        fetchContent('season-3/races.md'),
        fetchContent('season-3/specialties.json'),
        fetchContent('season-3/specialties.md'),
        fetchContent('season-3/nations.json'),
        fetchContent('season-3/nations.md'),
        fetchContent('season-3/organizations.json'),
        fetchContent('season-3/organizations.md'),
        fetchContent('season-3/religions.json'),
        fetchContent('season-3/religions.md'),
        fetchContent('season-3/commands.md'),
      ]);
      if (pageRes.ok) {
        const raw = await pageRes.text();
        sections = splitSections(raw);
        await Promise.all(Object.entries(sections).map(([key, md]) => renderSection(key, md)));
      }

      if (racesRes.ok) {
        races = await racesRes.json();
      }
      if (racesMdRes.ok) {
        const raw = await racesMdRes.text();
        raceSections = splitSections(raw);
        const parsed: Record<string, string> = {};
        await Promise.all(
          Object.entries(raceSections).map(async ([key, md]) => {
            parsed[key] = await parse(md);
          })
        );
        raceDescriptions = parsed;
      }
      if (specsRes.ok) {
        specialties = await specsRes.json();
      }
      if (specsMdRes.ok) {
        const raw = await specsMdRes.text();
        specSections = splitSections(raw);
        const parsed: Record<string, string> = {};
        await Promise.all(
          Object.entries(specSections).map(async ([key, md]) => {
            parsed[key] = await parse(md);
          })
        );
        specDescriptions = parsed;
      }
      if (nationsRes.ok) {
        const data: Nation[] = await nationsRes.json();
        if (data.length > 0) {
          const misc = data.find((n) => n.name === 'Miscellaneous Regions');
          const others = data.filter((n) => n.name !== 'Miscellaneous Regions');
          const FILLER_NAME = "I don't like empty UI spaces";
          nations = [
            others[0],
            ...others.slice(1).sort((a, b) => {
              if (a.name === FILLER_NAME) return 1;
              if (b.name === FILLER_NAME) return -1;
              return a.name.localeCompare(b.name);
            }),
          ];
          if (misc) nations.push(misc);
        }
      }
      if (nationsMdRes.ok) {
        const raw = await nationsMdRes.text();
        nationSections = splitSections(raw);
        const parsed: Record<string, string> = {};
        await Promise.all(
          Object.entries(nationSections).map(async ([key, md]) => {
            parsed[key] = await parse(md);
          })
        );
        nationDescriptions = parsed;
      }
      if (orgsRes.ok) {
        organizations = await orgsRes.json();
      }
      if (orgsMdRes.ok) {
        const raw = await orgsMdRes.text();
        orgSections = splitSections(raw);
        const parsed: Record<string, string> = {};
        await Promise.all(
          Object.entries(orgSections).map(async ([key, md]) => {
            parsed[key] = await parse(md);
          })
        );
        orgDescriptions = parsed;
      }
      if (religionsRes.ok) {
        religions = await religionsRes.json();
      }
      if (religionsMdRes.ok) {
        const raw = await religionsMdRes.text();
        religionSections = splitSections(raw);
        const parsed: Record<string, string> = {};
        await Promise.all(
          Object.entries(religionSections).map(async ([key, md]) => {
            parsed[key] = await parse(md);
          })
        );
        religionDescriptions = parsed;
      }
      if (commandsMdRes.ok) {
        const raw = await commandsMdRes.text();
        commandSections = splitSections(raw);
        const parsed: Record<string, string> = {};
        await Promise.all(
          Object.entries(commandSections).map(async ([key, md]) => {
            parsed[key] = await parse(md);
          })
        );
        commandHtml = parsed;
      }
      await renderSpecHtml();
    } catch (e) {
      console.error('loadContent CAUGHT:', e);
    } finally {
      loading = false;
    }
  }

  async function onSectionSave(key: string, md: string) {
    sections[key] = md;
    await renderSection(key, md);

    const full = reconstructContent(sections, [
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

    if (import.meta.env.DEV) {
      await fetch('/__cms-save', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ filePath: FILE_PATH, content: full }),
      });
      bumpContentVersion();
      return;
    }

    const pat = getCmsPat();
    if (pat) {
      const msg = buildCommitMessage(FILE_PATH);
      const result = await saveContent(FILE_PATH, full, msg, pat);
      if (result.ok) {
        saveError = '';
      } else {
        saveError = result.error || 'Save failed';
        setTimeout(() => {
          saveError = '';
        }, 6000);
      }
    }
  }

  const RACES_MD_PATH = 'static/content/season-3/races.md';
  const RACES_SECTION_ORDER = ['vampire', 'human', 'werewolf', 'mytt', 'talam'];

  const SPECS_MD_PATH = 'static/content/season-3/specialties.md';
  const SPECS_SECTION_ORDER = [
    'blood-magic',
    'blood-magic-leveling',
    'unholy-magic',
    'unholy-magic-leveling',
    'storm-magic',
    'storm-magic-leveling',
    'frost-magic',
    'frost-magic-leveling',
    'illusion-magic',
    'illusion-magic-leveling',
    'chaos-magic',
    'chaos-magic-leveling',
    'light-magic',
    'light-magic-leveling',
    'shadow-magic',
    'shadow-magic-leveling',
    'elemental-magic',
    'elemental-magic-leveling',
    'druidic-magic',
    'druidic-magic-leveling',
    'architect',
    'architect-leveling',
    'blacksmith',
    'blacksmith-leveling',
    'tailor',
    'tailor-leveling',
    'alchemy',
    'alchemy-leveling',
    'ritualism',
    'ritualism-leveling',
    'martial-arts',
    'martial-arts-leveling',
    'doctor',
    'doctor-leveling',
    'engineer',
    'engineer-leveling',
    'rancher',
    'rancher-leveling',
  ];

  const ORGS_MD_PATH = 'static/content/season-3/organizations.md';
  const ORGS_SECTION_ORDER = ['church-of-luminance', 'the-archivum', 'trancendum', 'noctum', 'vampire-hunters-guild', 'farbane-bandits', 'dunley-militia', 'venomblades'];

  const COMMANDS_MD_PATH = 'static/content/season-3/commands.md';
  const COMMAND_TABS = [
    { id: 'onboarding', label: 'Onboarding' },
    { id: 'character', label: 'Character' },
    { id: 'locate', label: 'Locate' },
    { id: 'abilities', label: 'Spells' },
    { id: 'forms', label: 'Forms' },
    { id: 'crafting', label: 'Crafting' },
    { id: 'vblood', label: 'VBlood' },
    { id: 'anonymity', label: 'Anonymity' },
    { id: 'emotes', label: 'Emotes & Misc' },
    { id: 'mortality', label: 'Mortality' },
    { id: 'mytt-blood', label: 'Mytt Blood' },
    { id: 'ritualism', label: 'Ritualism' },
    { id: 'blacksmithing', label: 'Blacksmithing' },
    { id: 'tailoring', label: 'Tailoring' },
    { id: 'rancher', label: 'Rancher' },
    { id: 'architect', label: 'Architect' },
    { id: 'doctor', label: 'Doctor' },
    { id: 'keys', label: 'Keys' },
    { id: 'signs', label: 'Signs' },
    { id: 'stashes', label: 'Stashes' },
  ];
  const COMMANDS_SECTION_ORDER = COMMAND_TABS.map((t) => t.id);

  const RELIGIONS_MD_PATH = 'static/content/season-3/religions.md';
  const RELIGIONS_SECTION_ORDER = ['the-great-temple-of-qalidran', 'luntoll', 'the-faith-of-the-fish', 'the-drift', 'aetherian-tenets', 'faith-of-shifting-eons'];

  const NATIONS_MD_PATH = 'static/content/season-3/nations.md';
  const NATIONS_SECTION_ORDER = [
    'vardoran',
    'aetheria',
    'ajania',
    'alinar',
    'frankleburg',
    'hafjallheim',
    'the-hallowed-mountains',
    'lakkrah',
    'norus',
    'nova-franka',
    'novosvet',
    'omen-plateau',
    'pisciv-vol',
    'qalidran',
    'suluun',
    'welronz',
    'miscellaneous-regions',
    'i-dont-like-empty-ui-spaces',
  ];

  async function onRaceSave(sectionKey: string, content: string) {
    const key = sectionKey.replace(/\..*$/, '').toLowerCase().replace(/\s+/g, '-');
    raceSections[key] = content;
    raceDescriptions[key] = await parse(content);

    const full = reconstructContent(raceSections, RACES_SECTION_ORDER);

    if (import.meta.env.DEV) {
      await fetch('/__cms-save', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ filePath: RACES_MD_PATH, content: full }),
      });
      bumpContentVersion();
      return;
    }

    const pat = getCmsPat();
    if (pat) {
      const msg = buildCommitMessage(RACES_MD_PATH);
      const result = await saveContent(RACES_MD_PATH, full, msg, pat);
      if (result.ok) {
        saveError = '';
      } else {
        saveError = result.error || 'Save failed';
        setTimeout(() => {
          saveError = '';
        }, 6000);
      }
    }
  }

  async function onSpecSave(sectionKey: string, content: string) {
    const key = sectionKey
      .replace(/^spec\./, '')
      .toLowerCase()
      .replace(/\s+/g, '-');
    specSections[key] = content;
    specDescriptions[key] = await parse(content);
    await renderSpecHtml();

    const full = reconstructContent(specSections, SPECS_SECTION_ORDER);

    if (import.meta.env.DEV) {
      await fetch('/__cms-save', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ filePath: SPECS_MD_PATH, content: full }),
      });
      bumpContentVersion();
      return;
    }

    const pat = getCmsPat();
    if (pat) {
      const msg = buildCommitMessage(SPECS_MD_PATH);
      const result = await saveContent(SPECS_MD_PATH, full, msg, pat);
      if (result.ok) {
        saveError = '';
      } else {
        saveError = result.error || 'Save failed';
        setTimeout(() => {
          saveError = '';
        }, 6000);
      }
    }
  }

  async function onCommandSave(sectionKey: string, content: string) {
    const key = sectionKey
      .replace(/^cmd\./, '')
      .toLowerCase()
      .replace(/\s+/g, '-');
    commandSections[key] = content;
    commandHtml[key] = await parse(content);

    const full = reconstructContent(commandSections, COMMANDS_SECTION_ORDER);

    if (import.meta.env.DEV) {
      await fetch('/__cms-save', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ filePath: COMMANDS_MD_PATH, content: full }),
      });
      bumpContentVersion();
      return;
    }

    const pat = getCmsPat();
    if (pat) {
      const msg = buildCommitMessage(COMMANDS_MD_PATH);
      const result = await saveContent(COMMANDS_MD_PATH, full, msg, pat);
      if (result.ok) {
        saveError = '';
      } else {
        saveError = result.error || 'Save failed';
        setTimeout(() => {
          saveError = '';
        }, 6000);
      }
    }
  }

  async function onNationSave(sectionKey: string, content: string) {
    const key = sectionKey
      .replace(/^nation\./, '')
      .replace(/\..*$/, '')
      .toLowerCase()
      .replace(/\s*\(wip\)\s*/gi, '')
      .replace(/\s+/g, '-')
      .replace(/'/g, '');
    nationSections[key] = content;
    nationDescriptions[key] = await parse(content);

    const full = reconstructContent(nationSections, NATIONS_SECTION_ORDER);

    if (import.meta.env.DEV) {
      await fetch('/__cms-save', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ filePath: NATIONS_MD_PATH, content: full }),
      });
      bumpContentVersion();
      return;
    }

    const pat = getCmsPat();
    if (pat) {
      const msg = buildCommitMessage(NATIONS_MD_PATH);
      const result = await saveContent(NATIONS_MD_PATH, full, msg, pat);
      if (result.ok) {
        saveError = '';
      } else {
        saveError = result.error || 'Save failed';
        setTimeout(() => {
          saveError = '';
        }, 6000);
      }
    }
  }

  async function onOrgSave(sectionKey: string, content: string) {
    const key = sectionKey
      .replace(/^org\./, '')
      .replace(/\..*$/, '')
      .toLowerCase()
      .replace(/\s+/g, '-')
      .replace(/'/g, '');
    orgSections[key] = content;
    orgDescriptions[key] = await parse(content);

    const full = reconstructContent(orgSections, ORGS_SECTION_ORDER);

    if (import.meta.env.DEV) {
      await fetch('/__cms-save', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ filePath: ORGS_MD_PATH, content: full }),
      });
      bumpContentVersion();
      return;
    }

    const pat = getCmsPat();
    if (pat) {
      const msg = buildCommitMessage(ORGS_MD_PATH);
      const result = await saveContent(ORGS_MD_PATH, full, msg, pat);
      if (result.ok) {
        saveError = '';
      } else {
        saveError = result.error || 'Save failed';
        setTimeout(() => {
          saveError = '';
        }, 6000);
      }
    }
  }

  async function onReligionSave(sectionKey: string, content: string) {
    const key = sectionKey
      .replace(/^religion\./, '')
      .replace(/\..*$/, '')
      .toLowerCase()
      .replace(/\s+/g, '-')
      .replace(/'/g, '');
    religionSections[key] = content;
    religionDescriptions[key] = await parse(content);

    const full = reconstructContent(religionSections, RELIGIONS_SECTION_ORDER);

    if (import.meta.env.DEV) {
      await fetch('/__cms-save', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ filePath: RELIGIONS_MD_PATH, content: full }),
      });
      bumpContentVersion();
      return;
    }

    const pat = getCmsPat();
    if (pat) {
      const msg = buildCommitMessage(RELIGIONS_MD_PATH);
      const result = await saveContent(RELIGIONS_MD_PATH, full, msg, pat);
      if (result.ok) {
        saveError = '';
      } else {
        saveError = result.error || 'Save failed';
        setTimeout(() => {
          saveError = '';
        }, 6000);
      }
    }
  }

  function scrollToSection(id: string) {
    activeSection = id;
    const el = document.getElementById(id);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
      history.replaceState(null, '', `#${id}`);
    }
  }

  function handleScroll() {
    if (!scrollElement) return;
    const container = scrollElement;
    const items = sectionNavItems.map((s) => document.getElementById(s.id)).filter(Boolean) as HTMLElement[];
    let current = '';
    for (const el of items) {
      if (el.offsetTop - container.offsetTop <= container.scrollTop + 100) {
        current = el.id;
      }
    }
    activeSection = current;
  }

  function jumpToHash() {
    if (!browser || !scrollElement) return;
    const hash = window.location.hash.slice(1);
    if (!hash) return;
    const m = hash.match(/^cmd-(.+)$/);
    if (m) {
      const tabId = m[1];
      if (COMMAND_TABS.some((t) => t.id === tabId)) {
        activeCommandTab = tabId;
      }
    }
    requestAnimationFrame(() => {
      const isCmd = hash.startsWith('cmd-');
      const el = document.getElementById(isCmd ? 'commands' : hash);
      if (el && scrollElement) {
        scrollElement.scrollTop = el.offsetTop - scrollElement.offsetTop;
        activeSection = isCmd ? 'commands' : hash;
      }
    });
  }

  $effect(() => {
    if (!loading && specialties.length > 0) {
      renderSpecHtml();
    }
  });

  $effect(() => {
    if (!loading && browser) {
      jumpToHash();
    }
  });

  $effect(() => {
    if (!browser) return;
    const onHashChange = () => jumpToHash();
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  });

  function applyCommandHighlight(el: HTMLDivElement, query: string) {
    el.querySelectorAll('mark.search-highlight').forEach((mark) => {
      const parent = mark.parentNode;
      if (!parent) return;
      while (mark.firstChild) parent.insertBefore(mark.firstChild, mark);
      parent.removeChild(mark);
    });

    el.normalize();

    const trimmed = query.trim();
    if (!trimmed) return;
    const tokens = trimmed.toLowerCase().split(/\s+/).filter(Boolean);
    if (tokens.length === 0) return;

    const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
    const textNodes: Text[] = [];
    while (walker.nextNode()) textNodes.push(walker.currentNode as Text);
    for (const node of textNodes) {
      wrapCommandMatches(node, tokens);
    }
  }

  function wrapCommandMatches(node: Text, tokens: string[]) {
    const text = node.textContent || '';
    if (!text) return;
    const lower = text.toLowerCase();
    const ranges: { start: number; end: number }[] = [];
    for (const token of tokens) {
      let idx = lower.indexOf(token);
      while (idx !== -1) {
        ranges.push({ start: idx, end: idx + token.length });
        idx = lower.indexOf(token, idx + token.length);
      }
    }
    if (ranges.length === 0) return;

    ranges.sort((a, b) => a.start - b.start);
    const merged: { start: number; end: number }[] = [];
    for (const r of ranges) {
      const last = merged[merged.length - 1];
      if (last && r.start <= last.end) {
        last.end = Math.max(last.end, r.end);
      } else {
        merged.push({ start: r.start, end: r.end });
      }
    }

    const parent = node.parentNode as HTMLElement;
    if (!parent || parent.closest('mark.search-highlight')) return;

    const frag = document.createDocumentFragment();
    let cursor = 0;
    for (const r of merged) {
      if (r.start > cursor) frag.appendChild(document.createTextNode(text.slice(cursor, r.start)));
      const mark = document.createElement('mark');
      mark.className = 'search-highlight';
      mark.textContent = text.slice(r.start, r.end);
      frag.appendChild(mark);
      cursor = r.end;
    }
    if (cursor < text.length) frag.appendChild(document.createTextNode(text.slice(cursor)));
    parent.replaceChild(frag, node);
  }

  $effect(() => {
    if (loading) return;
    const el = commandContentEl;
    const query = commandSearch;
    if (!el) return;
    applyCommandHighlight(el, query);
  });

  onMount(() => {
    loadContent();
  });
</script>

<div class="flex w-full h-full bg-background-900/50 overflow-hidden">
  <main class="flex flex-col relative w-full">
    {#if scrollElement}
      <ScrollIndicator {scrollElement} direction="up" />
    {/if}

    <div bind:this={scrollElement} onscroll={handleScroll} class="flex flex-col overflow-y-auto p-8 max-md:p-4 scrollbar-hidden marked">
      {#if loading}
        <div class="flex items-center justify-center h-64">
          <div class="text-tprimary-500 font-cinzel text-lg animate-pulse">Loading Season 3...</div>
        </div>
      {:else}
        <div class="text-center mb-8 max-md:mb-4 mt-4 max-md:mt-2">
          <h1 class="text-5xl max-md:text-3xl font-cinzel font-bold text-tprimary tracking-wide">Season 3 Lore & Information</h1>
          <div class="mt-4 mx-auto max-w-3xl px-4 py-3 rounded-lg border border-gold-700/30 bg-background-900/50 text-tprimary-200 text-base leading-relaxed">
            Season 3 has concluded. This lore carries forward into Season 4, which begins January to February. Whitelists are closed for now.
          </div>
        </div>

        <!-- Section 1: Landing -->
        <section id="landing" class="mb-12 scroll-mt-8">
          <div class="fade-background-up p-4 rounded-lg">
            <h2 class="text-3xl max-md:text-2xl font-cinzel font-bold text-tprimary mb-3">The World Has Changed</h2>
            <EditableSection filePath={FILE_PATH} sectionKey="landing" rawContent={sections.landing || ''} onsave={onSectionSave}>
              {#if landingHtml}
                {@html landingHtml}
              {:else}
                <div class="text-tprimary-500 italic">Landing content coming soon.</div>
              {/if}
            </EditableSection>
          </div>
        </section>

        <div
          role="button"
          tabindex="0"
          class="w-full mb-4 relative group rounded-lg border border-tprimary-900/50 cursor-pointer select-none"
          style:height={mapExpanded ? expandedHeight + 'px' : '200px'}
          style:transition={mapScale === 1 && !mapPanning ? 'height 0.5s ease' : 'none'}
          onclick={() => {
            if (!mapExpanded) toggleMap();
          }}
          onkeydown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              toggleMap();
            }
          }}
          onwheel={onMapWheel}
          onpointerdown={onMapPointerDown}
          onpointermove={onMapPointerMove}
          onpointerup={onMapPointerUp}
        >
          <div class="w-full h-full overflow-hidden relative">
            <img
              bind:this={mapImgEl}
              src="/assets/Sov_S3_Map_Final.webp"
              alt="Shadows of Vardoran Season 3 Map"
              class="w-full h-full"
              style:object-fit="cover"
              style:object-position="center"
              style:transform={mapExpanded ? 'translate(' + mapX + 'px, ' + mapY + 'px) scale(' + mapScale + ')' : 'none'}
              style:transform-origin="center center"
              style:cursor={mapExpanded ? 'grab' : 'pointer'}
              onload={onMapImgLoad}
              draggable="false"
            />
            {#if !mapExpanded}
              <div class="absolute inset-0 flex items-center justify-center bg-background-900/70 group-hover:bg-sky-900/25 transition-colors pointer-events-none">
                <span
                  class="font-cinzel text-5xl max-md:text-2xl font-bold text-tprimary-100 tracking-widest"
                  style:text-shadow="0 0 20px rgba(0,0,0,0.8), 0 2px 4px rgba(0,0,0,0.6)">View World Map</span
                >
              </div>
            {:else}
              <div class="absolute top-3 right-3 flex items-center gap-2">
                <button
                  type="button"
                  aria-label="Zoom in"
                  class="flex items-center justify-center w-8 h-8 max-md:w-10 max-md:h-10 rounded bg-background-900/70 hover:bg-tprimary-900/50 transition-colors text-tprimary-300 cursor-pointer"
                  onclick={(e) => {
                    e.stopPropagation();
                    mapScale = Math.min(8, mapScale + 0.25);
                  }}
                  onpointerdown={(e) => e.stopPropagation()}
                >
                  <i class="mdi mdi-plus text-base"></i>
                </button>
                <button
                  type="button"
                  aria-label="Zoom out"
                  class="flex items-center justify-center w-8 h-8 max-md:w-10 max-md:h-10 rounded bg-background-900/70 hover:bg-tprimary-900/50 transition-colors text-tprimary-300 cursor-pointer"
                  onclick={(e) => {
                    e.stopPropagation();
                    mapScale = Math.max(1, mapScale - 0.25);
                  }}
                  onpointerdown={(e) => e.stopPropagation()}
                >
                  <i class="mdi mdi-minus text-base"></i>
                </button>
                <button
                  type="button"
                  class="flex items-center gap-1.5 px-3 py-1.5 rounded bg-background-900/70 hover:bg-tprimary-900/50 transition-colors text-tprimary-300 text-sm cursor-pointer"
                  onclick={(e) => {
                    e.stopPropagation();
                    mapScale = 1;
                    mapX = 0;
                    mapY = 0;
                  }}
                  onpointerdown={(e) => e.stopPropagation()}
                >
                  <i class="mdi mdi-magnify-minus text-base"></i>
                  <span class="font-cinzel text-xs uppercase tracking-wider">Reset Position</span>
                </button>
                <button
                  type="button"
                  class="flex items-center gap-1.5 px-3 py-1.5 rounded bg-background-900/70 hover:bg-tprimary-900/50 transition-colors text-tprimary-300 text-sm cursor-pointer"
                  onclick={(e) => {
                    e.stopPropagation();
                    mapExpanded = false;
                    mapScale = 1;
                    mapX = 0;
                    mapY = 0;
                  }}
                  onpointerdown={(e) => e.stopPropagation()}
                >
                  <i class="mdi mdi-chevron-up text-base"></i>
                  <span class="font-cinzel text-xs uppercase tracking-wider">Collapse</span>
                </button>
              </div>
            {/if}
          </div>
        </div>

        <!-- Section 2: Nations -->
        <section id="nations" class="mb-12 scroll-mt-8">
          <div class="fade-background-up p-4 rounded-lg">
            <h2 class="text-3xl max-md:text-2xl font-cinzel font-bold text-tprimary mb-2">Nations and Regions of the World</h2>
            <EditableSection filePath={FILE_PATH} sectionKey="nations-intro" rawContent={sections['nations-intro'] || ''} onsave={onSectionSave}>
              {#if nationsIntroHtml}
                <div class="mb-6">{@html nationsIntroHtml}</div>
              {:else}
                <div class="mb-6 italic">Nation introductions coming soon.</div>
              {/if}
            </EditableSection>
            {#if nations.length > 0}
              {@const vardoran = nations[0]}
              {@const misc = nations.find((n) => n.name === 'Miscellaneous Regions')}
              {@const rest = nations.slice(1).filter((n) => n.name !== 'Miscellaneous Regions')}
              <div class="mb-6" style="filter: drop-shadow(0 0 1.5px #92400e) drop-shadow(0 0 1.5px #92400e);">
                <button
                  onclick={() => (expandedNation = 0)}
                  class="w-full cursor-pointer group text-left"
                  style="clip-path: polygon(0% 0%, 21% 0%, 26% 16px, 74% 16px, 79% 0%, 100% 0%, 100% 100%, 79% 100%, 74% calc(100% - 16px), 26% calc(100% - 16px), 21% 100%, 0% 100%);"
                >
                  <div class="bg-linear-to-r from-black/80 via-gold-700/50 to-black/80 p-6 flex items-center gap-6 transition-all group-hover:brightness-125">
                    <div
                      class="min-w-16 h-16 rounded-full bg-background-900/50 flex items-center justify-center text-2xl font-cinzel font-bold {getTheme(vardoran.colorKey)
                        .accent} ring-2 {getTheme(vardoran.colorKey).border}"
                    >
                      <span style="font-family: 'Eagle Lake', serif; font-size: 2em;">{vardoran.name.charAt(0)}</span>
                    </div>
                    <div class="flex-1 text-center">
                      <div class="text-2xl font-cinzel font-bold text-tprimary">{vardoran.name}</div>
                      <div class="text-base text-tprimary-400 italic">{vardoran.tagline}</div>
                    </div>
                    <div
                      class="min-w-16 h-16 rounded-full bg-background-900/50 flex items-center justify-center text-2xl font-cinzel font-bold {getTheme(vardoran.colorKey)
                        .accent} ring-2 {getTheme(vardoran.colorKey).border}"
                    >
                      <span style="font-family: 'Eagle Lake', serif; font-size: 2em;">{vardoran.name.charAt(0)}</span>
                    </div>
                  </div>
                </button>
              </div>
              {#if rest.length > 0}
                <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {#each rest as nation, i}
                    {@const nationIdx = nations.indexOf(nation)}
                    <NationCard {nation} onclick={() => (expandedNation = nationIdx)} />
                  {/each}
                </div>
              {/if}
              {#if misc}
                {@const miscIdx = nations.indexOf(misc)}
                <div class="mt-4">
                  <NationCard nation={misc} onclick={() => (expandedNation = miscIdx)} />
                </div>
              {/if}
            {:else}
              <div class="text-tprimary-500 italic p-4">Nation information coming soon.</div>
            {/if}
          </div>
        </section>

        <hr class="border-tprimary-900/30 my-6" />

        <!-- Section 3: Religions -->
        <section id="religions" class="mb-12 scroll-mt-8">
          <div class="fade-background-up p-4 rounded-lg">
            <h2 class="text-3xl max-md:text-2xl font-cinzel font-bold text-tprimary mb-2">Religions</h2>
            <EditableSection filePath={FILE_PATH} sectionKey="religions-intro" rawContent={sections['religions-intro'] || ''} onsave={onSectionSave}>
              {#if religionsIntroHtml}
                <div class="mb-6">{@html religionsIntroHtml}</div>
              {:else}
                <div class="mb-6 italic">Religion introductions coming soon.</div>
              {/if}
            </EditableSection>
            <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
              {#each religions as religion, i}
                <ReligionCard {religion} onclick={() => (expandedReligion = i)} />
              {/each}
            </div>
            {#if religions.length === 0}
              <div class="text-tprimary-500 italic p-4">Religion information coming soon.</div>
            {/if}
          </div>
        </section>

        <hr class="border-tprimary-900/30 my-6" />

        <!-- Section 4: Organizations -->
        <section id="organizations" class="mb-12 scroll-mt-8">
          <div class="fade-background-up p-4 rounded-lg">
            <h2 class="text-3xl max-md:text-2xl font-cinzel font-bold text-tprimary mb-2">Organizations</h2>
            <EditableSection filePath={FILE_PATH} sectionKey="organizations-intro" rawContent={sections['organizations-intro'] || ''} onsave={onSectionSave}>
              {#if orgsIntroHtml}
                <div class="mb-6">{@html orgsIntroHtml}</div>
              {:else}
                <div class="mb-6 italic">Organization introductions coming soon.</div>
              {/if}
            </EditableSection>
            <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
              {#each organizations as org, i}
                <OrgCard {org} onclick={() => (expandedOrg = i)} />
              {/each}
            </div>
            {#if organizations.length === 0}
              <div class="text-tprimary-500 italic p-4">Organization information coming soon.</div>
            {/if}
          </div>
        </section>

        <hr class="border-tprimary-900/30 my-6" />

        <!-- Section 5: Playable Races -->
        <section id="playable-races" class="mb-12 scroll-mt-8">
          <div class="fade-background-up px-4 pt-4 pb-2 rounded-lg">
            <h2 class="text-3xl max-md:text-2xl font-cinzel font-bold text-tprimary mb-2">Playable Races</h2>
            <EditableSection filePath={FILE_PATH} sectionKey="races-intro" rawContent={sections['races-intro'] || ''} onsave={onSectionSave}>
              {#if racesIntroHtml}
                <div class="mb-6">{@html racesIntroHtml}</div>
              {:else}
                <div class="mb-6 italic">Race introductions coming soon.</div>
              {/if}
            </EditableSection>
            <div class="flex flex-row max-md:flex-col gap-4">
              {#each races as race, i}
                <RaceCard {race} onclick={() => (expandedRace = i)} />
              {/each}
            </div>
            {#if races.length === 0}
              <div class="text-tprimary-500 italic p-4">Race information coming soon.</div>
            {/if}
            <p class="text-center text-tprimary-400 text-sm mt-4!">Hybrids between the races are not allowed this season.</p>
          </div>
        </section>

        <hr class="border-tprimary-900/30 my-4" />

        <!-- Section 6: Citizenship -->
        <section id="citizenship" class="mb-12 scroll-mt-8">
          <div class="fade-background-up p-4 rounded-lg">
            <h2 class="text-3xl max-md:text-2xl font-cinzel font-bold text-tprimary mb-3">Citizenship</h2>
            <EditableSection filePath={FILE_PATH} sectionKey="citizenship" rawContent={sections.citizenship || ''} onsave={onSectionSave}>
              {#if citizenshipHtml}
                {@html citizenshipHtml}
              {:else}
                <div class="text-tprimary-500 italic">Citizenship information coming soon.</div>
              {/if}
            </EditableSection>
          </div>
        </section>

        <hr class="border-tprimary-900/30 my-6" />

        <!-- Section 7: Specialties -->
        <section id="specialties" class="mb-12 scroll-mt-8">
          <div class="fade-background-up p-4 rounded-lg">
            <h2 class="text-3xl max-md:text-2xl font-cinzel font-bold text-tprimary mb-3">Specialties</h2>
            <div class="grid grid-cols-1 md:grid-cols-[1fr_380px] gap-4">
              <EditableSection filePath={FILE_PATH} sectionKey="specialties-intro" rawContent={sections['specialties-intro'] || ''} onsave={onSectionSave}>
                {@html specsIntroHtml}
              </EditableSection>
              <div class="p-5 rounded border border-tprimary-900/30 bg-background-800/60 self-start">
                <div class="text-lg font-cinzel uppercase tracking-wider text-tprimary-500 mb-3">Technical Details</div>
                <EditableSection filePath={FILE_PATH} sectionKey="specialties-tech-details" rawContent={sections['specialties-tech-details'] || ''} onsave={onSectionSave}>
                  {#if specsTechHtml}
                    <div class="marked text-[1.05rem]" style="--dot-color: var(--color-tprimary-500)">{@html specsTechHtml}</div>
                  {:else}
                    <div class="text-tprimary-500 italic">Technical details coming soon.</div>
                  {/if}
                </EditableSection>
              </div>
            </div>

            <hr class="border-tprimary-900/30 my-6" />

            <div class="p-5 rounded-lg border border-gold-700/40 bg-linear-to-br from-gold-900/15 via-background-800/40 to-background-800/40 mb-6">
              <div class="flex items-center gap-2 mb-3">
                <i class="mdi mdi-timer-sand text-2xl text-gold-300"></i>
                <div class="text-lg font-cinzel uppercase tracking-wider text-gold-300">The Advancement Pool</div>
              </div>
              <EditableSection filePath={FILE_PATH} sectionKey="catch-up-mechanic" rawContent={sections['catch-up-mechanic'] || ''} onsave={onSectionSave}>
                {#if catchUpHtml}
                  <div class="marked mb-4" style="--dot-color: var(--color-gold-300)">{@html catchUpHtml}</div>
                {:else}
                  <div class="text-tprimary-500 italic mb-4">Catch-up mechanic details coming soon.</div>
                {/if}
              </EditableSection>
              <AdvancementPoolCounter />
            </div>

            <div class="p-5 rounded-lg border border-slate-700/40 bg-linear-to-br from-slate-900/15 via-background-800/40 to-background-800/40 mb-6">
              <div class="flex items-center gap-2 mb-3">
                <i class="mdi mdi-restart text-2xl text-slate-400"></i>
                <div class="text-lg font-cinzel uppercase tracking-wider text-slate-400">Dropping a Specialty</div>
              </div>
              <EditableSection filePath={FILE_PATH} sectionKey="dropping-a-specialty" rawContent={sections['dropping-a-specialty'] || ''} onsave={onSectionSave}>
                {#if dropSpecialtyHtml}
                  <div class="marked" style="--dot-color: var(--color-slate-400)">{@html dropSpecialtyHtml}</div>
                {:else}
                  <div class="text-tprimary-500 italic">Dropping a specialty details coming soon.</div>
                {/if}
              </EditableSection>
            </div>

            <hr class="border-tprimary-900/30 my-6" />

            {#if specialties.length > 0}
              {@const magical = specialties.filter((s) => s.category === 'magical')}
              {@const profession = specialties.filter((s) => s.category === 'profession')}
              {@const selected = specialties[selectedSpecialty]}
              {@const selectedTheme = getTheme(selected.colorKey)}

              <div class="grid grid-cols-1 md:grid-cols-[220px_1fr] gap-4">
                <!-- Left: Category lists -->
                <div class="flex flex-col gap-3">
                  <div>
                    <div class="text-xs font-cinzel text-tprimary-500 uppercase tracking-wider mb-1.5">Magical</div>
                    <div class="flex flex-col gap-0.5">
                      {#each magical as spec, i}
                        {@const specIdx = specialties.indexOf(spec)}
                        {@const theme = getTheme(spec.colorKey)}
                        <button
                          onclick={() => (selectedSpecialty = specIdx)}
                          class="flex items-center gap-2 px-2 py-0.5 rounded text-left transition-colors cursor-pointer {selectedSpecialty === specIdx
                            ? 'bg-background-700/60 ' + theme.accent
                            : 'hover:bg-background-800/40'}"
                        >
                          <i class="mdi mdi-{spec.icon} text-lg {selectedSpecialty !== specIdx ? theme.accent : ''}"></i>
                          <span class="text-base font-cinzel {selectedSpecialty !== specIdx ? 'text-tprimary-400 hover:text-tprimary-100' : ''}">{spec.name}</span>
                        </button>
                      {/each}
                    </div>
                  </div>
                  <div>
                    <div class="text-xs font-cinzel text-tprimary-500 uppercase tracking-wider mb-1.5">Profession</div>
                    <div class="flex flex-col gap-0.5">
                      {#each profession as spec, i}
                        {@const specIdx = specialties.indexOf(spec)}
                        {@const theme = getTheme(spec.colorKey)}
                        <button
                          onclick={() => (selectedSpecialty = specIdx)}
                          class="flex items-center gap-2 px-2 py-0.5 rounded text-left transition-colors cursor-pointer {selectedSpecialty === specIdx
                            ? 'bg-background-700/60 ' + theme.accent
                            : 'hover:bg-background-800/40'}"
                        >
                          <i class="mdi mdi-{spec.icon} text-lg {selectedSpecialty !== specIdx ? theme.accent : ''}"></i>
                          <span class="text-base font-cinzel {selectedSpecialty !== specIdx ? 'text-tprimary-400 hover:text-tprimary-100' : ''}">{spec.name}</span>
                        </button>
                      {/each}
                    </div>
                  </div>
                </div>

                <!-- Right: Detail panel -->
                <div class="marked rounded-lg border {selectedTheme.border} bg-background-900/60 text-[1.125rem]" style="--dot-color: {selectedTheme.accentDotVar}">
                  <div class="flex items-center gap-3 px-5 pt-5 pb-0">
                    <i class="mdi mdi-{selected.icon} text-3xl leading-none {selectedTheme.accent}"></i>
                    <span class="text-xl font-cinzel font-bold leading-none {selectedTheme.accent}">{selected.name}</span>
                    <span
                      class="text-xs font-cinzel uppercase tracking-wider px-2 py-0.5 rounded leading-none {selected.category === 'magical'
                        ? 'bg-cyan-900/40 text-cyan-300'
                        : 'bg-amber-900/40 text-amber-300'}">{selected.category}</span
                    >
                  </div>

                  <div class="flex gap-0 px-5 mt-3 border-b border-tprimary-900/30" style="--tab-accent: {selectedTheme.accentDotVar}">
                    <button
                      onclick={() => (showLeveling = false)}
                      class="tab-btn px-3 py-2 text-xs font-cinzel uppercase tracking-wider cursor-pointer transition-all rounded-t border border-b-0 {!showLeveling
                        ? selectedTheme.border + ' text-tprimary font-bold bg-background-800/60 -mb-px'
                        : 'border-transparent text-tprimary-500'}"
                    >
                      Description
                    </button>
                    <button
                      onclick={() => (showLeveling = true)}
                      class="tab-btn px-3 py-2 text-xs font-cinzel uppercase tracking-wider cursor-pointer transition-all rounded-t border border-b-0 {showLeveling
                        ? selectedTheme.border + ' text-tprimary font-bold bg-background-800/60 -mb-px'
                        : 'border-transparent text-tprimary-500'}"
                    >
                      Leveling
                    </button>
                  </div>

                  <div class="p-5">
                    {#if showLeveling}
                      <EditableSection
                        filePath={SPECS_MD_PATH}
                        sectionKey={'spec.' + specKey(selected.name) + '-leveling'}
                        rawContent={specSections[specKey(selected.name) + '-leveling'] || ''}
                        onsave={onSpecSave}
                      >
                        {#if specDescriptions[specKey(selected.name) + '-leveling']}
                          {@html specDescriptions[specKey(selected.name) + '-leveling']}
                        {:else}
                          <div class="text-tprimary-500 italic">Leveling requirements coming soon.</div>
                        {/if}
                      </EditableSection>
                    {:else}
                      <EditableSection
                        filePath={SPECS_MD_PATH}
                        sectionKey={'spec.' + specKey(selected.name)}
                        rawContent={specSections[specKey(selected.name)] || ''}
                        onsave={onSpecSave}
                      >
                        {#if selectedSpecHtml}
                          {@html selectedSpecHtml}
                        {:else}
                          <div class="text-tprimary-500 italic">Specialty details coming soon.</div>
                        {/if}
                      </EditableSection>
                    {/if}
                  </div>
                </div>
              </div>
            {:else}
              <div class="text-tprimary-500 italic p-4">Specialty information coming soon.</div>
            {/if}
          </div>
        </section>

        <hr class="border-tprimary-900/30 my-6" />

        <!-- Section 8: Magic -->
        <section id="magic" class="mb-12 scroll-mt-8">
          <div class="fade-background-up p-4 rounded-lg">
            <h2 class="text-3xl max-md:text-2xl font-cinzel font-bold text-tprimary mb-3">Magic</h2>
            <EditableSection filePath={FILE_PATH} sectionKey="magic" rawContent={sections.magic || ''} onsave={onSectionSave}>
              {#if magicHtml}
                {@html magicHtml}
              {:else}
                <div class="text-tprimary-500 italic">Magic information coming soon.</div>
              {/if}
            </EditableSection>
          </div>
        </section>

        <hr class="border-tprimary-900/30 my-6" />

        <!-- Section 9: Mortality Contract -->
        <section id="mortality-contract" class="mb-12 scroll-mt-8">
          <div class="fade-background-up p-4 rounded-lg">
            <h2 class="text-3xl max-md:text-2xl font-cinzel font-bold text-tprimary mb-3">Mortality Contract</h2>
            <EditableSection filePath={FILE_PATH} sectionKey="mortality-contract" rawContent={sections['mortality-contract'] || ''} onsave={onSectionSave}>
              {#if mortalityHtml}
                {@html mortalityHtml}
              {:else}
                <div class="text-tprimary-500 italic">Mortality Contract details coming soon.</div>
              {/if}
            </EditableSection>
          </div>
        </section>

        <hr class="border-tprimary-900/30 my-6" />

        <!-- Section 10: RP Limitations -->
        <section id="magic-tech-ceiling" class="mb-12 scroll-mt-8">
          <div class="fade-background-up p-4 rounded-lg">
            <h2 class="text-3xl max-md:text-2xl font-cinzel font-bold text-tprimary mb-3">RP Limitations</h2>
            <EditableSection filePath={FILE_PATH} sectionKey="magic-tech-ceiling" rawContent={sections['magic-tech-ceiling'] || ''} onsave={onSectionSave}>
              {#if magicTechHtml}
                {@html magicTechHtml}
              {:else}
                <div class="text-tprimary-500 italic">Magic and technology guidelines coming soon.</div>
              {/if}
            </EditableSection>
          </div>
        </section>

        <hr class="border-tprimary-900/30 my-6" />

        <!-- Section 11: World Particulars -->
        <section id="world-particulars" class="mb-12 scroll-mt-8">
          <div class="fade-background-up p-4 rounded-lg">
            <h2 class="text-3xl max-md:text-2xl font-cinzel font-bold text-tprimary mb-3">World Particulars</h2>
            <EditableSection filePath={FILE_PATH} sectionKey="world-particulars" rawContent={sections['world-particulars'] || ''} onsave={onSectionSave}>
              {#if worldParticularsHtml}
                {@html worldParticularsHtml}
              {:else}
                <div class="text-tprimary-500 italic">World particulars coming soon.</div>
              {/if}
            </EditableSection>
          </div>
        </section>

        <hr class="border-tprimary-900/30 my-6" />

        <!-- Section 12: Commands -->
        <section id="commands" class="mb-12 scroll-mt-8">
          <div class="fade-background-up px-2 py-4 rounded-lg">
            <div class="flex items-center justify-between gap-3 mb-3">
              <h2 class="text-3xl max-md:text-2xl font-cinzel font-bold text-tprimary">Commands</h2>
              <div class="relative max-w-60 w-full">
                <i class="mdi mdi-magnify absolute left-2.5 top-1/2 -translate-y-1/2 text-tprimary-600 pointer-events-none text-lg"></i>
                <input
                  type="text"
                  bind:value={commandSearch}
                  placeholder="Search commands"
                  class="w-full pl-9 pr-8 py-1.5 rounded bg-background-800/70 border border-tprimary-900/40 text-sm text-tprimary placeholder:text-tprimary-800 focus:outline-none focus:border-tprimary-600 transition-colors"
                />
                {#if commandSearch}
                  <button
                    type="button"
                    aria-label="Clear search"
                    onclick={() => (commandSearch = '')}
                    class="absolute right-2 top-1/2 -translate-y-1/2 text-tprimary-700 hover:text-tprimary cursor-pointer"
                  >
                    <i class="mdi mdi-close text-base"></i>
                  </button>
                {/if}
              </div>
            </div>

            <div class="grid grid-cols-1 md:grid-cols-[150px_1fr] gap-3 items-start">
              <div class="flex md:flex-col gap-0.5 overflow-x-auto scrollbar-hidden md:overflow-visible pb-2 md:pb-0 md:border-r md:border-tprimary-900/30 md:pr-1.5">
                {#each COMMAND_TABS as tab}
                  <button
                    onclick={() => {
                      activeCommandTab = tab.id;
                      if (browser) history.replaceState(null, '', '#cmd-' + tab.id);
                    }}
                    class="flex items-center gap-2 w-full px-2.5 py-1.5 rounded text-left whitespace-nowrap text-sm font-cinzel transition-colors cursor-pointer border-l-2 {activeCommandTab ===
                    tab.id
                      ? 'bg-background-700/60 text-tprimary font-bold border-tprimary-400'
                      : 'text-tprimary-500 hover:bg-background-800/40 hover:text-tprimary-100 border-transparent'} {commandSearch.trim()
                      ? commandMatchingTabs.has(tab.id)
                        ? 'bg-orange-900/60! text-orange-200! font-semibold'
                        : 'opacity-30 hover:opacity-60'
                      : ''}"
                  >
                    {tab.label}
                  </button>
                {/each}
              </div>

              <div class="min-w-0">
                {#each COMMAND_TABS as tab}
                  {#if activeCommandTab === tab.id}
                    <div id={'cmd-' + tab.id} class="scroll-mt-8 rounded-lg border border-tprimary-900/30 bg-background-800/40 px-2 py-3">
                      <EditableSection filePath={COMMANDS_MD_PATH} sectionKey={'cmd.' + tab.id} rawContent={commandSections[tab.id] || ''} onsave={onCommandSave}>
                        {#if commandHtml[tab.id]}
                          <div bind:this={commandContentEl} class="marked text-[0.925rem]">{@html commandHtml[tab.id]}</div>
                        {:else}
                          <div class="text-tprimary-500 italic">Commands coming soon.</div>
                        {/if}
                      </EditableSection>
                    </div>
                  {/if}
                {/each}
              </div>
            </div>
          </div>
        </section>

        <hr class="border-tprimary-900/30 my-6" />

        <!-- Section 13: FAQ -->
        <section id="faq" class="mb-12 scroll-mt-8">
          <div class="fade-background-up p-4 rounded-lg">
            <h2 class="text-3xl max-md:text-2xl font-cinzel font-bold text-tprimary mb-3">Frequently Asked Questions</h2>
            <EditableSection filePath={FILE_PATH} sectionKey="faq" rawContent={sections.faq || ''} onsave={onSectionSave}>
              {#if faqHtml}
                {@html faqHtml}
              {:else}
                <div class="text-tprimary-500 italic">Frequently asked questions coming soon.</div>
              {/if}
            </EditableSection>
          </div>
        </section>
      {/if}
    </div>

    {#if scrollElement}
      <ScrollIndicator {scrollElement} direction="down" />
    {/if}
  </main>

  <!-- Right Nav -->
  <aside class="min-w-60 z-40 relative mt-5 mb-5 border-b-2 border-l-2 border-testing right-nav">
    <nav class="scrollbar-left h-full p-4 pb-24 rounded-lg bg-background-0/10 z-10 overflow-y-auto relative">
      {#each sectionNavItems as item}
        <button
          onclick={() => scrollToSection(item.id)}
          class="block w-full text-left py-1.5 px-2 rounded text-sm transition-colors cursor-pointer {activeSection === item.id
            ? 'text-tprimary bg-background-800/40'
            : 'text-tprimary-800 hover:text-tprimary hover:bg-background-800/20'}"
        >
          {item.label}
        </button>
      {/each}
    </nav>
    <div class="pointer-events-none absolute left-0 right-0 bottom-0 h-26 z-20 fade-bottom"></div>
    <img
      src={brBorderDecoration2}
      alt="Bottom Right Border Decoration"
      class="absolute bottom-0 left-0 w-26 border-decoration-color -scale-x-100 -translate-x-[4px] translate-y-[5px] pointer-events-none z-30"
    />
  </aside>
</div>

{#if expandedRace !== null}
  <RaceModal
    race={races[expandedRace]}
    descriptionHtml={raceDescriptions[races[expandedRace].name.toLowerCase().replace(/\s+/g, '-')] || ''}
    rawContent={raceSections[races[expandedRace].name.toLowerCase().replace(/\s+/g, '-')] || ''}
    onclose={() => (expandedRace = null)}
    onsave={onRaceSave}
  />
{/if}

{#if expandedNation !== null}
  <NationModal
    nation={nations[expandedNation]}
    descriptionHtml={nationDescriptions[nationKey(nations[expandedNation].name)] || ''}
    rawContent={nationSections[nationKey(nations[expandedNation].name)] || ''}
    onclose={() => (expandedNation = null)}
    onsave={onNationSave}
  />
{/if}

{#if expandedOrg !== null}
  <OrgModal
    org={organizations[expandedOrg]}
    descriptionHtml={orgDescriptions[orgKey(organizations[expandedOrg].name)] || ''}
    rawContent={orgSections[orgKey(organizations[expandedOrg].name)] || ''}
    onclose={() => (expandedOrg = null)}
    onsave={onOrgSave}
  />
{/if}

{#if expandedReligion !== null}
  <ReligionModal
    religion={religions[expandedReligion]}
    descriptionHtml={religionDescriptions[religionKey(religions[expandedReligion].name)] || ''}
    rawContent={religionSections[religionKey(religions[expandedReligion].name)] || ''}
    onclose={() => (expandedReligion = null)}
    onsave={onReligionSave}
  />
{/if}

{#if saveError}
  <div class="fixed bottom-20 right-4 z-50 px-4 py-2 bg-error-900 text-white text-sm rounded shadow-lg border border-error-700 max-w-sm">
    <i class="mdi mdi-alert-circle mr-1"></i>Save failed: {saveError}
  </div>
{/if}

<style>
  .border-decoration-color {
    filter: invert(70%);
  }

  .border-testing {
    border-image: linear-gradient(50deg, transparent 6%, var(--color-tprimary-900) 7%, transparent 75%) 1;
  }

  .scrollbar-left {
    direction: rtl;
  }

  .scrollbar-left > * {
    direction: ltr;
    text-align: left;
  }

  .fade-bottom {
    background: linear-gradient(to bottom, transparent, black);
  }

  .fade-background-up {
    background: linear-gradient(to top, var(--color-background-900), transparent 100%);
    border-radius: 20px;
  }

  @media (max-width: 1340px) {
    .right-nav {
      display: none;
    }
  }

  .tab-btn:hover {
    color: var(--tab-accent);
    background-color: color-mix(in srgb, var(--color-background-800) 50%, transparent);
  }

  :global(.search-highlight) {
    background-color: color-mix(in srgb, var(--color-teal-700) 35%, transparent);
    color: inherit;
    border-radius: 0.15rem;
    padding: 0 0.1rem;
  }
</style>
