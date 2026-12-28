// How the workshops talk: one announces what happened, others react. The events are listed in events.md.
// Listeners run at once, in the order they were added.
export function createBus(){const on={},all=[];return{
  on(name,f){(on[name]??=[]).push(f);return()=>{on[name]=on[name].filter(x=>x!==f)}},
  any(f){all.push(f)}, // hears everything: for tests and debugging
  emit(name,data={}){for(const f of all)f(name,data);for(const f of on[name]||[])f(data)}}}
