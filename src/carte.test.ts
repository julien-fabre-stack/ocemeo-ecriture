import { describe, expect, it } from 'vitest'
import fiche1Brute from './fixtures/fiche-test-1.md?raw'
import fiche2Brute from './fixtures/fiche-test-2.md?raw'
import { construireCarte } from './carte'
import { indexer } from './graphe'
import { lireFiche } from './parseur'

const points = [
  ...lireFiche('fiche-test-1.md', fiche1Brute).points,
  ...lireFiche('fiche-test-2.md', fiche2Brute).points,
]
const index = indexer(points)
const rangees = (c: ReturnType<typeof construireCarte>) => {
  const r: Record<number, string[]> = {}
  for (const n of c.noeuds) (r[n.rangee] ??= []).push(n.id)
  for (const k in r) r[k].sort()
  return r
}

describe('carte', () => {
  it('ne montre que les points liés', () => {
    const c = construireCarte(index, points)
    const ids = c.noeuds.map((n) => n.id)
    expect(ids).toContain('tempete')
    expect(ids).not.toContain('ferry')
    expect(ids).not.toContain('ton')
  })

  it('met en haut ce qui ne cite rien', () => {
    const r = rangees(construireCarte(index, points))
    expect(r[0]).toContain('tempete')
    expect(r[0]).toContain('refuge')
    expect(r[1]).toContain('naufrage')
    expect(r[2]).toContain('phare-eteint')
    expect(r[3]).toEqual(expect.arrayContaining(['fin-arc-port', 'vue-phare', 'journal']))
  })

  it('filtré par pilier : le pilier, puis ses dépendants par niveau', () => {
    const c = construireCarte(index, points, 'tempete')
    expect(rangees(c)).toEqual({
      0: ['tempete'],
      1: ['combat-elio', 'naufrage', 'peur-eau'],
      2: ['phare-eteint', 'rumeurs'],
      3: ['fin-arc-port', 'journal', 'vue-phare'],
    })
    expect(c.aretes).toHaveLength(8)
  })

  it('ne se chevauche pas dans une rangée et tient dans la largeur', () => {
    const c = construireCarte(index, points)
    for (let r = 0; r < 4; r++) {
      const ligne = c.noeuds.filter((n) => n.rangee === r).sort((a, b) => a.x - b.x)
      for (let i = 1; i < ligne.length; i++)
        expect(ligne[i].x - ligne[i].largeur / 2).toBeGreaterThan(ligne[i - 1].x + ligne[i - 1].largeur / 2)
      for (const n of ligne) {
        expect(n.x - n.largeur / 2).toBeGreaterThanOrEqual(0)
        expect(n.x + n.largeur / 2).toBeLessThanOrEqual(c.largeur)
      }
    }
  })

  it('survit aux boucles', () => {
    const ids = construireCarte(index, points).noeuds.map((n) => n.id)
    expect(ids).toEqual(expect.arrayContaining(['boucle-a', 'boucle-b']))
  })
})
