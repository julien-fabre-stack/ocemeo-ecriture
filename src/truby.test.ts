import { describe, expect, it } from 'vitest'
import fiche1Brute from './fixtures/fiche-test-1.md?raw'
import fiche2Brute from './fixtures/fiche-test-2.md?raw'
import { indexer } from './graphe'
import { lireFiche } from './parseur'
import { analyserTruby, texteAlerte } from './truby'

const f1 = lireFiche('fiche-test-1.md', fiche1Brute)
const f2 = lireFiche('fiche-test-2.md', fiche2Brute)
const points = [...f1.points, ...f2.points]
const truby = analyserTruby(points, [...f1.personnages, ...f2.personnages], indexer(points))
const alertes = (nom: string) => truby.find((t) => t.nom === nom)!.alertes.map(texteAlerte)

describe('alertes Truby', () => {
  it('Elio : équilibre manquant, plan ouvert, besoin sur une face', () => {
    expect(alertes('Elio')).toEqual([
      'Plan : encore [ouvert].',
      'Nouvel équilibre : étape manquante.',
      'Besoin : il manque la face morale.',
    ])
  })

  it('Vera : aucune alerte', () => {
    expect(alertes('Vera')).toEqual([])
  })

  it('Orso : étapes manquantes, une face, attaque, fonction en double, obsolète', () => {
    expect(alertes('Orso')).toEqual([
      'Besoin : étape manquante.',
      'Adversaire : étape manquante.',
      'Plan : étape manquante.',
      'Combat : étape manquante.',
      'Nouvel équilibre : étape manquante.',
      'Faiblesse : il manque la face psychologique.',
      "Attaque : ne cite pas la faiblesse d'Elio.",
      'Fonction : la même que Vera.',
      '#revelation-orso cite #naufrage-ancien, qui est obsolète.',
    ])
  })

  it('Nina : fonction ouverte, tout le reste manque', () => {
    const a = alertes('Nina')
    expect(a[0]).toBe('Fonction : encore [ouvert].')
    expect(a.slice(1)).toHaveLength(8)
    expect(a.slice(1).every((x) => x.endsWith('étape manquante.'))).toBe(true)
  })

  it('reconnaît les libellés avec article et accents', () => {
    const f = lireFiche(
      'x.md',
      '## Truby — Zoé (héros)\n- **La faiblesse** [validé] : x. {#f}\n  - *Psychologique* : a.\n  - *Morale* : b.\n- **Le désir** [validé] : y.\n',
    )
    const [z] = analyserTruby(f.points, f.personnages, indexer(f.points))
    expect(Object.keys(z.etapes)).toEqual(['Faiblesse', 'Désir'])
    expect(z.alertes.some((a) => a.type === 'une-face')).toBe(false)
  })
})
