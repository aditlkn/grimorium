import type { RoleGuide } from '../../../guide'

const guide: RoleGuide = {
  scenarios: [
    {
      seats: [
        { roleId: 'chef' },
        { name: 'Ana', roleId: 'imp' },
        { name: 'Ben', roleId: 'poisoner' },
        { name: 'Cleo', roleId: 'soldier' },
      ],
      text: {
        en: {
          title: 'Two evil players side by side',
          story:
            'Ana and Ben are evil and sit next to each other. That makes one pair.',
          outcome: 'You learn: 1',
        },
        es: {
          title: 'Dos malvados juntos',
          story:
            'Ana y Ben son malvados y están sentados juntos. Eso es una pareja.',
          outcome: 'Averiguas: 1',
        },
      },
    },
    {
      seats: [
        { roleId: 'chef' },
        { name: 'Ana', roleId: 'imp' },
        { name: 'Ben', roleId: 'soldier' },
        { name: 'Cleo', roleId: 'poisoner' },
        { name: 'Dev', roleId: 'monk' },
      ],
      text: {
        en: {
          title: 'Evil players sitting apart',
          story:
            'Ben sits between the two evil players, so no two evil players are next to each other.',
          outcome: 'You learn: 0',
        },
        es: {
          title: 'Malvados separados',
          story:
            'Ben está sentado entre los dos malvados, así que no hay dos malvados juntos.',
          outcome: 'Averiguas: 0',
        },
      },
    },
    {
      seats: [
        { roleId: 'chef' },
        { name: 'Ana', roleId: 'poisoner' },
        { name: 'Ben', roleId: 'imp' },
        { name: 'Cleo', roleId: 'baron' },
        { name: 'Dev', roleId: 'monk' },
      ],
      text: {
        en: {
          title: 'Three evil players in a row',
          story:
            'Ana and Ben are one pair. Ben and Cleo are another. Ben counts in both.',
          outcome: 'You learn: 2',
        },
        es: {
          title: 'Tres malvados seguidos',
          story:
            'Ana y Ben son una pareja. Ben y Cleo son otra. Ben cuenta en ambas.',
          outcome: 'Averiguas: 2',
        },
      },
    },
    {
      seats: [
        { roleId: 'chef' },
        { name: 'Ana', roleId: 'imp' },
        { name: 'Ben', roleId: 'recluse' },
        { name: 'Cleo', roleId: 'monk' },
      ],
      text: {
        en: {
          title: 'The Recluse next to evil',
          story:
            'The Recluse is good but can show up as evil. The Storyteller decides whether Ana and Ben count as a pair.',
          outcome: 'You learn: 0 or 1',
        },
        es: {
          title: 'El Recluso junto a un malvado',
          story:
            'El Recluso es bueno, pero puede aparecer como malvado. El Cuentacuentos decide si Ana y Ben cuentan como pareja.',
          outcome: 'Averiguas: 0 o 1',
        },
      },
    },
    {
      seats: [
        { roleId: 'chef' },
        { name: 'Ana', roleId: 'imp' },
        { name: 'Ben', roleId: 'spy' },
        { name: 'Cleo', roleId: 'monk' },
      ],
      text: {
        en: {
          title: 'The Spy next to evil',
          story:
            'The Spy is evil but can show up as good. A real pair can be hidden from you.',
          outcome: 'You learn: 0 or 1',
        },
        es: {
          title: 'El Espía junto a un malvado',
          story:
            'El Espía es malvado, pero puede aparecer como bueno. Pueden ocultarte una pareja real.',
          outcome: 'Averiguas: 0 o 1',
        },
      },
    },
  ],
  tips: {
    en: [
      'The seats form a circle, so the first and last players are also neighbours.',
      'A 0 is useful too: if one player turns out to be evil, their neighbours are probably good.',
    ],
    es: [
      'Los asientos forman un círculo, así que el primer jugador y el último también son vecinos.',
      'Un 0 también sirve: si un jugador resulta ser malvado, sus vecinos probablemente son buenos.',
    ],
  },
}

export default guide
