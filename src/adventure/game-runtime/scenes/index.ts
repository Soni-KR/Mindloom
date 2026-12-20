import { islandsScene, vaultScene } from './islands-vault'
import { forestScene, rescueScene } from './forest-rescue'
import { trafficScene, relayScene } from './traffic-relay'
import type { CognitiveDomain } from '../../audience-policy'
import type { AdventureScene } from '../types'
export const ADVENTURE_SCENES: Record<CognitiveDomain, AdventureScene> = {
  memory: islandsScene,
  'attention-control': trafficScene,
  flexibility: forestScene,
  'processing-speed': relayScene,
  reasoning: vaultScene,
  planning: rescueScene,
}

