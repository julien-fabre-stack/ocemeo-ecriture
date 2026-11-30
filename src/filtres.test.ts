import { describe, expect, it } from 'vitest'
import fiche1Brute from './fixtures/fiche-test-1.md?raw'
import fiche2Brute from './fixtures/fiche-test-2.md?raw'
import { lireFiche } from './parseur'
import { compterParStatut, filtrerPoints, optionsDeFiltre, texteLisible } from './filtres'

const points = [
  ...lireFiche('fiche-test-1.md', fiche1Brute).points,
  ...lireFiche('fiche-test-2.md', fiche2Brute).points,
]

describe('compteurs', () => {
  it('compte chaque statut', () => {
    const c = compterParStatut(points)
    expect(c.obsolète).toBe(1)
    expect(c.idée).toBe(3)
    expect(c['sans statut']).toBe(1)
    expect(Object.values(c).reduce((a, b) => a + b, 0)).toBe(points.length)
  })
})

describe('filtres', () => {
  it('liste les choix possibles', () => {
    const o = optionsDeFiltre(points)
    expect(o.fiches).toEqual(['fiche-test-1.md', 'fiche-test-2.md'])
    expect(o.arcs).toEqual(['Port', 'Falaise', 'Continent'])
    expect(o.personnages).toEqual(['Elio', 'Vera', 'Orso', 'Nina'])
  })

  it('sans filtre, garde tout', () => {
    expect(filtrerPoints(points, { statuts: [] })).toHaveLength(points.length)
  })

  it('cumule les filtres', () => {
    const r = filtrerPoints(points, { statuts: ['ouvert'], arc: 'Port' })
    expect(r.map((p) => p.id)).toEqual(['fin-arc-port', 'lien-casse', 'ton'])
    const elio = filtrerPoints(points, { statuts: ['ouvert', 'à confirmer'], personnage: 'Elio' })
    expect(elio.map((p) => p.id)).toEqual(['plan-elio', 'combat-elio'])
    expect(filtrerPoints(points, { statuts: [], fiche: 'fiche-test-2.md' })).toHaveLength(5)
  })
})

describe('texte lisible', () => {
  it('retire la mise en forme et montre les liens', () => {
    expect(texteLisible('**Le naufrage** : pendant [[tempete]], *vite*.')).toBe('Le naufrage : pendant → tempete, vite.')
  })
})
