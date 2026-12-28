// Every number that shapes how he moves, dodges and takes a hit. Change them here and reload: nothing else needs rebuilding.
// Speeds of the gaits themselves are in character/export/gaits.js, because the clips were made to match them.
export const FEEL={jog:1,sprint:1,   // multipliers, set by the sliders
  pace:1.1,                         // the walk while shooting
  start:14,stop:13,turn:20,         // how hard he speeds up, stops and reverses
  surge:.05,lean:.0085,face:13,sink:.010,land:.035,
  roll:3.7,buffer:.26,cool:.05,steer:.07};
// The dodge: its length in seconds, and the length of the clip that is played faster to fit it.
// Its speed over time: push off, carry through the tumble, then bleed off as the feet come down.
export const ROLL={length:.72,clip:.86,safe:.74,profile:[[0,.18],[.13,.88],[.24,1],[.44,.90],[.58,.62],[.70,.24],[.82,.05],[1,0]]};
// Being hit: how long he cannot be hit again, how long he staggers, how hard he is pushed.
// Struck by cold: how fast he still walks and runs.
export const CHILL=.62;
export const HURT={safe:.9,stun:.26,push:3.1,lean:3.4};
// His health, and the flask: how much it heals and how fast, how often it can be used, and how many kills fill one use again.
export const LIFE={max:100,flask:{heals:45,time:.7,charges:3,everyKills:8}};
// What skills are paid with: the full amount, and how much comes back each second.
export const MANA={max:50,regen:5};
// What the special powers of unique items do. angle in radians, times in seconds, reach in metres.
export const GEAR={fan:{angle:.17,share:.6},ambush:{time:1.5,deals:2},stand:{after:.8,takes:.5,deals:1.4},cinder:{reach:2.1,damage:14},free:{slower:2}};
export const BODY=.36; // his radius
