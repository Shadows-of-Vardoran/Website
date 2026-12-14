// Shared by the console loader and the static Codex build.
/**
 * @param {import('./command-catalog').CommandCatalog} catalog
 * @param {import('./command-catalog').CatalogOverrides} overrides
 */
export function applyOverrides(catalog, overrides) {
  for (const command of catalog.commands) {
    const override = overrides.commands?.[command.id];
    if (override?.category) command.category = override.category;
    if (override?.description) command.description = override.description;
    if (override?.alias) command.alias = override.alias;
    if (override?.examples) command.examples = override.examples;
    for (const variant of command.variants) {
      for (const param of variant.params) {
        for (const hint of [overrides.params?.[param.name], override?.params?.[param.name]]) {
          if (hint?.description) param.description = hint.description;
          if (hint?.values) param.values = hint.values;
          if (hint?.placeholder) param.placeholder = hint.placeholder;
        }
      }
    }
  }
}
