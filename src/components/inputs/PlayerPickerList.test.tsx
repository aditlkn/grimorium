import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it, vi } from 'vitest'
import { addEffectTo, makePlayer } from '../../lib/__tests__/helpers'
import { I18nProvider } from '../../lib/i18n'
import { PlayerFacingScreen } from '../layouts/PlayerFacingScreen'
import { PlayerPickerList } from './PlayerPickerList'

// The language setting is read from here.
vi.stubGlobal('localStorage', { getItem: () => 'en', setItem: () => {} })

const render = (roleId: string, isPlayerFacing: boolean) => {
  const player = addEffectTo(
    makePlayer({ id: 'p1', name: 'Ana', roleId }),
    'poisoned',
  )
  const list = (
    <PlayerPickerList players={[player]} selected={[]} onSelect={() => {}} />
  )
  return renderToStaticMarkup(
    <I18nProvider>
      {isPlayerFacing ? <PlayerFacingScreen>{list}</PlayerFacingScreen> : list}
    </I18nProvider>,
  )
}

describe('PlayerPickerList', () => {
  it('shows characters to the storyteller', () => {
    expect(render('imp', false)).toContain('Imp')
  })

  it('looks the same to a player whatever the characters are', () => {
    expect(render('imp', true)).toContain('Ana')
    expect(render('imp', true)).toBe(render('chef', true))
  })
})
