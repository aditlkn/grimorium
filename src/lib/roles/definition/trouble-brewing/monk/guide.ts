import type { RoleGuide } from '../../../guide'

const guide: RoleGuide = {
  scenarios: [
    {
      seats: [
        { roleId: 'monk' },
        { name: 'Ana', roleId: 'empath', mark: 'protected' },
        { name: 'Ben', roleId: 'imp' },
      ],
      text: {
        en: {
          title: 'You guess right',
          story:
            'You protect Ana and the Imp attacks Ana. Ana lives, and nobody else dies in their place.',
          outcome: 'Nobody dies tonight',
        },
        es: {
          title: 'Aciertas',
          story:
            'Proteges a Ana y el Diablo ataca a Ana. Ana vive y nadie muere en su lugar.',
          outcome: 'Esta noche no muere nadie',
        },
      },
    },
    {
      seats: [
        { roleId: 'monk', mark: 'dead' },
        { name: 'Ana', roleId: 'empath', mark: 'protected' },
        { name: 'Ben', roleId: 'imp' },
      ],
      text: {
        en: {
          title: 'The Demon attacks you',
          story: "You can't protect yourself. If the Imp attacks you, you die.",
          outcome: 'You die',
        },
        es: {
          title: 'El Demonio te ataca a ti',
          story:
            'No puedes protegerte a ti mismo. Si el Diablo te ataca, mueres.',
          outcome: 'Mueres',
        },
      },
    },
    {
      seats: [
        { roleId: 'monk', mark: 'poisoned' },
        { name: 'Ana', roleId: 'empath', mark: 'dead' },
        { name: 'Ben', roleId: 'imp' },
      ],
      text: {
        en: {
          title: 'You are poisoned',
          story:
            'You still wake and choose Ana, but the protection does nothing.',
          outcome: 'Ana can still die',
        },
        es: {
          title: 'Estás envenenado',
          story:
            'Te despiertas y eliges a Ana igualmente, pero la protección no hace nada.',
          outcome: 'Ana puede morir',
        },
      },
    },
    {
      seats: [
        { roleId: 'monk' },
        { name: 'Ana', roleId: 'imp', mark: 'protected' },
        { name: 'Ben', roleId: 'baron' },
      ],
      text: {
        en: {
          title: 'You protect the Imp by accident',
          story:
            'The Imp attacks themself so that a Minion takes over. Your protection stops it: the Imp lives and stays the Imp.',
          outcome: 'Nobody dies tonight',
        },
        es: {
          title: 'Proteges al Diablo sin saberlo',
          story:
            'El Diablo se ataca a sí mismo para que un Secuaz ocupe su lugar. Tu protección lo impide: vive y sigue siendo el Diablo.',
          outcome: 'Esta noche no muere nadie',
        },
      },
    },
  ],
  tips: {
    en: [
      'You protect from the Demon only. A protected player can still be executed or poisoned.',
      'A night without a death may be your work, but it could also be the Soldier or the Mayor.',
    ],
    es: [
      'Solo proteges del Demonio. Un jugador protegido aún puede ser ejecutado o envenenado.',
      'Una noche sin muertes puede ser cosa tuya, pero también del Soldado o del Alcalde.',
    ],
  },
}

export default guide
