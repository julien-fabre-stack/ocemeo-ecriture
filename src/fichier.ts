/**
 * Le sélecteur de fichier n'a pas de filtre (sur iPhone, un filtre grise les .md).
 * On contrôle donc l'extension après coup.
 */
export function estFichierMarkdown(nom: string): boolean {
  return /\.(md|markdown)$/i.test(nom.trim())
}
