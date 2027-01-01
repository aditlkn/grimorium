import type { RoleGuide } from '../../../guide'

const guide: RoleGuide = {
  scenarios: [
    {
      seats: [
        { roleId: 'undertaker' },
        { name: 'Ana', roleId: 'poisoner', mark: 'executed' },
      ],
      text: {
        en: {
          title: 'Someone was executed',
          story:
            "The town executed Ana today. Tonight you learn Ana's character.",
          outcome: 'You learn: the Poisoner',
        },
        es: {
          title: 'Alguien fue ejecutado',
          story:
            'El pueblo ejecutó a Ana hoy. Esta noche averiguas su personaje.',
          outcome: 'Averiguas: el Envenenador',
        },
      },
    },
    {
      seats: [
        { roleId: 'undertaker' },
        { name: 'Ana', roleId: 'drunk', mark: 'executed', believes: 'soldier' },
      ],
      text: {
        en: {
          title: 'They were the Drunk',
          story:
            'Ana said they were the Soldier, and believed it. You see their real character.',
          outcome: 'You learn: the Drunk',
        },
        es: {
          title: 'Era el Borracho',
          story:
            'Ana decía ser el Soldado, y lo creía. Tú ves su personaje real.',
          outcome: 'Averiguas: el Borracho',
        },
      },
    },
    {
      seats: [
        { roleId: 'undertaker' },
        { name: 'Ana', roleId: 'recluse', mark: 'executed', seenAs: 'imp' },
      ],
      text: {
        en: {
          title: 'The Recluse was executed',
          story:
            'The Recluse can show up as a Minion or the Demon, even when dead. If the game goes on after you see the Imp, think of the Recluse.',
          outcome: 'You learn: perhaps the Imp',
        },
        es: {
          title: 'Ejecutaron al Recluso',
          story:
            'El Recluso puede aparecer como un Secuaz o el Demonio, incluso muerto. Si ves el Diablo y la partida sigue, piensa en el Recluso.',
          outcome: 'Averiguas: quizás el Diablo',
        },
      },
    },
    {
      seats: [
        { roleId: 'undertaker' },
        { name: 'Ana', roleId: 'spy', mark: 'executed', seenAs: 'chef' },
      ],
      text: {
        en: {
          title: 'The Spy was executed',
          story: 'The Spy can show up as a good character, even when dead.',
          outcome: 'You learn: perhaps the Chef',
        },
        es: {
          title: 'Ejecutaron al Espía',
          story:
            'El Espía puede aparecer como un personaje bueno, incluso muerto.',
          outcome: 'Averiguas: quizás el Chef',
        },
      },
    },
    {
      seats: [
        { roleId: 'undertaker' },
        { name: 'Ana', roleId: 'monk', mark: 'dead' },
      ],
      text: {
        en: {
          title: "A death that wasn't an execution",
          story:
            'The Demon killed Ana in the night and the town executed nobody. Only executions count.',
          outcome: 'You learn nothing tonight',
        },
        es: {
          title: 'Una muerte que no fue ejecución',
          story:
            'El Demonio mató a Ana de noche y el pueblo no ejecutó a nadie. Solo cuentan las ejecuciones.',
          outcome: 'Esta noche no averiguas nada',
        },
      },
    },
  ],
  tips: {
    en: [
      'A Townsfolk who dies for nominating the Virgin was executed, so you learn their character too.',
      'You need executions to work and the Demon wants you dead. Stay quiet about who you are for the first days.',
    ],
    es: [
      'Un Aldeano que muere por nominar a la Virgen fue ejecutado, así que también averiguas su personaje.',
      'Necesitas ejecuciones y el Demonio te quiere muerto. No digas quién eres los primeros días.',
    ],
  },
}

export default guide
