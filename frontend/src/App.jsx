
import { useEffect, useState } from 'react'
import './App.css'
import Analytics from './components/Analytics'

const API = 'https://pulsegrid-1-sr6i.onrender.com'

function App() {
  const [token, setToken] = useState(localStorage.getItem('pulsegrid_token') || '')
  const [user, setUser] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem('pulsegrid_user') || 'null')
    } catch {
      return null
    }
  })

  const [authMode, setAuthMode] = useState('login')
  const [activePage, setActivePage] = useState('Overview')
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const [backend, setBackend] = useState('Checking')

  const [complaints, setComplaints] = useState([])
  const [staffMembers, setStaffMembers] = useState([])
  const [workload, setWorkload] = useState([])
  const [feedbackList, setFeedbackList] = useState([])
  const [dashboard, setDashboard] = useState({
    total: 0,
    pending: 0,
    in_progress: 0,
    resolved: 0,
    critical: 0
  })

  const [search, setSearch] = useState('')
  const [filterStatus, setFilterStatus] = useState('All')
  const [filterPriority, setFilterPriority] = useState('All')
  const [filterCategory, setFilterCategory] = useState('All')

  const [history, setHistory] = useState([])
  const [historyComplaint, setHistoryComplaint] = useState(null)

  const [authForm, setAuthForm] = useState({
    name: '',
    email: '',
    password: ''
  })

  const [complaintForm, setComplaintForm] = useState({
    title: '',
    category: 'Wi-Fi / Internet',
    location: '',
    description: '',
    priority: 'Medium',
    attachment: null
  })

  const [staffForm, setStaffForm] = useState({
    name: '',
    email: '',
    password: '',
    department: ''
  })

  const [feedbackForm, setFeedbackForm] = useState({
    rating: 5,
    comment: ''
  })

  const [passwordForm, setPasswordForm] = useState({
    old_password: '',
    new_password: ''
  })

  const [selectedFeedbackComplaint, setSelectedFeedbackComplaint] = useState(null)

  async function api(path, options = {}) {
    const headers = {
      ...(options.headers || {})
    }

    if (token) {
      headers.Authorization = `Bearer ${token}`
    }

    if (!(options.body instanceof FormData) && options.body) {
      headers['Content-Type'] = 'application/json'
    }

    const response = await fetch(`${API}${path}`, {
      ...options,
      headers
    })

    const contentType = response.headers.get('content-type') || ''

    const data = contentType.includes('application/json')
      ? await response.json()
      : null

    if (!response.ok) {
      throw new Error(data?.message || 'Something went wrong')
    }

    return data
  }

  function showMessage(text) {
    setMessage(text)
    setError('')
  }

  function showError(text) {
    setError(text)
    setMessage('')
  }

  function logout() {
    localStorage.removeItem('pulsegrid_token')
    localStorage.removeItem('pulsegrid_user')
    setToken('')
    setUser(null)
    setComplaints([])
    setActivePage('Overview')
    setMessage('')
    setError('')
  }

  async function checkBackend() {
    try {
      const response = await fetch(`${API}/api/status`)
      const data = await response.json()
      setBackend(data.backend || data.status || 'Connected')
    } catch {
      setBackend('Disconnected')
    }
  }

  async function loadComplaints() {
    const params = new URLSearchParams()

    if (search.trim()) params.set('q', search)
    if (filterStatus !== 'All') params.set('status', filterStatus)
    if (filterPriority !== 'All') params.set('priority', filterPriority)
    if (filterCategory !== 'All') params.set('category', filterCategory)

    const data = await api(`/api/complaints?${params.toString()}`)
    setComplaints(data)
  }

  async function loadDashboard() {
    const data = await api('/api/dashboard')
    setDashboard(data)
  }

  async function loadStaff() {
    if (user?.role !== 'Admin') return

    const data = await api('/api/staff')
    setStaffMembers(data)
  }

  async function loadWorkload() {
    if (user?.role !== 'Admin') return

    const data = await api('/api/staff/workload')
    setWorkload(data)
  }

  async function loadFeedback() {
    if (user?.role === 'Admin' || user?.role === 'Student') {
      const data = await api('/api/feedback')
      setFeedbackList(data)
    }
  }

  async function refreshData() {
    try {
      await Promise.all([
        loadComplaints(),
        loadDashboard(),
        loadStaff(),
        loadWorkload(),
        loadFeedback()
      ])
    } catch (err) {
      showError(err.message)
    }
  }

  useEffect(() => {
    checkBackend()
  }, [])

  useEffect(() => {
    if (token && user) {
      refreshData()
    }
  }, [token, user])

  useEffect(() => {
    if (token && user) {
      loadComplaints().catch(err => showError(err.message))
    }
  }, [search, filterStatus, filterPriority, filterCategory])

  async function handleAuth(event) {
    event.preventDefault()
    setLoading(true)
    setError('')
    setMessage('')

    let endpoint = '/api/auth/login'

    if (authMode === 'register') {
      endpoint = '/api/auth/register'
    } else if (authMode === 'setup') {
      endpoint = '/api/auth/setup-admin'
    }

    try {
      const data = await api(endpoint, {
        method: 'POST',
        body: JSON.stringify(authForm)
      })

      localStorage.setItem('pulsegrid_token', data.token)
      localStorage.setItem('pulsegrid_user', JSON.stringify(data.user))

      setToken(data.token)
      setUser(data.user)
      setActivePage('Overview')
      setAuthForm({ name: '', email: '', password: '' })
      showMessage(data.message)
    } catch (err) {
      showError(err.message)
    } finally {
      setLoading(false)
    }
  }

  async function handleComplaintSubmit(event) {
    event.preventDefault()
    setLoading(true)

    const formData = new FormData()

    formData.append('title', complaintForm.title)
    formData.append('category', complaintForm.category)
    formData.append('location', complaintForm.location)
    formData.append('description', complaintForm.description)
    formData.append('priority', complaintForm.priority)

    if (complaintForm.attachment) {
      formData.append('attachment', complaintForm.attachment)
    }

    try {
      const data = await api('/api/complaints', {
        method: 'POST',
        body: formData
      })

      setComplaintForm({
        title: '',
        category: 'Wi-Fi / Internet',
        location: '',
        description: '',
        priority: 'Medium',
        attachment: null
      })

      showMessage(data.message)
      await refreshData()
      setActivePage('My Complaints')
    } catch (err) {
      showError(err.message)
    } finally {
      setLoading(false)
    }
  }

  async function handleStaffSubmit(event) {
    event.preventDefault()
    setLoading(true)

    try {
      const data = await api('/api/staff', {
        method: 'POST',
        body: JSON.stringify(staffForm)
      })

      setStaffForm({
        name: '',
        email: '',
        password: '',
        department: ''
      })

      showMessage(data.message)
      await loadStaff()
      await loadWorkload()
    } catch (err) {
      showError(err.message)
    } finally {
      setLoading(false)
    }
  }

  async function updateComplaint(id, updates) {
    try {
      const data = await api(`/api/complaints/${id}`, {
        method: 'PUT',
        body: JSON.stringify(updates)
      })

      showMessage(data.message)
      await refreshData()
    } catch (err) {
      showError(err.message)
    }
  }

  async function assignComplaint(id, staffId) {
    await updateComplaint(id, {
      assigned_to: staffId ? Number(staffId) : null
    })
  }

  async function updateComplaintStatus(id, status) {
    await updateComplaint(id, { status })
  }

  async function updatePriority(id, priority) {
    await updateComplaint(id, { priority })
  }

  async function loadHistory(id) {
    try {
      const data = await api(`/api/complaints/${id}/history`)
      setHistory(data)
      setHistoryComplaint(id)
    } catch (err) {
      showError(err.message)
    }
  }

  async function submitFeedback(event) {
    event.preventDefault()

    if (!selectedFeedbackComplaint) return

    try {
      const data = await api(
        `/api/complaints/${selectedFeedbackComplaint}/feedback`,
        {
          method: 'POST',
          body: JSON.stringify(feedbackForm)
        }
      )

      showMessage(data.message)
      setFeedbackForm({ rating: 5, comment: '' })
      setSelectedFeedbackComplaint(null)
      await refreshData()
    } catch (err) {
      showError(err.message)
    }
  }

  async function changePassword(event) {
    event.preventDefault()

    try {
      const data = await api('/api/auth/change-password', {
        method: 'PUT',
        body: JSON.stringify(passwordForm)
      })

      showMessage(data.message)
      setPasswordForm({
        old_password: '',
        new_password: ''
      })
    } catch (err) {
      showError(err.message)
    }
  }

  async function viewAttachment(id) {
    try {
      const response = await fetch(
        `${API}/api/complaints/${id}/attachment`,
        {
          headers: {
            Authorization: `Bearer ${token}`
          }
        }
      )

      if (!response.ok) {
        throw new Error('Unable to open attachment')
      }

      const blob = await response.blob()
      const url = URL.createObjectURL(blob)
      window.open(url, '_blank', 'noopener,noreferrer')
    } catch (err) {
      showError(err.message)
    }
  }

  const categories = [
    'Wi-Fi / Internet',
    'Electricity',
    'Water Supply',
    'Classroom',
    'Cleanliness',
    'Hostel',
    'Library',
    'Computer Lab',
    'Other'
  ]

  const menuItems = user?.role === 'Admin'
    ? ['Overview', 'Report an Issue', 'My Complaints', 'Staff Management', 'Analytics', 'Feedback', 'Settings']
    : user?.role === 'Staff'
      ? ['Overview', 'My Complaints', 'Analytics', 'Settings']
      : ['Overview', 'Report an Issue', 'My Complaints', 'Feedback', 'Settings']

  function ComplaintCard({ item }) {
    const hasFeedback = item.feedback_rating !== null && item.feedback_rating !== undefined

    return (
      <div className="complaint-item">
        <div className="complaint-heading">
          <h3>#{item.id} - {item.title}</h3>
          <span className={`priority-badge ${(item.priority || 'Medium').toLowerCase()}`}>
            {item.priority || 'Medium'}
          </span>
        </div>

        <p><strong>Category:</strong> {item.category}</p>
        <p><strong>Location:</strong> {item.location}</p>
        <p><strong>Description:</strong> {item.description}</p>
        <p><strong>Status:</strong> {item.status}</p>
        <p><strong>Reported by:</strong> {item.student_name || 'Student'}</p>
        <p><strong>Assigned Staff:</strong> {item.assigned_staff_name || 'Not assigned'}</p>
        <p><strong>Created:</strong> {item.created_at}</p>

        {item.attachment_name && (
          <button className="secondary-btn" onClick={() => viewAttachment(item.id)}>
            View Attachment
          </button>
        )}

        <button className="secondary-btn" onClick={() => loadHistory(item.id)}>
          View Status History
        </button>

        {(user.role === 'Admin' || user.role === 'Staff') && (
          <div className="management-controls">
            <label>
              Update Status
              <select
                value={item.status}
                onChange={e => updateComplaintStatus(item.id, e.target.value)}
              >
                <option>Pending</option>
                <option>In Progress</option>
                <option>Resolved</option>
              </select>
            </label>

            <label>
              Update Priority
              <select
                value={item.priority || 'Medium'}
                onChange={e => updatePriority(item.id, e.target.value)}
              >
                <option>Low</option>
                <option>Medium</option>
                <option>High</option>
                <option>Critical</option>
              </select>
            </label>

            {user.role === 'Admin' && (
              <label>
                Assign Staff
                <select
                  value={item.assigned_to || ''}
                  onChange={e => assignComplaint(item.id, e.target.value)}
                >
                  <option value="">Unassigned</option>
                  {staffMembers.map(staff => (
                    <option key={staff.id} value={staff.id}>
                      {staff.name} - {staff.department}
                    </option>
                  ))}
                </select>
              </label>
            )}
          </div>
        )}

        {user.role === 'Student' && item.status === 'Resolved' && !hasFeedback && (
          <button
            className="submit-btn"
            onClick={() => setSelectedFeedbackComplaint(item.id)}
          >
            Give Feedback
          </button>
        )}

        {hasFeedback && (
          <p><strong>Feedback Rating:</strong> {item.feedback_rating}/5</p>
        )}
      </div>
    )
  }

  if (!token || !user) {
    return (
      <div className="auth-page">
        <div className="auth-card">
          <h1 className="logo">PULSEGRID</h1>
          <p className="sidebar-subtitle">Intelligent Campus Operations Platform</p>

          <h2>
            {authMode === 'login'
              ? 'Welcome Back'
              : authMode === 'register'
                ? 'Create Student Account'
                : 'First-time Admin Setup'}
          </h2>

          <form onSubmit={handleAuth}>
            {authMode !== 'login' && (
              <>
                <label>Full Name</label>
                <input
                  required
                  value={authForm.name}
                  onChange={e => setAuthForm({ ...authForm, name: e.target.value })}
                  placeholder="Enter your name"
                />
              </>
            )}

            <label>Email Address</label>
            <input
              required
              type="email"
              value={authForm.email}
              onChange={e => setAuthForm({ ...authForm, email: e.target.value })}
              placeholder="Enter email address"
            />

            <label>Password</label>
            <input
              required
              type="password"
              value={authForm.password}
              onChange={e => setAuthForm({ ...authForm, password: e.target.value })}
              placeholder="Enter password"
            />

            <button className="submit-btn" disabled={loading}>
              {loading ? 'Please wait...' : authMode === 'login' ? 'Login' : 'Continue'}
            </button>
          </form>

          {message && <p className="success-message">{message}</p>}
          {error && <p className="error-message">{error}</p>}

          <div className="auth-tabs">
            <button onClick={() => setAuthMode('login')}>Login</button>
            <button onClick={() => setAuthMode('register')}>Student Register</button>
          </div>

          <button className="text-button" onClick={() => setAuthMode('setup')}>
            First-time Admin Setup
          </button>
        </div>
      </div>
    )
  }

  return (
    <div className="app">
      <aside className="sidebar">
        <h1 className="logo">PULSEGRID</h1>
        <p className="sidebar-subtitle">Campus Operations Platform</p>

        <div className="profile-card">
          <strong>{user.name}</strong>
          <span>{user.role}</span>
          <small>{user.email}</small>
        </div>

        <nav>
          {menuItems.map(item => (
            <button
              key={item}
              className={`nav-item ${activePage === item ? 'active' : ''}`}
              onClick={() => {
                setActivePage(item)
                setMessage('')
                setError('')
              }}
            >
              {item}
            </button>
          ))}
        </nav>

        <div className="sidebar-bottom">
          <p>System Status: {backend}</p>
          <button className="logout-btn" onClick={logout}>Logout</button>
        </div>
      </aside>

      <main className="main-content">
        <header className="topbar">
          <strong>{activePage}</strong>
          <span>{user.name} | {user.role}</span>
        </header>

        <div className="page-content">
          {message && <p className="success-message">{message}</p>}
          {error && <p className="error-message">{error}</p>}

          {activePage === 'Overview' && (
            <>
              <h1>Welcome, {user.name}</h1>
              <p className="description">
                Welcome to PULSEGRID. Manage your campus operations here.
              </p>

              <div className="cards">
                <div className="card">
                  <h3>Total Complaints</h3>
                  <p>{dashboard.total}</p>
                </div>
                <div className="card">
                  <h3>Pending</h3>
                  <p>{dashboard.pending}</p>
                </div>
                <div className="card">
                  <h3>In Progress</h3>
                  <p>{dashboard.in_progress}</p>
                </div>
                <div className="card">
                  <h3>Resolved</h3>
                  <p>{dashboard.resolved}</p>
                </div>
                <div className="card">
                  <h3>Critical</h3>
                  <p>{dashboard.critical}</p>
                </div>
              </div>

              <div className="section">
                <h2>Recent Complaints</h2>
                {complaints.slice(0, 3).length === 0
                  ? <p>No complaints available yet.</p>
                  : complaints.slice(0, 3).map(item => (
                    <ComplaintCard key={item.id} item={item} />
                  ))}
              </div>
            </>
          )}

          {activePage === 'Report an Issue' && (
            <section className="section">
              <h1>Report an Issue</h1>
              <p className="description">Submit a campus complaint.</p>

              <form className="complaint-form" onSubmit={handleComplaintSubmit}>
                <label>Complaint Title</label>
                <input
                  required
                  value={complaintForm.title}
                  onChange={e => setComplaintForm({ ...complaintForm, title: e.target.value })}
                  placeholder="Enter complaint title"
                />

                <label>Category</label>
                <select
                  value={complaintForm.category}
                  onChange={e => setComplaintForm({ ...complaintForm, category: e.target.value })}
                >
                  {categories.map(category => (
                    <option key={category}>{category}</option>
                  ))}
                </select>

                <label>Location</label>
                <input
                  required
                  value={complaintForm.location}
                  onChange={e => setComplaintForm({ ...complaintForm, location: e.target.value })}
                  placeholder="Enter campus location"
                />

                <label>Description</label>
                <textarea
                  required
                  rows="5"
                  value={complaintForm.description}
                  onChange={e => setComplaintForm({ ...complaintForm, description: e.target.value })}
                  placeholder="Describe the issue"
                />

                <label>Priority</label>
                <select
                  value={complaintForm.priority}
                  onChange={e => setComplaintForm({ ...complaintForm, priority: e.target.value })}
                >
                  <option>Low</option>
                  <option>Medium</option>
                  <option>High</option>
                  <option>Critical</option>
                </select>

                <label>Attachment (Optional)</label>
                <input
                  type="file"
                  accept="image/png,image/jpeg,image/webp,image/gif"
                  onChange={e => setComplaintForm({
                    ...complaintForm,
                    attachment: e.target.files?.[0] || null
                  })}
                />

                <button className="submit-btn" disabled={loading}>
                  {loading ? 'Submitting...' : 'Submit Complaint'}
                </button>
              </form>
            </section>
          )}

          {activePage === 'My Complaints' && (
            <section>
              <h1>Manage Complaints</h1>
              <p className="description">View and manage campus complaints.</p>

              <div className="filter-panel">
                <input
                  placeholder="Search complaints..."
                  value={search}
                  onChange={e => setSearch(e.target.value)}
                />

                <select value={filterStatus} onChange={e => setFilterStatus(e.target.value)}>
                  <option>All</option>
                  <option>Pending</option>
                  <option>In Progress</option>
                  <option>Resolved</option>
                </select>

                <select value={filterPriority} onChange={e => setFilterPriority(e.target.value)}>
                  <option>All</option>
                  <option>Low</option>
                  <option>Medium</option>
                  <option>High</option>
                  <option>Critical</option>
                </select>

                <select value={filterCategory} onChange={e => setFilterCategory(e.target.value)}>
                  <option>All</option>
                  {categories.map(category => (
                    <option key={category}>{category}</option>
                  ))}
                </select>
              </div>

              {complaints.length === 0
                ? <div className="section"><p>No complaints found.</p></div>
                : complaints.map(item => (
                  <ComplaintCard key={item.id} item={item} />
                ))}
            </section>
          )}

          {activePage === 'Staff Management' && user.role === 'Admin' && (
            <section>
              <h1>Staff Management</h1>
              <p className="description">Create staff accounts and monitor workload.</p>

              <div className="section">
                <h2>Add New Staff</h2>

                <form className="complaint-form" onSubmit={handleStaffSubmit}>
                  <label>Staff Name</label>
                  <input
                    required
                    value={staffForm.name}
                    onChange={e => setStaffForm({ ...staffForm, name: e.target.value })}
                  />

                  <label>Email</label>
                  <input
                    required
                    type="email"
                    value={staffForm.email}
                    onChange={e => setStaffForm({ ...staffForm, email: e.target.value })}
                  />

                  <label>Password</label>
                  <input
                    required
                    type="password"
                    value={staffForm.password}
                    onChange={e => setStaffForm({ ...staffForm, password: e.target.value })}
                  />

                  <label>Department</label>
                  <input
                    value={staffForm.department}
                    onChange={e => setStaffForm({ ...staffForm, department: e.target.value })}
                    placeholder="IT Support / Maintenance"
                  />

                  <button className="submit-btn" disabled={loading}>
                    Create Staff
                  </button>
                </form>
              </div>

              <div className="section">
                <h2>Staff Members</h2>

                {staffMembers.map(staff => (
                  <div className="complaint-item" key={staff.id}>
                    <h3>{staff.name}</h3>
                    <p>Email: {staff.email}</p>
                    <p>Department: {staff.department || 'Not specified'}</p>
                    <p>Assigned Complaints: {staff.assigned_complaints}</p>
                  </div>
                ))}
              </div>

              <div className="section">
                <h2>Staff Workload</h2>

                {workload.map(item => (
                  <div className="complaint-item" key={item.id}>
                    <h3>{item.name}</h3>
                    <p>Department: {item.department}</p>
                    <p>Total Assigned: {item.assigned_complaints}</p>
                    <p>Pending: {item.pending || 0}</p>
                    <p>In Progress: {item.in_progress || 0}</p>
                    <p>Resolved: {item.resolved || 0}</p>
                  </div>
                ))}
              </div>
            </section>
          )}

          {activePage === 'Analytics' && (
            <section>
              <h1>Analytics</h1>
              <p className="description">Complaint statistics and category analysis.</p>
              <Analytics complaints={complaints} />
            </section>
          )}

          {activePage === 'Feedback' && (
            <section>
              <h1>Feedback Management</h1>
              <p className="description">View submitted feedback and ratings.</p>

              {feedbackList.length === 0
                ? <div className="section"><p>No feedback available yet.</p></div>
                : feedbackList.map(item => (
                  <div className="complaint-item" key={item.id}>
                    <h3>{item.complaint_title}</h3>
                    <p>Student: {item.student_name || 'You'}</p>
                    <p>Email: {item.student_email || 'Not available'}</p>
                    <p>Rating: {item.rating}/5</p>
                    <p>Comment: {item.comment || 'No comment'}</p>
                    <p>Submitted: {item.created_at}</p>
                  </div>
                ))}
            </section>
          )}

          {activePage === 'Settings' && (
            <section className="section">
              <h1>Settings</h1>
              <p className="description">Change your account password.</p>

              <form className="complaint-form" onSubmit={changePassword}>
                <label>Current Password</label>
                <input
                  type="password"
                  required
                  value={passwordForm.old_password}
                  onChange={e => setPasswordForm({
                    ...passwordForm,
                    old_password: e.target.value
                  })}
                />

                <label>New Password</label>
                <input
                  type="password"
                  required
                  minLength="6"
                  value={passwordForm.new_password}
                  onChange={e => setPasswordForm({
                    ...passwordForm,
                    new_password: e.target.value
                  })}
                />

                <button className="submit-btn">Update Password</button>
              </form>
            </section>
          )}

          {historyComplaint && (
            <div className="section">
              <div className="complaint-heading">
                <h2>Complaint #{historyComplaint} - Status History</h2>
                <button
                  className="secondary-btn"
                  onClick={() => {
                    setHistoryComplaint(null)
                    setHistory([])
                  }}
                >
                  Close History
                </button>
              </div>

              {history.map(item => (
                <div className="complaint-item history-entry" key={item.id}>
                  <h3>{item.new_status || item.status}</h3>
                  <p>Previous Status: {item.old_status || 'Initial Status'}</p>
                  <p>Updated At: {item.changed_at}</p>
                  <p>Updated By: {item.changed_by_name || 'System'}</p>
                </div>
              ))}
            </div>
          )}

          {selectedFeedbackComplaint && (
            <div className="section">
              <h2>Submit Feedback</h2>
              <form className="complaint-form" onSubmit={submitFeedback}>
                <label>Rating</label>
                <select
                  value={feedbackForm.rating}
                  onChange={e => setFeedbackForm({
                    ...feedbackForm,
                    rating: Number(e.target.value)
                  })}
                >
                  <option value={5}>5 - Excellent</option>
                  <option value={4}>4 - Very Good</option>
                  <option value={3}>3 - Good</option>
                  <option value={2}>2 - Fair</option>
                  <option value={1}>1 - Poor</option>
                </select>

                <label>Comment</label>
                <textarea
                  rows="4"
                  value={feedbackForm.comment}
                  onChange={e => setFeedbackForm({
                    ...feedbackForm,
                    comment: e.target.value
                  })}
                  placeholder="Share your feedback"
                />

                <button className="submit-btn">Submit Feedback</button>
                <button
                  type="button"
                  className="secondary-btn"
                  onClick={() => setSelectedFeedbackComplaint(null)}
                >
                  Cancel
                </button>
              </form>
            </div>
          )}
        </div>
      </main>
    </div>
  )
}

export default App

