import { renderToStaticMarkup } from 'react-dom/server'
import { expect, it, vi } from 'vitest'
import { I18nProvider } from '../../lib/i18n'
import { getRole } from '../../lib/roles'
import { makePlayer, makeState } from '../../lib/__tests__/helpers'
import { HandbackContext } from '../context/PlayerFacingContext'
import { RolePickerGrid } from './RolePickerGrid'

// The language setting is read from here.
vi.stubGlobal('localStorage', { getItem: () => 'en', setItem: () => {} })

const picker = (isPlayerFacing: boolean) =>
  renderToStaticMarkup(
    <I18nProvider>
      <HandbackContext.Provider
        value={{ isPlayerFacing, requestHandback: (done) => done() }}
      >
        <RolePickerGrid
          roles={[getRole('sage')!]}
          state={makeState({
            players: [makePlayer({ roleId: 'sage', name: 'Rohit' })],
          })}
          selected={[]}
          onSelect={() => {}}
        />
      </HandbackContext.Provider>
    </I18nProvider>,
  )

it('does not tell the Philosopher that Rohit is the Sage', () => {
  expect(picker(true)).not.toContain('Rohit')
})

it('still tells the Storyteller', () => {
  expect(picker(false)).toContain('Rohit')
})
