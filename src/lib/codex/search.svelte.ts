// Global state for the Codex search modal. Any component can open the modal
// through openSearch(). SearchModal.svelte, mounted once from the root layout,
// reads and writes this store.

class SearchStore {
  open = $state(false);
  query = $state('');

  openSearch = (initialQuery?: string) => {
    if (initialQuery !== undefined) this.query = initialQuery;
    this.open = true;
  };

  closeSearch = () => {
    this.open = false;
  };
}

export const searchStore = new SearchStore();
export const openSearch = searchStore.openSearch;
