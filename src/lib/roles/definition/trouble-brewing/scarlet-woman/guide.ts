import type { RoleGuide } from '../../../guide'

const guide: RoleGuide = {
  scenarios: [
    {
      seats: [
        { roleId: 'scarlet_woman', becomes: 'imp' },
        { name: 'Ana', roleId: 'imp', mark: 'executed' },
      ],
      text: {
        en: {
          title: 'The Demon is executed early',
          story:
            "Five or more players were alive, counting the Demon. You become the Imp and the town isn't told.",
          outcome: 'The game continues. You are the Demon',
        },
        es: {
          title: 'Ejecutan pronto al Demonio',
          story:
            'Había cinco o más jugadores vivos, contando al Demonio. Te conviertes en el Diablo y el pueblo no lo sabe.',
          outcome: 'La partida continúa. Eres el Demonio',
        },
      },
    },
    {
      seats: [
        { roleId: 'scarlet_woman' },
        { name: 'Ana', roleId: 'imp', mark: 'executed' },
        { name: 'Ben', roleId: 'chef' },
        { name: 'Cleo', roleId: 'monk' },
      ],
      text: {
        en: {
          title: 'The Demon is executed late',
          story:
            "Only four players were alive, counting the Demon. Your ability can't save the game.",
          outcome: 'Good wins',
        },
        es: {
          title: 'Ejecutan tarde al Demonio',
          story:
            'Solo había cuatro jugadores vivos, contando al Demonio. Tu habilidad no puede salvar la partida.',
          outcome: 'Gana el bien',
        },
      },
    },
    {
      seats: [
        { roleId: 'scarlet_woman', becomes: 'imp' },
        { name: 'Ana', roleId: 'imp', mark: 'dead' },
        { name: 'Ben', roleId: 'baron' },
      ],
      text: {
        en: {
          title: 'The Imp kills themself',
          story:
            'A Minion becomes the Imp. With five or more alive it has to be you, not Ben.',
          outcome: 'You are the Demon',
        },
        es: {
          title: 'El Diablo se mata a sí mismo',
          story:
            'Un Secuaz se convierte en el Diablo. Con cinco o más vivos tienes que ser tú, no Ben.',
          outcome: 'Eres el Demonio',
        },
      },
    },
    {
      seats: [
        { roleId: 'scarlet_woman', mark: 'executed' },
        { name: 'Ana', roleId: 'imp' },
      ],
      text: {
        en: {
          title: 'You are executed first',
          story: 'You can only take over while you are alive.',
          outcome: 'The Demon has no backup',
        },
        es: {
          title: 'Te ejecutan a ti primero',
          story: 'Solo puedes tomar el relevo si estás viva.',
          outcome: 'El Demonio se queda sin relevo',
        },
      },
    },
  ],
  tips: {
    en: [
      'Stay trusted. You may need to survive the rest of the game as the Demon.',
      'Early on, the Demon can afford to die. You can even vote for them so that you look good afterwards.',
    ],
    es: [
      'Mantén la confianza de los demás. Quizás tengas que sobrevivir el resto de la partida como el Demonio.',
      'Al principio, el Demonio puede permitirse morir. Incluso puedes votar en su contra para parecer bueno después.',
    ],
  },
}

export default guide
