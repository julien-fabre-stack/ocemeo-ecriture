import { useMemo, useState } from 'react'
import { construireCarte, HAUTEUR_NOEUD } from './carte'
import { texteLisible } from './filtres'
import type { Index } from './graphe'
import Pastilles, { classeStatut } from './Pastilles'
import type { Point } from './parseur'

interface Props {
  points: Point[]
  index: Index
  voirImpact: (id: string) => void
}

export default function EcranCarte({ points, index, voirImpact }: Props) {
  const piliers = useMemo(() => points.filter((p) => p.pilier && p.id && index.parId.get(p.id) === p), [points, index])
  const [pilier, setPilier] = useState('')
  const [zoom, setZoom] = useState(1)
  const [choisi, setChoisi] = useState<string | null>(null)

  const carte = useMemo(() => construireCarte(index, points, pilier || undefined), [index, points, pilier])
  const selection = choisi ? carte.noeuds.find((n) => n.id === choisi) : undefined
  const voisins = useMemo(() => {
    const v = new Set<string>()
    if (!choisi) return v
    for (const a of carte.aretes) {
      if (a.de.id === choisi) v.add(a.vers.id)
      if (a.vers.id === choisi) v.add(a.de.id)
    }
    return v
  }, [carte, choisi])

  return (
    <section className="carte">
      <h2>Carte</h2>
      <div className="filtres">
        <label className="choix">
          <span>Pilier</span>
          <select
            value={pilier}
            onChange={(e) => {
              setPilier(e.target.value)
              setChoisi(null)
            }}
          >
            <option value="">Toute la carte</option>
            {piliers.map((p) => (
              <option key={p.id} value={p.id}>
                #{p.id}
              </option>
            ))}
          </select>
        </label>
        <div className="zoom">
          <button className="bouton" onClick={() => setZoom((z) => Math.max(0.4, +(z - 0.2).toFixed(1)))} aria-label="Dézoomer">
            −
          </button>
          <button className="bouton" onClick={() => setZoom((z) => Math.min(2.4, +(z + 0.2).toFixed(1)))} aria-label="Zoomer">
            +
          </button>
        </div>
      </div>

      {carte.noeuds.length === 0 ? (
        <p className="discret">Aucun lien [[id]] dans les fiches importées.</p>
      ) : (
        <div className="graphe">
          <svg
            width={carte.largeur * zoom}
            height={carte.hauteur * zoom}
            viewBox={`0 0 ${carte.largeur} ${carte.hauteur}`}
            onClick={() => setChoisi(null)}
          >
            {carte.aretes.map((a, i) => {
              const actif = choisi && (a.de.id === choisi || a.vers.id === choisi)
              const y1 = a.de.y - HAUTEUR_NOEUD / 2
              const y2 = a.vers.y + HAUTEUR_NOEUD / 2
              const m = (y1 + y2) / 2
              return (
                <path
                  key={i}
                  d={`M${a.de.x},${y1} C${a.de.x},${m} ${a.vers.x},${m} ${a.vers.x},${y2}`}
                  className={`arete ${actif ? 'active' : ''} ${choisi && !actif ? 'estompee' : ''}`}
                />
              )
            })}
            {carte.noeuds.map((n) => {
              const estompe = choisi && n.id !== choisi && !voisins.has(n.id)
              return (
                <g
                  key={n.id}
                  className={`noeud ${classeStatut(n.point.statut)} ${n.point.pilier ? 'pilier' : ''} ${n.id === choisi ? 'choisi' : ''} ${estompe ? 'estompee' : ''}`}
                  transform={`translate(${n.x - n.largeur / 2},${n.y - HAUTEUR_NOEUD / 2})`}
                  onClick={(e) => {
                    e.stopPropagation()
                    setChoisi(n.id === choisi ? null : n.id)
                  }}
                >
                  <rect width={n.largeur} height={HAUTEUR_NOEUD} rx={8} />
                  <text x={n.largeur / 2} y={HAUTEUR_NOEUD / 2 + 4} textAnchor="middle">
                    {n.id}
                  </text>
                </g>
              )
            })}
          </svg>
        </div>
      )}

      {selection ? (
        <div className="selection">
          <Pastilles point={selection.point} />
          <p>{texteLisible(selection.point.texte)}</p>
          <button className="bouton large" onClick={() => voirImpact(selection.id)}>
            Voir l’impact de #{selection.id} →
          </button>
        </div>
      ) : (
        <p className="discret">
          {carte.noeuds.length} points liés. En haut, ce dont les autres dépendent. Touche un point pour voir ses liens.
        </p>
      )}
    </section>
  )
}
