These are the steps you take when joining the server as your character. They use the chat commands listed in the other tabs on this page. If you run into problems at any point, open a Player Support ticket about it. <span class="text-accent">All onboards are logged.</span>

## What You Need
To onboard, you need:
<div class="text-xl leading-relaxed">
- Your race.
- Racial options, such as what magical schools you are as a Mytt or what blood type your Human is.
- Whether you are taking a Citizenship option.
- What two specialties you are starting with.
</div>

<span class="text-accent">Citizenship teleports you to the starting location within the respective town.</span>

> [!WARNING] If you are **not a Talam** and want the "Bear Faction" animal-ally faction, open a Player Support ticket **after your character has been made in-game**. We will get you the tag.

## Steps
1. Log into the live server and make your character as normal.
2. After your character raises from the coffin in the crypt, run `.sov onboardrace <race> <arguments>`.
3. Run `.sov onboardspecialties <specialty1> <specialty2>` to set your initial Specialty levels.

### Vampires
`.sov onboardrace vampire <optionalFaction>`
- Valid factions are `Rustlock`, `Mosswick`, or `Dawnbreak`.

### Humans
`.sov onboardrace human <bloodtype> <optionalFaction>`
- Valid blood types are `rogue`, `warrior`, `scholar`, `brute`, or `worker`.
- Valid factions are `Brighthaven`, `Rustlock`, `Mosswick`, or `Dawnbreak`.

### Werewolves
`.sov onboardrace werewolf <optionalFaction>`
- Valid factions are `Rustlock`, `Mosswick`, or `Dawnbreak`.

### Mytts
`.sov onboardrace mytt <school1> <school2> <school3> <faction>`
- Valid schools are `light` or `shadow`, `storm` or `frost`, and `illusion` or `chaos`.
- Valid factions are `Brighthaven`, `Rustlock`, `Mosswick`, or `Dawnbreak`.

### Talam
`.sov onboardrace talam <subrace> <bloodtype> <optionalFaction>`
- Valid subraces are `sun`, `moon`, or `twilight`.
- Valid blood types are `rogue`, `warrior`, `scholar`, `brute`, or `worker`.
- Valid factions are `Rustlock`.

> [!WARNING] Taking Rustlock citizenship as a Talam will exclude you from the default Bear animal faction.

## Specialty Options
These are for the `.sov onboardspecialties <specialty1> <specialty2>` command.
- Valid specialty options are `bloodmagic`, `chaosmagic`, `stormmagic`, `shadowmagic`, `unholymagic`, `illusionmagic`, `frostmagic`, `lightmagic`, `elementalmagic`, `druidicmagic`, `martialarts`, `blacksmithing`, `tailoring`, `ritualism`, `architect`, `doctor`, `alchemy`, `engineering`, and `rancher`.

## Examples
| Command | Description |
|---|---|
| `.sov onboardrace mytt shadow storm chaos rustlock` | A Mytt composed of Shadow, Storm, and Chaos magic who is a citizen of Rustlock. |
| `.sov onboardrace human worker` | A Human with worker blood and no citizenship. |
| `.sov onboardrace talam moon scholar` | A Talam with the moon subrace and scholar blood. |
| `.sov onboardspecialties illusionmagic blacksmithing` | Starting with Illusion Magic and Blacksmithing specialties. |
