// What his gear adds up to. Everything that uses a bonus reads it from the one object made here, so nothing else needs to know about items.
// Multipliers start at 1, amounts at 0, powers at false. The names come from mechanics/items/loot.json.
export const POWERS=['fan','cinder','ambush','stand','free'];
const plain=()=>({health:0,taken:1,speed:1,physical:1,fire:1,haste:1,mana:0,regen:1,flask:1,lifekill:0,manakill:0,...Object.fromEntries(POWERS.map(p=>[p,false]))});
export const createStats=plain;
// sums: {health: 20, armour: 9, ...} in points and percent ; the limits keep a lucky set from breaking the fight
export function setStats(stats,sums,powers){const v=k=>sums[k]||0,k=(n,lo,hi)=>1+Math.min(hi,Math.max(lo,v(n)))/100;
  Object.assign(stats,plain(),{health:Math.max(-60,v('health')),taken:1-Math.min(60,Math.max(0,v('armour')))/100,speed:k('speed',-15,25),physical:k('physical',-50,200),fire:k('fire',-50,200),haste:k('haste',-20,60),mana:Math.max(-30,v('mana')),regen:k('regen',-50,300),flask:k('flask',-50,200),lifekill:v('lifekill'),manakill:v('manakill')});
  for(const p of powers)stats[p]=true;return stats}
