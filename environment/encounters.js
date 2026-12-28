// Where enemies wait, area by area. A pack rises when he comes within `near` metres of its middle, somewhere within `r` metres of it.
export const START=[0,1.2]; // where he begins, and begins again
export const ENCOUNTERS=[
  {id:'courtyard',at:[-1,-2],r:5.5,near:99,after:3,husk:2,spider:1}, // after: seconds from the first key press
  {id:'colonnade',at:[25,.7],r:4.5,near:10.5,husk:3,spider:0,mourner:1},
  {id:'gatehouse',at:[39.5,.7],r:4,near:10,husk:2,spider:3},
  {id:'great hall',at:[56.8,.5],r:7,near:10.5,husk:6,spider:2,mourner:1},
  {id:'terrace',at:[56.5,25],r:5.5,near:10.5,husk:3,spider:3,mourner:1},
  {id:'bridge',at:[30,22],r:5.5,near:10.5,husk:3,spider:1,mourner:1},
  {id:'graveyard',at:[1.5,22.5],r:7.5,near:10.5,husk:8,spider:2,mourner:2}];
