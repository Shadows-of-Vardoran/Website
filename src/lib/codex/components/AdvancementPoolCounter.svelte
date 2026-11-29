<script lang="ts">
  // Season 3 has concluded, so the Advancement Pool clock is frozen at its
  // final count. Do not restore the live timer until Season 4 begins.
  //
  // Season 4 carries this total forward. A character still starts with 2
  // specialty levels at whitelist, and keeps the 9 points Season 3 minted, for
  // a starting base of 11. New points then mint every 10 days on top of that.
  const SEASON_3_MINTED = 9;

  // Every new character starts with 2 specialty levels already granted at
  // whitelist, on top of whatever the Advancement Pool has minted since.
  const STARTING_LEVELS = 2;

  // Frozen for now. Uncomment this live clock when Season 4 starts and update
  // SEASON_START to the real Season 4 start time, 00:00 UTC.
  //
  // import { onMount } from 'svelte';
  //
  // One Advancement Pool point is minted per character every 10 days from the
  // season start, for the life of the season.
  //
  // const SEASON_START = Date.UTC(2026, 7, 1, 0, 0, 0);
  // const DAY_MS = 24 * 60 * 60 * 1000;
  // const CYCLE_MS = 10 * DAY_MS;
  //
  // let poolCount = $state(0);
  // let countdownLabel = $state('');
  //
  // function update() {
  //   const now = Date.now();
  //   const elapsed = Math.max(0, now - SEASON_START);
  //   poolCount = Math.floor(elapsed / CYCLE_MS);
  //
  //   const nextMint = SEASON_START + (poolCount + 1) * CYCLE_MS;
  //   const remaining = Math.max(0, nextMint - now);
  //
  //   const days = Math.floor(remaining / DAY_MS);
  //   const hours = Math.floor((remaining % DAY_MS) / (60 * 60 * 1000));
  //   const minutes = Math.floor((remaining % (60 * 60 * 1000)) / (60 * 1000));
  //
  //   countdownLabel = `${days}d ${hours}h ${minutes}m`;
  // }
  //
  // onMount(() => {
  //   update();
  //   const interval = setInterval(update, 30 * 1000);
  //   return () => clearInterval(interval);
  // });

  const poolCount = SEASON_3_MINTED;
</script>

<div class="grid grid-cols-3 max-md:grid-cols-1 gap-3 mt-2">
  <div class="flex flex-col items-center justify-center text-center px-3 py-4 rounded border border-gold-700/30 bg-background-900/50">
    <div class="text-[0.7rem] font-cinzel uppercase tracking-wider text-tprimary-500 mb-1">Advancement Pool</div>
    <div class="text-3xl font-cinzel font-bold text-gold-300 leading-none">{poolCount}</div>
    <div class="text-xs text-tprimary-600 mt-1.5">points minted during Season 3</div>
  </div>
  <div class="flex flex-col items-center justify-center text-center px-3 py-4 rounded border border-gold-700/30 bg-background-900/50">
    <div class="text-[0.7rem] font-cinzel uppercase tracking-wider text-tprimary-500 mb-1">Total Levels Possible</div>
    <div class="text-3xl font-cinzel font-bold text-gold-300 leading-none">{poolCount + STARTING_LEVELS}</div>
    <div class="text-xs text-tprimary-600 mt-1.5">2 starting levels, plus every Advancement Pool point earned since</div>
  </div>
  <div class="flex flex-col items-center justify-center text-center px-3 py-4 rounded border border-gold-700/30 bg-background-900/50">
    <div class="text-[0.7rem] font-cinzel uppercase tracking-wider text-tprimary-500 mb-1">Season Clock</div>
    <div class="text-3xl font-cinzel font-bold text-gold-300 leading-none">Concluded</div>
    <div class="text-xs text-tprimary-600 mt-1.5">the clock resumes in Season 4</div>
  </div>
</div>
