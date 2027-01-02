import type { EngineRoleDefinition } from './types'
import { assassinRole } from './definition/assassin'
import { artistRole } from './definition/artist'
import { barberRole } from './definition/barber'
import { cerenovusRole } from './definition/cerenovus'
import { baronRole } from './definition/baron'
import { clockmakerRole } from './definition/clockmaker'
import { butlerRole } from './definition/butler'
import { chefRole } from './definition/chef'
import { dreamerRole } from './definition/dreamer'
import { drunkRole } from './definition/drunk'
import { evilTwinRole } from './definition/evilTwin'
import { empathRole } from './definition/empath'
import { fangGuRole } from './definition/fangGu'
import { foolRole } from './definition/fool'
import { flowergirlRole } from './definition/flowergirl'
import { fortuneTellerRole } from './definition/fortuneTeller'
import { impRole } from './definition/imp'
import { investigatorRole } from './definition/investigator'
import { klutzRole } from './definition/klutz'
import { librarianRole } from './definition/librarian'
import { lleechRole } from './definition/lleech'
import { mathematicianRole } from './definition/mathematician'
import { mayorRole } from './definition/mayor'
import { monkRole } from './definition/monk'
import { mutantRole } from './definition/mutant'
import { noDashiiRole } from './definition/noDashii'
import { oracleRole } from './definition/oracle'
import { philosopherRole } from './definition/philosopher'
import { pitHagRole } from './definition/pitHag'
import { poisonerRole } from './definition/poisoner'
import { professorRole } from './definition/professor'
import { ravenkeeperRole } from './definition/ravenkeeper'
import { recluseRole } from './definition/recluse'
import { sageRole } from './definition/sage'
import { savantRole } from './definition/savant'
import { seamstressRole } from './definition/seamstress'
import { saintRole } from './definition/saint'
import { snakeCharmerRole } from './definition/snakeCharmer'
import { scarletWomanRole } from './definition/scarletWoman'
import { sweetheartRole } from './definition/sweetheart'
import { slayerRole } from './definition/slayer'
import { teaLadyRole } from './definition/teaLady'
import { soldierRole } from './definition/soldier'
import { townCrierRole } from './definition/townCrier'
import { spyRole } from './definition/spy'
import { undertakerRole } from './definition/undertaker'
import { vigormortisRole } from './definition/vigormortis'
import { virginRole } from './definition/virgin'
import { washerwomanRole } from './definition/washerwoman'
import { witchRole } from './definition/witch'
import { vortoxRole } from './definition/vortox'
import { zombuulRole } from './definition/zombuul'

const ENGINE_ROLE_DEFINITIONS: Record<string, EngineRoleDefinition> = {
  [assassinRole.id]: assassinRole,
  [artistRole.id]: artistRole,
  [barberRole.id]: barberRole,
  [cerenovusRole.id]: cerenovusRole,
  [baronRole.id]: baronRole,
  [chefRole.id]: chefRole,
  [clockmakerRole.id]: clockmakerRole,
  [butlerRole.id]: butlerRole,
  [dreamerRole.id]: dreamerRole,
  [drunkRole.id]: drunkRole,
  [evilTwinRole.id]: evilTwinRole,
  [empathRole.id]: empathRole,
  [fangGuRole.id]: fangGuRole,
  [foolRole.id]: foolRole,
  [flowergirlRole.id]: flowergirlRole,
  [fortuneTellerRole.id]: fortuneTellerRole,
  [impRole.id]: impRole,
  [investigatorRole.id]: investigatorRole,
  [klutzRole.id]: klutzRole,
  [librarianRole.id]: librarianRole,
  [lleechRole.id]: lleechRole,
  [mathematicianRole.id]: mathematicianRole,
  [mayorRole.id]: mayorRole,
  [monkRole.id]: monkRole,
  [mutantRole.id]: mutantRole,
  [noDashiiRole.id]: noDashiiRole,
  [oracleRole.id]: oracleRole,
  [philosopherRole.id]: philosopherRole,
  [pitHagRole.id]: pitHagRole,
  [poisonerRole.id]: poisonerRole,
  [professorRole.id]: professorRole,
  [ravenkeeperRole.id]: ravenkeeperRole,
  [recluseRole.id]: recluseRole,
  [sageRole.id]: sageRole,
  [savantRole.id]: savantRole,
  [seamstressRole.id]: seamstressRole,
  [saintRole.id]: saintRole,
  [snakeCharmerRole.id]: snakeCharmerRole,
  [scarletWomanRole.id]: scarletWomanRole,
  [sweetheartRole.id]: sweetheartRole,
  [slayerRole.id]: slayerRole,
  [teaLadyRole.id]: teaLadyRole,
  [soldierRole.id]: soldierRole,
  [townCrierRole.id]: townCrierRole,
  [spyRole.id]: spyRole,
  [undertakerRole.id]: undertakerRole,
  [vigormortisRole.id]: vigormortisRole,
  [virginRole.id]: virginRole,
  [vortoxRole.id]: vortoxRole,
  [washerwomanRole.id]: washerwomanRole,
  [witchRole.id]: witchRole,
  [zombuulRole.id]: zombuulRole,
}

export function getEngineRoleDefinition(roleId: string): EngineRoleDefinition | null {
  return ENGINE_ROLE_DEFINITIONS[roleId] ?? null
}

export function getEngineRoleDefinitions(): EngineRoleDefinition[] {
  return Object.values(ENGINE_ROLE_DEFINITIONS)
}
