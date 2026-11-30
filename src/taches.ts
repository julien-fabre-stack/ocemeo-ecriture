import { citentUnObsolete, dependants, type Index } from './graphe'
import type { Point } from './parseur'
import { texteAlerte, type FicheTruby } from './truby'

export interface Tache {
  /** 1 = le plus urgent. */
  priorite: 1 | 2 | 3 | 4 | 5
  raison: string
  point?: Point
  personnage?: string
}

export const LIBELLES_PRIORITE = {
  1: 'Incohérence probable',
  2: 'Ouvert, lié à un pilier',
  3: 'Alerte Truby',
  4: 'Ouvert',
  5: 'À confirmer',
} as const

const cle = (p: Point) => `${p.fiche}:${p.ligne}`

/** Toutes les tâches, de la plus urgente à la moins urgente. Un point n'apparaît qu'une fois. */
export function listerTaches(points: Point[], index: Index, truby: FicheTruby[]): Tache[] {
  const taches: Tache[] = []
  const vus = new Set<string>()
  const ajouter = (t: Tache) => {
    if (t.point) {
      if (vus.has(cle(t.point))) return
      vus.add(cle(t.point))
    }
    taches.push(t)
  }

  // 1. Les points qui citent un point obsolète.
  for (const o of citentUnObsolete(index, points))
    ajouter({ priorite: 1, point: o.point, raison: `Cite #${o.cible.id}, qui est obsolète.` })

  // 2. Les points ouverts qui dépendent d'un pilier (ou le pilier lui-même s'il est ouvert).
  for (const pilier of points.filter((p) => p.pilier && p.id)) {
    if (pilier.statut === 'ouvert') ajouter({ priorite: 2, point: pilier, raison: 'C’est un pilier, et il est encore ouvert.' })
    for (const d of dependants(index, pilier.id!))
      if (d.point.statut === 'ouvert')
        ajouter({
          priorite: 2,
          point: d.point,
          raison: `Dépend du pilier #${pilier.id}${d.niveau > 1 ? ` (niveau ${d.niveau})` : ''}.`,
        })
  }

  // 3. Les alertes Truby.
  for (const f of truby)
    for (const a of f.alertes) {
      if (a.type === 'obsolete') continue // déjà en priorité 1
      ajouter({ priorite: 3, personnage: f.nom, point: 'point' in a ? a.point : undefined, raison: `${f.nom} — ${texteAlerte(a)}` })
    }

  // 4. Les autres points ouverts. 5. Les points à confirmer.
  for (const p of points) if (p.statut === 'ouvert') ajouter({ priorite: 4, point: p, raison: 'Encore ouvert.' })
  for (const p of points) if (p.statut === 'à confirmer') ajouter({ priorite: 5, point: p, raison: 'À confirmer avec Snake.' })

  return taches
}
