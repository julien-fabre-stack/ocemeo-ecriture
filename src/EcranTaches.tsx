import { useState } from 'react'
import { texteLisible } from './filtres'
import Pastilles from './Pastilles'
import { LIBELLES_PRIORITE, type Tache } from './taches'

interface Props {
  taches: Tache[]
  voirImpact: (id: string) => void
}

export default function EcranTaches({ taches, voirImpact }: Props) {
  const [tout, setTout] = useState(false)
  const visibles = tout ? taches : taches.slice(0, 5)

  return (
    <section className="carte">
      <h2>Prochaine tâche</h2>
      {taches.length === 0 ? (
        <p className="ok">Rien d’urgent : tout est validé ou classé.</p>
      ) : (
        <ol className="taches">
          {visibles.map((t, i) => (
            <li key={i}>
              <small className={`priorite p${t.priorite}`}>{LIBELLES_PRIORITE[t.priorite]}</small>
              <p className="raison">{t.raison}</p>
              {t.point && (
                <>
                  <Pastilles point={t.point} />
                  <p className="resume">{texteLisible(t.point.texte)}</p>
                  <small className="discret">
                    {t.point.id ? `#${t.point.id}` : 'sans identifiant'} · {t.point.fiche} · ligne {t.point.ligne}
                  </small>
                  {t.point.id && (
                    <button className="lien" onClick={() => voirImpact(t.point!.id!)}>
                      impact →
                    </button>
                  )}
                </>
              )}
            </li>
          ))}
        </ol>
      )}
      {taches.length > 5 && (
        <button className="bouton large" onClick={() => setTout(!tout)}>
          {tout ? 'Voir les 5 plus urgentes' : `Voir les ${taches.length} tâches`}
        </button>
      )}
    </section>
  )
}
