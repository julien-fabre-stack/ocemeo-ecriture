import { dependants, type Index } from './graphe'
import type { Point } from './parseur'

export interface Noeud {
  point: Point
  id: string
  rangee: number
  x: number
  y: number
  largeur: number
}

export interface Carte {
  noeuds: Noeud[]
  /** De celui qui cite (en bas) vers celui qui est cité (en haut). */
  aretes: { de: Noeud; vers: Noeud }[]
  largeur: number
  hauteur: number
}

export const HAUTEUR_NOEUD = 30
const ECART_RANGEES = 90
const ECART_NOEUDS = 14
const MARGE = 20

export const largeurNoeud = (id: string) => Math.max(64, Math.round(id.length * 7.2) + 22)

/**
 * Dessine les points liés en couches : en haut, ce qui ne cite rien ; en dessous, ce qui en dépend.
 * Avec un pilier : le pilier en haut, puis ses dépendants niveau par niveau.
 */
export function construireCarte(index: Index, points: Point[], pilier?: string): Carte {
  const rangees = new Map<string, number>()

  if (pilier && index.parId.has(pilier)) {
    rangees.set(pilier, 0)
    for (const d of dependants(index, pilier)) if (d.point.id) rangees.set(d.point.id, d.niveau)
  } else {
    const lies = new Set<string>()
    for (const p of points)
      if (p.id && index.parId.get(p.id) === p)
        for (const c of p.liens)
          if (index.parId.has(c)) {
            lies.add(p.id)
            lies.add(c)
          }
    const enCours = new Set<string>()
    const profondeur = (id: string): number => {
      const connue = rangees.get(id)
      if (connue !== undefined) return connue
      if (enCours.has(id)) return 0 // boucle : on coupe
      enCours.add(id)
      const cites = index.parId.get(id)!.liens.filter((c) => lies.has(c))
      const r = cites.length ? 1 + Math.max(...cites.map(profondeur)) : 0
      enCours.delete(id)
      rangees.set(id, r)
      return r
    }
    for (const id of lies) profondeur(id)
  }

  // Regrouper par rangée, dans l'ordre des fiches.
  const parRangee: Noeud[][] = []
  for (const p of points) {
    if (!p.id || index.parId.get(p.id) !== p) continue
    const r = rangees.get(p.id)
    if (r === undefined) continue
    ;(parRangee[r] ??= []).push({ point: p, id: p.id, rangee: r, x: 0, y: 0, largeur: largeurNoeud(p.id) })
  }
  const lignes = parRangee.filter(Boolean)
  const parId = new Map(lignes.flat().map((n) => [n.id, n]))

  const placer = (ligne: Noeud[], y: number) => {
    let x = 0
    for (const n of ligne) {
      n.x = x + n.largeur / 2
      n.y = y
      x += n.largeur + ECART_NOEUDS
    }
    return x - ECART_NOEUDS
  }

  // Chaque rangée se range sous les points qu'elle cite, pour limiter les croisements.
  const largeurs = lignes.map((ligne, i) => {
    if (i > 0) {
      const centre = (n: Noeud) => {
        const parents = n.point.liens.map((c) => parId.get(c)).filter((m): m is Noeud => !!m && m.rangee < n.rangee)
        return parents.length ? parents.reduce((s, m) => s + m.x, 0) / parents.length : Infinity
      }
      const cles = new Map(ligne.map((n) => [n, centre(n)]))
      ligne.sort((a, b) => cles.get(a)! - cles.get(b)!)
    }
    return placer(ligne, MARGE + HAUTEUR_NOEUD / 2 + i * ECART_RANGEES)
  })

  const largeur = Math.max(0, ...largeurs) + 2 * MARGE
  lignes.forEach((ligne, i) => {
    const decalage = MARGE + (largeur - 2 * MARGE - largeurs[i]) / 2
    for (const n of ligne) n.x += decalage
  })

  const aretes: Carte['aretes'] = []
  for (const n of parId.values())
    for (const c of n.point.liens) {
      const vers = parId.get(c)
      if (vers && vers !== n) aretes.push({ de: n, vers })
    }

  return {
    noeuds: lignes.flat(),
    aretes,
    largeur,
    hauteur: lignes.length ? 2 * MARGE + HAUTEUR_NOEUD + (lignes.length - 1) * ECART_RANGEES : 0,
  }
}
