import type { RoleGuide } from '../../../guide'

const guide: RoleGuide = {
  scenarios: [
    {
      seats: [
        { roleId: 'recluse', seenAs: 'imp' },
        { name: 'Ana', roleId: 'fortune_teller' },
        { name: 'Ben', roleId: 'chef' },
      ],
      text: {
        en: {
          title: 'The Fortune Teller checks you',
          story:
            'You can show up as the Demon. Ana may get a Yes because of you.',
          outcome: 'Ana may suspect you',
        },
        es: {
          title: 'El Adivino te comprueba',
          story:
            'Puedes aparecer como el Demonio. Ana puede recibir un Sí por tu culpa.',
          outcome: 'Ana puede sospechar de ti',
        },
      },
    },
    {
      seats: [
        { name: 'Ana', roleId: 'empath' },
        { roleId: 'recluse' },
        { name: 'Ben', roleId: 'monk' },
      ],
      text: {
        en: {
          title: 'You sit beside the Empath',
          story:
            'Ana may count you as evil one night and good the next. The Storyteller decides each time.',
          outcome: "Ana's number may be too high",
        },
        es: {
          title: 'Estás sentado junto al Empático',
          story:
            'Ana puede contarte como malvado una noche y como bueno la siguiente. El Cuentacuentos decide cada vez.',
          outcome: 'El número de Ana puede ser demasiado alto',
        },
      },
    },
    {
      seats: [
        { roleId: 'recluse', mark: 'executed', seenAs: 'imp' },
        { name: 'Ana', roleId: 'undertaker' },
      ],
      text: {
        en: {
          title: 'The town executes you',
          story:
            'The Undertaker may be shown a Minion or the Demon instead of you, even though you are dead.',
          outcome: 'Ana may see the Imp',
        },
        es: {
          title: 'El pueblo te ejecuta',
          story:
            'Al Enterrador pueden mostrarle un Secuaz o el Demonio en tu lugar, aunque estés muerto.',
          outcome: 'Ana puede ver al Diablo',
        },
      },
    },
    {
      seats: [
        { roleId: 'recluse', mark: 'chosen', seenAs: 'imp' },
        { name: 'Ana', roleId: 'slayer' },
      ],
      text: {
        en: {
          title: 'The Slayer shoots you',
          story:
            'The shot may take you for the Demon and kill you. The game goes on.',
          outcome: 'You may die',
        },
        es: {
          title: 'El Verdugo te dispara',
          story:
            'El disparo puede tomarte por el Demonio y matarte. La partida sigue.',
          outcome: 'Puedes morir',
        },
      },
    },
  ],
  tips: {
    en: [
      'Tell people you are the Recluse early, above all your neighbours. It explains strange information before it does harm.',
      'You are good and you win with the town. Only what others learn about you is unreliable.',
    ],
    es: [
      'Di pronto que eres el Recluso, sobre todo a tus vecinos. Explica la información rara antes de que haga daño.',
      'Eres bueno y ganas con el pueblo. Lo único poco fiable es lo que otros averiguan sobre ti.',
    ],
  },
}

export default guide
