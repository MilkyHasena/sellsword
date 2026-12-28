// How fast he moves in each gait. The clips were made with these same numbers (tools/blender/motion.py), so change both together.
// Speed (m/s) and cycle time (s) for a walk toward local angle phi; same formula the clips were authored with.
export function gait(phi){const c=Math.cos(phi),f=Math.max(c,0),b=Math.max(-c,0);return{v:1.55+.35*f-.10*b,T:.80+.13*f+.06*b}}
// The same for the jog, plus the share of the cycle each foot is down; and the sprint, which only runs forward.
export function jog(phi){const c=Math.cos(phi),f=Math.max(c,0),b=Math.max(-c,0);return{v:2.9+.6*f-.4*b,T:.64+.06*f+.02*b,ds:.48-.06*f}}
export const SPRINT={v:5.8,T:.56,ds:.30},WALK_PACE=1.1;
