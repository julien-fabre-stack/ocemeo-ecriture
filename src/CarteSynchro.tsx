import { useState } from 'react'
import { DEPOT_PAR_DEFAUT, DOSSIER, type ConfigSynchro } from './synchro'

interface Props {
  config: ConfigSynchro | null
  derniere: string | null
  enCours: boolean
  enregistrer: (c: ConfigSynchro) => void
  synchroniser: () => void
  oublier: () => void
}

export default function CarteSynchro({ config, derniere, enCours, enregistrer, synchroniser, oublier }: Props) {
  const [depot, setDepot] = useState(config?.depot ?? DEPOT_PAR_DEFAUT)
  const [jeton, setJeton] = useState('')
  const [confirmer, setConfirmer] = useState(false)

  if (!config)
    return (
      <section className="carte">
        <h2>Synchronisation</h2>
        <p className="discret">
          Colle la clé d’accès (lecture seule) de ton dépôt privé. Elle reste sur ce téléphone. Les fiches du dossier «{' '}
          {DOSSIER} » seront récupérées à chaque ouverture.
        </p>
        <label className="choix">
          <span>Dépôt</span>
          <input value={depot} onChange={(e) => setDepot(e.target.value.trim())} autoCapitalize="off" autoCorrect="off" />
        </label>
        <label className="choix">
          <span>Clé d’accès</span>
          <input
            type="password"
            value={jeton}
            onChange={(e) => setJeton(e.target.value.trim())}
            placeholder="github_pat_…"
            autoCapitalize="off"
            autoCorrect="off"
          />
        </label>
        <button
          className="bouton principal large"
          disabled={!/^[\w.-]+\/[\w.-]+$/.test(depot) || jeton.length < 20}
          onClick={() => enregistrer({ depot, jeton })}
        >
          Enregistrer et synchroniser
        </button>
      </section>
    )

  return (
    <section className="carte">
      <h2>Synchronisation</h2>
      <p className="ok">Active : {config.depot}</p>
      <p className="discret">
        {enCours
          ? 'Synchronisation en cours…'
          : derniere
            ? `Dernière : ${new Date(derniere).toLocaleString('fr-FR', { dateStyle: 'short', timeStyle: 'short' })}`
            : 'Jamais synchronisé.'}
      </p>
      <div className="filtres">
        <button className="bouton principal" disabled={enCours} onClick={synchroniser}>
          Synchroniser maintenant
        </button>
        <button
          className={`bouton ${confirmer ? 'danger' : ''}`}
          onClick={() => {
            if (confirmer) oublier()
            setConfirmer(!confirmer)
          }}
        >
          {confirmer ? 'Confirmer' : 'Oublier la clé'}
        </button>
      </div>
    </section>
  )
}
