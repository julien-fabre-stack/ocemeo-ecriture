import { describe, expect, it } from 'vitest'
import fiche1Brute from './fixtures/fiche-test-1.md?raw'
import fiche2Brute from './fixtures/fiche-test-2.md?raw'
import { indexer } from './graphe'
import { lireFiche } from './parseur'
import { listerTaches } from './taches'
import { analyserTruby } from './truby'

const f1 = lireFiche('fiche-test-1.md', fiche1Brute)
const f2 = lireFiche('fiche-test-2.md', fiche2Brute)
const points = [...f1.points, ...f2.points]
const index = indexer(points)
const taches = listerTaches(points, index, analyserTruby(points, [...f1.personnages, ...f2.personnages], index))

describe('prochaine tâche', () => {
  it('donne les cinq plus urgentes, dans l’ordre de priorité', () => {
    expect(taches.slice(0, 5).map((t) => [t.priorite, t.point?.id ?? null, t.raison])).toEqual([
      [1, 'temoin', 'Cite #naufrage-ancien, qui est obsolète.'],
      [1, 'revelation-orso', 'Cite #naufrage-ancien, qui est obsolète.'],
      [2, 'fin-arc-port', 'Dépend du pilier #tempete (niveau 3).'],
      [2, 'journal', 'Dépend du pilier #tempete (niveau 3).'],
      [3, 'plan-elio', 'Elio — Plan : encore [ouvert].'],
    ])
  })

  it('ne répète jamais un point', () => {
    const cles = taches.filter((t) => t.point).map((t) => `${t.point!.fiche}:${t.point!.ligne}`)
    expect(new Set(cles).size).toBe(cles.length)
  })

  it('garde les alertes Truby sans point (étape manquante)', () => {
    expect(taches.some((t) => t.priorite === 3 && !t.point && t.raison === 'Elio — Nouvel équilibre : étape manquante.')).toBe(true)
  })

  it('finit par les points à confirmer', () => {
    expect(taches[taches.length - 1].priorite).toBe(5)
  })
})
