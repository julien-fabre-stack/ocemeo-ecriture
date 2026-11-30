import { STATUTS, type Point, type Statut } from './parseur'

export const TOUS_STATUTS: Statut[] = [...STATUTS, 'sans statut']

export interface Filtres {
  statuts: Statut[]
  fiche?: string
  arc?: string
  personnage?: string
}

export function compterParStatut(points: Point[]): Record<Statut, number> {
  const compte = Object.fromEntries(TOUS_STATUTS.map((s) => [s, 0])) as Record<Statut, number>
  for (const p of points) compte[p.statut]++
  return compte
}

/** Les choix possibles pour chaque filtre, dans l'ordre où ils apparaissent. */
export function optionsDeFiltre(points: Point[]) {
  const uniques = (valeurs: (string | undefined)[]) =>
    [...new Set(valeurs.filter((v): v is string => Boolean(v)))]
  return {
    fiches: uniques(points.map((p) => p.fiche)),
    arcs: uniques(points.map((p) => p.arc)),
    personnages: uniques(points.map((p) => p.personnage)),
  }
}

/** Filtre sans statut : on garde tout. Les autres filtres se cumulent. */
export function filtrerPoints(points: Point[], f: Filtres): Point[] {
  return points.filter(
    (p) =>
      (f.statuts.length === 0 || f.statuts.includes(p.statut)) &&
      (!f.fiche || p.fiche === f.fiche) &&
      (!f.arc || p.arc === f.arc) &&
      (!f.personnage || p.personnage === f.personnage),
  )
}

/** Texte affichable : sans gras ni italique, les liens [[id]] deviennent « → id ». */
export function texteLisible(texte: string): string {
  return texte
    .replace(/\[\[([^\]]+)\]\]/g, '→ $1')
    .replace(/\*\*(.+?)\*\*/g, '$1')
    .replace(/(^|[^*])\*(?!\s)(.+?)\*/g, '$1$2')
    .replace(/`([^`]+)`/g, '$1')
}
