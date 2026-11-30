import { useMemo, useState } from 'react'
import { compterParStatut, filtrerPoints, optionsDeFiltre, texteLisible, TOUS_STATUTS } from './filtres'
import type { Index } from './graphe'
import Pastilles, { classeStatut as classe, ETIQUETTES } from './Pastilles'
import type { Point, Statut } from './parseur'
import Repliable from './Repliable'

interface Props {
  points: Point[]
  index: Index
  voirImpact: (id: string) => void
}

export default function EcranStatuts({ points, index, voirImpact }: Props) {
  const [statuts, setStatuts] = useState<Statut[]>([])
  const [fiche, setFiche] = useState('')
  const [arc, setArc] = useState('')
  const [personnage, setPersonnage] = useState('')
  const [ouvert, setOuvert] = useState<string | null>(null)

  const options = useMemo(() => optionsDeFiltre(points), [points])
  // Les compteurs suivent les filtres fiche, arc et personnage, mais pas le filtre de statut.
  const perimetre = useMemo(
    () => filtrerPoints(points, { statuts: [], fiche, arc, personnage }),
    [points, fiche, arc, personnage],
  )
  const compte = useMemo(() => compterParStatut(perimetre), [perimetre])
  const visibles = useMemo(() => filtrerPoints(perimetre, { statuts }), [perimetre, statuts])

  // Les points regroupés par section, chaque section repliable.
  const groupes = useMemo(() => {
    const parCle = new Map<string, { cle: string; fiche: string; section: string; points: Point[] }>()
    for (const p of visibles) {
      const cle = `${p.fiche}|${p.section}`
      if (!parCle.has(cle)) parCle.set(cle, { cle, fiche: p.fiche, section: p.section, points: [] })
      parCle.get(cle)!.points.push(p)
    }
    return [...parCle.values()]
  }, [visibles])
  // Quand un filtre change, les sections reprennent leur état par défaut.
  const signature = [statuts.join(','), fiche, arc, personnage].join('|')

  const lignePoint = (p: Point) => {
    const cle = `${p.fiche}:${p.ligne}`
    const deplie = ouvert === cle
    return (
      <li key={cle} onClick={() => setOuvert(deplie ? null : cle)}>
        <Pastilles point={p} />
        <p className={deplie ? '' : 'resume'}>{texteLisible(p.texte)}</p>
        {deplie && (
          <div className="details">
            {p.details.map((d, i) => (
              <p key={i}>{texteLisible(d)}</p>
            ))}
            <small>
              {[p.id ? `#${p.id}` : 'sans identifiant', p.section, p.arc && `arc ${p.arc}`, p.personnage, p.fiche, `ligne ${p.ligne}`]
                .filter(Boolean)
                .join(' · ')}
              {p.statutHerite && p.statut !== 'sans statut' && ' · statut hérité du titre'}
            </small>
            {p.id && index.parId.get(p.id) === p && (
              <button
                className="bouton impact"
                onClick={(e) => {
                  e.stopPropagation()
                  voirImpact(p.id!)
                }}
              >
                Impact : {index.citePar.get(p.id)?.length ?? 0} citation
                {(index.citePar.get(p.id)?.length ?? 0) > 1 ? 's' : ''} directe
                {(index.citePar.get(p.id)?.length ?? 0) > 1 ? 's' : ''} →
              </button>
            )}
          </div>
        )}
      </li>
    )
  }

  const basculer = (s: Statut) =>
    setStatuts((actuels) => (actuels.includes(s) ? actuels.filter((x) => x !== s) : [...actuels, s]))

  const choix = (libelle: string, valeur: string, changer: (v: string) => void, liste: string[]) =>
    liste.length > 0 && (
      <label className="choix">
        <span>{libelle}</span>
        <select value={valeur} onChange={(e) => changer(e.target.value)}>
          <option value="">Tous</option>
          {liste.map((v) => (
            <option key={v} value={v}>
              {v}
            </option>
          ))}
        </select>
      </label>
    )

  return (
    <section className="carte">
      <h2>Statuts</h2>

      <div className="compteurs">
        {TOUS_STATUTS.filter((s) => s !== 'sans statut' || compte[s] > 0).map((s) => (
          <button
            key={s}
            className={`compteur ${classe(s)} ${statuts.includes(s) ? 'actif' : ''}`}
            onClick={() => basculer(s)}
            aria-pressed={statuts.includes(s)}
          >
            <strong>{compte[s]}</strong>
            <span>{ETIQUETTES[s]}</span>
          </button>
        ))}
      </div>

      <div className="filtres">
        {options.fiches.length > 1 && choix('Fiche', fiche, setFiche, options.fiches)}
        {choix('Arc', arc, setArc, options.arcs)}
        {choix('Personnage', personnage, setPersonnage, options.personnages)}
      </div>

      <p className="discret">
        {visibles.length} point{visibles.length > 1 ? 's' : ''}
        {statuts.length > 0 && (
          <button className="lien" onClick={() => setStatuts([])}>
            tout afficher
          </button>
        )}
      </p>

      {groupes.map((g) => (
        <Repliable
          key={`${g.cle}|${signature}`}
          ouvert={visibles.length <= 12}
          titre={g.section || 'Sans section'}
          resume={`· ${g.points.length}${options.fiches.length > 1 ? ` · ${g.fiche}` : ''}`}
        >
          <ul className="points">{g.points.map(lignePoint)}</ul>
        </Repliable>
      ))}
    </section>
  )
}
