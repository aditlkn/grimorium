import type { RoleGuide } from '../../../guide'

const guide: RoleGuide = {
  scenarios: [
    {
      seats: [
        { roleId: 'mayor' },
        { name: 'Ana', roleId: 'chef' },
        { name: 'Ben', roleId: 'imp' },
      ],
      text: {
        en: {
          title: 'Three players left',
          story:
            'Only you, Ana and Ben are alive, and the day ends without an execution.',
          outcome: 'Good wins',
        },
        es: {
          title: 'Quedan tres jugadores',
          story:
            'Solo tú, Ana y Ben seguís vivos, y el día termina sin ejecución.',
          outcome: 'Gana el bien',
        },
      },
    },
    {
      seats: [
        { roleId: 'mayor', mark: 'poisoned' },
        { name: 'Ana', roleId: 'poisoner' },
        { name: 'Ben', roleId: 'imp' },
      ],
      text: {
        en: {
          title: 'Three left, but you are poisoned',
          story:
            "Your ability doesn't work today. Nobody is executed, night falls and the Demon kills again.",
          outcome: 'The game continues, and evil is about to win',
        },
        es: {
          title: 'Quedan tres, pero estás envenenado',
          story:
            'Hoy tu habilidad no funciona. No hay ejecución, cae la noche y el Demonio vuelve a matar.',
          outcome: 'La partida sigue y el mal está a punto de ganar',
        },
      },
    },
    {
      seats: [
        { roleId: 'mayor', mark: 'chosen' },
        { name: 'Ana', roleId: 'chef', mark: 'dead' },
        { name: 'Ben', roleId: 'imp' },
      ],
      text: {
        en: {
          title: 'The Demon attacks you',
          story:
            'The Storyteller may have another player die instead. Here it is Ana.',
          outcome: 'You live. Ana dies',
        },
        es: {
          title: 'El Demonio te ataca',
          story:
            'El Cuentacuentos puede hacer que muera otro jugador. Aquí es Ana.',
          outcome: 'Vives. Ana muere',
        },
      },
    },
    {
      seats: [
        { roleId: 'mayor', mark: 'dead' },
        { name: 'Ana', roleId: 'chef' },
        { name: 'Ben', roleId: 'imp' },
      ],
      text: {
        en: {
          title: 'The Demon attacks you, and you die',
          story: 'It is only a "might". The Storyteller can also let you die.',
          outcome: 'You die',
        },
        es: {
          title: 'El Demonio te ataca, y mueres',
          story:
            'Es solo una posibilidad. El Cuentacuentos también puede dejarte morir.',
          outcome: 'Mueres',
        },
      },
    },
  ],
  tips: {
    en: [
      'With three players left, not executing only wins if you really are the Mayor. Build trust well before that day.',
      'The Demon often claims to be the Mayor to talk the last players out of executing.',
    ],
    es: [
      'Con tres jugadores, no ejecutar solo gana si de verdad eres el Alcalde. Gánate la confianza mucho antes de ese día.',
      'El Demonio suele decir que es el Alcalde para convencer a los últimos jugadores de no ejecutar.',
    ],
  },
}

export default guide
