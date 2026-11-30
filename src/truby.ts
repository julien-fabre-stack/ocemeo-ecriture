import { citentUnObsolete, type Index } from './graphe'
import type { Personnage, Point, Role } from './parseur'

/** Les étapes de Truby, dans l'ordre, plus la fonction du personnage. */
export const ETAPES = [
  'Fonction',
  'Faiblesse',
  'Besoin',
  'Désir',
  'Adversaire',
  'Plan',
  'Combat',
  'Révélation',
  'Nouvel équilibre',
] as const
export type Etape = (typeof ETAPES)[number] | 'Attaque'

export type Alerte =
  | { type: 'manque'; etape: Etape }
  | { type: 'ouvert'; etape: Etape; point: Point }
  | { type: 'une-face'; etape: 'Faiblesse' | 'Besoin'; manque: 'psychologique' | 'morale'; point: Point }
  | { type: 'attaque'; heros: string; point?: Point }
  | { type: 'fonction-double'; avec: string; point: Point }
  | { type: 'obsolete'; point: Point; cible: Point }

export interface FicheTruby {
  nom: string
  role?: Role
  etapes: Partial<Record<Etape, Point>>
  alertes: Alerte[]
}

export const normaliser = (s: string) =>
  s
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/^(le |la |les |l')/, '')
    .replace(/[\s.;:!?,]+$/g, '')
    .replace(/\s+/g, ' ')
    .trim()

const PAR_NOM = new Map<string, Etape>([...ETAPES, 'Attaque' as const].map((e) => [normaliser(e), e]))

/** Le texte après « Libellé : ». */
function contenu(p: Point): string {
  const i = p.texte.indexOf(':')
  return i >= 0 ? p.texte.slice(i + 1) : p.texte
}

function faces(p: Point) {
  const lignes = p.details.map((d) => normaliser(d.replace(/\*/g, '')))
  return {
    psychologique: lignes.some((l) => l.startsWith('psychologique')),
    morale: lignes.some((l) => l.startsWith('morale')),
  }
}

export function analyserTruby(points: Point[], personnages: Personnage[], index: Index): FicheTruby[] {
  const fiches = new Map<string, FicheTruby>()
  for (const p of personnages) {
    const f = fiches.get(p.nom) ?? { nom: p.nom, etapes: {}, alertes: [] }
    f.role ??= p.role
    fiches.set(p.nom, f)
  }
  for (const p of points) {
    if (!p.personnage || !p.libelle) continue
    const etape = PAR_NOM.get(normaliser(p.libelle))
    const f = fiches.get(p.personnage)
    if (etape && f && !f.etapes[etape]) f.etapes[etape] = p
  }

  const liste = [...fiches.values()]
  const heros = liste.find((f) => f.role === 'héros')
  const faiblesseHeros = heros?.etapes.Faiblesse?.id
  const obsoletes = citentUnObsolete(index, points)
  const fonctionsVues = new Map<string, string>()

  for (const f of liste) {
    for (const etape of ETAPES) {
      const p = f.etapes[etape]
      if (!p) f.alertes.push({ type: 'manque', etape })
      else if (p.statut === 'ouvert') f.alertes.push({ type: 'ouvert', etape, point: p })
    }

    for (const etape of ['Faiblesse', 'Besoin'] as const) {
      const p = f.etapes[etape]
      if (!p) continue
      const { psychologique, morale } = faces(p)
      if (psychologique && !morale) f.alertes.push({ type: 'une-face', etape, manque: 'morale', point: p })
      if (!psychologique && morale) f.alertes.push({ type: 'une-face', etape, manque: 'psychologique', point: p })
      if (!psychologique && !morale) {
        f.alertes.push({ type: 'une-face', etape, manque: 'psychologique', point: p })
        f.alertes.push({ type: 'une-face', etape, manque: 'morale', point: p })
      }
    }

    if (f.role === 'antagoniste' && heros) {
      const attaque = f.etapes.Attaque
      if (!attaque || !faiblesseHeros || !attaque.liens.includes(faiblesseHeros))
        f.alertes.push({ type: 'attaque', heros: heros.nom, point: attaque })
    }

    const fonction = f.etapes.Fonction
    if (fonction && fonction.statut !== 'ouvert') {
      const cle = normaliser(contenu(fonction))
      const deja = fonctionsVues.get(cle)
      if (deja) f.alertes.push({ type: 'fonction-double', avec: deja, point: fonction })
      else fonctionsVues.set(cle, f.nom)
    }

    for (const o of obsoletes)
      if (o.point.personnage === f.nom) f.alertes.push({ type: 'obsolete', point: o.point, cible: o.cible })
  }
  return liste
}

const de = (nom: string) => (/^[aeiouyhàâéèêëîïôöûü]/i.test(nom) ? `d'${nom}` : `de ${nom}`)

export function texteAlerte(a: Alerte): string {
  switch (a.type) {
    case 'manque':
      return `${a.etape} : étape manquante.`
    case 'ouvert':
      return `${a.etape} : encore [ouvert].`
    case 'une-face':
      return `${a.etape} : il manque la face ${a.manque}.`
    case 'attaque':
      return a.point
        ? `Attaque : ne cite pas la faiblesse ${de(a.heros)}.`
        : `Attaque : n'attaque pas la faiblesse ${de(a.heros)}.`
    case 'fonction-double':
      return `Fonction : la même que ${a.avec}.`
    case 'obsolete':
      return `#${a.point.id ?? `ligne ${a.point.ligne}`} cite #${a.cible.id}, qui est obsolète.`
  }
}
