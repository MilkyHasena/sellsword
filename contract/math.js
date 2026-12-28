// Small maths every workshop uses.
export const clamp=(x,a,b)=>Math.min(b,Math.max(a,x));
export const wrap=a=>{a=(a+Math.PI)%(2*Math.PI);return a<0?a+Math.PI:a-Math.PI}; // an angle, brought into -180..180 degrees
export const damp=(r,dt)=>1-Math.exp(-r*dt); // how much of the way to go this frame, at rate r
