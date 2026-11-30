import { describe, expect, it } from 'vitest'
import fiche1Brute from './fixtures/fiche-test-1.md?raw'
import fiche2Brute from './fixtures/fiche-test-2.md?raw'
import { citentUnObsolete, dependants, indexer } from './graphe'
import { lireFiche } from './parseur'

const points = [
  ...lireFiche('fiche-test-1.md', fiche1Brute).points,
  ...lireFiche('fiche-test-2.md', fiche2Brute).points,
]
const index = indexer(points)

const parNiveau = (id: string) => {
  const r: Record<number, string[]> = {}
  for (const d of dependants(index, id)) (r[d.niveau] ??= []).push(d.point.id ?? '?')
  for (const n in r) r[n].sort()
  return r
}

describe('impact en cascade', () => {
  it('fait remonter toute la chaîne de la tempête, entre les deux fiches', () => {
    expect(parNiveau('tempete')).toEqual({
      1: ['combat-elio', 'naufrage', 'peur-eau'],
      2: ['phare-eteint', 'rumeurs'],
      3: ['fin-arc-port', 'journal', 'vue-phare'],
    })
  })

  it('ne fait pas remonter un point qui ne cite pas', () => {
    expect(dependants(index, 'tempete').some((d) => d.point.id === 'ferry')).toBe(false)
  })

  it('dit par quel point chacun remonte', () => {
    const journal = dependants(index, 'tempete').find((d) => d.point.id === 'journal')
    expect(journal?.via.id).toBe('rumeurs')
  })

  it('sort des boucles', () => {
    expect(parNiveau('boucle-a')).toEqual({ 1: ['boucle-b'] })
  })

  it('ne renvoie rien pour un identifiant inconnu', () => {
    expect(dependants(index, 'inconnu')).toEqual([])
  })
})

describe('erreurs', () => {
  it('signale les liens cassés', () => {
    expect(index.liensCasses.map((l) => [l.point.id, l.cible])).toEqual([['lien-casse', 'point-qui-n-existe-pas']])
  })

  it('signale les identifiants en double', () => {
    expect(index.doublons.map((d) => [d.id, d.points.length])).toEqual([['ton', 2]])
  })
})

describe('obsolète', () => {
  it('repère les points qui citent un point obsolète', () => {
    expect(citentUnObsolete(index, points).map((x) => x.point.id)).toEqual(['temoin', 'revelation-orso'])
  })
})
