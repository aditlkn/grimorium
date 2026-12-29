import type { RoleGuide } from '../../../guide'

const guide: RoleGuide = {
  scenarios: [
    {
      seats: [
        { roleId: 'soldier', mark: 'chosen' },
        { name: 'Ana', roleId: 'imp' },
      ],
      text: {
        en: {
          title: 'The Demon attacks you',
          story:
            "Nothing happens to you, and nobody else dies in your place. You aren't told you were attacked.",
          outcome: 'Nobody dies tonight',
        },
        es: {
          title: 'El Demonio te ataca',
          story:
            'No te pasa nada y nadie muere en tu lugar. No te avisan de que te atacaron.',
          outcome: 'Esta noche no muere nadie',
        },
      },
    },
    {
      seats: [
        { roleId: 'soldier', mark: 'poisoned' },
        { name: 'Ana', roleId: 'imp' },
        { name: 'Ben', roleId: 'poisoner' },
      ],
      text: {
        en: {
          title: 'You are poisoned',
          story:
            'Your protection is off for tonight. If the Imp attacks you, you die.',
          outcome: 'You can die',
        },
        es: {
          title: 'Estás envenenado',
          story:
            'Esta noche no tienes protección. Si el Diablo te ataca, mueres.',
          outcome: 'Puedes morir',
        },
      },
    },
    {
      seats: [
        { roleId: 'soldier', mark: 'executed' },
        { name: 'Ana', roleId: 'chef' },
        { name: 'Ben', roleId: 'monk' },
      ],
      text: {
        en: {
          title: 'The town executes you',
          story:
            'You are only safe from the Demon. The town can execute you like anyone else.',
          outcome: 'You die',
        },
        es: {
          title: 'El pueblo te ejecuta',
          story:
            'Solo estás a salvo del Demonio. El pueblo puede ejecutarte como a cualquiera.',
          outcome: 'Mueres',
        },
      },
    },
  ],
  tips: {
    en: [
      'Pretend to be someone the Demon wants dead. Each attack on you is a night when nobody dies.',
      'If you live to the end, expect people to ask why. The Demon also likes to claim to be the Soldier.',
    ],
    es: [
      'Finge ser alguien a quien el Demonio quiera matar. Cada ataque contra ti es una noche sin muertes.',
      'Si llegas vivo al final, te preguntarán por qué. Al Demonio también le gusta decir que es el Soldado.',
    ],
  },
}

export default guide
