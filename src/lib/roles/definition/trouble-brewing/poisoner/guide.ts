import type { RoleGuide } from '../../../guide'

const guide: RoleGuide = {
  scenarios: [
    {
      seats: [
        { roleId: 'poisoner' },
        { name: 'Ana', roleId: 'empath', mark: 'poisoned' },
        { name: 'Ben', roleId: 'imp' },
      ],
      text: {
        en: {
          title: 'You poison an information character',
          story:
            "Ana wakes as usual, but the number can be wrong. Ana isn't told.",
          outcome: 'Ana may spread false information',
        },
        es: {
          title: 'Envenenas a quien recibe información',
          story:
            'Ana se despierta como siempre, pero el número puede ser falso. Ana no lo sabe.',
          outcome: 'Ana puede difundir información falsa',
        },
      },
    },
    {
      seats: [
        { roleId: 'poisoner' },
        { name: 'Ana', roleId: 'soldier', mark: 'poisoned' },
        { name: 'Ben', roleId: 'imp' },
      ],
      text: {
        en: {
          title: 'You open the way for the Demon',
          story:
            "You act before the Imp. The poisoned Soldier isn't safe tonight.",
          outcome: 'The Imp can kill the Soldier',
        },
        es: {
          title: 'Le abres camino al Demonio',
          story:
            'Actúas antes que el Diablo. El Soldado envenenado no está a salvo esta noche.',
          outcome: 'El Diablo puede matar al Soldado',
        },
      },
    },
    {
      seats: [
        { roleId: 'poisoner' },
        { name: 'Ana', roleId: 'slayer', mark: 'poisoned' },
        { name: 'Ben', roleId: 'imp', mark: 'chosen' },
      ],
      text: {
        en: {
          title: 'The poison lasts through the day',
          story:
            'Ana shoots Ben, the real Demon, the next day. The shot does nothing and is used up.',
          outcome: 'Ben lives',
        },
        es: {
          title: 'El veneno dura todo el día siguiente',
          story:
            'Al día siguiente, Ana dispara a Ben, el verdadero Demonio. El disparo no hace nada y queda gastado.',
          outcome: 'Ben vive',
        },
      },
    },
    {
      seats: [
        { roleId: 'poisoner', mark: 'dead' },
        { name: 'Ana', roleId: 'empath' },
        { name: 'Ben', roleId: 'imp' },
      ],
      text: {
        en: {
          title: 'You die',
          story:
            "Your poison stops at once, so everyone's abilities work again.",
          outcome: 'Nobody is poisoned any more',
        },
        es: {
          title: 'Mueres',
          story:
            'Tu veneno desaparece de inmediato, así que las habilidades de todos vuelven a funcionar.',
          outcome: 'Ya nadie está envenenado',
        },
      },
    },
  ],
  tips: {
    en: [
      'The first night is your best chance: many characters only learn something then.',
      'With three players left, poison anyone who says they are the Mayor.',
    ],
    es: [
      'La primera noche es tu mejor oportunidad: muchos personajes solo averiguan algo entonces.',
      'Con tres jugadores vivos, envenena a quien diga ser el Alcalde.',
    ],
  },
}

export default guide
