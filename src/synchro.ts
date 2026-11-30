import { del, get, set } from 'idb-keyval'
import { chargerFiches, enregistrerFiche, retirerFiche, type FicheStockee } from './bibliotheque'
import { estFichierMarkdown } from './fichier'

/** Le dépôt privé qui contient les fiches, et la clé d'accès en lecture seule. Gardés sur le téléphone. */
export interface ConfigSynchro {
  depot: string
  jeton: string
}

export const DEPOT_PAR_DEFAUT = 'julien-fabre-stack/ocemeo-fiches'
export const DOSSIER = 'fiches'
const CLE_CONFIG = 'synchro'
const CLE_DERNIERE = 'synchro-derniere'

export const chargerConfig = () => get<ConfigSynchro>(CLE_CONFIG)
export const enregistrerConfig = (c: ConfigSynchro) => set(CLE_CONFIG, c)
export const oublierConfig = () => Promise.all([del(CLE_CONFIG), del(CLE_DERNIERE)])
export const derniereSynchro = () => get<string>(CLE_DERNIERE)

export interface FichierDistant {
  nom: string
  sha: string
}

export interface Plan {
  aTelecharger: FichierDistant[]
  aRetirer: string[]
  inchangees: number
}

/**
 * Ce qu'il faut faire pour aligner le téléphone sur le dépôt.
 * Les fiches importées à la main ne sont jamais retirées par la synchronisation.
 */
export function planifier(distants: FichierDistant[], locales: Pick<FicheStockee, 'nom' | 'sha' | 'source'>[]): Plan {
  const parNom = new Map(locales.map((f) => [f.nom, f]))
  const aTelecharger = distants.filter((d) => parNom.get(d.nom)?.sha !== d.sha)
  const noms = new Set(distants.map((d) => d.nom))
  const aRetirer = locales.filter((f) => f.source === 'github' && !noms.has(f.nom)).map((f) => f.nom)
  return { aTelecharger, aRetirer, inchangees: distants.length - aTelecharger.length }
}

export class ErreurSynchro extends Error {}

async function appeler(config: ConfigSynchro, chemin: string, brut = false): Promise<Response> {
  let reponse: Response
  try {
    reponse = await fetch(`https://api.github.com/repos/${config.depot}/contents/${chemin}`, {
      headers: {
        Authorization: `Bearer ${config.jeton}`,
        Accept: brut ? 'application/vnd.github.raw+json' : 'application/vnd.github+json',
        'X-GitHub-Api-Version': '2022-11-28',
      },
      cache: 'no-store',
    })
  } catch {
    throw new ErreurSynchro('Pas de réseau : les fiches déjà sur le téléphone restent utilisables.')
  }
  if (reponse.status === 401) throw new ErreurSynchro('Clé refusée : elle a expiré ou elle est mal copiée.')
  if (reponse.status === 403) throw new ErreurSynchro('Accès refusé : la clé n’a pas le droit de lire ce dépôt.')
  if (reponse.status === 404)
    throw new ErreurSynchro(`Introuvable : vérifie le nom du dépôt et le dossier « ${DOSSIER} ».`)
  if (!reponse.ok) throw new ErreurSynchro(`GitHub a répondu ${reponse.status}.`)
  return reponse
}

export interface Bilan {
  telechargees: string[]
  retirees: string[]
  inchangees: number
}

export async function synchroniser(config: ConfigSynchro): Promise<Bilan> {
  const liste = (await (await appeler(config, DOSSIER)).json()) as { name: string; sha: string; type: string }[]
  if (!Array.isArray(liste)) throw new ErreurSynchro(`« ${DOSSIER} » n’est pas un dossier.`)
  const distants = liste
    .filter((f) => f.type === 'file' && estFichierMarkdown(f.name))
    .map((f) => ({ nom: f.name, sha: f.sha }))

  const plan = planifier(distants, await chargerFiches())
  for (const f of plan.aTelecharger) {
    const contenu = await (await appeler(config, `${DOSSIER}/${encodeURIComponent(f.nom)}`, true)).text()
    await enregistrerFiche(f.nom, contenu, { source: 'github', sha: f.sha })
  }
  for (const nom of plan.aRetirer) await retirerFiche(nom)

  await set(CLE_DERNIERE, new Date().toISOString())
  return { telechargees: plan.aTelecharger.map((f) => f.nom), retirees: plan.aRetirer, inchangees: plan.inchangees }
}
