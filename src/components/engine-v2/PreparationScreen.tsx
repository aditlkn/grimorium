import { useState } from 'react'
import { resolveStorytellerChoice } from '../../lib/engine-v2/state'
import {
  describeQuestion,
  getInfoChoice,
  openPreparation,
  savePreparation,
} from '../../lib/engine-v2-game'
import type { PreparedAnswer } from '../../lib/engine-v2-game'
import type { Game, GameState } from '../../lib/types'
import { StorytellerChoiceScreen } from './StorytellerChoiceScreen'

type Props = {
  game: Game
  state: GameState
  playerId: string
  roleId: string
  onComplete: (game: Game) => void
}

/** Decides ahead of the first night what a player will learn. */
export function PreparationScreen({
  game,
  state,
  playerId,
  roleId,
  onComplete,
}: Props) {
  const [engine, setEngine] = useState(() => openPreparation(game))
  const [answers, setAnswers] = useState<Record<string, PreparedAnswer>>({})

  const choice = getInfoChoice(engine, playerId, roleId)
  if (!choice) return null

  const handleAnswer = (value: string) => {
    const next = resolveStorytellerChoice(engine, choice.id, value)
    const nextAnswers = {
      ...answers,
      [choice.id]: { value, question: describeQuestion(choice) },
    }
    if (!getInfoChoice(next, playerId, roleId)) {
      onComplete(savePreparation(game, nextAnswers))
      return
    }
    setEngine(next)
    setAnswers(nextAnswers)
  }

  return (
    <StorytellerChoiceScreen
      key={choice.id}
      game={game}
      state={state}
      choice={choice}
      onAnswer={handleAnswer}
    />
  )
}
