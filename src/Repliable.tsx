import { useState, type ReactNode } from 'react'

interface Props {
  /** Si fourni, l'appli se souvient de l'état ouvert ou fermé sur ce téléphone. */
  memoire?: string
  titre: ReactNode
  resume?: ReactNode
  ouvert?: boolean
  children: ReactNode
}

function lire(cle: string): boolean | undefined {
  try {
    const v = localStorage.getItem(`repli:${cle}`)
    return v === null ? undefined : v === '1'
  } catch {
    return undefined
  }
}

function ecrire(cle: string, ouvert: boolean) {
  try {
    localStorage.setItem(`repli:${cle}`, ouvert ? '1' : '0')
  } catch {
    // stockage indisponible : on oublie simplement l'état
  }
}

/** Un bloc qu'on ouvre et ferme d'un geste, pour éviter de faire défiler des écrans entiers. */
export default function Repliable({ memoire, titre, resume, ouvert = false, children }: Props) {
  const [deplie, setDeplie] = useState(() => (memoire ? lire(memoire) ?? ouvert : ouvert))

  const basculer = () => {
    setDeplie(!deplie)
    if (memoire) ecrire(memoire, !deplie)
  }

  return (
    <div className={`repliable ${deplie ? 'deplie' : ''}`}>
      <button className="repliable-tete" onClick={basculer} aria-expanded={deplie}>
        <span className="repliable-titre">
          {titre}
          {resume && <small className="discret"> {resume}</small>}
        </span>
        <span className="chevron" aria-hidden>
          ›
        </span>
      </button>
      {deplie && <div className="repliable-corps">{children}</div>}
    </div>
  )
}
