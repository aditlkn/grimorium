import type { RoleGuide } from '../../../guide'

const guide: RoleGuide = {
  scenarios: [
    {
      seats: [
        { roleId: 'washerwoman' },
        { name: 'Ana', roleId: 'chef' },
        { name: 'Ben', roleId: 'poisoner' },
      ],
      text: {
        en: {
          title: 'A normal first night',
          story:
            'The Storyteller points at Ana and Ben and shows you the Chef. One of the two is the Chef. The other could be anyone, good or evil.',
          outcome: 'You learn: Ana or Ben is the Chef',
        },
        es: {
          title: 'Una primera noche normal',
          story:
            'El Cuentacuentos señala a Ana y a Ben y te muestra el Chef. Uno de los dos es el Chef. El otro puede ser cualquiera, bueno o malvado.',
          outcome: 'Averiguas: Ana o Ben es el Chef',
        },
      },
    },
    {
      seats: [
        { roleId: 'washerwoman' },
        { name: 'Ana', roleId: 'spy', seenAs: 'monk' },
        { name: 'Ben', roleId: 'soldier' },
      ],
      text: {
        en: {
          title: 'The Spy fools you',
          story:
            'The Spy can pass for a Townsfolk. You are shown Ana and Ben as the Monk, but nobody at the table is the Monk.',
          outcome: 'You learn: Ana or Ben is the Monk, and neither is',
        },
        es: {
          title: 'El Espía te engaña',
          story:
            'El Espía puede pasar por un Aldeano. Te muestran a Ana y a Ben como el Monje, pero nadie en la mesa es el Monje.',
          outcome: 'Averiguas: Ana o Ben es el Monje, y ninguno lo es',
        },
      },
    },
    {
      seats: [
        { roleId: 'washerwoman', mark: 'poisoned' },
        { name: 'Ana', roleId: 'recluse' },
        { name: 'Ben', roleId: 'imp' },
      ],
      text: {
        en: {
          title: 'You are poisoned',
          story:
            'The Poisoner acts before you on the first night. If they picked you, you can be shown any two players and any Townsfolk. Nobody tells you it went wrong.',
          outcome: 'What you learn may be false',
        },
        es: {
          title: 'Estás envenenado',
          story:
            'El Envenenador actúa antes que tú la primera noche. Si te eligió, pueden mostrarte a dos jugadores y un Aldeano cualesquiera. Nadie te avisa de que algo falló.',
          outcome: 'Lo que averiguas puede ser falso',
        },
      },
    },
  ],
  tips: {
    en: [
      'Talk to both players early. If one of them says they are the character you were shown, you have a likely ally.',
      'Announcing it straight away tells the Demon who is worth killing. Sharing it quietly first can be safer.',
    ],
    es: [
      'Habla pronto con ambos jugadores. Si uno dice ser el personaje que te mostraron, es probable que tengas un aliado.',
      'Anunciarlo enseguida le dice al Demonio a quién vale la pena matar. Contarlo antes en privado puede ser más seguro.',
    ],
  },
}

export default guide
