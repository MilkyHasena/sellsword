// The ways he can fight. X goes to the next one.
//   main:    what a click does: 'shot' is the crossbow, anything else is a skill from mechanics/skills/
//   skills:  the skills on his keys in this style
//   open:    both hands are free, so he carries them open (the 'Arms_' clips) and the crossbow hangs on his back
//   hands:   an effect that stays in his palms
export const STYLES=[
  {id:'crossbow',name:'Crossbow',main:'shot',skills:['skill_fire_bolt','skill_frost_ring']},
  {id:'fire_hands',name:'Fire hands',main:'skill_ember',skills:['skill_flame_wave','skill_ember_rain'],open:true,hands:'fx_hands_lit'}];
