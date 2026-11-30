export type EtatStockage = 'persistant' | 'non-garanti' | 'indisponible'

/**
 * Demande au navigateur de ne pas effacer les fiches tout seul.
 * Sur iPhone, la réponse n'est fiable qu'une fois l'appli ajoutée à l'écran d'accueil.
 */
export async function demanderStockagePersistant(): Promise<EtatStockage> {
  if (!navigator.storage?.persist) return 'indisponible'
  if (await navigator.storage.persisted()) return 'persistant'
  return (await navigator.storage.persist()) ? 'persistant' : 'non-garanti'
}
