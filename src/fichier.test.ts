import { describe, expect, it } from 'vitest'
import { estFichierMarkdown } from './fichier'

describe('estFichierMarkdown', () => {
  it('accepte les fiches Markdown', () => {
    expect(estFichierMarkdown('fiche-scenario-1.md')).toBe(true)
    expect(estFichierMarkdown('FICHE.MD')).toBe(true)
    expect(estFichierMarkdown('fiche.markdown')).toBe(true)
    expect(estFichierMarkdown('fiche.v2.md ')).toBe(true)
  })

  it('refuse le reste', () => {
    expect(estFichierMarkdown('fiche.txt')).toBe(false)
    expect(estFichierMarkdown('fiche.md.pdf')).toBe(false)
    expect(estFichierMarkdown('md')).toBe(false)
    expect(estFichierMarkdown('')).toBe(false)
  })
})
