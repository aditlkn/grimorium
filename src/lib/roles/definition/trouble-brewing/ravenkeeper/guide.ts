import type { RoleGuide } from '../../../guide'

const guide: RoleGuide = {
  scenarios: [
    {
      seats: [
        { roleId: 'ravenkeeper', mark: 'dead' },
        { name: 'Ana', roleId: 'poisoner', mark: 'chosen' },
        { name: 'Ben', roleId: 'imp' },
      ],
      text: {
        en: {
          title: 'The Demon kills you',
          story:
            "You wake that same night and choose Ana. You learn Ana's character, then tell the town in the morning.",
          outcome: 'You learn: the Poisoner',
        },
        es: {
          title: 'El Demonio te mata',
          story:
            'Te despiertas esa misma noche y eliges a Ana. Averiguas su personaje y se lo cuentas al pueblo por la mañana.',
          outcome: 'Averiguas: el Envenenador',
        },
      },
    },
    {
      seats: [
        { roleId: 'ravenkeeper', mark: 'executed' },
        { name: 'Ana', roleId: 'poisoner' },
      ],
      text: {
        en: {
          title: 'The town executes you',
          story: 'Your ability only works if you die at night.',
          outcome: 'You learn nothing',
        },
        es: {
          title: 'El pueblo te ejecuta',
          story: 'Tu habilidad solo funciona si mueres de noche.',
          outcome: 'No averiguas nada',
        },
      },
    },
    {
      seats: [
        { roleId: 'ravenkeeper', mark: 'dead' },
        { name: 'Ana', roleId: 'recluse', mark: 'chosen', seenAs: 'imp' },
      ],
      text: {
        en: {
          title: 'You choose the Recluse',
          story: 'The Recluse can show up as a Minion or the Demon.',
          outcome: 'You learn: perhaps the Imp',
        },
        es: {
          title: 'Eliges al Recluso',
          story: 'El Recluso puede aparecer como un Secuaz o el Demonio.',
          outcome: 'Averiguas: quizás el Diablo',
        },
      },
    },
    {
      seats: [
        { roleId: 'ravenkeeper', mark: 'dead' },
        { name: 'Ana', roleId: 'drunk', mark: 'chosen', believes: 'monk' },
      ],
      text: {
        en: {
          title: 'You choose the Drunk',
          story:
            'Ana believes they are the Monk. You see their real character.',
          outcome: 'You learn: the Drunk',
        },
        es: {
          title: 'Eliges al Borracho',
          story: 'Ana cree ser el Monje. Tú ves su personaje real.',
          outcome: 'Averiguas: el Borracho',
        },
      },
    },
  ],
  tips: {
    en: [
      'You want the Demon to attack you. Hint that you are someone worth killing, such as the Empath.',
      'Decide each day who you would choose tonight, so you are ready if you wake.',
    ],
    es: [
      'Te conviene que el Demonio te ataque. Da a entender que eres alguien a quien vale la pena matar, como el Empático.',
      'Decide cada día a quién elegirías esa noche, para estar listo si te despiertan.',
    ],
  },
}

export default guide
