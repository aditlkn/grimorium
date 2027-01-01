import type { RoleGuide } from '../../../guide'

const guide: RoleGuide = {
  scenarios: [
    {
      seats: [
        { roleId: 'virgin' },
        { name: 'Ana', roleId: 'chef', mark: 'nominates' },
      ],
      text: {
        en: {
          title: 'A Townsfolk nominates you',
          story:
            'Ana is a Townsfolk, so Ana is executed on the spot. Everyone now knows Ana is almost certainly good, and you too.',
          outcome: 'Ana is executed. The day ends',
        },
        es: {
          title: 'Un Aldeano te nomina',
          story:
            'Ana es Aldeana, así que es ejecutada en el acto. Ahora todos saben que Ana es casi seguro buena, y tú también.',
          outcome: 'Ana es ejecutada. El día termina',
        },
      },
    },
    {
      seats: [
        { roleId: 'virgin' },
        { name: 'Ana', roleId: 'poisoner', mark: 'nominates' },
      ],
      text: {
        en: {
          title: 'An evil player nominates you',
          story:
            "Ana isn't a Townsfolk, so nothing special happens and the vote goes ahead. Your ability is used up.",
          outcome: 'Ana lives. The town votes on you',
        },
        es: {
          title: 'Un malvado te nomina',
          story:
            'Ana no es Aldeana, así que no pasa nada especial y se vota. Tu habilidad queda gastada.',
          outcome: 'Ana vive. El pueblo vota sobre ti',
        },
      },
    },
    {
      seats: [
        { roleId: 'virgin' },
        { name: 'Ana', roleId: 'drunk', mark: 'nominates', believes: 'chef' },
      ],
      text: {
        en: {
          title: 'The Drunk nominates you',
          story:
            'Ana believes they are the Chef but is really an Outsider. Nothing happens, so Ana may look evil without being so.',
          outcome: 'Ana lives. The town votes on you',
        },
        es: {
          title: 'El Borracho te nomina',
          story:
            'Ana cree ser el Chef, pero en realidad es Forastera. No pasa nada, así que puede parecer malvada sin serlo.',
          outcome: 'Ana vive. El pueblo vota sobre ti',
        },
      },
    },
    {
      seats: [
        { roleId: 'virgin', mark: 'poisoned' },
        { name: 'Ana', roleId: 'chef', mark: 'nominates' },
      ],
      text: {
        en: {
          title: 'You are poisoned',
          story:
            "Ana is a Townsfolk, but your ability doesn't work today. It is still used up.",
          outcome: 'Ana lives. The town votes on you',
        },
        es: {
          title: 'Estás envenenada',
          story:
            'Ana es Aldeana, pero hoy tu habilidad no funciona. Aun así, queda gastada.',
          outcome: 'Ana vive. El pueblo vota sobre ti',
        },
      },
    },
    {
      seats: [
        { roleId: 'virgin' },
        { name: 'Ana', roleId: 'spy', mark: 'nominates', seenAs: 'monk' },
      ],
      text: {
        en: {
          title: 'The Spy nominates you',
          story:
            'The Spy can pass for a Townsfolk. The Storyteller may have them executed, which makes an evil player look good.',
          outcome: 'Ana may be executed',
        },
        es: {
          title: 'El Espía te nomina',
          story:
            'El Espía puede pasar por un Aldeano. El Cuentacuentos puede ejecutarlo, y un malvado parecerá bueno.',
          outcome: 'Ana puede ser ejecutada',
        },
      },
    },
  ],
  tips: {
    en: [
      'Say who you are early and ask a player who claims to be a Townsfolk to nominate you. It tests you both.',
      "Only your first nomination counts, so don't let it be wasted by an Outsider.",
    ],
    es: [
      'Di pronto quién eres y pide que te nomine alguien que diga ser Aldeano. Os pone a prueba a ambos.',
      'Solo cuenta tu primera nominación, así que no dejes que la gaste un Forastero.',
    ],
  },
}

export default guide
