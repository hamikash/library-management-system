import { useCallback, useEffect, useMemo, useState } from 'react'
import {
  Activity, AlertCircle, ArrowDownRight, ArrowUpRight, BookOpen, BookPlus,
  Check, ChevronDown, CircleHelp, Clock3, Command, LayoutDashboard, Library,
  LoaderCircle, LogOut, Menu, MoreHorizontal, Plus, RefreshCw, Search,
  Settings2, SlidersHorizontal, Trash2, UserRound, UserRoundPlus, Users,
  X, ArrowLeftRight, RotateCcw, CalendarDays, CheckCircle2, AlertTriangle,
  Pencil, BookMarked
} from 'lucide-react'

const API = 'https://library-management-api-t7ep.onrender.com'

async function request(path, options = {}) {
  const token = localStorage.getItem('access_token')

  const response = await fetch(`${API}${path}`, {
    ...options,
    headers: {
      ...(options.body ? { 'Content-Type': 'application/json' } : {}),
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...options.headers,
    },
  })

  const data = response.status === 204
    ? null
    : await response.json().catch(() => null)

  if (!response.ok) {
    const detail = data?.detail
    const message = Array.isArray(detail)
      ? detail.map((item) => item.msg).join(', ')
      : detail

    throw new Error(message || `Request failed (${response.status})`)
  }

  return data
}

const formatDate = (value) => {
  if (!value) return '—'
  const date = new Date(`${value.replace(' ', 'T')}Z`)
  return Number.isNaN(date.getTime()) ? value : new Intl.DateTimeFormat(undefined, { month: 'short', day: 'numeric', year: 'numeric' }).format(date)
}

function App() {
  const [token, setToken] = useState(
  () => localStorage.getItem('access_token'))
  const [authChecking, setAuthChecking] = useState(true)
  const [page, setPage] = useState('Overview')
  const [books, setBooks] = useState([])
  const [members, setMembers] = useState([])
  const [activeLoans, setActiveLoans] = useState([])
  const [allLoans, setAllLoans] = useState([])
  const [loading, setLoading] = useState(true)
  const [refreshing, setRefreshing] = useState(false)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState(null)
  const [search, setSearch] = useState('')
  const [modal, setModal] = useState(null)
  const [mobileNav, setMobileNav] = useState(false)

  const loadData = useCallback(async (quiet = false) => {
    if (quiet) setRefreshing(true)
    else setLoading(true)
    setError('')
    try {
      const [bookData, memberData, activeData, historyData] = await Promise.all([
        request('/books'), request('/members'), request('/loans'), request('/loans?active_only=false')
      ])
      setBooks(bookData.books || [])
      setMembers(memberData.members || [])
      setActiveLoans(activeData.loans || [])
      setAllLoans(historyData.loans || [])
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
      setRefreshing(false)
    }
  }, [])

 useEffect(() => {
  let cancelled = false

  async function initialize() {
    if (!token) {
      setLoading(false)
      setAuthChecking(false)
      return
    }

    try {
      await request('/auth/me')

      if (!cancelled) {
        setAuthChecking(false)
        await loadData()
      }
    } catch (err) {
      if (!cancelled) {
  localStorage.removeItem('access_token')
  }

      if (!cancelled) {
        setToken(null)
        setLoading(false)
        setAuthChecking(false)
        setError('')
      }
    }
  }

  initialize()

  return () => {
    cancelled = true
  }
}, [token, loadData])
  useEffect(() => {
    if (!notice) return
    const timer = setTimeout(() => setNotice(null), 3600)
    return () => clearTimeout(timer)
  }, [notice])

  const availableBooks = books.filter((book) => book.status === 'available').length
  const borrowedBooks = books.length - availableBooks
  const filteredBooks = useMemo(() => books.filter((book) => `${book.title} ${book.author} ${book.isbn}`.toLowerCase().includes(search.toLowerCase())), [books, search])
  const filteredMembers = useMemo(() => members.filter((member) => `${member.name} ${member.id}`.toLowerCase().includes(search.toLowerCase())), [members, search])
  const filteredLoans = useMemo(() => allLoans.filter((loan) => `${loan.title} ${loan.borrower} ${loan.isbn} ${loan.member_id}`.toLowerCase().includes(search.toLowerCase())), [allLoans, search])

  const announce = (message, type = 'success') => setNotice({ message, type })
  const runAction = async (action, successMessage) => {
    try {
      await action()
      await loadData(true)
      setModal(null)
      announce(successMessage)
    } catch (err) { announce(err.message, 'error') }
  }

  const navItems = [
    { label: 'Overview', icon: LayoutDashboard },
    { label: 'Books', icon: BookOpen, count: books.length },
    { label: 'Members', icon: Users, count: members.length },
    { label: 'Loans', icon: ArrowLeftRight, count: activeLoans.length },
    { label: 'History', icon: Clock3 },
  ]

  const changePage = (next) => { setPage(next); setSearch(''); setMobileNav(false) }
  const handleLogin = (accessToken) => {
  localStorage.setItem('access_token', accessToken)
  setAuthChecking(true)
  setToken(accessToken)
  setError('')
}

const handleLogout = () => {
  localStorage.removeItem('access_token')
  setToken(null)
  setAuthChecking(false)
  setBooks([])
  setMembers([])
  setActiveLoans([])
  setAllLoans([])
  setPage('Overview')
  setError('')
  setLoading(false)
}
if (authChecking) {
  return <LoadingState />
}

if (!token) {
  return <AuthPage onLogin={handleLogin} />
}
  return (
    <div className="app-shell">
      <aside className={`sidebar ${mobileNav ? 'sidebar-open' : ''}`}>
        <div className="brand-lockup">
          <div className="brand-mark"><Library size={21} strokeWidth={2.2} /></div>
          <div><div className="brand-name">page<span>&</span>co.</div><div className="brand-caption">LIBRARY MANAGER</div></div>
          <button className="icon-button sidebar-close" onClick={() => setMobileNav(false)} aria-label="Close menu"><X size={18}/></button>
        </div>
        <div className="workspace-label">WORKSPACE</div>
        <nav className="main-nav">
          {navItems.map(({ label, icon: Icon, count }) => (
            <button key={label} className={`nav-link ${page === label ? 'active' : ''}`} onClick={() => changePage(label)}>
              <Icon size={18} strokeWidth={1.9}/><span>{label}</span>{count !== undefined && <span className="nav-count">{count}</span>}
            </button>
          ))}
        </nav>
        <div className="sidebar-bottom">
          <div className="help-card"><div className="help-icon"><CircleHelp size={17}/></div><strong>Need a hand?</strong><p>Manage your library with confidence.</p><a href="https://library-management-api-t7ep.onrender.com/docs" target="_blank" rel="noreferrer">Explore API docs <ArrowUpRight size={13}/></a></div>
          <div className="profile-row"><div className="avatar avatar-dark">L</div><div className="profile-info"><strong>Library Admin</strong><span>Administrator</span></div><MoreHorizontal size={18} className="profile-more"/></div>
        </div>
      </aside>
      {mobileNav && <button className="mobile-scrim" aria-label="Close navigation" onClick={() => setMobileNav(false)} />}

      <main className="main-area">
        <header className="topbar">
          <div className="topbar-left"><button className="icon-button mobile-menu" onClick={() => setMobileNav(true)} aria-label="Open menu"><Menu size={20}/></button><div className="breadcrumb">Workspace <span>/</span> <strong>{page}</strong></div></div>
         <div className="topbar-actions">
           <div className="system-status">
            <span className="status-dot"/> System operational
           </div>

          <button
            className={`icon-button refresh-button ${refreshing ? 'spinning' : ''}`}
            onClick={() => loadData(true)}
            aria-label="Refresh data"
  >
           <RefreshCw size={17}/>
          </button>

          <button
            className="icon-button"
            onClick={handleLogout}
            title="Log out"
            aria-label="Log out"
  >
            <LogOut size={17}/>
          </button>

          <div className="top-avatar">LA</div>
          </div>
        </header>

        <div className="content-wrap">
          {error && <div className="connection-alert"><AlertCircle size={18}/><div><strong>Couldn't connect to the API</strong><span>{error}. Make sure the FastAPI server is running at 127.0.0.1:8000.</span></div><button onClick={() => loadData()} className="retry-button">Retry</button></div>}
          {loading ? <LoadingState/> : <>
            {page === 'Overview' && <Dashboard books={books} members={members} activeLoans={activeLoans} allLoans={allLoans} availableBooks={availableBooks} borrowedBooks={borrowedBooks} onNavigate={changePage} />}
            {page === 'Books' && <BooksPage books={filteredBooks} search={search} setSearch={setSearch} onAdd={() => setModal({ type: 'book' })} onEdit={(book) => setModal({ type: 'editBook', book })} onDelete={(book) => setModal({ type: 'deleteBook', book })} />}
            {page === 'Members' && <MembersPage members={filteredMembers} search={search} setSearch={setSearch} onAdd={() => setModal({ type: 'member' })} onDelete={(member) => setModal({ type: 'deleteMember', member })} />}
            {page === 'Loans' && <LoansPage books={books} members={members} activeLoans={activeLoans} onBorrow={() => setModal({ type: 'borrow' })} onReturn={(loan) => setModal({ type: 'return', loan })} />}
            {page === 'History' && <HistoryPage loans={filteredLoans} search={search} setSearch={setSearch} />}
          </>}
          <footer className="footer"><span>© 2026 Page & Co. Library Management</span><span>Made for a better reading experience <BookMarked size={13}/></span></footer>
        </div>
      </main>

      {modal && <Modal modal={modal} books={books} members={members} onClose={() => setModal(null)} onSubmit={runAction} />}
      {notice && <div className={`toast ${notice.type}`}><span className="toast-icon">{notice.type === 'success' ? <CheckCircle2 size={18}/> : <AlertTriangle size={18}/>}</span>{notice.message}<button onClick={() => setNotice(null)} aria-label="Dismiss"><X size={16}/></button></div>}
    </div>
  )
}

function AuthPage({ onLogin }) {
  const [mode, setMode] = useState('login')
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')

  const isRegister = mode === 'register'

  const submit = async (event) => {
    event.preventDefault()
    setError('')
    setSuccess('')
    setBusy(true)

    try {
      const data = await request(
        isRegister ? '/auth/register' : '/auth/login',
        {
          method: 'POST',
          body: JSON.stringify({ username, password }),
        }
      )

      if (isRegister) {
        setMode('login')
        setPassword('')
        setSuccess('Account created successfully. Please log in.')
      } else {
        if (!data?.access_token) {
          throw new Error('The server did not return an access token.')
        }

        onLogin(data.access_token)
      }
    } catch (err) {
      setError(err.message)
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="auth-screen">
      <div className="auth-card">
        <div className="auth-brand">
          <div className="brand-mark">
            <Library size={22}/>
          </div>
          <div>
            <div className="brand-name">page<span>&</span>co.</div>
            <div className="brand-caption">LIBRARY MANAGER</div>
          </div>
        </div>

        <div className="auth-heading">
          <h1>{isRegister ? 'Create an account' : 'Welcome back'}</h1>
          <p>
            {isRegister
              ? 'Register to access your library dashboard.'
              : 'Log in to manage your library.'}
          </p>
        </div>

        <form className="auth-form" onSubmit={submit}>
          <label className="field-label">
            Username
            <input
              type="text"
              value={username}
              onChange={(event) => setUsername(event.target.value)}
              placeholder="Enter your username"
              minLength={3}
              maxLength={50}
              autoComplete="username"
              required
            />
          </label>

          <label className="field-label">
            Password
            <input
              type="password"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              placeholder="Enter your password"
              minLength={isRegister ? 8 : undefined}
              maxLength={128}
              autoComplete={isRegister ? 'new-password' : 'current-password'}
              required
            />
          </label>

          {error && (
            <div className="form-error">
              <AlertCircle size={16}/>
              {error}
            </div>
          )}

          {success && (
            <div className="auth-success">
              <CheckCircle2 size={16}/>
              {success}
            </div>
          )}

          <button
            type="submit"
            className="button button-primary auth-submit"
            disabled={busy}
          >
            {busy
              ? 'Please wait...'
              : isRegister
                ? 'Create account'
                : 'Log in'}
          </button>
        </form>

        <div className="auth-switch">
          {isRegister
            ? 'Already have an account?'
            : "Don't have an account?"}

          <button
            type="button"
            onClick={() => {
              setMode(isRegister ? 'login' : 'register')
              setError('')
              setSuccess('')
            }}
          >
            {isRegister ? 'Log in' : 'Register'}
          </button>
        </div>
      </div>
    </div>
  )
}
function PageHeading({ eyebrow, title, description, action }) {
  return <div className="page-heading"><div><div className="eyebrow">{eyebrow}</div><h1>{title}</h1><p>{description}</p></div>{action}</div>
}

function Dashboard({ books, members, activeLoans, allLoans, availableBooks, borrowedBooks, onNavigate }) {
  const recent = allLoans.slice(0, 5)
  const rate = books.length ? Math.round((borrowedBooks / books.length) * 100) : 0
  return <>
    <PageHeading eyebrow="YOUR LIBRARY AT A GLANCE" title="Good day, Admin" description="Here's what's happening in your library today." action={<button className="button button-secondary" onClick={() => onNavigate('History')}><CalendarDays size={16}/> View activity</button>}/>
    <section className="welcome-banner"><div className="welcome-copy"><div className="welcome-kicker"><span/> YOUR LIBRARY, IN GOOD ORDER</div><h2>A little more room<br/>for <em>big ideas.</em></h2><p>Keep your collection organized and your readers coming back for more.</p><button className="banner-button" onClick={() => onNavigate('Books')}>Explore your collection <ArrowUpRight size={15}/></button></div><div className="banner-art" aria-hidden="true"><div className="sun-disc"/><div className="book-stack"><div className="stack-book book-one"/><div className="stack-book book-two"/><div className="stack-book book-three"/><div className="stack-book book-four"/></div><div className="plant"><i/><i/><i/><b/></div><div className="art-spark spark-one">✳</div><div className="art-spark spark-two">✦</div></div></section>
    <div className="section-heading"><div><h2>Overview</h2><p>A snapshot of your library's performance.</p></div><span className="live-label"><span/> LIVE DATA</span></div>
    <div className="stats-grid">
      <StatCard label="Total books" value={books.length} icon={BookOpen} tone="lavender" note="In your collection"/>
      <StatCard label="Available books" value={availableBooks} icon={BookMarked} tone="mint" note="Ready to be borrowed"/>
      <StatCard label="Active loans" value={activeLoans.length} icon={ArrowLeftRight} tone="peach" note="Currently checked out"/>
      <StatCard label="Registered members" value={members.length} icon={Users} tone="blue" note="Your reading community"/>
    </div>
    <div className="dashboard-lower">
      <section className="panel collection-panel"><div className="panel-heading"><div><h3>Collection status</h3><p>Availability across all books</p></div><button className="text-button" onClick={() => onNavigate('Books')}>View books <ArrowUpRight size={14}/></button></div><div className="collection-visual"><div className="donut" style={{'--progress': `${rate}%`}}><div><strong>{rate}%</strong><span>on loan</span></div></div><div className="legend"><div><span className="legend-dot available-dot"/><div><strong>{availableBooks}</strong><small>Available</small></div></div><div><span className="legend-dot borrowed-dot"/><div><strong>{borrowedBooks}</strong><small>Borrowed</small></div></div></div></div><div className="collection-foot"><span><Activity size={15}/> Collection utilization</span><strong>{rate}%</strong></div></section>
      <section className="panel activity-panel"><div className="panel-heading"><div><h3>Recent activity</h3><p>The latest borrowing activity</p></div><button className="text-button" onClick={() => onNavigate('History')}>See all <ArrowUpRight size={14}/></button></div>{recent.length ? <div className="activity-list">{recent.map((loan) => <div className="activity-item" key={loan.id}><div className={`activity-icon ${loan.status === 'active' ? 'activity-active' : 'activity-returned'}`}>{loan.status === 'active' ? <BookOpen size={16}/> : <RotateCcw size={16}/>}</div><div className="activity-description"><strong>{loan.status === 'active' ? 'Book borrowed' : 'Book returned'}</strong><span>{loan.borrower} · {loan.title}</span></div><time>{formatDate(loan.returned_at || loan.borrowed_at)}</time></div>)}</div> : <EmptyInline title="No activity yet" text="Borrowing activity will show up here."/>}</section>
    </div>
  </>
}

function StatCard({ label, value, icon: Icon, tone, note }) {
  return <div className="stat-card"><div className="stat-top"><span>{label}</span><div className={`stat-icon ${tone}`}><Icon size={18}/></div></div><div className="stat-value">{value.toLocaleString()}</div><div className="stat-note"><span className="note-indicator"><ArrowUpRight size={12}/></span>{note}</div></div>
}

function SearchBar({ value, onChange, placeholder = 'Search...' }) {
  return <div className="search-box"><Search size={17}/><input value={value} onChange={(event) => onChange(event.target.value)} placeholder={placeholder}/>{value && <button onClick={() => onChange('')} aria-label="Clear search"><X size={14}/></button>}</div>
}

function BooksPage({ books, search, setSearch, onAdd, onEdit, onDelete }) {
  return <><PageHeading eyebrow="YOUR COLLECTION" title="Books" description="Manage your library's collection, one book at a time." action={<button className="button button-primary" onClick={onAdd}><Plus size={17}/> Add a book</button>}/><div className="toolbar"><SearchBar value={search} onChange={setSearch} placeholder="Search by title, author or ISBN..."/><div className="result-count"><SlidersHorizontal size={15}/> {books.length} books</div></div><section className="panel table-panel"><div className="table-scroll"><table><thead><tr><th>BOOK</th><th>ISBN</th><th>AUTHOR</th><th>STATUS</th><th className="align-right">ACTIONS</th></tr></thead><tbody>{books.map((book) => <tr key={book.isbn}><td><div className="book-cell"><div className="book-cover"><BookOpen size={18}/></div><strong>{book.title}</strong></div></td><td><span className="mono-text">{book.isbn}</span></td><td>{book.author}</td><td><StatusBadge value={book.status}/></td><td><div className="row-actions"><button className="icon-button small" onClick={() => onEdit(book)} title="Edit book"><Pencil size={15}/></button><button className="icon-button small danger-hover" onClick={() => onDelete(book)} title="Delete book"><Trash2 size={15}/></button></div></td></tr>)}</tbody></table>{books.length === 0 && <EmptyTable title="No books found" text={search ? 'Try a different search term.' : 'Add your first book to get started.'}/>}</div></section></>
}

function MembersPage({ members, search, setSearch, onAdd, onDelete }) {
  return <><PageHeading eyebrow="YOUR COMMUNITY" title="Members" description="Keep track of the readers who make your library special." action={<button className="button button-primary" onClick={onAdd}><UserRoundPlus size={17}/> Add a member</button>}/><div className="toolbar"><SearchBar value={search} onChange={setSearch} placeholder="Search by name or member ID..."/><div className="result-count"><Users size={15}/> {members.length} members</div></div><section className="panel table-panel"><div className="table-scroll"><table><thead><tr><th>MEMBER</th><th>MEMBER ID</th><th>LOAN STATUS</th><th className="align-right">ACTIONS</th></tr></thead><tbody>{members.map((member) => <tr key={member.id}><td><div className="member-cell"><div className="avatar avatar-member">{member.name.trim().charAt(0).toUpperCase()}</div><strong>{member.name}</strong></div></td><td><span className="mono-text">{member.id}</span></td><td><StatusBadge value={member.status === 'free' ? 'available' : 'borrowed'}/></td><td><div className="row-actions"><button className="icon-button small danger-hover" onClick={() => onDelete(member)} title="Delete member"><Trash2 size={15}/></button></div></td></tr>)}</tbody></table>{members.length === 0 && <EmptyTable title="No members found" text={search ? 'Try a different search term.' : 'Register your first library member.'}/>}</div></section></>
}

function LoansPage({ books, members, activeLoans, onBorrow, onReturn }) {
  return <><PageHeading eyebrow="CIRCULATION DESK" title="Loans" description="Keep borrowing and returns moving smoothly." action={<button className="button button-primary" onClick={onBorrow}><ArrowLeftRight size={17}/> New loan</button>}/><div className="loan-summary"><div className="loan-summary-card"><div className="summary-icon peach"><BookOpen size={18}/></div><div><span>Currently borrowed</span><strong>{activeLoans.length}</strong></div></div><div className="loan-summary-card"><div className="summary-icon mint"><BookMarked size={18}/></div><div><span>Ready to borrow</span><strong>{books.filter((book) => book.status === 'available').length}</strong></div></div><div className="loan-summary-card"><div className="summary-icon lavender"><UserRound size={18}/></div><div><span>Members with a loan</span><strong>{members.filter((member) => member.status === 'borrowed').length}</strong></div></div></div><section className="panel table-panel"><div className="panel-heading inside-panel"><div><h3>Active loans</h3><p>Books currently checked out by members.</p></div><span className="live-label"><span/> {activeLoans.length} ACTIVE</span></div><div className="table-scroll"><table><thead><tr><th>BOOK</th><th>MEMBER</th><th>DATE BORROWED</th><th>STATUS</th><th className="align-right">ACTION</th></tr></thead><tbody>{activeLoans.map((loan) => <tr key={loan.id}><td><div className="loan-book"><strong>{loan.title}</strong><span>ISBN {loan.isbn}</span></div></td><td><div className="member-cell compact"><div className="avatar avatar-member">{loan.borrower.trim().charAt(0).toUpperCase()}</div><div><strong>{loan.borrower}</strong><small>ID {loan.member_id}</small></div></div></td><td>{formatDate(loan.borrowed_at)}</td><td><StatusBadge value="borrowed"/></td><td><div className="row-actions"><button className="button button-return" onClick={() => onReturn(loan)}><RotateCcw size={14}/> Return</button></div></td></tr>)}</tbody></table>{activeLoans.length === 0 && <EmptyTable title="All books are home" text="There are no active loans right now."/>}</div></section></>
}

function HistoryPage({ loans, search, setSearch }) {
  return <><PageHeading eyebrow="THE READING TRAIL" title="Loan history" description="A complete record of books borrowed and returned."/><div className="toolbar"><SearchBar value={search} onChange={setSearch} placeholder="Search books, members or IDs..."/><div className="result-count"><Clock3 size={15}/> {loans.length} records</div></div><section className="panel table-panel"><div className="table-scroll"><table><thead><tr><th>BOOK</th><th>MEMBER</th><th>DATE BORROWED</th><th>DATE RETURNED</th><th>STATUS</th></tr></thead><tbody>{loans.map((loan) => <tr key={loan.id}><td><div className="loan-book"><strong>{loan.title}</strong><span>ISBN {loan.isbn}</span></div></td><td><div className="member-cell compact"><div className="avatar avatar-member">{loan.borrower.trim().charAt(0).toUpperCase()}</div><div><strong>{loan.borrower}</strong><small>ID {loan.member_id}</small></div></div></td><td>{formatDate(loan.borrowed_at)}</td><td>{formatDate(loan.returned_at)}</td><td><StatusBadge value={loan.status}/></td></tr>)}</tbody></table>{loans.length === 0 && <EmptyTable title="No history yet" text={search ? 'Try a different search term.' : 'Completed and active loans will appear here.'}/>}</div></section></>
}

function StatusBadge({ value }) {
  const normalized = value === 'active' ? 'borrowed' : value
  const label = normalized === 'available' ? 'Available' : normalized === 'borrowed' ? (value === 'active' ? 'Active' : 'Borrowed') : 'Returned'
  return <span className={`status-badge ${normalized}`}><span/>{label}</span>
}

function EmptyTable({ title, text }) { return <div className="empty-state"><div className="empty-icon"><BookOpen size={22}/></div><strong>{title}</strong><p>{text}</p></div> }
function EmptyInline({ title, text }) { return <div className="empty-inline"><Clock3 size={20}/><div><strong>{title}</strong><span>{text}</span></div></div> }
function LoadingState() { return <div className="loading-state"><LoaderCircle size={27}/><span>Getting your library ready...</span></div> }

function Modal({ modal, books, members, onClose, onSubmit }) {
  const [form, setForm] = useState(() => modal.type === 'editBook' ? { title: modal.book.title, author: modal.book.author } : modal.type === 'borrow' ? { isbn: '', member_id: '' } : {})
  const [busy, setBusy] = useState(false)
  const [localError, setLocalError] = useState('')
  const update = (key, value) => setForm((current) => ({ ...current, [key]: value }))
  const submit = async (event) => {
    event.preventDefault(); setLocalError(''); setBusy(true)
    let action; let success
    if (modal.type === 'book') {
      action = () => request('/books', { method: 'POST', body: JSON.stringify(form) }); success = 'Book added to your collection.'
    } else if (modal.type === 'editBook') {
      action = () => request(`/books/${modal.book.isbn}`, { method: 'PUT', body: JSON.stringify(form) }); success = 'Book details updated.'
    } else if (modal.type === 'member') {
      action = () => request('/members', { method: 'POST', body: JSON.stringify(form) }); success = 'Member registered successfully.'
    } else if (modal.type === 'borrow') {
      action = () => request('/loans/borrow', { method: 'POST', body: JSON.stringify(form) }); success = 'Book borrowed successfully.'
    } else if (modal.type === 'return') {
      action = () => request('/loans/return', { method: 'POST', body: JSON.stringify({ isbn: modal.loan.isbn, member_id: modal.loan.member_id }) }); success = 'Book returned successfully.'
    } else if (modal.type === 'deleteBook') {
      action = () => request(`/books/${modal.book.isbn}`, { method: 'DELETE' }); success = 'Book deleted.'
    } else if (modal.type === 'deleteMember') {
      action = () => request(`/members/${modal.member.id}`, { method: 'DELETE' }); success = 'Member deleted.'
    }
    try { await onSubmit(action, success) } catch (err) { setLocalError(err.message) } finally { setBusy(false) }
  }
  const title = ({ book: 'Add a book', editBook: 'Edit book details', member: 'Register a member', borrow: 'Create a new loan', return: 'Confirm book return', deleteBook: 'Delete this book?', deleteMember: 'Delete this member?' })[modal.type]
  const isDelete = modal.type.startsWith('delete')
  const isConfirm = isDelete || modal.type === 'return'
  const available = books.filter((book) => book.status === 'available')
  const eligibleMembers = members.filter((member) => member.status === 'free')
  return <div className="modal-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose() }}><div className="modal-card"><div className="modal-header"><div><div className="eyebrow">LIBRARY MANAGEMENT</div><h2>{title}</h2></div><button className="icon-button" onClick={onClose} aria-label="Close"><X size={19}/></button></div>
    <form onSubmit={submit}>
      {modal.type === 'book' && <><Field label="Book code / ISBN" value={form.isbn || ''} onChange={(v) => update('isbn', v)} placeholder="e.g. 1234" required maxLength={4} hint="Enter exactly 4 digits."/><Field label="Book title" value={form.title || ''} onChange={(v) => update('title', v)} placeholder="Enter the book title" required/><Field label="Author" value={form.author || ''} onChange={(v) => update('author', v)} placeholder="Enter the author's name" required/></>}
      {modal.type === 'editBook' && <><Field label="Book code / ISBN" value={modal.book.isbn} disabled/><Field label="Book title" value={form.title} onChange={(v) => update('title', v)} required/><Field label="Author" value={form.author} onChange={(v) => update('author', v)} required/></>}
      {modal.type === 'member' && <><Field label="Member ID" value={form.id || ''} onChange={(v) => update('id', v)} placeholder="e.g. 1001" required maxLength={4} hint="Enter exactly 4 digits."/><Field label="Full name" value={form.name || ''} onChange={(v) => update('name', v)} placeholder="Enter member's name" required/></>}
      {modal.type === 'borrow' && <><label className="field-label">Select a book<select required value={form.isbn || ''} onChange={(e) => update('isbn', e.target.value)}><option value="">Choose an available book</option>{available.map((book) => <option key={book.isbn} value={book.isbn}>{book.title} · {book.isbn}</option>)}</select></label><label className="field-label">Select a member<select required value={form.member_id || ''} onChange={(e) => update('member_id', e.target.value)}><option value="">Choose an eligible member</option>{eligibleMembers.map((member) => <option key={member.id} value={member.id}>{member.name} · {member.id}</option>)}</select></label>{available.length === 0 && <p className="field-hint warning-hint">There are no available books at the moment.</p>}{eligibleMembers.length === 0 && <p className="field-hint warning-hint">There are no members eligible to borrow right now.</p>}<div className="form-note"><AlertCircle size={15}/> Each member can have one active loan at a time.</div></>}
      {modal.type === 'return' && <div className="confirm-content"><div className="confirm-icon mint"><RotateCcw size={23}/></div><p>Are you sure you want to mark <strong>{modal.loan.title}</strong> as returned by <strong>{modal.loan.borrower}</strong>?</p><div className="confirm-detail"><span>Book code</span><strong>{modal.loan.isbn}</strong></div></div>}
      {modal.type === 'deleteBook' && <div className="confirm-content"><div className="confirm-icon danger"><Trash2 size={23}/></div><p>You're about to delete <strong>{modal.book.title}</strong> from the collection. This action cannot be undone.</p><div className="confirm-detail"><span>Book code</span><strong>{modal.book.isbn}</strong></div></div>}
      {modal.type === 'deleteMember' && <div className="confirm-content"><div className="confirm-icon danger"><Trash2 size={23}/></div><p>You're about to delete member <strong>{modal.member.name}</strong>. This action cannot be undone.</p><div className="confirm-detail"><span>Member ID</span><strong>{modal.member.id}</strong></div></div>}
      {localError && <div className="form-error"><AlertCircle size={16}/>{localError}</div>}
      <div className="modal-actions"><button type="button" className="button button-secondary" onClick={onClose} disabled={busy}>Cancel</button><button type="submit" className={`button ${isDelete ? 'button-danger' : 'button-primary'}`} disabled={busy || (modal.type === 'borrow' && (!available.length || !eligibleMembers.length))}>{busy ? <LoaderCircle className="spin" size={16}/> : isDelete ? <Trash2 size={16}/> : modal.type === 'return' ? <Check size={16}/> : <Plus size={16}/>} {busy ? 'Please wait...' : isDelete ? 'Delete' : modal.type === 'return' ? 'Confirm return' : modal.type === 'editBook' ? 'Save changes' : modal.type === 'borrow' ? 'Confirm loan' : 'Save'}</button></div>
    </form>
  </div></div>
}

function Field({ label, value, onChange, placeholder, required, maxLength, hint, disabled }) {
  return <label className="field-label">{label}<input value={value} onChange={(event) => onChange?.(event.target.value)} placeholder={placeholder} required={required} maxLength={maxLength} disabled={disabled}/>{hint && <span className="field-hint">{hint}</span>}</label>
}

export default App
