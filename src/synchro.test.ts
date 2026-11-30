import { describe, expect, it } from 'vitest'
import { planifier } from './synchro'

describe('plan de synchronisation', () => {
  it('télécharge les nouvelles fiches et celles qui ont changé, pas les autres', () => {
    const plan = planifier(
      [
        { nom: 'fiche-scenario-1.md', sha: 'b' },
        { nom: 'fiche-scenario-2.md', sha: 'x' },
        { nom: 'fiche-scenario-3.md', sha: 'z' },
      ],
      [
        { nom: 'fiche-scenario-1.md', sha: 'a', source: 'github' },
        { nom: 'fiche-scenario-3.md', sha: 'z', source: 'github' },
      ],
    )
    expect(plan.aTelecharger.map((f) => f.nom)).toEqual(['fiche-scenario-1.md', 'fiche-scenario-2.md'])
    expect(plan.inchangees).toBe(1)
    expect(plan.aRetirer).toEqual([])
  })

  it('retire une fiche supprimée du dépôt, mais jamais une fiche importée à la main', () => {
    const plan = planifier(
      [],
      [
        { nom: 'ancienne.md', sha: 'a', source: 'github' },
        { nom: 'test.md', source: 'import' },
        { nom: 'vieille-version.md' },
      ],
    )
    expect(plan.aRetirer).toEqual(['ancienne.md'])
  })

  it('remplace une fiche importée à la main par la version du dépôt', () => {
    const plan = planifier([{ nom: 'fiche-scenario-1.md', sha: 'a' }], [{ nom: 'fiche-scenario-1.md', source: 'import' }])
    expect(plan.aTelecharger).toHaveLength(1)
  })
})
