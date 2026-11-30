import { get, set } from 'idb-keyval'

/** La liste produite par « j'ai modifié ce point ». Gardée sur le téléphone, la fiche n'est pas touchée. */
export interface Reverification {
  cle: string
  source: string
  sourceTexte: string
  creeeLe: string
  items: { id: string; niveau: number; fait: boolean }[]
}

const CLE = 'reverifications'

export async function chargerReverifications(): Promise<Reverification[]> {
  return (await get<Reverification[]>(CLE)) ?? []
}

async function enregistrer(liste: Reverification[]) {
  await set(CLE, liste)
  return liste
}

export async function ajouterReverification(r: Omit<Reverification, 'cle' | 'creeeLe'>) {
  const liste = await chargerReverifications()
  const creeeLe = new Date().toISOString()
  return enregistrer([{ ...r, cle: `${r.source}-${creeeLe}`, creeeLe }, ...liste])
}

export async function basculerItem(cle: string, id: string) {
  const liste = await chargerReverifications()
  return enregistrer(
    liste.map((r) =>
      r.cle !== cle ? r : { ...r, items: r.items.map((i) => (i.id === id ? { ...i, fait: !i.fait } : i)) },
    ),
  )
}

export async function supprimerReverification(cle: string) {
  return enregistrer((await chargerReverifications()).filter((r) => r.cle !== cle))
}
