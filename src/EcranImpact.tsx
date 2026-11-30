import { dependants, type Index } from './graphe'
import { texteLisible } from './filtres'
import Pastilles from './Pastilles'
import Repliable from './Repliable'

interface Props {
  index: Index
  id: string
  retour: () => void
  marquerModifie: (id: string) => void
}

export default function EcranImpact({ index, id, retour, marquerModifie }: Props) {
  const point = index.parId.get(id)
  const liste = dependants(index, id)
  const niveaux = [...new Set(liste.map((d) => d.niveau))]

  return (
    <>
      <button className="lien retour" onClick={retour}>
        ← Retour
      </button>
      <section className="carte">
        <h2>Impact de #{id}</h2>
        {point ? (
          <>
            <Pastilles point={point} />
            <p>{texteLisible(point.texte)}</p>
            <p className="discret">
              {liste.length === 0
                ? 'Aucun point ne dépend de celui-ci.'
                : `${liste.length} point${liste.length > 1 ? 's' : ''} en dépend${liste.length > 1 ? 'ent' : ''}.`}
            </p>
            {liste.length > 0 && (
              <button className="bouton principal large" onClick={() => marquerModifie(id)}>
                J’ai modifié ce point
              </button>
            )}
          </>
        ) : (
          <p className="discret">Ce point n’existe plus dans les fiches importées.</p>
        )}
      </section>

      {niveaux.map((n) => (
        <section className="carte" key={n}>
          <Repliable
            ouvert={n === 1}
            titre={`Niveau ${n}`}
            resume={`· ${liste.filter((d) => d.niveau === n).length} · ${n === 1 ? 'le citent directement' : 'par ricochet'}`}
          >
          <ul className="points">
            {liste
              .filter((d) => d.niveau === n)
              .map((d) => (
                <li key={`${d.point.fiche}:${d.point.ligne}`}>
                  <Pastilles point={d.point} />
                  <p>{texteLisible(d.point.texte)}</p>
                  <small className="discret">
                    {d.point.id ? `#${d.point.id}` : 'sans identifiant'} · cite #{d.via.id}
                    {d.point.fiche !== point?.fiche && ` · ${d.point.fiche}`}
                  </small>
                </li>
              ))}
          </ul>
          </Repliable>
        </section>
      ))}
    </>
  )
}
