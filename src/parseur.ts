/**
 * Lit une fiche scénario en Markdown et en tire la liste des points.
 * Les règles de lecture sont décrites dans src/fixtures/attendu.md.
 */

export const STATUTS = ['validé', 'à confirmer', 'ouvert', 'idée', 'obsolète'] as const
export type Statut = (typeof STATUTS)[number] | 'sans statut'
export type Role = 'héros' | 'antagoniste'

export interface Point {
  /** Nom de la fiche d'origine (nom du fichier importé). */
  fiche: string
  /** Identifiant {#id}, s'il y en a un. Sans identifiant, le point ne peut pas être cité. */
  id?: string
  /** Libellé en gras en début de ligne (« Faiblesse », « Le naufrage »…), s'il y en a un. */
  libelle?: string
  /** Texte du point, sans statut, sans [pilier] ni {#id}. */
  texte: string
  statut: Statut
  /** Vrai si le statut vient du titre de section et non de la ligne elle-même. */
  statutHerite: boolean
  pilier: boolean
  /** Identifiants cités par [[id]], dans l'ordre, sans doublon. */
  liens: string[]
  /** Sous-éléments sans statut ni identifiant, rattachés à ce point. */
  details: string[]
  arc?: string
  personnage?: string
  /** Titre de la section la plus proche. */
  section: string
  /** Numéro de ligne dans le fichier (à partir de 1). */
  ligne: number
}

export interface Personnage {
  nom: string
  role?: Role
  section: string
  ligne: number
}

export interface Fiche {
  nom: string
  titre: string
  points: Point[]
  personnages: Personnage[]
}

const RE_STATUT = /\[(validé|à confirmer|ouvert|idée|obsolète)(?=[\s\]])[^\]]*\]/iu
const RE_STATUTS_TOUS = /\s*\[(?:validé|à confirmer|ouvert|idée|obsolète)(?=[\s\]])[^\]]*\]/giu
const RE_PILIER = /\s*\[pilier\]/giu
const RE_EST_PILIER = /\[pilier\]/iu
const RE_ID = /\s*\{#([\p{L}\p{N}_-]+)\}\s*$/u
const RE_LIEN = /\[\[([^\]\s]+)\]\]/gu
const RE_TITRE = /^(#{1,6})\s+(.*?)\s*#*\s*$/
const RE_LISTE = /^(\s*)(?:[-*+]|\d+[.)])\s+(.*)$/
const RE_LIBELLE = /^\*\*(.+?)\*\*/
// Ligne en gras seule, éventuellement suivie de statuts ou d'une parenthèse : un sous-titre.
const RE_SOUS_TITRE = /^\*\*[^*]+\*\*(?:\s*\[[^\]]+\])*(?:\s*\([^)]*\))?\s*:?\s*$/u
const NIVEAU_SOUS_TITRE = 7
const RE_TRUBY = /^Truby\s+[—–-]\s+(.+?)(?:\s*\((héros|antagoniste)\))?$/iu
const RE_ARC = /^(?:\d+(?:\.\d+)*\.?\s+)?(?:arc\s+([\p{L}\p{N}'’-]+)|(prologue)|(?:première\s+|seconde\s+|deuxième\s+)?(ellipse))/iu

interface Titre {
  niveau: number
  texte: string
  statut?: Statut
  arc?: string
  personnage?: string
}

function lireStatut(ligne: string): Statut | undefined {
  const m = ligne.match(RE_STATUT)
  return m ? (m[1].toLowerCase() as Statut) : undefined
}

function capitaliser(mot: string): string {
  return mot.charAt(0).toUpperCase() + mot.slice(1).toLowerCase()
}

function lireArc(titre: string): string | undefined {
  const m = titre.match(RE_ARC)
  if (!m) return undefined
  if (m[1]) return capitaliser(m[1])
  if (m[2]) return 'Prologue'
  return 'Ellipse'
}

function nettoyer(texte: string): string {
  return texte.replace(RE_ID, '').replace(RE_STATUTS_TOUS, '').replace(RE_PILIER, '').replace(/\s+/g, ' ').trim()
}

function lireLiens(texte: string): string[] {
  return [...new Set([...texte.matchAll(RE_LIEN)].map((m) => m[1]))]
}

export function lireFiche(nom: string, contenu: string): Fiche {
  const lignes = contenu.replace(/\r\n?/g, '\n').split('\n')
  const fiche: Fiche = { nom, titre: nom, points: [], personnages: [] }
  const pile: Titre[] = []
  let commence = false
  let dernier: { point: Point; indent: number } | undefined

  const contexte = () => {
    const proche = <K extends keyof Titre>(cle: K) => {
      for (let i = pile.length - 1; i >= 0; i--) if (pile[i][cle] !== undefined) return pile[i][cle]
      return undefined
    }
    return {
      section: pile.length ? pile[pile.length - 1].texte : '',
      statut: proche('statut') as Statut | undefined,
      arc: proche('arc') as string | undefined,
      personnage: proche('personnage') as string | undefined,
    }
  }

  lignes.forEach((brute, index) => {
    const numero = index + 1
    const titre = brute.match(RE_TITRE)

    if (titre) {
      const niveau = titre[1].length
      const texte = titre[2]
      if (niveau === 1) {
        if (fiche.titre === nom) fiche.titre = nettoyer(texte)
        return
      }
      if (niveau === 2) commence = true
      if (!commence) return
      while (pile.length && pile[pile.length - 1].niveau >= niveau) pile.pop()
      const propre = nettoyer(texte)
      const t: Titre = { niveau, texte: propre, statut: lireStatut(texte), arc: lireArc(propre) }
      const truby = propre.match(RE_TRUBY)
      if (truby) {
        t.personnage = truby[1].trim()
        fiche.personnages.push({
          nom: t.personnage,
          role: truby[2]?.toLowerCase() as Role | undefined,
          section: propre,
          ligne: numero,
        })
      }
      pile.push(t)
      dernier = undefined
      return
    }

    if (!commence) return
    const ligne = brute.trimEnd()
    if (!ligne.trim() || /^\s*(---+|\*\*\*+|\|)/.test(ligne)) {
      return
    }

    const liste = ligne.match(RE_LISTE)
    const indent = liste ? liste[1].replace(/\t/g, '  ').length : ligne.length - ligne.trimStart().length
    const corps = liste ? liste[2] : ligne.trim()
    const statutPropre = lireStatut(corps)
    const id = corps.match(RE_ID)?.[1]

    // Sous-élément ou suite de ligne sans statut ni identifiant : un détail du point au-dessus.
    if (dernier && indent > dernier.indent && !statutPropre && !id) {
      dernier.point.details.push(nettoyer(corps))
      return
    }

    if (!liste) {
      // Un paragraphe ferme le sous-titre en gras précédent.
      if (pile.length && pile[pile.length - 1].niveau === NIVEAU_SOUS_TITRE) pile.pop()
      dernier = undefined

      if (indent === 0 && RE_SOUS_TITRE.test(corps) && !id) {
        pile.push({ niveau: NIVEAU_SOUS_TITRE, texte: nettoyer(corps).replace(/\*\*/g, ''), statut: statutPropre })
        return
      }
      // Un paragraphe ne devient un point que s'il porte un statut ou un identifiant.
      if (!statutPropre && !id) return
    }

    const ctx = contexte()
    const sansTags = nettoyer(corps)
    const point: Point = {
      fiche: nom,
      texte: sansTags,
      statut: statutPropre ?? ctx.statut ?? 'sans statut',
      statutHerite: !statutPropre,
      pilier: RE_EST_PILIER.test(corps),
      liens: lireLiens(corps),
      details: [],
      section: ctx.section,
      ligne: numero,
    }
    if (id) point.id = id
    const libelle = sansTags.match(RE_LIBELLE)?.[1]
    if (libelle) point.libelle = libelle.trim()
    if (ctx.arc) point.arc = ctx.arc
    if (ctx.personnage) point.personnage = ctx.personnage

    fiche.points.push(point)
    dernier = { point, indent }
  })

  return fiche
}
