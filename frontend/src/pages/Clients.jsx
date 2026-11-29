import { useEffect, useState } from 'react'
import { api } from '../api'

const ROLES = [
  { value: 'agent', label: 'Agent de service' },
  { value: 'gestionnaire', label: 'Gestionnaire du patrimoine' },
  { value: 'auditeur', label: 'Auditeur' },
]

const libelleRole = (role) => ROLES.find((r) => r.value === role)?.label || role

const FORM_VIDE = { name: '', email: '', password: '', role: 'agent' }

export default function Clients() {
  const [clients, setClients] = useState([])
  const [recherche, setRecherche] = useState('')
  const [erreur, setErreur] = useState('')
  const [charge, setCharge] = useState(false)

  const [form, setForm] = useState(FORM_VIDE)
  const [creation, setCreation] = useState(false)
  const [message, setMessage] = useState('')

  const charger = () => {
    api('/auth/users')
      .then((r) => {
        const liste = Array.isArray(r) ? r : (r.data || [])
        setClients(liste.filter((u) => u.role !== 'admin'))
      })
      .catch((e) => setErreur(e.message))
      .finally(() => setCharge(true))
  }

  useEffect(charger, [])

  const creer = async (e) => {
    e.preventDefault()
    setErreur('')
    setMessage('')
    setCreation(true)
    try {
      const u = await api('/auth/users', { method: 'POST', body: form })
      setClients((liste) => [...liste, u].sort((a, b) => (a.name || '').localeCompare(b.name || '')))
      setForm(FORM_VIDE)
      setMessage(`Compte ${u.email} créé avec le rôle « ${libelleRole(u.role)} ».`)
    } catch (err) {
      const details = err.errors ? ' ' + Object.values(err.errors).flat().join(' ') : ''
      setErreur(err.message + details)
    } finally {
      setCreation(false)
    }
  }

  const valider = async (u) => {
    setErreur('')
    try {
      const maj = await api(`/auth/users/${u.id}/validate`, { method: 'POST' })
      setClients((liste) => liste.map((c) => (c.id === u.id ? maj : c)))
    } catch (err) {
      setErreur(err.message)
    }
  }

  const refuser = async (u) => {
    if (!window.confirm(`Refuser l'accès au compte ${u.email} ? Le compte sera supprimé.`)) return
    setErreur('')
    try {
      await api(`/auth/users/${u.id}`, { method: 'DELETE' })
      setClients((liste) => liste.filter((c) => c.id !== u.id))
    } catch (err) {
      setErreur(err.message)
    }
  }

  const q = recherche.trim().toLowerCase()
  const visibles = clients.filter(
    (c) => !q || (c.name || '').toLowerCase().includes(q) || (c.email || '').toLowerCase().includes(q)
  )

  return (
    <div>
      <div className="page-head">
        <h2>Utilisateurs</h2>
      </div>
      <p className="muted hint">
        Comptes agents, gestionnaires et auditeurs. Les clients peuvent aussi créer leur compte depuis la page de connexion : leur accès reste en attente jusqu'à votre validation.
      </p>

      {erreur && <div className="alert">{erreur}</div>}
      {message && <div className="alert" style={{ background: '#ecfdf5', color: '#065f46', borderColor: '#a7f3d0' }}>{message}</div>}

      <div className="card">
        <h3>Nouveau compte</h3>
        <form className="filters form-compte" onSubmit={creer}>
          <div>
            <label>Nom complet</label>
            <input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required />
          </div>
          <div>
            <label>Adresse e-mail</label>
            <input type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} required />
          </div>
          <div>
            <label>Mot de passe (8 min.)</label>
            <input type="password" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} minLength={8} required />
          </div>
          <div>
            <label>Rôle</label>
            <select value={form.role} onChange={(e) => setForm({ ...form, role: e.target.value })}>
              {ROLES.map((r) => <option key={r.value} value={r.value}>{r.label}</option>)}
            </select>
          </div>
          <button type="submit" disabled={creation}>{creation ? 'Création…' : 'Créer'}</button>
        </form>
      </div>

      <div className="card">
        <div className="filters" style={{ gridTemplateColumns: '1fr' }}>
          <input
            placeholder="Rechercher par nom ou par e-mail"
            value={recherche}
            onChange={(e) => setRecherche(e.target.value)}
          />
        </div>
        <div className="table-wrap">
          <table>
            <thead>
              <tr><th>N°</th><th>Nom</th><th>E-mail</th><th>Rôle</th><th>Statut</th><th>Inscrit le</th><th></th></tr>
            </thead>
            <tbody>
              {charge && visibles.length === 0 && (
                <tr><td colSpan="7" className="muted">Aucun utilisateur pour le moment</td></tr>
              )}
              {visibles.map((c, i) => (
                <tr key={c.id}>
                  <td>{i + 1}</td>
                  <td>{c.name}</td>
                  <td>{c.email}</td>
                  <td>{libelleRole(c.role)}</td>
                  <td>{c.validated_at ? 'Actif' : <span className="muted">En attente</span>}</td>
                  <td>{c.created_at ? new Date(c.created_at).toLocaleDateString('fr-FR') : '—'}</td>
                  <td>
                    {!c.validated_at && (
                      <span className="actions-cell">
                        <button type="button" className="secondary" onClick={() => valider(c)}>Valider</button>
                        <button type="button" className="danger" onClick={() => refuser(c)}>Refuser</button>
                      </span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )
}
