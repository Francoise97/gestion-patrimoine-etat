import { useState } from 'react'
import { Link, Navigate, useNavigate } from 'react-router-dom'
import { useAuth } from '../auth'
import Logo from '../components/Logo'



export default function Login() {
  const { user, login, register } = useAuth()
  const navigate = useNavigate()
  const [mode, setMode] = useState('connexion')
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [loading, setLoading] = useState(false)

  if (user) return <Navigate to="/tableau-de-bord" replace />

  const changerMode = (m) => {
    setMode(m)
    setError('')
    setNotice('')
  }

  const submit = async (e) => {
    e.preventDefault()
    setError('')
    setNotice('')
    setLoading(true)
    try {
      if (mode === 'connexion') {
        await login(email, password)
        navigate('/tableau-de-bord')
      } else {
        const data = await register(name, email, password)
        if (data.pending) {
          setPassword('')
          changerMode('connexion')
          setNotice("Compte créé ! Votre accès sera activé après validation par l'administrateur. Vous pourrez alors vous connecter.")
        } else {
          navigate('/tableau-de-bord')
        }
      }
    } catch (err) {
      if (err.roleRefuse === 'admin') {
        setError("Ce compte est un compte administrateur : utilisez l'espace administrateur.")
      } else {
        const details = err.errors ? ' ' + Object.values(err.errors).flat().join(' ') : ''
        setError(err.message + details)
      }
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="login-page">
      <form className="card login-card" onSubmit={submit}>
        <div className="login-logo"><Logo size={64} /></div>
        <h1>Connexion</h1>

        <div className="tabs">
          <button type="button" className={mode === 'connexion' ? 'actif' : ''} onClick={() => changerMode('connexion')}>Connexion</button>
          <button type="button" className={mode === 'inscription' ? 'actif' : ''} onClick={() => changerMode('inscription')}>Créer un compte</button>
        </div>

        {error && <div className="alert">{error}</div>}
        {notice && <div className="alert" style={{ background: '#ecfdf5', color: '#065f46', borderColor: '#a7f3d0' }}>{notice}</div>}

        {mode === 'inscription' && (
          <>
            <label>Nom complet</label>
            <input value={name} onChange={(e) => setName(e.target.value)} required />
          </>
        )}

        <label>Adresse e-mail</label>
        <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} required />

        <label>Mot de passe{mode === 'inscription' ? ' (8 caractères minimum)' : ''}</label>
        <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} minLength={mode === 'inscription' ? 8 : undefined} required />

        <button type="submit" disabled={loading}>
          {loading ? 'Veuillez patienter...' : mode === 'connexion' ? 'Se connecter' : 'Créer mon compte'}
        </button>

        <Link className="retour" to="/">Retour à l'accueil</Link>
      </form>
    </div>
  )
}