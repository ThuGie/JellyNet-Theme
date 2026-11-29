export const themes = [
  { id: 'marquee', name: 'Ruby Matinee', description: 'Wine red, warm cream, golden lights.', colors: ['#260d15', '#501323', '#501827', '#38101c', '#8d3748', '#fff5e6', '#f3c8cb', '#ffbd69', '#21160e'], scrim: '100 16 33' },
  { id: 'midnight', name: 'Midnight Premiere', description: 'Deep navy with a cool blue spotlight.', colors: ['#0b1424', '#12233c', '#192c48', '#101e33', '#456588', '#f0f6ff', '#bbcee5', '#90c5ff', '#0b1b2c'], scrim: '11 20 36' },
  { id: 'carbon', name: 'Carbon Cut', description: 'Charcoal, soft silver, nothing in the way.', colors: ['#121416', '#1c2024', '#272c31', '#1b1f23', '#59636d', '#f5f6f7', '#c5ccd3', '#d5e3ee', '#15202b'], scrim: '18 20 22' },
  { id: 'velvet', name: 'Velvet Afterhours', description: 'Plum shadows and a lilac glow.', colors: ['#191124', '#2a1b3b', '#38274a', '#251a33', '#785a91', '#faf2ff', '#dac3e8', '#d8acff', '#261137'], scrim: '25 17 36' },
  { id: 'forest', name: 'Forest Encore', description: 'Evergreen with a soft mint finish.', colors: ['#0c1c19', '#132f29', '#203d34', '#142b25', '#4d7869', '#effbf4', '#bedacc', '#a5e5bc', '#10271b'], scrim: '12 28 25' }
] as const;

export type ThemeId = typeof themes[number]['id'];
const tokens = ['bg', 'header', 'panel', 'raised', 'edge', 'copy', 'muted', 'accent', 'ink'];
const startupKey = () => 'jellynet-startup-bg:' + location.pathname.replace(/\/web(?:\/.*)?$/, '');
export function rememberTheme(id?: string) {
  const theme = themes.find(theme => theme.id === id) ?? themes[0];
  try { localStorage.setItem(startupKey(), theme.colors[0]); } catch { /* Storage is optional. */ }
  document.documentElement.style.setProperty('--jn-startup-background', theme.colors[0]);
}
export function applyTheme(id?: string) {
  const theme = themes.find(theme => theme.id === id) ?? themes[0];
  document.documentElement.dataset.jellynetTheme = theme.id;
  tokens.forEach((token, index) => document.documentElement.style.setProperty('--jn-color-' + token, theme.colors[index]));
  document.documentElement.style.setProperty('--jn-color-scrim', theme.scrim);
}
export function clearTheme() {
  try { localStorage.removeItem(startupKey()); } catch { /* Storage is optional. */ }
  document.documentElement.style.removeProperty('--jn-startup-background');
  delete document.documentElement.dataset.jellynetTheme;
  [...tokens, 'scrim'].forEach(token => document.documentElement.style.removeProperty('--jn-color-' + token));
}
