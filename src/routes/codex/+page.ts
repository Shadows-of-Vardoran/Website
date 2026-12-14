import { redirect } from '@sveltejs/kit';
import type { PageLoad } from './$types';

export const load: PageLoad = ({ url }) => {
  const page = url.searchParams.get('page');
  if (page === 'systems/magic' || page === 'systems/world-particulars') {
    const destination = new URL(url);
    destination.searchParams.set('page', page === 'systems/magic' ? 'magic' : 'systems/faq');
    redirect(307, destination);
  }
};
