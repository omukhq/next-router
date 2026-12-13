/** The pages the home panel opens: each is a real page of this site. */
export const STATIONS = [
  { href: '/products', name: 'Products', note: 'a slow server page, 1.4 s' },
  { href: '/checkout', name: 'Checkout', note: 'with a loading.tsx' },
  { href: '/old-address', name: 'Old address', note: 'redirects to Products' },
  { href: '/', name: 'Home', note: 'fast' },
] as const;
