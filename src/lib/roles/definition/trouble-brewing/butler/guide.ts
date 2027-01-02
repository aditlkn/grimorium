import type { RoleGuide } from '../../../guide'

const guide: RoleGuide = {
  scenarios: [
    {
      seats: [
        { roleId: 'butler' },
        { name: 'Ana', roleId: 'chef', mark: 'chosen' },
      ],
      text: {
        en: {
          title: 'Your master votes',
          story:
            'Last night you chose Ana as your master. Ana raises their hand, so you may raise yours.',
          outcome: 'You may vote',
        },
        es: {
          title: 'Tu amo vota',
          story:
            'Anoche elegiste a Ana como amo. Ana levanta la mano, así que puedes levantar la tuya.',
          outcome: 'Puedes votar',
        },
      },
    },
    {
      seats: [
        { roleId: 'butler' },
        { name: 'Ana', roleId: 'chef', mark: 'chosen' },
      ],
      text: {
        en: {
          title: "Your master doesn't vote",
          story:
            'Ana keeps their hand down. You must keep yours down too, even if you are sure.',
          outcome: "You can't vote",
        },
        es: {
          title: 'Tu amo no vota',
          story:
            'Ana no levanta la mano. Tú tampoco puedes, aunque estés seguro.',
          outcome: 'No puedes votar',
        },
      },
    },
    {
      seats: [
        { roleId: 'butler' },
        { name: 'Ana', roleId: 'poisoner', mark: 'chosen' },
      ],
      text: {
        en: {
          title: 'You disagree with your master',
          story:
            'Ana votes to execute someone you trust. You are allowed to vote, not made to.',
          outcome: 'You can keep your hand down',
        },
        es: {
          title: 'No estás de acuerdo con tu amo',
          story:
            'Ana vota para ejecutar a alguien en quien confías. Puedes votar, pero no estás obligado.',
          outcome: 'Puedes no votar',
        },
      },
    },
    {
      seats: [
        { roleId: 'butler', mark: 'dead' },
        { name: 'Ana', roleId: 'chef' },
      ],
      text: {
        en: {
          title: 'You have died',
          story:
            'Your ability ends when you die. You have one vote left for the rest of the game, like every dead player.',
          outcome: 'You can use your last vote freely',
        },
        es: {
          title: 'Has muerto',
          story:
            'Tu habilidad termina cuando mueres. Te queda un voto para el resto de la partida, como a todo jugador muerto.',
          outcome: 'Puedes usar tu último voto libremente',
        },
      },
    },
  ],
  tips: {
    en: [
      'Choose someone you believe is good and who votes often. You can choose again every night.',
      'Say that you are the Butler. It explains your votes and warns the town that it may be one vote short.',
    ],
    es: [
      'Elige a alguien que creas bueno y que vote a menudo. Puedes volver a elegir cada noche.',
      'Di que eres el Mayordomo. Explica tus votos y avisa al pueblo de que puede faltarle un voto.',
    ],
  },
}

export default guide
