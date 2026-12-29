import type { RoleGuide } from '../../../guide'

const guide: RoleGuide = {
  scenarios: [
    {
      seats: [
        { name: 'Ana', roleId: 'imp' },
        { roleId: 'empath' },
        { name: 'Ben', roleId: 'monk' },
      ],
      text: {
        en: {
          title: 'One evil neighbour',
          story:
            'Only the players directly beside you count. Ana is evil and Ben is good. You are not told which is which.',
          outcome: 'You learn: 1',
        },
        es: {
          title: 'Un vecino malvado',
          story:
            'Solo cuentan los jugadores a tu lado. Ana es malvada y Ben es bueno. No te dicen cuál es cuál.',
          outcome: 'Averiguas: 1',
        },
      },
    },
    {
      seats: [
        { name: 'Ana', roleId: 'imp' },
        { roleId: 'empath' },
        { name: 'Ben', roleId: 'monk', mark: 'dead' },
        { name: 'Cleo', roleId: 'poisoner' },
      ],
      text: {
        en: {
          title: 'A neighbour has died',
          story:
            'Ben is dead, so you skip them. Your neighbour on that side is now Cleo.',
          outcome: 'Yesterday: 1. Tonight: 2',
        },
        es: {
          title: 'Un vecino ha muerto',
          story:
            'Ben ha muerto, así que se le salta. Tu vecino de ese lado ahora es Cleo.',
          outcome: 'Ayer: 1. Esta noche: 2',
        },
      },
    },
    {
      seats: [
        { name: 'Ana', roleId: 'recluse' },
        { roleId: 'empath' },
        { name: 'Ben', roleId: 'chef' },
      ],
      text: {
        en: {
          title: 'The Recluse beside you',
          story:
            'Both neighbours are good, but the Recluse can show up as evil.',
          outcome: 'You learn: 0 or 1',
        },
        es: {
          title: 'El Recluso a tu lado',
          story:
            'Ambos vecinos son buenos, pero el Recluso puede aparecer como malvado.',
          outcome: 'Averiguas: 0 o 1',
        },
      },
    },
    {
      seats: [
        { name: 'Ana', roleId: 'spy' },
        { roleId: 'empath' },
        { name: 'Ben', roleId: 'chef' },
      ],
      text: {
        en: {
          title: 'The Spy beside you',
          story: 'Ana is evil, but the Spy can show up as good.',
          outcome: 'You learn: 0 or 1',
        },
        es: {
          title: 'El Espía a tu lado',
          story: 'Ana es malvada, pero el Espía puede aparecer como bueno.',
          outcome: 'Averiguas: 0 o 1',
        },
      },
    },
    {
      seats: [
        { name: 'Ana', roleId: 'imp' },
        { roleId: 'empath', mark: 'poisoned' },
        { name: 'Ben', roleId: 'monk' },
      ],
      text: {
        en: {
          title: 'Poisoned for one night',
          story:
            "Tonight's number can be anything. Tomorrow night, if the Poisoner picks someone else, it is right again.",
          outcome: 'You learn: 0, 1 or 2',
        },
        es: {
          title: 'Envenenado una noche',
          story:
            'El número de esta noche puede ser cualquiera. Mañana, si el Envenenador elige a otro, vuelve a ser correcto.',
          outcome: 'Averiguas: 0, 1 o 2',
        },
      },
    },
  ],
  tips: {
    en: [
      'You learn a new number every night. Note each one with who your living neighbours were.',
      'A change in your number after a neighbour dies tells you about both the old neighbour and the new one.',
    ],
    es: [
      'Averiguas un número nuevo cada noche. Anótalo junto con quiénes eran tus vecinos vivos.',
      'Si el número cambia tras morir un vecino, te dice algo del vecino anterior y del nuevo.',
    ],
  },
}

export default guide
