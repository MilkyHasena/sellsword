// How the crossbow handles. Times in seconds, distances in metres.
export const CROSSBOW={
  damage:{type:'physical',amount:10},
  reload:.60,   // from one shot to the next
  hold:.75,     // how long he keeps walking and aiming after a shot
  ask:.25,      // a click still counts this long if he is not ready yet
  kick:.13,     // how far the shot tips his chest back
  reach:.30,    // from the hand to where the shot appears
  speed:30,life:.6,hitRadius:.42};
