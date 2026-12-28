// The levels, and the enemies in them.
//   areas: a pack rises when he comes within `near` metres of an area's middle, somewhere within `r` metres of it
//   waves: what the first, second, third... pack holds, in the order he meets them, whichever way he walks. One wave for each area.
// So it always begins with a husk or two, spiders join later, and the Mourners come last.
//   boss: who sleeps in an area. He wakes when he is approached and nothing else is left, and takes no wave
export const LEVELS=[
  {id:'ruins',name:'The ruins',start:[0,1.2],face:.7,won:'The ruins are quiet',
    way:{at:[-5.45,17.25],to:1,text:'Descend into the crypts',found:'The crypt in the graveyard stands open.'}, // opens when every pack is gone
    areas:[
      {id:'courtyard',at:[-1,-2],r:5.5,near:99,after:3}, // after: seconds from the first key press
      {id:'colonnade',at:[25,.7],r:4.5,near:10.5},
      {id:'gatehouse',at:[39.5,.7],r:4,near:10},
      {id:'great hall',at:[56.8,.5],r:7,near:10.5},
      {id:'terrace',at:[56.5,25],r:5.5,near:10.5},
      {id:'bridge',at:[30,22],r:5.5,near:10.5},
      {id:'graveyard',at:[1.5,22.5],r:7.5,near:10.5}],
    waves:[{husk:1},{husk:2},{husk:2,spider:1},{husk:3,spider:1},{husk:2,spider:2},{husk:3,spider:1,mourner:1},{husk:4,spider:2,mourner:1}]},
  {id:'crypts',name:'The crypts',start:[95.6,29.2],face:1.57,won:'The crypts are silent',
    way:{at:[93.3,29.2],to:0,text:'Climb back to the ruins',found:'The stairs to the ruins are clear.'},
    areas:[
      {id:'ossuary',at:[114,29.2],r:4.6,near:10.5},
      {id:'chapel',at:[110.2,20],r:4.2,near:5},
      {id:'flooded hall',at:[136,28],r:7,near:11},
      {id:'vault',at:[136,47],r:6,near:10},
      {id:'choir',at:[136,1.6],r:6.5,near:7.5,boss:'king',face:0}],
    waves:[{husk:2},{husk:2,spider:1},{husk:3,spider:2},{husk:4,spider:2,mourner:2}]}];
export const START=LEVELS[0].start;
