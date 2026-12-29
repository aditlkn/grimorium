import type { RoleGuide } from '../../../guide'

const guide: RoleGuide = {
  scenarios: [
    {
      seats: [
        { roleId: 'baron' },
        { name: 'Ana', roleId: 'saint' },
        { name: 'Ben', roleId: 'butler' },
        { name: 'Cleo', roleId: 'imp' },
      ],
      text: {
        en: {
          title: 'An eight player game',
          story:
            'Eight players normally have one Outsider. Because of you there are three, and two fewer Townsfolk.',
          outcome: '3 Outsiders instead of 1',
        },
        es: {
          title: 'Una partida de ocho jugadores',
          story:
            'Con ocho jugadores suele haber un Forastero. Gracias a ti hay tres, y dos Aldeanos menos.',
          outcome: '3 Forasteros en lugar de 1',
        },
      },
    },
    {
      seats: [
        { roleId: 'baron' },
        { name: 'Ana', roleId: 'recluse' },
        { name: 'Ben', roleId: 'drunk', believes: 'chef' },
      ],
      text: {
        en: {
          title: 'Counting Outsiders',
          story:
            'The town counts how many players claim to be Outsiders. Two too many tells them you are in the game.',
          outcome: 'They know there is a Baron, not who it is',
        },
        es: {
          title: 'Contar Forasteros',
          story:
            'El pueblo cuenta cuántos dicen ser Forasteros. Dos de más les dice que estás en la partida.',
          outcome: 'Saben que hay un Barón, no quién es',
        },
      },
    },
    {
      seats: [
        { roleId: 'baron', mark: 'executed' },
        { name: 'Ana', roleId: 'saint' },
        { name: 'Ben', roleId: 'butler' },
      ],
      text: {
        en: {
          title: 'You die',
          story:
            'Your work was done before the game began. The Outsiders stay Outsiders.',
          outcome: 'Nothing changes',
        },
        es: {
          title: 'Mueres',
          story:
            'Tu trabajo se hizo antes de empezar la partida. Los Forasteros siguen siendo Forasteros.',
          outcome: 'Nada cambia',
        },
      },
    },
  ],
  tips: {
    en: [
      'You have nothing to do at night and nothing to lose. Take risks and draw suspicion away from the Demon.',
      "Claiming to be an Outsider yourself makes the town's count harder to trust.",
    ],
    es: [
      'No tienes nada que hacer de noche ni nada que perder. Arriésgate y aleja las sospechas del Demonio.',
      'Decir que eres un Forastero hace que el recuento del pueblo sea menos fiable.',
    ],
  },
}

export default guide
