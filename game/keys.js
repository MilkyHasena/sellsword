// Which key does what. Everything that listens to the keyboard asks code(e) for the key's usual meaning, so a changed key works everywhere at once.
export const ACTIONS=[['up','Move up','KeyW'],['down','Move down','KeyS'],['left','Move left','KeyA'],['right','Move right','KeyD'],['sprint','Sprint','ShiftLeft'],['dodge','Dodge roll','Space'],['skill1','First skill','KeyQ'],['skill2','Second skill','KeyE'],['style','Change fighting style','KeyX'],['flask','Healing flask','Digit1'],['take','Pick up item','KeyF'],['bag','Bag','KeyI'],['clothes','Clothes','KeyC'],['sound','Sound on or off','KeyM']];
const usual=Object.fromEntries(ACTIONS.map(([a,,c])=>[a,c])),NAMES={Space:'Space',ShiftLeft:'Shift',ShiftRight:'Right shift',ControlLeft:'Ctrl',ControlRight:'Right ctrl',AltLeft:'Alt',AltRight:'Right alt',Tab:'Tab',Enter:'Enter',Backspace:'Backspace',CapsLock:'Caps lock',ArrowUp:'↑',ArrowDown:'↓',ArrowLeft:'←',ArrowRight:'→'};
const plain=c=>NAMES[c]||c.replace(/^(Key|Digit)/,'').replace(/^Numpad/,'Num ');
let set={};try{const v=JSON.parse(localStorage.getItem('sellsword-keys'));for(const a in usual)if(typeof v?.[a]?.[0]==='string')set[a]=[v[a][0],String(v[a][1]).slice(0,14)];
  // a key chosen earlier may since have become the usual key of something new: that takes the key which was given up
  for(const a in usual)if(!set[a]){const b=Object.keys(set).find(b=>set[b][0]===usual[a]);if(b){let c=b;while(Object.values(set).some(x=>x[0]===usual[c])){const n=Object.keys(set).find(k=>set[k][0]===usual[c]);if(n===b)break;c=n}set[a]=[usual[c],plain(usual[c])]}}}catch{}
const save=()=>{try{localStorage.setItem('sellsword-keys',JSON.stringify(set))}catch{}for(const f of heard)f()},heard=[];
const at=a=>set[a]?.[0]||usual[a];
export const keys={
  code(e){const c=e.code;for(const a in usual)if(at(a)===c)return usual[a];if(c==='ShiftRight'&&at('sprint')==='ShiftLeft')return c;return Object.values(usual).includes(c)||c==='ShiftRight'?'':c},
  label:a=>set[a]?.[1]||plain(usual[a]),
  // give an action a new key. If another action had it, the two change places
  bind(a,e){const c=e.code,old=[at(a),keys.label(a)],other=Object.keys(usual).find(b=>b!==a&&at(b)===c),name=e.key?.length===1&&e.key!==' '?e.key.toUpperCase():plain(c);if(other)set[other]=old;set[a]=[c,name];for(const b in set)if(set[b][0]===usual[b])delete set[b];save();return other},
  reset(){set={};save()},get changed(){return Object.keys(set).length>0},
  onChange(f){heard.push(f)},
  // write the current keys wherever the page shows them
  paint(){for(const n of document.querySelectorAll('[data-key]'))n.textContent=keys.label(n.dataset.key)}};
keys.onChange(keys.paint);
