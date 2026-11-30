import type { Point } from './parseur'

export interface Index {
  /** Chaque identifiant renvoie au premier point qui le porte. */
  parId: Map<string, Point>
  /** Pour chaque identifiant, les points qui le citent. */
  citePar: Map<string, Point[]>
  doublons: { id: string; points: Point[] }[]
  liensCasses: { point: Point; cible: string }[]
}

export function indexer(points: Point[]): Index {
  const parId = new Map<string, Point>()
  const tous = new Map<string, Point[]>()
  for (const p of points) {
    if (!p.id) continue
    if (!parId.has(p.id)) parId.set(p.id, p)
    tous.set(p.id, [...(tous.get(p.id) ?? []), p])
  }

  const citePar = new Map<string, Point[]>()
  const liensCasses: Index['liensCasses'] = []
  for (const p of points) {
    for (const cible of p.liens) {
      if (!parId.has(cible)) liensCasses.push({ point: p, cible })
      else citePar.set(cible, [...(citePar.get(cible) ?? []), p])
    }
  }

  const doublons = [...tous].filter(([, ps]) => ps.length > 1).map(([id, ps]) => ({ id, points: ps }))
  return { parId, citePar, doublons, liensCasses }
}

export interface Dependant {
  point: Point
  niveau: number
  /** Le point qu'il cite et qui l'a fait remonter. */
  via: Point
}

/**
 * Tout ce qui dépend d'un point, en cascade : niveau 1 = les points qui le citent,
 * niveau 2 = ceux qui citent ces derniers, etc. Chaque point n'apparaît qu'une fois,
 * au niveau le plus proche ; les boucles s'arrêtent d'elles-mêmes.
 */
export function dependants(index: Index, id: string): Dependant[] {
  const depart = index.parId.get(id)
  if (!depart) return []
  const vus = new Set<Point>([depart])
  const resultat: Dependant[] = []
  let front: Point[] = [depart]
  for (let niveau = 1; front.length; niveau++) {
    const suivant: Point[] = []
    for (const source of front) {
      if (!source.id) continue
      for (const p of index.citePar.get(source.id) ?? []) {
        if (vus.has(p)) continue
        vus.add(p)
        resultat.push({ point: p, niveau, via: source })
        suivant.push(p)
      }
    }
    front = suivant
  }
  return resultat
}

/** Les points qui citent un point [obsolète] : des incohérences probables. */
export function citentUnObsolete(index: Index, points: Point[]): { point: Point; cible: Point }[] {
  return points.flatMap((p) =>
    p.liens
      .map((id) => index.parId.get(id))
      .filter((c): c is Point => c?.statut === 'obsolète')
      .map((cible) => ({ point: p, cible })),
  )
}
