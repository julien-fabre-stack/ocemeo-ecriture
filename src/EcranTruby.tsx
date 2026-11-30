import { useState } from 'react'
import { texteLisible } from './filtres'
import Pastilles from './Pastilles'
import Repliable from './Repliable'
import { ETAPES, texteAlerte, type Etape, type FicheTruby } from './truby'

export default function EcranTruby({ fiches }: { fiches: FicheTruby[] }) {
  const [ouvert, setOuvert] = useState<string | null>(null)

  if (fiches.length === 0)
    return (
      <section className="carte">
        <h2>Personnages</h2>
        <p className="discret">
          Aucune section « ## Truby — Nom » dans les fiches importées. Ajoute « (héros) » ou « (antagoniste) » au titre
          pour activer l’alerte sur l’attaque.
        </p>
      </section>
    )

  return (
    <>
      {fiches.map((f) => {
        const etapes: Etape[] = f.role === 'antagoniste' ? ['Fonction', 'Attaque', ...ETAPES.slice(1)] : [...ETAPES]
        const remplies = ETAPES.filter((e) => f.etapes[e] && f.etapes[e]!.statut !== 'ouvert').length
        return (
          <section className="carte" key={f.nom}>
            <Repliable
              memoire={`perso:${f.nom}`}
              titre={
                <>
                  {f.nom} {f.role && <small className="discret">{f.role}</small>}
                </>
              }
              resume={`· ${remplies}/${ETAPES.length} · ${f.alertes.length} alerte${f.alertes.length > 1 ? 's' : ''}`}
            >
              <div className="jauge" aria-label={`${remplies} étapes sur ${ETAPES.length}`}>
                <span style={{ width: `${(remplies / ETAPES.length) * 100}%` }} />
              </div>

              {f.alertes.length > 0 && (
                <ul className="problemes">
                  {f.alertes.map((a, i) => (
                    <li key={i}>{texteAlerte(a)}</li>
                  ))}
                </ul>
              )}

              <Repliable memoire={`perso-etapes:${f.nom}`} titre="Étapes" resume={`· ${remplies}/${ETAPES.length} posées`}>
                <ul className="points">
                  {etapes.map((e) => {
                    const p = f.etapes[e]
                    const cle = `${f.nom}:${e}`
                    return (
                      <li key={e} onClick={() => setOuvert(ouvert === cle ? null : cle)}>
                        <strong className="etape">{e}</strong>
                        {p ? (
                          <>
                            <Pastilles point={p} />
                            <p className={ouvert === cle ? '' : 'resume'}>
                              {texteLisible(p.texte.replace(/^\*\*[^*]+\*\*\s*:?\s*/, ''))}
                            </p>
                            {ouvert === cle &&
                              p.details.map((d, i) => (
                                <p key={i} className="details">
                                  {texteLisible(d)}
                                </p>
                              ))}
                          </>
                        ) : (
                          <p className="attention">Manquant</p>
                        )}
                      </li>
                    )
                  })}
                </ul>
              </Repliable>
            </Repliable>
          </section>
        )
      })}
    </>
  )
}
