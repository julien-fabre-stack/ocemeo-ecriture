import { get, set } from 'idb-keyval'

/** Une fiche telle qu'importée : le texte brut, jamais modifié par l'appli. */
export interface FicheStockee {
  nom: string
  contenu: string
  importeeLe: string
  /** « github » si elle vient de la synchronisation, sinon import manuel. */
  source?: 'import' | 'github'
  /** Empreinte GitHub du fichier, pour ne retélécharger que ce qui a changé. */
  sha?: string
}

const CLE = 'fiches'

async function toutes(): Promise<Record<string, FicheStockee>> {
  return (await get<Record<string, FicheStockee>>(CLE)) ?? {}
}

export async function chargerFiches(): Promise<FicheStockee[]> {
  return Object.values(await toutes()).sort((a, b) => a.nom.localeCompare(b.nom, 'fr'))
}

/** Ajoute la fiche, ou remplace celle qui porte le même nom. Renvoie vrai si elle existait déjà. */
export async function enregistrerFiche(
  nom: string,
  contenu: string,
  origine: { source?: FicheStockee['source']; sha?: string } = {},
): Promise<boolean> {
  const t = await toutes()
  const existait = nom in t
  t[nom] = { nom, contenu, importeeLe: new Date().toISOString(), source: origine.source ?? 'import', sha: origine.sha }
  await set(CLE, t)
  return existait
}

export async function retirerFiche(nom: string): Promise<void> {
  const t = await toutes()
  delete t[nom]
  await set(CLE, t)
}
