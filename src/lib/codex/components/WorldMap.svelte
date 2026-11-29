<script lang="ts">
  // World map with expand, drag pan, ctrl+wheel zoom, and reset. Extracted
  // verbatim from the season 3 page. collapsedHeight sets the resting height.
  let { collapsedHeight = 200 }: { collapsedHeight?: number } = $props();

  let mapExpanded = $state(false);
  let expandedHeight = $state(collapsedHeight);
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
</script>

<div
  role="button"
  tabindex="0"
  class="w-full mb-4 relative group rounded-lg border border-tprimary-900/50 cursor-pointer select-none"
  style:height={mapExpanded ? expandedHeight + 'px' : collapsedHeight + 'px'}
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
        <span class="font-cinzel text-5xl max-md:text-2xl font-bold text-tprimary-100 tracking-widest" style:text-shadow="0 0 20px rgba(0,0,0,0.8), 0 2px 4px rgba(0,0,0,0.6)"
          >View World Map</span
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
