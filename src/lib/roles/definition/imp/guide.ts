import type { RoleGuide } from '../../guide'

const guide: RoleGuide = {
  scenarios: [
    {
      seats: [
        { roleId: 'imp' },
        { name: 'Ana', roleId: 'empath', mark: 'dead' },
        { name: 'Ben', roleId: 'monk' },
      ],
      text: {
        en: {
          title: 'An ordinary night',
          story:
            "From the second night on, you choose a player and they die. On the first night you don't kill.",
          outcome: 'Ana dies',
        },
        es: {
          title: 'Una noche normal',
          story:
            'Desde la segunda noche, eliges a un jugador y muere. La primera noche no matas.',
          outcome: 'Ana muere',
        },
      },
    },
    {
      seats: [
        { roleId: 'imp', mark: 'dead' },
        { name: 'Ana', roleId: 'poisoner', becomes: 'imp' },
      ],
      text: {
        en: {
          title: 'You kill yourself',
          story:
            'The town is closing in, so you choose yourself. You die, and a living Minion becomes the Imp.',
          outcome: 'Ana is the Demon now. The game continues',
        },
        es: {
          title: 'Te matas a ti mismo',
          story:
            'El pueblo te tiene acorralado, así que te eliges a ti. Mueres, y un Secuaz vivo se convierte en el Diablo.',
          outcome: 'Ahora Ana es el Demonio. La partida continúa',
        },
      },
    },
    {
      seats: [
        { roleId: 'imp' },
        { name: 'Ana', roleId: 'soldier', mark: 'chosen' },
      ],
      text: {
        en: {
          title: 'Nobody dies',
          story:
            "You attack the Soldier, or someone the Monk is protecting. You aren't told why it failed.",
          outcome: 'Nobody dies. You learn something about Ana',
        },
        es: {
          title: 'No muere nadie',
          story:
            'Atacas al Soldado, o a alguien protegido por el Monje. No te dicen por qué falló.',
          outcome: 'No muere nadie. Averiguas algo sobre Ana',
        },
      },
    },
    {
      seats: [
        { roleId: 'imp' },
        { name: 'Ana', roleId: 'ravenkeeper', mark: 'dead' },
      ],
      text: {
        en: {
          title: 'You kill the Ravenkeeper',
          story:
            "Ana wakes before dawn and learns one player's character. It could be yours.",
          outcome: 'Ana may name you in the morning',
        },
        es: {
          title: 'Matas al Guardacuervos',
          story:
            'Ana se despierta antes del amanecer y averigua el personaje de un jugador. Podría ser el tuyo.',
          outcome: 'Ana puede delatarte por la mañana',
        },
      },
    },
    {
      seats: [
        { roleId: 'imp', mark: 'executed' },
        { name: 'Ana', roleId: 'chef' },
        { name: 'Ben', roleId: 'monk' },
      ],
      text: {
        en: {
          title: 'The town executes you',
          story:
            'The game ends, unless the Scarlet Woman is alive and five or more players were, counting you.',
          outcome: 'Good wins',
        },
        es: {
          title: 'El pueblo te ejecuta',
          story:
            'La partida termina, salvo que viva la Mujer Escarlata y hubiera cinco o más jugadores vivos, contándote a ti.',
          outcome: 'Gana el bien',
        },
      },
    },
  ],
  tips: {
    en: [
      "With seven or more players, you start by learning your Minions and three good characters that aren't in the game. Claim to be one of those.",
      'When only two players are alive and you are one of them, evil wins.',
    ],
    es: [
      'Con siete jugadores o más, empiezas sabiendo quiénes son tus Secuaces y tres personajes buenos que no están en la partida. Di que eres uno de ellos.',
      'Cuando solo quedan dos jugadores vivos y tú eres uno, gana el mal.',
    ],
  },
}

export default guide
