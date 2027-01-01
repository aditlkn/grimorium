import type { RoleGuide } from '../../../guide'

const guide: RoleGuide = {
  scenarios: [
    {
      seats: [
        { roleId: 'saint', mark: 'executed' },
        { name: 'Ana', roleId: 'chef' },
        { name: 'Ben', roleId: 'imp' },
      ],
      text: {
        en: {
          title: 'The town executes you',
          story: 'You die by execution and the game is over at once.',
          outcome: 'Evil wins',
        },
        es: {
          title: 'El pueblo te ejecuta',
          story: 'Mueres ejecutado y la partida termina de inmediato.',
          outcome: 'Gana el mal',
        },
      },
    },
    {
      seats: [
        { roleId: 'saint', mark: 'dead' },
        { name: 'Ana', roleId: 'chef' },
        { name: 'Ben', roleId: 'imp' },
      ],
      text: {
        en: {
          title: 'The Demon kills you',
          story:
            'Only an execution counts. Dying in the night is an ordinary death.',
          outcome: 'The game continues',
        },
        es: {
          title: 'El Demonio te mata',
          story:
            'Solo cuenta una ejecución. Morir de noche es una muerte normal.',
          outcome: 'La partida continúa',
        },
      },
    },
    {
      seats: [
        { roleId: 'saint', mark: 'poisoned' },
        { name: 'Ana', roleId: 'poisoner' },
        { name: 'Ben', roleId: 'imp' },
      ],
      text: {
        en: {
          title: 'Executed while poisoned',
          story:
            "Your ability isn't working, so you die like anyone else. The town may wrongly decide you lied.",
          outcome: 'The game continues',
        },
        es: {
          title: 'Ejecutado estando envenenado',
          story:
            'Tu habilidad no funciona, así que mueres como cualquiera. El pueblo puede creer, sin razón, que mentías.',
          outcome: 'La partida continúa',
        },
      },
    },
  ],
  tips: {
    en: [
      'Say that you are the Saint before you are nominated. It sounds like an excuse if you only say it then.',
      'Evil players like to claim to be the Saint to avoid execution. Expect to be doubted, and help people check you.',
    ],
    es: [
      'Di que eres el Santo antes de que te nominen. Si solo lo dices entonces, suena a excusa.',
      'A los malvados les gusta decir que son el Santo para no ser ejecutados. Espera dudas y ayuda a que te comprueben.',
    ],
  },
}

export default guide
