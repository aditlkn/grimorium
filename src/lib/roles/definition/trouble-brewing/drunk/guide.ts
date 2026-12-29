import type { RoleGuide } from '../../../guide'

const guide: RoleGuide = {
  scenarios: [
    {
      seats: [
        { roleId: 'drunk', believes: 'empath' },
        { name: 'Ana', roleId: 'imp' },
        { name: 'Ben', roleId: 'monk' },
      ],
      text: {
        en: {
          title: 'You think you are the Empath',
          story:
            'You are shown the Empath card and woken each night like a real Empath. The numbers you get can be wrong.',
          outcome: 'You are never told',
        },
        es: {
          title: 'Crees que eres el Empático',
          story:
            'Te muestran la carta del Empático y te despiertan cada noche como a uno real. Los números que recibes pueden ser falsos.',
          outcome: 'Nunca te lo dicen',
        },
      },
    },
    {
      seats: [
        { roleId: 'drunk', believes: 'monk' },
        { name: 'Ana', roleId: 'chef', mark: 'chosen' },
        { name: 'Ben', roleId: 'imp' },
      ],
      text: {
        en: {
          title: 'You think you are the Monk',
          story:
            'You choose Ana to protect. Nothing happens, and the Imp can kill Ana.',
          outcome: 'Ana can die',
        },
        es: {
          title: 'Crees que eres el Monje',
          story:
            'Eliges proteger a Ana. No sirve de nada y el Diablo puede matarla.',
          outcome: 'Ana puede morir',
        },
      },
    },
    {
      seats: [
        { roleId: 'drunk', believes: 'slayer' },
        { name: 'Ana', roleId: 'imp', mark: 'chosen' },
      ],
      text: {
        en: {
          title: 'You think you are the Slayer',
          story: 'You shoot the real Demon and nothing happens.',
          outcome: 'Ana lives and looks innocent',
        },
        es: {
          title: 'Crees que eres el Verdugo',
          story: 'Disparas al verdadero Demonio y no pasa nada.',
          outcome: 'Ana vive y parece inocente',
        },
      },
    },
    {
      seats: [
        { roleId: 'drunk', believes: 'chef' },
        { name: 'Ana', roleId: 'librarian' },
        { name: 'Ben', roleId: 'undertaker' },
      ],
      text: {
        en: {
          title: 'How the town finds out',
          story:
            'The Librarian, Undertaker and Ravenkeeper see the Drunk, not the character you believe you are.',
          outcome: 'Others can learn it before you do',
        },
        es: {
          title: 'Cómo lo descubre el pueblo',
          story:
            'El Bibliotecario, el Enterrador y el Guardacuervos ven al Borracho, no al personaje que crees ser.',
          outcome: 'Otros pueden saberlo antes que tú',
        },
      },
    },
  ],
  tips: {
    en: [
      "Any Townsfolk could be the Drunk. If your information clashes with everyone else's, consider that it may be you.",
      "The Drunk is good. Finding them helps the town know what to ignore; executing them doesn't help you win.",
    ],
    es: [
      'Cualquier Aldeano podría ser el Borracho. Si tu información choca con la de todos, piensa que puedes ser tú.',
      'El Borracho es bueno. Encontrarlo ayuda a saber qué ignorar; ejecutarlo no ayuda a ganar.',
    ],
  },
}

export default guide
