import { describe, expect, it } from 'vitest'
import fiche1Brute from './fixtures/fiche-test-1.md?raw'
import fiche2Brute from './fixtures/fiche-test-2.md?raw'
import { lireFiche, type Point } from './parseur'

const fiche1 = lireFiche('fiche-test-1.md', fiche1Brute)
const fiche2 = lireFiche('fiche-test-2.md', fiche2Brute)

function point(id: string, points: Point[] = [...fiche1.points, ...fiche2.points]): Point {
  const p = points.find((x) => x.id === id)
  if (!p) throw new Error(`point introuvable : ${id}`)
  return p
}

describe('lecture de la fiche', () => {
  it('lit le titre et ignore la légende', () => {
    expect(fiche1.titre).toBe('Fiche de test 1 — Le Phare')
    expect(fiche1.points.some((p) => p.texte.includes('Légende'))).toBe(false)
  })

  it('compte les points', () => {
    expect(fiche1.points).toHaveLength(42)
    expect(fiche2.points).toHaveLength(5)
  })

  it('ne compte pas un sous-élément sans statut ni identifiant', () => {
    expect(point('phare-eteint').details).toEqual([
      "Sous-détail rattaché au point du dessus, ce n'est pas un point à part.",
    ])
  })
})

describe('statuts', () => {
  it('lit le statut de la ligne', () => {
    expect(point('ton').statut).toBe('à confirmer')
    expect(point('naufrage-ancien').statut).toBe('obsolète')
    expect(point('boucle-a').statut).toBe('idée')
  })

  it('accepte les statuts avec une précision', () => {
    const montee = fiche1.points.find((p) => p.libelle === 'La montée')
    expect(montee?.statut).toBe('validé')
    expect(montee?.statutHerite).toBe(false)
  })

  it('hérite du titre le plus proche', () => {
    expect(point('tempete')).toMatchObject({ statut: 'validé', statutHerite: true })
    expect(point('naufrage')).toMatchObject({ statut: 'validé', statutHerite: true })
    expect(point('refuge')).toMatchObject({ statut: 'ouvert', statutHerite: true })
  })

  it('hérite d’un sous-titre en gras, jusqu’au paragraphe suivant', () => {
    const piste = fiche1.points.find((p) => p.texte.startsWith('Une piste'))
    const derniere = fiche1.points.find((p) => p.texte.startsWith('Une dernière ligne'))
    expect(piste?.statut).toBe('idée')
    expect(derniere?.statut).toBe('ouvert')
  })

  it('met « sans statut » quand rien ne s’applique', () => {
    const p = fiche2.points.find((x) => !x.id)
    expect(p?.statut).toBe('sans statut')
  })
})

describe('identifiants, liens et piliers', () => {
  it('lit l’identifiant et le retire du texte', () => {
    expect(point('naufrage').texte).toBe('**Le naufrage** : un bateau se brise sur les rochers pendant [[tempete]].')
  })

  it('lit les liens, sans doublon', () => {
    expect(point('vue-phare').liens).toEqual(['refuge', 'phare-eteint'])
    expect(point('rumeurs').liens).toEqual(['naufrage'])
  })

  it('repère les piliers', () => {
    expect(fiche1.points.filter((p) => p.pilier).map((p) => p.id)).toEqual(['tempete', 'faiblesse-elio'])
  })

  it('lit le libellé en gras', () => {
    expect(point('equilibre-vera').libelle).toBe('Nouvel équilibre')
  })

  it('garde un point sans identifiant', () => {
    expect(fiche1.points.filter((p) => !p.id).length).toBe(5)
  })
})

describe('arcs et personnages', () => {
  it('déduit l’arc des titres parents', () => {
    expect(point('naufrage').arc).toBe('Port')
    expect(point('temoin').arc).toBe('Port')
    expect(point('refuge').arc).toBe('Falaise')
    expect(point('rumeurs').arc).toBe('Continent')
    expect(point('tempete').arc).toBeUndefined()
  })

  it('déduit le personnage des titres Truby', () => {
    expect(point('faiblesse-elio').personnage).toBe('Elio')
    expect(point('attaque-orso').personnage).toBe('Orso')
    expect(point('naufrage').personnage).toBeUndefined()
  })

  it('lit le rôle de chaque personnage', () => {
    expect(fiche1.personnages.map((p) => [p.nom, p.role])).toEqual([
      ['Elio', 'héros'],
      ['Vera', 'antagoniste'],
      ['Orso', 'antagoniste'],
    ])
    expect(fiche2.personnages[0]).toMatchObject({ nom: 'Nina', role: undefined })
  })

  it('rattache les deux faces de la faiblesse', () => {
    expect(point('faiblesse-elio').details).toHaveLength(2)
    expect(point('besoin-elio').details).toHaveLength(1)
  })
})

describe('robustesse', () => {
  it('accepte les fins de ligne Windows et une fiche vide', () => {
    const f = lireFiche('x.md', '# Titre\r\n\r\n## Section [validé]\r\n- Un point. {#un}\r\n')
    expect(f.points).toHaveLength(1)
    expect(f.points[0]).toMatchObject({ id: 'un', statut: 'validé' })
    expect(lireFiche('vide.md', '').points).toEqual([])
  })
})
