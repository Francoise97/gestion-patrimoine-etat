import { useEffect, useRef, useState } from 'react'
import { NavLink, Outlet, useLocation } from 'react-router-dom'
import { useAuth } from '../auth'
import { api } from '../api'
import Logo from './Logo'
import { IconDashboard, IconBox, IconWrench, IconLogout } from './Icons'

const svg = {
  width: 20, height: 20, viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor',
  strokeWidth: 1.8, strokeLinecap: 'round', strokeLinejoin: 'round',
}
const IconTransfer = () => (
  <svg {...svg}><path d="M7 7h13M16 3l4 4-4 4M17 17H4M8 13l-4 4 4 4" /></svg>
)
const IconPlus = () => (
  <svg {...svg}><circle cx="12" cy="12" r="9" /><path d="M12 8v8M8 12h8" /></svg>
)
const IconCheck = () => (
  <svg {...svg}>
    <path d="M9 5H7a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V7a2 2 0 0 0-2-2h-2" />
    <rect x="9" y="3" width="6" height="4" rx="1" />
    <path d="M9 14l2 2 4-4" />
  </svg>
)

export default function Layout() {
  const { user, logout } = useAuth()
  const location = useLocation()
  const [enAttente, setEnAttente] = useState(0)
  const [comptesAttente, setComptesAttente] = useState(0)
  const [notif, setNotif] = useState(null)
  const precedent = useRef(null)
  const precedentComptes = useRef(null)

  const totalAttente = enAttente + comptesAttente
  useEffect(() => {
    document.title = totalAttente > 0 ? `(${totalAttente}) Patrimoine Togo` : 'Patrimoine Togo'
  }, [totalAttente])

  const estAdmin = user.role === 'admin'
  const gereAffectations = ['admin', 'gestionnaire'].includes(user.role)
  const peutProposer = user.role === 'agent'

  useEffect(() => {
    if (!estAdmin) return undefined
    const charger = () => {
      api('/demandes/compte')
        .then((d) => {
          const n = d.en_attente
          if (precedent.current !== null && n > precedent.current) {
            setNotif({ texte: `${n - precedent.current} nouvelle(s) demande(s) à valider`, vers: '/validation' })
          }
          precedent.current = n
          setEnAttente(n)
        })
        .catch(() => {})
      api('/auth/users')
        .then((r) => {
          const liste = Array.isArray(r) ? r : (r.data || [])
          const m = liste.filter((u) => !u.validated_at).length
          if (precedentComptes.current !== null && m > precedentComptes.current) {
            setNotif({ texte: `${m - precedentComptes.current} nouveau(x) compte(s) à valider`, vers: '/clients' })
          }
          precedentComptes.current = m
          setComptesAttente(m)
        })
        .catch(() => {})
    }
    charger()
    window.addEventListener('demandes-changees', charger)
    const minuteur = setInterval(charger, 15000)
    return () => {
      clearInterval(minuteur)
      window.removeEventListener('demandes-changees', charger)
    }
  }, [estAdmin, location.pathname])

  return (
    <div className="app">
      <aside className="sidebar">
        <div className="brand">
          <Logo size={38} />
          <div className="brand-text">
            <strong>PATRIMOINE TOGO</strong>
            <small>République togolaise</small>
          </div>
        </div>

        <nav className="menu">
          {!peutProposer && <NavLink to="/tableau-de-bord"><IconDashboard /> Tableau de bord</NavLink>}
          {!peutProposer && <NavLink to="/biens"><IconBox /> Inventaire</NavLink>}
          {gereAffectations && <NavLink to="/affectations"><IconTransfer /> Affectations</NavLink>}
          <NavLink to="/pannes"><IconWrench /> Pannes</NavLink>
          {peutProposer && <NavLink to="/mes-demandes"><IconPlus /> Mes biens et demandes</NavLink>}
          {estAdmin && (
            <NavLink to="/validation">
              <IconCheck /> Validation
              {enAttente > 0 && <span className="pastille">{enAttente}</span>}
            </NavLink>
          )}
          {estAdmin && <NavLink to="/administration"><IconDashboard /> Administration</NavLink>}
          {estAdmin && (
            <NavLink to="/clients">
              <IconDashboard /> Utilisateurs
              {comptesAttente > 0 && <span className="pastille">{comptesAttente}</span>}
            </NavLink>
          )}
        </nav>

        <div className="sidebar-bottom">
          <button className="logout" onClick={logout}><IconLogout /> Déconnexion</button>
        </div>
        <div className="tricolore"><i /><i /><i /></div>
      </aside>

      <main className="content">
        <Outlet />
      </main>

      {notif && (
        <div className="toast" role="status">
          <span>{notif.texte}</span>
          <NavLink to={notif.vers} onClick={() => setNotif(null)}>Voir</NavLink>
          <button type="button" onClick={() => setNotif(null)}>Fermer</button>
        </div>
      )}
    </div>
  )
}