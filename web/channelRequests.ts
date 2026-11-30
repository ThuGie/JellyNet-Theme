// Channel episode requests belong to the route that started them.
export function cancelStaleChannelRequests() {
  const active = new Map<AbortController,string>();
  const original = window.fetch.bind(window);
  window.fetch = (input,init) => {
    const url = new URL(typeof input==='string' ? input : input instanceof URL ? input.href : input.url,location.href);
    if(url.origin!==location.origin || !/\/Channels\/[a-f0-9-]+\/Items$/i.test(url.pathname) || (init?.method ?? 'GET').toUpperCase()!=='GET') return original(input,init);
    const controller=new AbortController();active.set(controller,location.hash);
    const upstream=init?.signal ?? (input instanceof Request ? input.signal : undefined);
    const abort=()=>controller.abort();
    if(upstream?.aborted)controller.abort();else upstream?.addEventListener('abort',abort,{once:true});
    return original(input,{...init,signal:controller.signal}).finally(()=>{active.delete(controller);upstream?.removeEventListener('abort',abort)});
  };
  const cancel=()=>{for(const [controller,hash] of active)if(hash!==location.hash)controller.abort()};
  window.addEventListener('hashchange',cancel);
  window.addEventListener('popstate',cancel);
}
