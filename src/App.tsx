import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { chargerFiches, enregistrerFiche, retirerFiche, type FicheStockee } from './bibliotheque'
import CarteReverifications from './CarteReverifications'
import CarteSynchro from './CarteSynchro'
import EcranCarte from './EcranCarte'
import EcranImpact from './EcranImpact'
import EcranStatuts from './EcranStatuts'
import EcranTaches from './EcranTaches'
import EcranTruby from './EcranTruby'
import { estFichierMarkdown } from './fichier'
import { citentUnObsolete, dependants, indexer } from './graphe'
import { lireFiche } from './parseur'
import Repliable from './Repliable'
import {
  ajouterReverification,
  basculerItem,
  chargerReverifications,
  supprimerReverification,
  type Reverification,
} from './reverifications'
import { demanderStockagePersistant, type EtatStockage } from './stockage'
import {
  chargerConfig,
  derniereSynchro,
  enregistrerConfig,
  ErreurSynchro,
  oublierConfig,
  synchroniser,
  type ConfigSynchro,
} from './synchro'
import { listerTaches } from './taches'
import { analyserTruby } from './truby'

type Message = { type: 'ok' | 'erreur'; texte: string }
type Onglet = 'accueil' | 'points' | 'persos' | 'carte' | 'fiches'

const ONGLETS: { id: Onglet; libelle: string; icone: string }[] = [
  { id: 'accueil', libelle: 'À faire', icone: '◎' },
  { id: 'points', libelle: 'Points', icone: '☰' },
  { id: 'persos', libelle: 'Persos', icone: '◐' },
  { id: 'carte', libelle: 'Carte', icone: '⋔' },
  { id: 'fiches', libelle: 'Fiches', icone: '▤' },
]

export default function App() {
  const [stockees, setStockees] = useState<FicheStockee[] | null>(null)
  const [stockage, setStockage] = useState<EtatStockage | null>(null)
  const [message, setMessage] = useState<Message | null>(null)
  const [aRetirer, setARetirer] = useState<string | null>(null)
  const [reverifs, setReverifs] = useState<Reverification[]>([])
  const [impact, setImpact] = useState<string | null>(null)
  const [onglet, setOnglet] = useState<Onglet>('accueil')
  const [config, setConfig] = useState<ConfigSynchro | null>(null)
  const [derniere, setDerniere] = useState<string | null>(null)
  const [enSynchro, setEnSynchro] = useState(false)
  const champ = useRef<HTMLInputElement>(null)
  const synchroEnCours = useRef(false)

  const recharger = useCallback(() => chargerFiches().then(setStockees), [])

  const lancerSynchro = useCallback(
    async (c: ConfigSynchro, discret: boolean) => {
      if (synchroEnCours.current) return
      synchroEnCours.current = true
      setEnSynchro(true)
      try {
        const bilan = await synchroniser(c)
        await recharger()
        setDerniere((await derniereSynchro()) ?? null)
        const changements = [
          ...bilan.telechargees.map((n) => `${n} mise à jour`),
          ...bilan.retirees.map((n) => `${n} retirée`),
        ]
        if (changements.length) setMessage({ type: 'ok', texte: changements.join(' · ') })
        else if (!discret) setMessage({ type: 'ok', texte: 'Déjà à jour.' })
      } catch (e) {
        setMessage({ type: 'erreur', texte: e instanceof ErreurSynchro ? e.message : 'Synchronisation impossible.' })
      } finally {
        synchroEnCours.current = false
        setEnSynchro(false)
      }
    },
    [recharger],
  )

  // Synchronisation à l'ouverture, puis à chaque retour au premier plan (au plus une fois par minute).
  useEffect(() => {
    let actuelle: ConfigSynchro | undefined
    let derniereFois = 0
    const tenter = () => {
      if (!actuelle || Date.now() - derniereFois < 60_000) return
      derniereFois = Date.now()
      lancerSynchro(actuelle, true)
    }
    Promise.all([chargerConfig(), derniereSynchro()])
      .then(([c, d]) => {
        actuelle = c
        setConfig(c ?? null)
        setDerniere(d ?? null)
        tenter()
      })
      .catch(() => undefined)
    const surRetour = () => document.visibilityState === 'visible' && tenter()
    document.addEventListener('visibilitychange', surRetour)
    return () => document.removeEventListener('visibilitychange', surRetour)
  }, [lancerSynchro])

  useEffect(() => {
    recharger().catch(() => setStockees([]))
    chargerReverifications()
      .then(setReverifs)
      .catch(() => setReverifs([]))
    demanderStockagePersistant()
      .then(setStockage)
      .catch(() => setStockage('indisponible'))
  }, [recharger])

  const fiches = useMemo(() => (stockees ?? []).map((f) => lireFiche(f.nom, f.contenu)), [stockees])
  const points = useMemo(() => fiches.flatMap((f) => f.points), [fiches])
  const index = useMemo(() => indexer(points), [points])
  const obsoletes = useMemo(() => citentUnObsolete(index, points), [index, points])
  const truby = useMemo(
    () => analyserTruby(points, fiches.flatMap((f) => f.personnages), index),
    [points, fiches, index],
  )
  const taches = useMemo(() => listerTaches(points, index, truby), [points, index, truby])

  const haut = () => window.scrollTo(0, 0)

  function changerOnglet(o: Onglet) {
    setImpact(null)
    setOnglet(o)
    haut()
  }

  function voirImpact(id: string) {
    setImpact(id)
    haut()
  }

  async function marquerModifie(id: string) {
    const point = index.parId.get(id)
    const tous = dependants(index, id)
    const items = tous.filter((d) => d.point.id).map((d) => ({ id: d.point.id!, niveau: d.niveau, fait: false }))
    setReverifs(await ajouterReverification({ source: id, sourceTexte: point?.texte ?? '', items }))
    setImpact(null)
    setOnglet('accueil')
    haut()
    const sansId = tous.length - items.length
    setMessage({
      type: 'ok',
      texte: `${items.length} point${items.length > 1 ? 's' : ''} à revérifier.${sansId ? ` ${sansId} sans identifiant, non listé${sansId > 1 ? 's' : ''}.` : ''}`,
    })
  }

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

  const aCorriger = index.liensCasses.length + index.doublons.length + obsoletes.length

  let contenu
  if (stockees === null) contenu = <p className="discret">Chargement…</p>
  else if (impact)
    contenu = <EcranImpact index={index} id={impact} retour={() => setImpact(null)} marquerModifie={marquerModifie} />
  else if (stockees.length === 0 && onglet !== 'fiches')
    contenu = (
      <section className="carte">
        <h2>Aucune fiche</h2>
        <p>
          Enregistre la fiche reçue dans la conversation (Partager → Enregistrer dans Fichiers), puis touche « Importer ».
        </p>
      </section>
    )
  else if (onglet === 'accueil')
    contenu = (
      <>
        <CarteReverifications
          liste={reverifs}
          index={index}
          basculer={async (cle, id) => setReverifs(await basculerItem(cle, id))}
          supprimer={async (cle) => setReverifs(await supprimerReverification(cle))}
        />
        <EcranTaches taches={taches} voirImpact={voirImpact} />
        {aCorriger > 0 && (
          <section className="carte">
            <Repliable memoire="a-corriger" titre="À corriger dans la fiche" resume={`· ${aCorriger}`}>
            <ul className="problemes">
              {obsoletes.map((o) => (
                <li key={`o-${o.point.fiche}-${o.point.ligne}-${o.cible.id}`}>
                  <strong>#{o.point.id ?? `ligne ${o.point.ligne}`}</strong> cite #{o.cible.id}, qui est obsolète.
                </li>
              ))}
              {index.liensCasses.map((l) => (
                <li key={`l-${l.point.fiche}-${l.point.ligne}-${l.cible}`}>
                  <strong>#{l.point.id ?? `ligne ${l.point.ligne}`}</strong> cite #{l.cible}, qui n’existe pas.
                </li>
              ))}
              {index.doublons.map((d) => (
                <li key={`d-${d.id}`}>
                  <strong>#{d.id}</strong> est utilisé {d.points.length} fois (
                  {d.points.map((p) => `${p.fiche} l.${p.ligne}`).join(', ')}).
                </li>
              ))}
            </ul>
            </Repliable>
          </section>
        )}
      </>
    )
  else if (onglet === 'points') contenu = <EcranStatuts points={points} index={index} voirImpact={voirImpact} />
  else if (onglet === 'persos') contenu = <EcranTruby fiches={truby} />
  else if (onglet === 'carte') contenu = <EcranCarte points={points} index={index} voirImpact={voirImpact} />
  else
    contenu = (
      <>
      <CarteSynchro
        config={config}
        derniere={derniere}
        enCours={enSynchro}
        enregistrer={async (c) => {
          await enregistrerConfig(c)
          setConfig(c)
          lancerSynchro(c, false)
        }}
        synchroniser={() => config && lancerSynchro(config, false)}
        oublier={async () => {
          await oublierConfig()
          setConfig(null)
          setDerniere(null)
          setMessage({ type: 'ok', texte: 'Clé effacée de ce téléphone. Les fiches restent.' })
        }}
      />
      <section className="carte">
        <h2>Fiches</h2>
        {fiches.length === 0 && <p className="discret">Aucune fiche importée.</p>}
        <ul className="fiches">
          {fiches.map((f) => (
            <li key={f.nom}>
              <span>
                <strong>{f.titre}</strong>
                <small>
                  {f.nom} · {f.points.length} points ·{' '}
                  {stockees?.find((x) => x.nom === f.nom)?.source === 'github' ? 'GitHub' : 'importée'}
                </small>
              </span>
              <button className={`bouton ${aRetirer === f.nom ? 'danger' : ''}`} onClick={() => retirer(f.nom)}>
                {aRetirer === f.nom ? 'Confirmer' : 'Retirer'}
              </button>
            </li>
          ))}
        </ul>
        <p className={stockage === 'persistant' ? 'ok' : 'attention'}>
          {stockage === 'persistant'
            ? 'Stockage protégé sur ce téléphone. L’appli lit ton dépôt privé, elle n’envoie rien.'
            : 'Stockage non garanti : ajoute l’appli à l’écran d’accueil.'}
        </p>
        <p className="discret">Version {__VERSION__}</p>
      </section>
      </>
    )

  return (
    <>
      <main className="ecran">
        <header className="entete">
          <div>
            <h1>Le Fil</h1>
            <p className="sous-titre">Ocemeo · outil d’écriture</p>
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
            onChange={(e) =>
              importer(e.target.files).catch(() => setMessage({ type: 'erreur', texte: 'Import impossible.' }))
            }
          />
        </header>

        {message && (
          <p className={`message ${message.type}`} onClick={() => setMessage(null)}>
            {message.texte}
          </p>
        )}

        {contenu}
      </main>

      <nav className="onglets">
        {ONGLETS.map((o) => (
          <button
            key={o.id}
            className={onglet === o.id && !impact ? 'actif' : ''}
            onClick={() => changerOnglet(o.id)}
            aria-current={onglet === o.id && !impact ? 'page' : undefined}
          >
            <span className="icone">{o.icone}</span>
            {o.libelle}
            {o.id === 'accueil' && taches.length > 0 && <span className="badge">{Math.min(taches.length, 99)}</span>}
          </button>
        ))}
      </nav>
    </>
  )
}
