import type { CraftInstance, CraftSpec } from './poses'
import { createStarwingCraft, STARWING_SPEC } from './starwing'
import { createSeraphCraft, SERAPH_SPEC } from './seraph'
import { createBroomCraft, BROOM_SPEC } from './broom'
import { createJetpackCraft, JETPACK_SPEC } from './jetpack'
import { createSwordCraft, SWORD_SPEC } from './sword'
import { createHoverboardCraft, HOVERBOARD_SPEC } from './hoverboard'
import { createNimbusCraft, NIMBUS_SPEC } from './nimbus'
import { createGliderCraft, GLIDER_SPEC } from './glider'
import { createFishCraft, FISH_SPEC } from './fish'
import { createLunaCraft, LUNA_SPEC } from './luna'
import { createLongCraft, LONG_SPEC } from './long'
import { createSakuraCraft, SAKURA_SPEC } from './sakura'
import { createZeroCraft, ZERO_SPEC } from './zero'
import { createAbyssCraft, ABYSS_SPEC } from './abyss'
import { createCartCraft, CART_SPEC } from './cart'

export type { CraftInstance, CraftSpec, CraftUpdateContext, CraftPoseId } from './poses'
export { applyPilotPose } from './poses'

interface CraftEntry {
  spec: CraftSpec
  create: (color: number) => CraftInstance
}

const REGISTRY: CraftEntry[] = [
  { spec: STARWING_SPEC, create: createStarwingCraft },
  { spec: SERAPH_SPEC, create: createSeraphCraft },
  { spec: BROOM_SPEC, create: createBroomCraft },
  { spec: JETPACK_SPEC, create: createJetpackCraft },
  { spec: SWORD_SPEC, create: createSwordCraft },
  { spec: HOVERBOARD_SPEC, create: createHoverboardCraft },
  { spec: NIMBUS_SPEC, create: createNimbusCraft },
  { spec: GLIDER_SPEC, create: createGliderCraft },
  { spec: FISH_SPEC, create: createFishCraft },
  { spec: LUNA_SPEC, create: createLunaCraft },
  { spec: CART_SPEC, create: createCartCraft },
  { spec: LONG_SPEC, create: createLongCraft },
  { spec: SAKURA_SPEC, create: createSakuraCraft },
  { spec: ZERO_SPEC, create: createZeroCraft },
  { spec: ABYSS_SPEC, create: createAbyssCraft },
]

export const CRAFT_LIST: CraftSpec[] = REGISTRY.map((e) => e.spec)

// Stable by pilot identity, independent of grid order, replay focus or bot inputs.
// The selected pilot always gets first choice. Share the ninth model as a spare.
const hangar = [
  STARWING_SPEC,
  SERAPH_SPEC,
  BROOM_SPEC,
  JETPACK_SPEC,
  FISH_SPEC,
  SWORD_SPEC,
  NIMBUS_SPEC,
  HOVERBOARD_SPEC,
]
export function craftForPilot(id: number, selected = -1, choice = STARWING_SPEC.id) {
  if (id === selected) return getCraftSpec(choice).id
  const stock = hangar[id] ?? STARWING_SPEC
  return selected >= 0 && stock.id === choice ? GLIDER_SPEC.id : stock.id
}

export function getCraftSpec(id: string | null | undefined): CraftSpec {
  return REGISTRY.find((e) => e.spec.id === id)?.spec || REGISTRY[0].spec
}

export function createCraft(id: string | null | undefined, color: number): CraftInstance {
  const entry = REGISTRY.find((e) => e.spec.id === id) || REGISTRY[0]
  return entry.create(color)
}
