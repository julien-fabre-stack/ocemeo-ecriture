import { get, set } from 'idb-keyval'

/** Une fiche telle qu'importée : le texte brut, jamais modifié par l'appli. */
export interface FicheStockee {
  nom: string
  contenu: string
  importeeLe: string
}

const CLE = 'fiches'

export async function chargerFiches(): Promise<FicheStockee[]> {
  const toutes = (await get<Record<string, FicheStockee>>(CLE)) ?? {}
  return Object.values(toutes).sort((a, b) => a.nom.localeCompare(b.nom, 'fr'))
}

/** Ajoute la fiche, ou remplace celle qui porte le même nom. Renvoie vrai si elle existait déjà. */
export async function enregistrerFiche(nom: string, contenu: string): Promise<boolean> {
  const toutes = (await get<Record<string, FicheStockee>>(CLE)) ?? {}
  const existait = nom in toutes
  toutes[nom] = { nom, contenu, importeeLe: new Date().toISOString() }
  await set(CLE, toutes)
  return existait
}

export async function retirerFiche(nom: string): Promise<void> {
  const toutes = (await get<Record<string, FicheStockee>>(CLE)) ?? {}
  delete toutes[nom]
  await set(CLE, toutes)
}
