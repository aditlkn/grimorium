import type { RoleGuide } from '../../../guide'

const guide: RoleGuide = {
  scenarios: [
    {
      seats: [
        { roleId: 'fortune_teller' },
        { name: 'Ana', roleId: 'imp', mark: 'chosen' },
        { name: 'Ben', roleId: 'chef', mark: 'chosen' },
      ],
      text: {
        en: {
          title: 'You find the Demon',
          story:
            'One of the two you picked is the Demon. You are not told which one.',
          outcome: 'You learn: Yes',
        },
        es: {
          title: 'Encuentras al Demonio',
          story: 'Uno de los dos que elegiste es el Demonio. No te dicen cuál.',
          outcome: 'Averiguas: Sí',
        },
      },
    },
    {
      seats: [
        { roleId: 'fortune_teller' },
        { name: 'Ana', roleId: 'poisoner', mark: 'chosen' },
        { name: 'Ben', roleId: 'chef', mark: 'chosen' },
      ],
      text: {
        en: {
          title: 'You pick a Minion',
          story:
            'You only detect the Demon. A Minion is evil but gives you a No.',
          outcome: 'You learn: No',
        },
        es: {
          title: 'Eliges a un Secuaz',
          story:
            'Solo detectas al Demonio. Un Secuaz es malvado, pero te da un No.',
          outcome: 'Averiguas: No',
        },
      },
    },
    {
      seats: [
        { roleId: 'fortune_teller' },
        { name: 'Ana', roleId: 'monk', mark: 'chosen', seenAs: 'imp' },
        { name: 'Ben', roleId: 'chef', mark: 'chosen' },
      ],
      text: {
        en: {
          title: 'Your false Demon',
          story:
            'One good player always looks like the Demon to you, all game. Here it is Ana. You are never told who it is.',
          outcome: 'You learn: Yes, though both are good',
        },
        es: {
          title: 'Tu falso Demonio',
          story:
            'Un jugador bueno siempre te parece el Demonio, toda la partida. Aquí es Ana. Nunca te dicen quién es.',
          outcome: 'Averiguas: Sí, aunque ambos son buenos',
        },
      },
    },
    {
      seats: [
        { roleId: 'fortune_teller' },
        { name: 'Ana', roleId: 'recluse', mark: 'chosen' },
        { name: 'Ben', roleId: 'chef', mark: 'chosen' },
      ],
      text: {
        en: {
          title: 'The Recluse',
          story:
            'The Recluse can show up as the Demon. The Storyteller decides each time, so the answer can change from night to night.',
          outcome: 'You learn: Yes or No',
        },
        es: {
          title: 'El Recluso',
          story:
            'El Recluso puede aparecer como el Demonio. El Cuentacuentos lo decide cada vez, así que la respuesta puede cambiar de una noche a otra.',
          outcome: 'Averiguas: Sí o No',
        },
      },
    },
  ],
  tips: {
    en: [
      'After a Yes, check the same two players on different nights, each paired with someone who gave you a No.',
      'A No is strong: unless you were drunk or poisoned, neither player was the Demon that night.',
    ],
    es: [
      'Tras un Sí, comprueba a esos dos jugadores en noches distintas, cada uno con alguien que te dio un No.',
      'Un No vale mucho: salvo que estuvieras borracho o envenenado, ninguno de los dos era el Demonio esa noche.',
    ],
  },
}

export default guide
