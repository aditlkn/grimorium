import type { RoleGuide } from '../../../guide'

const guide: RoleGuide = {
  scenarios: [
    {
      seats: [
        { roleId: 'librarian' },
        { name: 'Ana', roleId: 'saint' },
        { name: 'Ben', roleId: 'monk' },
      ],
      text: {
        en: {
          title: 'A normal first night',
          story:
            'You are shown Ana, Ben and the Saint. One of the two is the Saint. The other could be anyone.',
          outcome: 'You learn: Ana or Ben is the Saint',
        },
        es: {
          title: 'Una primera noche normal',
          story:
            'Te muestran a Ana, a Ben y el Santo. Uno de los dos es el Santo. El otro puede ser cualquiera.',
          outcome: 'Averiguas: Ana o Ben es el Santo',
        },
      },
    },
    {
      seats: [
        { roleId: 'librarian' },
        { name: 'Ana', roleId: 'drunk', believes: 'empath' },
        { name: 'Ben', roleId: 'imp' },
      ],
      text: {
        en: {
          title: 'You find the Drunk',
          story:
            "Ana believes they are the Empath. You are shown the Drunk, their real character, so you know something Ana doesn't.",
          outcome: 'You learn: Ana or Ben is the Drunk',
        },
        es: {
          title: 'Encuentras al Borracho',
          story:
            'Ana cree ser el Empático. Te muestran el Borracho, su personaje real, así que sabes algo que Ana no sabe.',
          outcome: 'Averiguas: Ana o Ben es el Borracho',
        },
      },
    },
    {
      seats: [
        { roleId: 'librarian' },
        { name: 'Ana', roleId: 'chef' },
        { name: 'Ben', roleId: 'monk' },
        { name: 'Cleo', roleId: 'imp' },
      ],
      text: {
        en: {
          title: 'No Outsiders in the game',
          story:
            'With no Outsiders to find, you are told there are none. Anyone who later claims to be an Outsider is suspicious.',
          outcome: 'You learn: there are 0 Outsiders',
        },
        es: {
          title: 'No hay Forasteros en la partida',
          story:
            'Si no hay Forasteros, te dicen que no hay ninguno. Quien después diga ser un Forastero es sospechoso.',
          outcome: 'Averiguas: hay 0 Forasteros',
        },
      },
    },
    {
      seats: [
        { roleId: 'librarian' },
        { name: 'Ana', roleId: 'spy', seenAs: 'butler' },
        { name: 'Ben', roleId: 'slayer' },
      ],
      text: {
        en: {
          title: 'The Spy fools you',
          story:
            'The Spy can also pass for an Outsider. You are shown Ana and Ben as the Butler, but neither is.',
          outcome: 'You learn: Ana or Ben is the Butler, and neither is',
        },
        es: {
          title: 'El Espía te engaña',
          story:
            'El Espía también puede pasar por un Forastero. Te muestran a Ana y a Ben como el Mayordomo, pero ninguno lo es.',
          outcome: 'Averiguas: Ana o Ben es el Mayordomo, y ninguno lo es',
        },
      },
    },
  ],
  tips: {
    en: [
      'If you see the Drunk, tell both players. Neither can trust their own information until you know which one it is.',
      'Compare the number of Outsiders people claim with the number expected for your player count. Two too many points to a Baron.',
    ],
    es: [
      'Si ves al Borracho, avisa a ambos jugadores. Ninguno puede fiarse de su información hasta saber cuál de los dos es.',
      'Compara cuántos Forasteros dicen ser los jugadores con los que corresponden al número de jugadores. Dos de más apuntan a un Barón.',
    ],
  },
}

export default guide
