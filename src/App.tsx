import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { chargerFiches, enregistrerFiche, retirerFiche, type FicheStockee } from './bibliotheque'
import EcranStatuts from './EcranStatuts'
import { estFichierMarkdown } from './fichier'
import { lireFiche } from './parseur'
import { demanderStockagePersistant, type EtatStockage } from './stockage'

type Message = { type: 'ok' | 'erreur'; texte: string }

export default function App() {
  const [stockees, setStockees] = useState<FicheStockee[] | null>(null)
  const [stockage, setStockage] = useState<EtatStockage | null>(null)
  const [message, setMessage] = useState<Message | null>(null)
  const [aRetirer, setARetirer] = useState<string | null>(null)
  const champ = useRef<HTMLInputElement>(null)

  const recharger = useCallback(() => chargerFiches().then(setStockees), [])

  useEffect(() => {
    recharger().catch(() => setStockees([]))
    demanderStockagePersistant()
      .then(setStockage)
      .catch(() => setStockage('indisponible'))
  }, [recharger])

  const fiches = useMemo(() => (stockees ?? []).map((f) => lireFiche(f.nom, f.contenu)), [stockees])
  const points = useMemo(() => fiches.flatMap((f) => f.points), [fiches])

  async function importer(fichiers: FileList | null) {
    if (!fichiers?.length) return
    const bilan: string[] = []
    const refus: string[] = []
    for (const fichier of Array.from(fichiers)) {
      if (!estFichierMarkdown(fichier.name)) {
        refus.push(fichier.name)
        continue
      }
      const contenu = await fichier.text()
      const remplacee = await enregistrerFiche(fichier.name, contenu)
      const n = lireFiche(fichier.name, contenu).points.length
      bilan.push(`${fichier.name} ${remplacee ? 'remplacée' : 'ajoutée'} (${n} points)`)
    }
    if (champ.current) champ.current.value = ''
    await recharger()
    setMessage(
      refus.length
        ? { type: 'erreur', texte: `Refusé, ce n'est pas un fichier .md : ${refus.join(', ')}` }
        : { type: 'ok', texte: bilan.join(' · ') },
    )
  }

  async function retirer(nom: string) {
    if (aRetirer !== nom) {
      setARetirer(nom)
      return
    }
    await retirerFiche(nom)
    setARetirer(null)
    await recharger()
    setMessage({ type: 'ok', texte: `${nom} retirée de ce téléphone.` })
  }

  return (
    <main className="ecran">
      <header className="entete">
        <div>
          <h1>Ocemeo</h1>
          <p className="sous-titre">Outil d’écriture</p>
        </div>
        <button className="bouton principal" onClick={() => champ.current?.click()}>
          Importer
        </button>
        {/* Pas de filtre « accept » : sur iPhone, il grise les fichiers .md. */}
        <input
          ref={champ}
          type="file"
          multiple
          hidden
          onChange={(e) => importer(e.target.files).catch(() => setMessage({ type: 'erreur', texte: 'Import impossible.' }))}
        />
      </header>

      {message && (
        <p className={`message ${message.type}`} onClick={() => setMessage(null)}>
          {message.texte}
        </p>
      )}

      {stockees === null ? (
        <p className="discret">Chargement…</p>
      ) : stockees.length === 0 ? (
        <section className="carte">
          <h2>Aucune fiche</h2>
          <p>Enregistre la fiche reçue dans la conversation (Partager → Enregistrer dans Fichiers), puis touche « Importer ».</p>
        </section>
      ) : (
        <>
          <section className="carte">
            <h2>Fiches</h2>
            <ul className="fiches">
              {fiches.map((f) => (
                <li key={f.nom}>
                  <span>
                    <strong>{f.titre}</strong>
                    <small>
                      {f.nom} · {f.points.length} points
                    </small>
                  </span>
                  <button className={`bouton ${aRetirer === f.nom ? 'danger' : ''}`} onClick={() => retirer(f.nom)}>
                    {aRetirer === f.nom ? 'Confirmer' : 'Retirer'}
                  </button>
                </li>
              ))}
            </ul>
          </section>
          <EcranStatuts points={points} />
        </>
      )}

      <footer>
        <p className={stockage === 'persistant' ? 'ok' : 'attention'}>
          {stockage === 'persistant'
            ? 'Stockage protégé. Rien ne sort de ce téléphone.'
            : 'Stockage non garanti : ajoute l’appli à l’écran d’accueil.'}
        </p>
        Version {__VERSION__}
      </footer>
    </main>
  )
}
