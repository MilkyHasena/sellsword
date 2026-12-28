// The clips skills may ask for by name: which clip in the model, how long it runs, and the moment its action happens (seconds).
// 'arms' clips are laid over whatever the legs are doing. twist turns the chest: [time, radians], + is to his left.
// The times come from character/source/clips.py, so change both together.
export const CLIPS={
  clip_player_cast_ring:{clip:'Cast_Ring',length:.76,release:.36,arms:true,twist:[[0,0],[.29,.10],[.38,-.12],[.76,0]]},
  clip_player_cast_rain:{clip:'Cast_Rain',length:.86,release:.38,arms:true,twist:[[0,0],[.86,0]]},
  clip_player_dart_l:{clip:'Cast_Dart_L',length:.34,release:.12,arms:true,twist:[[0,0],[.075,.16],[.14,-.22],[.34,0]]},
  clip_player_dart_r:{clip:'Cast_Dart_R',length:.34,release:.12,arms:true,twist:[[0,0],[.075,-.16],[.14,.22],[.34,0]]},
  clip_player_wave:{clip:'Cast_Wave',length:.78,release:.30,arms:true,twist:[[0,0],[.78,0]]},
  clip_player_swap:{clip:'Cast_Swap',length:.50,release:.24,arms:true,twist:[[0,0],[.24,-.18],[.50,0]]},
  clip_player_cast_fire:{clip:'Cast_Fire',length:.66,release:.28,arms:true,twist:[[0,0],[.20,.30],[.31,-.30],[.42,-.24],[.66,0]]}};
