import { useEffect, useState } from 'react'
import { demanderStockagePersistant, type EtatStockage } from './stockage'

const LIBELLES: Record<EtatStockage, string> = {
  persistant: 'Stockage protégé : les fiches resteront sur ce téléphone.',
  'non-garanti':
    'Stockage non garanti : ajoute l’appli à l’écran d’accueil pour protéger les fiches.',
  indisponible: 'Ce navigateur ne permet pas de protéger le stockage.',
}

export default function App() {
  const [stockage, setStockage] = useState<EtatStockage | null>(null)

  useEffect(() => {
    demanderStockagePersistant()
      .then(setStockage)
      .catch(() => setStockage('indisponible'))
  }, [])

  return (
    <main className="ecran">
      <h1>Ocemeo</h1>
      <p className="sous-titre">Outil d’écriture</p>

      <section className="carte">
        <h2>Squelette en place</h2>
        <p>Aucune fiche importée. L’import arrive à l’étape suivante.</p>
      </section>

      <section className="carte">
        <h2>Confidentialité</h2>
        <p>Rien ne sort de ce téléphone : aucun suivi, aucun envoi.</p>
        <p className={stockage === 'persistant' ? 'ok' : 'attention'}>
          {stockage === null ? 'Vérification du stockage…' : LIBELLES[stockage]}
        </p>
      </section>

      <footer>Version {__VERSION__}</footer>
    </main>
  )
}
