export interface PluginMenuEntry {
  id: string;
  name: string;
  url?: string;
  open?: () => unknown;
  adminOnly?: boolean;
  available?: () => boolean;
}

declare global {
  interface Window {
    JellyNetMenuEntries?: PluginMenuEntry[];
    JellyNetMenu?: { register(entry: PluginMenuEntry): () => void };
  }
}

const registered = new Map<string, PluginMenuEntry>();
window.JellyNetMenu = {
  register(entry) {
    registered.set(entry.id, entry);
    document.dispatchEvent(new Event('jellynet:menu-changed'));
    return () => {
      if (registered.get(entry.id) === entry) registered.delete(entry.id);
      document.dispatchEvent(new Event('jellynet:menu-changed'));
    };
  }
};

export function pluginEntries(isAdmin: boolean): PluginMenuEntry[] {
  const entries = [...registered.values(), ...(window.JellyNetMenuEntries ?? [])];
  // Delegate to real plugin controls, retaining their own route and permission handling.
  const native = document.querySelectorAll<HTMLElement>(
    '.skinHeader .headerRight a[href], .skinHeader .headerRight button, .MuiAppBar-root .MuiToolbar-root button, '
    + '.mainDrawer a[href], [data-jellynet-plugin-link]'
  );
  for (const control of native) {
    if (control.closest('.osdHeader, .jn-root') || control.classList.contains('hide') || control.hidden || control.getAttribute('aria-hidden') === 'true') continue;
    if (control.closest('.mainDrawer')) {
      const href = control.getAttribute('href') ?? '';
      if (href === '#' || /^[0-9a-f-]{32,36}$/i.test(control.dataset.itemid ?? '')
          || /^#\/(?:home|movies|tv|livetv|music|musicvideos|playlists|boxsets|mixed|books|metadata|mypreferencesmenu|userprofile|quickconnect|dashboard)(?:[/?]|$)/i.test(href)) continue;
    }
    if (/header(?:Sync|AudioPlayer|Cast|Search|User)Button/.test(control.className)
        || control.querySelector('[data-testid="ArrowBackIcon"],[data-testid="CastIcon"],[data-testid="GroupsIcon"],[data-testid="SearchIcon"],[data-testid="AccountCircleIcon"],[data-testid="MenuIcon"],[data-testid="MenuOpenIcon"],[data-testid="PersonIcon"],[data-testid="HomeIcon"]')) continue;
    const name = control.dataset.jellynetName || control.getAttribute('aria-label') || control.title || control.textContent?.trim();
    if (!name) continue;
    const url = control instanceof HTMLAnchorElement ? control.getAttribute('href') || undefined : undefined;
    const adminOnly = control.dataset.jellynetAdminOnly === 'true' || /^(?:#\/|\/web\/#\/)(?:dashboard|configurationpage)(?:[/?]|$)/i.test(url ?? '');
    entries.push({ id: control.id || name, name, url: url === '#' ? undefined : url,
      adminOnly, open: () => { if (control.isConnected) control.click(); }, available: () => control.isConnected });
  }
  return entries.filter(entry => {
    const adminRoute = /^#\/(?:dashboard|configurationpage)(?:[/?]|$)/i.test(entry.url?.slice(entry.url.indexOf('#')) ?? '');
    try { return !!entry.id && !!entry.name && (!(entry.adminOnly || adminRoute) || isAdmin) && (!entry.available || entry.available()); }
    catch { return false; }
  });
}
