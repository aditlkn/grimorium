import type { RoleGuide } from '../../../guide'

const guide: RoleGuide = {
  scenarios: [
    {
      seats: [
        { roleId: 'investigator' },
        { name: 'Ana', roleId: 'poisoner' },
        { name: 'Ben', roleId: 'mayor' },
      ],
      text: {
        en: {
          title: 'A normal first night',
          story:
            'You are shown Ana, Ben and the Poisoner. One of the two is the Poisoner. The other could be anyone.',
          outcome: 'You learn: Ana or Ben is the Poisoner',
        },
        es: {
          title: 'Una primera noche normal',
          story:
            'Te muestran a Ana, a Ben y el Envenenador. Uno de los dos es el Envenenador. El otro puede ser cualquiera.',
          outcome: 'Averiguas: Ana o Ben es el Envenenador',
        },
      },
    },
    {
      seats: [
        { roleId: 'investigator' },
        { name: 'Ana', roleId: 'recluse', seenAs: 'scarlet_woman' },
        { name: 'Ben', roleId: 'soldier' },
      ],
      text: {
        en: {
          title: 'The Recluse looks like a Minion',
          story:
            'The Recluse is good but can show up as a Minion. You are shown Ana and Ben as the Scarlet Woman, though both are good.',
          outcome: 'You learn: Ana or Ben is the Scarlet Woman, and neither is',
        },
        es: {
          title: 'El Recluso parece un Secuaz',
          story:
            'El Recluso es bueno, pero puede aparecer como un Secuaz. Te muestran a Ana y a Ben como la Mujer Escarlata, aunque ambos son buenos.',
          outcome:
            'Averiguas: Ana o Ben es la Mujer Escarlata, y ninguno lo es',
        },
      },
    },
    {
      seats: [
        { roleId: 'investigator', mark: 'poisoned' },
        { name: 'Ana', roleId: 'virgin' },
        { name: 'Ben', roleId: 'chef' },
      ],
      text: {
        en: {
          title: 'You are poisoned',
          story:
            'You can be shown two good players and any Minion. The town may waste days on them.',
          outcome: 'What you learn may be false',
        },
        es: {
          title: 'Estás envenenado',
          story:
            'Pueden mostrarte a dos jugadores buenos y un Secuaz cualquiera. El pueblo puede perder días con ellos.',
          outcome: 'Lo que averiguas puede ser falso',
        },
      },
    },
  ],
  tips: {
    en: [
      "Which Minion it is matters. A Poisoner means other people's information may be wrong; a Baron means more Outsiders.",
      'Executing the Demon wins the game, not executing a Minion. Watch who defends your two suspects.',
    ],
    es: [
      'Importa qué Secuaz es. Un Envenenador significa que la información de otros puede fallar; un Barón, que hay más Forasteros.',
      'La partida se gana ejecutando al Demonio, no a un Secuaz. Fíjate en quién defiende a tus dos sospechosos.',
    ],
  },
}

export default guide
