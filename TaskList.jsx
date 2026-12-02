import { useEffect, useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import api from '../api'

export default function TaskList() {
  const location = useLocation()
  const [tasks, setTasks] = useState([])
  const [meta, setMeta] = useState(null)
  const [q, setQ] = useState('')           // testo nella casella di ricerca
  const [applied, setApplied] = useState('') // ricerca effettivamente applicata
  const [page, setPage] = useState(1)
  const [completed, setCompleted] = useState('') //INSERITO DA ME
  const [project_id, setproject_id] = useState('') //INSERITO DA ME
  const [projects, setprojects] = useState([])//INSERITO DA ME
  const [reloadTick, setReloadTick] = useState(0) // per ricaricare dopo un'eliminazione
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState(null)
  // Messaggio di successo arrivato da un'altra pagina (creazione/modifica).
  const [flash, setFlash] = useState(location.state?.flash || null)

  // Pulisco lo stato di navigazione così il messaggio non ricompare a un refresh.
  useEffect(() => {
    if (location.state?.flash) {
      window.history.replaceState({}, '')
    }
  }, [])

  // Ricarico quando cambia pagina, ricerca, o dopo un'eliminazione.
  useEffect(() => {
    let annullato = false
    async function load() {
      setLoading(true)
      setError(null)
      try {
        // URLSearchParams costruisce la query string (?q=...&page=...)
        // e codifica i caratteri speciali del testo cercato.
        const params = new URLSearchParams({ q: applied, page}) 

        if (completed === '0'||completed ==='1'){
          params.set('completed',completed)
        }

        if (projectId !== '') {
          params.set ('project_id', projectId)
        }

        const json = await api.get(`/tasks?${params}`)
        if (!annullato) {
          setTasks(json.data)
          setMeta(json.meta)
        }
      } catch {
        if (!annullato) setError('Errore nel caricamento dei task.')
      } finally {
        if (!annullato) setLoading(false)
      }
    }
    load()
    return () => {
      annullato = true
    }
  }, [page, applied, reloadTick, completed, project_id]) //MODIFICATO-AGGIUNTO DA ME

  function handleSearch(e) {
    e.preventDefault()
    setPage(1)
    setApplied(q)
  }

  function handleCompletedChange(e) { //MODIFICATO DA ME
    e.preventDefault()
    setPage(1)
    setCompleted(e.target.value)
  }
  function handleProjectChange(e) { //MODIFICATO DA ME
    e.preventDefault()
    setPage(1)
    setproject_id(e.target.value)
  }

  async function handleDelete(id) {
    if (!window.confirm('Eliminare questo task?')) return
    try {
      await api.delete(`/tasks/${id}`)
      setFlash('Task eliminato.')
      setReloadTick((n) => n + 1) // forza il ricaricamento dell'elenco
    } catch {
      setError('Errore durante l’eliminazione.')
    }
  }

  return (
    <div>
      <h1>I miei task</h1>

      {flash && (
        <div className="flash" role="status">
          <span>{flash}</span>
          <button className="flash-x" onClick={() => setFlash(null)} aria-label="Chiudi">
            ×
          </button>
        </div>
      )}

      <form onSubmit={handleSearch} className="toolbar">
        <input
          type="text"
          placeholder="Cerca nel titolo o nelle note…"
          value={q}
          onChange={(e) => setQ(e.target.value)}
        />
        <button type="submit">Cerca</button>
        {applied && (
          <button
            type="button"
            className="link-btn"
            onClick={() => {
              setQ('')
              setApplied('')
              setPage(1)
            }}
          >
            Azzera
          </button>
        )}

        <select //INSERITO DA ME 
              value={completed}
              onChange={handleCompletedChange}
>
              <option value="">Tutti gli stati</option>
              <option value="0">Da fare</option>
              <option value="1">Fatto</option>
        </select>
     
      <select //INSERITO DA ME 
              value={project_id}
              onChange={handleProjectChange}

            >
          <option value="">Tutti i progetti</option>
          {projects.map((p) => (
            <option key={p.id} value={p.id}>{p.name}</option> //da rivedere
          ))} 


              
        </select>
      </form>

      {loading && <p>Caricamento…</p>}
      {error && <p className="error">{error}</p>}

      {!loading && !error && tasks.length === 0 && <p>Nessun task.</p>}

      <ul className="list">
        {tasks.map((task) => (
          <li key={task.id} className={task.done ? 'done' : ''}>
            <div className="row-main">
              <Link to={`/tasks/${task.id}`} className="title">{task.title}</Link>
              <span className="meta-row">
                {task.project && <span className="chip">{task.project.name}</span>}
                {task.done ? <span className="badge ok">fatto</span> : <span className="badge">da fare</span>}
                {task.due_date && <span className="due">scade {task.due_date}</span>}
              </span>
            </div>
            <div className="row-actions">
              <Link to={`/tasks/${task.id}`}>Apri</Link>
              <Link to={`/tasks/${task.id}/edit`}>Modifica</Link>
              <button
                type="button"
                className="link-btn danger-text"
                onClick={() => handleDelete(task.id)}
              >
                Elimina
              </button>
            </div>
          </li>
        ))}
      </ul>

      {meta && meta.last_page > 1 && (
        <div className="pager">
          <button
            disabled={meta.current_page <= 1}
            onClick={() => setPage(meta.current_page - 1)}
          >
            ← Precedente
          </button>
          <span>
            Pagina {meta.current_page} di {meta.last_page}
          </span>
          <button
            disabled={meta.current_page >= meta.last_page}
            onClick={() => setPage(meta.current_page + 1)}
          >
            Successiva →
          </button>
        </div>
      )}
    </div>
  )
}
