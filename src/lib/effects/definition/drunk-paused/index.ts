import { EffectDefinition } from '../../types'

/**
 * Remembers who a Philosopher made drunk while that Philosopher is drunk or
 * poisoned themselves. Kept up to date by `syncDerivedEffects()`.
 */
const definition: EffectDefinition = {
  id: 'drunk_paused',
  icon: 'beer',
  defaultType: 'marker',
}

export default definition
