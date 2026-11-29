// Custom organization crest SVGs. Keyed by organization slug, so manifest
// entries reference them through entry.icon. Copied from src/routes/season-3/orgSvgs.ts.
import luminanceSvg from '$lib/assets/luminance.svg?raw';
import archivumSvg from '$lib/assets/Archivum.svg?raw';
import TrancendumSvg from '$lib/assets/Trancendum.svg?raw';
import noctumSvg from '$lib/assets/noctum.svg?raw';
import vampireHuntersSvg from '$lib/assets/vampire_hunters.svg?raw';
import banditsSvg from '$lib/assets/Bandits.svg?raw';
import dunleyMilitiaSvg from '$lib/assets/dunley_militia.svg?raw';
import venomBladesSvg from '$lib/assets/venom_blades.svg?raw';

export const orgSvgs: Record<string, string> = {
  'church-of-luminance': luminanceSvg,
  'the-archivum': archivumSvg,
  trancendum: TrancendumSvg,
  noctum: noctumSvg,
  'vampire-hunters-guild': vampireHuntersSvg,
  'farbane-bandits': banditsSvg,
  'dunley-militia': dunleyMilitiaSvg,
  venomblades: venomBladesSvg,
};
