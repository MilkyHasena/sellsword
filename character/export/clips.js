// The clips skills may ask for by name: which clip in the model, how long it runs, and the moment its action happens (seconds).
// 'arms' clips are laid over whatever the legs are doing. twist turns the chest: [time, radians], + is to his left.
// The times come from character/source/clips.py, so change both together.
export const CLIPS={
  clip_player_cast_fire:{clip:'Cast_Fire',length:.66,release:.28,arms:true,twist:[[0,0],[.20,.30],[.31,-.30],[.42,-.24],[.66,0]]}};
