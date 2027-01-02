import type { EngineState } from '../engine-v2/state'

/** An answer given before the first night, kept until its step is opened. */
export type PreparedAnswer = {
  value: string
  /** The question as it was asked. If it changes, it's asked again. */
  question: string
}

/** What a saved game needs for engine v2 to carry on. */
export type EngineV2Game = {
  state: EngineState
  answers: Record<string, PreparedAnswer>
  /** The day is over, but the Storyteller may still have to decide something. */
  isDayOver?: boolean
}
