import type { RoleGuide } from '../../../guide'

const guide: RoleGuide = {
  scenarios: [
    {
      seats: [
        { roleId: 'slayer' },
        { name: 'Ana', roleId: 'imp', mark: 'chosen' },
      ],
      text: {
        en: {
          title: 'You shoot the Demon',
          story:
            'You say in front of everyone that you are the Slayer and choose Ana. Ana is the Imp and dies at once.',
          outcome: 'Ana dies. Good wins',
        },
        es: {
          title: 'Disparas al Demonio',
          story:
            'Dices ante todos que eres el Verdugo y eliges a Ana. Ana es el Diablo y muere al instante.',
          outcome: 'Ana muere. Gana el bien',
        },
      },
    },
    {
      seats: [
        { roleId: 'slayer' },
        { name: 'Ana', roleId: 'poisoner', mark: 'chosen' },
      ],
      text: {
        en: {
          title: 'You shoot a Minion',
          story:
            "Only the Demon dies to your shot. Nothing happens, and all you know is that Ana probably isn't the Demon.",
          outcome: 'Nothing happens. Your shot is used',
        },
        es: {
          title: 'Disparas a un Secuaz',
          story:
            'Tu disparo solo mata al Demonio. No pasa nada, y solo sabes que Ana probablemente no es el Demonio.',
          outcome: 'No pasa nada. Has gastado tu disparo',
        },
      },
    },
    {
      seats: [
        { roleId: 'slayer', mark: 'poisoned' },
        { name: 'Ana', roleId: 'imp', mark: 'chosen' },
      ],
      text: {
        en: {
          title: 'You are poisoned or the Drunk',
          story:
            'You shoot the real Demon and nothing happens. The town may now trust Ana by mistake.',
          outcome: 'Nothing happens. Your shot is used',
        },
        es: {
          title: 'Estás envenenado o eres el Borracho',
          story:
            'Disparas al verdadero Demonio y no pasa nada. El pueblo puede confiar en Ana por error.',
          outcome: 'No pasa nada. Has gastado tu disparo',
        },
      },
    },
    {
      seats: [
        { roleId: 'slayer' },
        { name: 'Ana', roleId: 'recluse', mark: 'chosen', seenAs: 'imp' },
      ],
      text: {
        en: {
          title: 'You shoot the Recluse',
          story:
            'The Recluse can show up as the Demon. The Storyteller may let them die. The game goes on, because the real Demon is alive.',
          outcome: 'Ana may die. The game continues',
        },
        es: {
          title: 'Disparas al Recluso',
          story:
            'El Recluso puede aparecer como el Demonio. El Cuentacuentos puede dejar que muera. La partida sigue, porque el verdadero Demonio está vivo.',
          outcome: 'Ana puede morir. La partida continúa',
        },
      },
    },
    {
      seats: [
        { roleId: 'slayer' },
        { name: 'Ana', roleId: 'imp', mark: 'chosen' },
        { name: 'Ben', roleId: 'scarlet_woman', becomes: 'imp' },
      ],
      text: {
        en: {
          title: 'The Scarlet Woman takes over',
          story:
            'The Demon dies with five or more players alive, so the Scarlet Woman becomes the new Imp.',
          outcome: 'Ana dies. The game continues',
        },
        es: {
          title: 'La Mujer Escarlata toma el relevo',
          story:
            'El Demonio muere con cinco o más jugadores vivos, así que la Mujer Escarlata es el nuevo Diablo.',
          outcome: 'Ana muere. La partida continúa',
        },
      },
    },
  ],
  tips: {
    en: [
      "Your shot is not a nomination. It doesn't use up the day's execution, and you can do it at any time of day.",
      'Dying with your shot unused wastes it. Use it before the last days, once you have a real suspect.',
    ],
    es: [
      'Tu disparo no es una nominación. No gasta la ejecución del día y puedes hacerlo en cualquier momento del día.',
      'Si mueres sin disparar, lo pierdes. Úsalo antes de los últimos días, cuando tengas un sospechoso real.',
    ],
  },
}

export default guide
