import type { Point, Statut } from './parseur'

export const ETIQUETTES: Record<Statut, string> = {
  validé: 'Validé',
  'à confirmer': 'À confirmer',
  ouvert: 'Ouvert',
  idée: 'Idée',
  obsolète: 'Obsolète',
  'sans statut': 'Sans statut',
}

export const classeStatut = (s: Statut) =>
  'statut-' + s.replace(/\s/g, '-').normalize('NFD').replace(/[̀-ͯ]/g, '')

export default function Pastilles({ point }: { point: Point }) {
  return (
    <div className="ligne-point">
      <span className={`pastille ${classeStatut(point.statut)}`}>{ETIQUETTES[point.statut]}</span>
      {point.pilier && <span className="pastille pilier">Pilier</span>}
    </div>
  )
}
