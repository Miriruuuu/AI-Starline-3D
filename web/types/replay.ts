export interface ArenaMeta {
  half_length: number
  half_width: number
  height: number
  corner_r: number
  seam_r: number
  goal_half_w: number
  goal_height: number
  goal_depth: number
  post_radius: number
  ball_radius: number
  player_radius: number
  player_height: number
}

export interface PlayerMeta {
  id: number
  team: number // 0 = Blue, 1 = Red
  slot: number
  name: string
  avatar: string
  skills?: [string, string]
  goals: number
  touches: number
  kicks: number
  lobs: number
  headers: number
  dashes: number
  skill_uses?: number
}

export interface MatchEvent {
  t: number
  type: 'kick' | 'skill' | 'dome_bounce' | 'post_hit' | 'goal' | 'kickoff' | 'stall_reset' | 'overtime' | 'pad_bounce' | 'claw_release' | 'kungfu_kick' | 'blaster_shot' | 'bullet_hit'
  p: [number, number, number]
  team: number
  pid: number
  d: string
  v: number
}

// Compact player tuple:
// [x, y, z, vx, vy, vz, facing, dash_ticks, kick_kind, last_kick_tick,
//  doom_buff?, bull_ticks?, stunned_ticks?, sky_buff?, curve_buff?, grapple_state?, gx?, gy?, gz?, gravity_walk_ticks?, snx?, sny?, snz?, sky_dive_buff?, stamina?]
export type PlayerTuple = [
  number, number, number,
  number, number, number,
  number, number, number, number,
  number?, number?, number?,
  number?, number?, number?, number?, number?, number?, number?, number?, number?, number?, number?, number?,
]

// Compact ball tuple:
// [bx, by, bz, bvx, bvy, bvz, awx, awy, awz, doom_ticks?, sky_launch_ticks?, curve_ticks?, stasis_ticks?, curve_spin?, dome_cling_state?, blaze_ticks?, low_grav_ticks?]
export type BallTuple = [
  number, number, number,
  number, number, number,
  number, number, number,
  number?, number?, number?, number?, number?, number?, number?, number?,
]

export type BarrierTuple = [number, number, number, number, number, number]

export interface TickFrame {
  t: number
  sb: number
  sr: number
  ot: number
  gp: number
  b: BallTuple
  p: PlayerTuple[]
  br?: BarrierTuple[]
  gy?: [number, number]             // [goal_blue_y, goal_red_y] when moving_goal is active
  cl?: [number, number, number, number] // [holding, x, y, z] when claw is active
  hn?: [number, number]             // [horn_blue, horn_red] when comeback is active
  bl?: [number, number, number, number, number, number, number][] // [team, x, y, z, vx, vy, vz]
}

export interface SoccerReplay {
  version: number
  mode: string
  seed: number
  team_size: number
  tick_dt: number
  score_blue: number
  score_red: number
  winner: number
  total_ticks: number
  went_overtime: boolean
  field_mods?: string[]
  match_mods?: string[]
  bounce_pads?: [number, number, number][]
  arena: ArenaMeta
  players: PlayerMeta[]
  events: MatchEvent[]
  frames: TickFrame[]
}
