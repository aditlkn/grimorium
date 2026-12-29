import type { RoleGuide } from '../../../guide'

const guide: RoleGuide = {
  scenarios: [
    {
      seats: [
        { roleId: 'spy' },
        { name: 'Ana', roleId: 'monk' },
        { name: 'Ben', roleId: 'drunk', believes: 'chef' },
        { name: 'Cleo', roleId: 'imp' },
      ],
      text: {
        en: {
          title: 'You look at the Grimoire',
          story:
            "Every night you see everyone's real character, who is poisoned and who is the Drunk.",
          outcome: 'You know everything. Now pass it on to the Demon',
        },
        es: {
          title: 'Miras el Grimorio',
          story:
            'Cada noche ves el personaje real de todos, quién está envenenado y quién es el Borracho.',
          outcome: 'Lo sabes todo. Ahora cuéntaselo al Demonio',
        },
      },
    },
    {
      seats: [
        { name: 'Ana', roleId: 'empath' },
        { roleId: 'spy' },
        { name: 'Ben', roleId: 'chef' },
      ],
      text: {
        en: {
          title: 'You sit beside the Empath',
          story: 'You can show up as good, so Ana may not count you.',
          outcome: 'Ana may trust you by mistake',
        },
        es: {
          title: 'Estás sentado junto al Empático',
          story: 'Puedes aparecer como bueno, así que Ana puede no contarte.',
          outcome: 'Ana puede confiar en ti por error',
        },
      },
    },
    {
      seats: [
        { roleId: 'spy', mark: 'nominates', seenAs: 'monk' },
        { name: 'Ana', roleId: 'virgin' },
      ],
      text: {
        en: {
          title: 'You nominate the Virgin',
          story:
            'You can pass for a Townsfolk. The Storyteller may have you executed.',
          outcome: 'You may die, but look good',
        },
        es: {
          title: 'Nominas a la Virgen',
          story:
            'Puedes pasar por un Aldeano. El Cuentacuentos puede ejecutarte.',
          outcome: 'Puedes morir, pero pareces bueno',
        },
      },
    },
    {
      seats: [
        { roleId: 'spy', mark: 'executed', seenAs: 'butler' },
        { name: 'Ana', roleId: 'undertaker' },
      ],
      text: {
        en: {
          title: 'The town executes you',
          story:
            'The Undertaker may be shown a good character instead of the Spy.',
          outcome: 'Ana may tell everyone you were good',
        },
        es: {
          title: 'El pueblo te ejecuta',
          story:
            'Al Enterrador pueden mostrarle un personaje bueno en lugar del Espía.',
          outcome: 'Ana puede decir a todos que eras bueno',
        },
      },
    },
  ],
  tips: {
    en: [
      "You know which characters are in the game. Claim one that isn't, so nobody can contradict you.",
      'Knowing too much gives you away. Pretend to work things out like everyone else.',
    ],
    es: [
      'Sabes qué personajes hay en la partida. Di que eres uno que no está, para que nadie te contradiga.',
      'Saber demasiado te delata. Finge que lo vas deduciendo como los demás.',
    ],
  },
}

export default guide
