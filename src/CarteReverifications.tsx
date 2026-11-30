import type { Index } from './graphe'
import { texteLisible } from './filtres'
import type { Reverification } from './reverifications'

interface Props {
  liste: Reverification[]
  index: Index
  basculer: (cle: string, id: string) => void
  supprimer: (cle: string) => void
}

export default function CarteReverifications({ liste, index, basculer, supprimer }: Props) {
  if (liste.length === 0) return null
  return (
    <section className="carte">
      <h2>À revérifier</h2>
      {liste.map((r) => {
        const faits = r.items.filter((i) => i.fait).length
        const fini = faits === r.items.length
        return (
          <div className="reverif" key={r.cle}>
            <p>
              <strong>#{r.source} modifié</strong>{' '}
              <span className="discret">
                · {faits}/{r.items.length} · {new Date(r.creeeLe).toLocaleDateString('fr-FR')}
              </span>
            </p>
            <ul className="cases">
              {r.items.map((i) => {
                const p = index.parId.get(i.id)
                return (
                  <li key={i.id} className={i.fait ? 'fait' : ''} onClick={() => basculer(r.cle, i.id)}>
                    <span className="case">{i.fait ? '✓' : ''}</span>
                    <span>
                      <small className="discret">
                        N{i.niveau} · #{i.id}
                      </small>
                      <br />
                      {p ? texteLisible(p.libelle ?? p.texte) : 'Ce point n’existe plus.'}
                    </span>
                  </li>
                )
              })}
            </ul>
            <button className={`bouton ${fini ? 'principal' : ''}`} onClick={() => supprimer(r.cle)}>
              {fini ? 'Terminé' : 'Abandonner cette liste'}
            </button>
          </div>
        )
      })}
    </section>
  )
}
