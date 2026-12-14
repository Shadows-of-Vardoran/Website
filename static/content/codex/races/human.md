<div class="mb-4 px-4 py-2.5 rounded bg-background-700/60 border border-sky-800/60"><span class="text-base font-cinzel font-bold uppercase tracking-wider text-sky-500 block mb-1">Blood Magic</span><span class="block text-base leading-relaxed text-tprimary-50">Humans cannot channel blood magic. You can use a ritual or device that channels it for you.</span></div>

## Overview

<div class="flex gap-4 my-2">
  <div class="w-3 rounded bg-gradient-to-b from-sky-800/60 to-sky-950/80 flex-shrink-0 border border-sky-900/30"></div>
  <div class="flex-1 min-w-0 text-[1.2rem]">
    <p>You are mortal. You age, you bleed, and you have only so many years to decide what to do with your life.</p>
    <p>Humans were here before the first vampire walked the earth. Much of what now shares the world with you was once human too. You might still know the face of the wolf at your door from the mornings you spent together bringing in the harvest.</p>
    <p>No school of magic was yours by birth. What you know, you learned. A Mytt will always have the same three schools, but the magic you practice today need not be the magic you practice ten years from now.</p>
  </div>
</div>

## Character Creation

**Appearance.** Choose natural skin, hair, and eye colors. For brown eyes, use the orange eye color option.

**Blood type.** Choose Scholar, Warrior, Brute, Rogue, or Worker. Your primary blood type is permanent. You cannot use Creature, Mutant, Corrupted, or Draculin blood.

<span class="text-accent">Your blood quality starts at 30%. Eat fish to raise it.</span> Your blood type stays the same as your quality improves.

## Mechanics

<div class="grid grid-cols-1 md:grid-cols-2 gap-4 my-5">
  <div class="min-w-0 p-4 rounded bg-background-800/60 border border-tprimary-900/30">
    <span class="font-cinzel text-sm font-bold uppercase tracking-wider text-warm block mb-2">Restrictions</span>
- You cannot use Dominate or Bloodmend.
- You cannot drink blood from creatures, bottles, or other players.
- Blood potions have no effect on you.
  </div>
  <div class="min-w-0 p-4 rounded bg-background-800/60 border border-tprimary-900/30">
    <span class="font-cinzel text-sm font-bold uppercase tracking-wider text-accent block mb-2">Benefits</span>
- You are immune to sunlight, garlic, and silver.
- You have +75 resistance to holy damage.
- Your blood pool does not drain over time.
  </div>
</div>

Use [`.sov drawblood`](/codex?page=commands/mortality) to bottle your own blood. This costs 40 points from your blood pool. You must wait 20 hours before you can draw blood again.

### Magic and Shapeshifting

You can channel **up to two schools** at a time. You can change schools through roleplay and retraining. See [[Meridians]] for the time it takes and which schools you can practice together.

Only Humans and Vampires can learn [[magic/unholy-magic|unholy magic]], including necromancy. You cannot learn the Blood Magic specialty.

To shapeshift, you need **rank 3, Seasoned**, in the [Druidic Magic specialty](/codex?page=specialties/druidic-magic). You can then use the animal forms and skins from the base game, except for bat form.

### In-Game Journal Progression

Some Journal quests can block your progress if you play alone or with a group of Humans. If you get stuck, open a contract ticket. The team can help you clear the quest markers.

## Mortality Contract

<span class="text-warm">You can survive your first two critical injuries with medical roleplay. Your third critical injury is fatal, even with treatment.</span>

You have three lives. You can have only one open critical injury at a time. Each resolved critical injury costs one life.

### When You Suffer a Critical Injury

1. Check your injury count and deadline with [`.sov mortality status`](/codex?page=commands/mortality).
2. For either of your first two injuries, get medical roleplay from a player with the Doctor specialty **within 3 real days**. If you miss that deadline, your character dies.
3. After treatment, the doctor uses `.sov treat <player>` to resolve the injury. If you are still downed, the doctor can use `.sov revive <tier>`. See [Doctor Commands](/codex?page=commands/doctor).

See the [Mortality Contract](/codex?page=systems/mortality-contract) for which injuries count as critical.

## Character Fate

If your character dies, open a contract ticket. <span class="text-warm">You have 3 real days after death to choose between permanent death and vampirism.</span> This is a separate deadline from the time you had to get treatment.

- **Permanent death.** You can always choose to end your character's story.
- **Vampire.** You can also choose to turn during play, before a fatal injury. Both players must consent out of character. Handle the turning through a contract ticket. See [[Vampire]].
- **Werewolf.** You can choose to become a [[Werewolf]] while alive, regardless of how many lives you have left. You must consent out of character. This is not an option after death.
