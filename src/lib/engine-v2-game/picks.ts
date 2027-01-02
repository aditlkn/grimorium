import type { IconName } from '../../components/atoms'

/** How a player's ability asks for other players at night. */
export type NightPick = {
  actionKind: string
  count: 0 | 1 | 2
  icon: IconName
  who: 'anyone' | 'others' | 'others_alive' | 'alive'
  /** Keys in the character's own translations. */
  title?: string
  prompt?: string
}

const NIGHT_PICKS: NightPick[] = [
  {
    actionKind: 'poison',
    count: 1,
    icon: 'flask',
    who: 'alive',
    title: 'info',
    prompt: 'selectPlayerToPoison',
  },
  {
    actionKind: 'protect',
    count: 1,
    icon: 'shield',
    who: 'others_alive',
    title: 'info',
    prompt: 'selectPlayerToProtect',
  },
  {
    actionKind: 'kill',
    count: 1,
    icon: 'skull',
    who: 'alive',
  },
  {
    actionKind: 'choose_master',
    count: 1,
    icon: 'user',
    who: 'others_alive',
    title: 'info',
    prompt: 'selectPlayerAsMaster',
  },
  {
    actionKind: 'read_fortune',
    count: 2,
    icon: 'users',
    who: 'anyone',
    title: 'fortuneTellerInfo',
    prompt: 'selectTwoPlayersToCheck',
  },
  {
    actionKind: 'inspect_after_night_death',
    count: 1,
    icon: 'user',
    who: 'others',
    title: 'ravenkeeperInfo',
    prompt: 'selectPlayerToSeeRole',
  },
  { actionKind: 'view_grimoire', count: 0, icon: 'bookUser', who: 'anyone' },
]

export function getNightPick(actionKind: string): NightPick | undefined {
  return NIGHT_PICKS.find((pick) => pick.actionKind === actionKind)
}
