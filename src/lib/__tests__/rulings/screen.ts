import en from '../../i18n/translations/en'

type Props = Record<string, unknown>
type Call = (argument?: unknown) => unknown

/** What the open screen has in its `useState` slots, in order. */
let memory: unknown[] = []
let slot = 0

/**
 * Lets a test step through a screen without a browser. Use as
 * `vi.mock('react', async (load) => steppable(await load()))`.
 */
export const steppable = <React extends object>(react: React) => ({
  ...react,
  useMemo: (make: Call) => make(),
  useContext: (context: { _currentValue: unknown }) =>
    context._currentValue ?? { language: 'en', t: en },
  useState: (initial: unknown) => {
    const values = memory
    const at = slot++
    if (!(at in values))
      values[at] = typeof initial === 'function' ? initial() : initial
    const set = (next: unknown) => {
      values[at] = typeof next === 'function' ? next(values[at]) : next
    }
    return [values[at], set]
  },
})

const parts = (node: unknown): Props[] => {
  if (Array.isArray(node)) return node.flatMap(parts)
  const props = (node as { props?: Props } | null)?.props
  return props ? [props, ...parts(props.children)] : []
}

export function openScreen<P>(Screen: (props: P) => unknown, props: P) {
  const values: unknown[] = []
  const draw = () => {
    memory = values
    slot = 0
    return parts(Screen(props))
  }
  const last = (name: string) =>
    draw()
      .filter((part) => typeof part[name] === 'function')
      .at(-1)![name] as Call

  return {
    /** The part of the screen that has this property. */
    part: <T = Props>(name: string) => draw().find((part) => name in part) as T,
    buttons: () => draw().filter((part) => 'onClick' in part),
    /** Taps a player, a character or an answer. */
    pick: (choice: unknown) => last('onSelect')(choice),
    /** Confirms the players chosen on a Storyteller screen. */
    choose: (...playerIds: string[]) => last('onConfirm')(playerIds),
    /** Taps the main button, which comes last. */
    next: () => last('onClick')(),
  }
}
