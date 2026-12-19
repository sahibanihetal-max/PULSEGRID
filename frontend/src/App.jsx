
import { useEffect, useState } from 'react'
import './App.css'

import Analytics from './components/Analytics'
import LostFound from './components/LostFound'
import CampusEvents from './components/CampusEvents'
import ResourceBooking from './components/ResourceBooking'
import StudentSuggestions from './components/StudentSuggestions'
import GreenCampus from './components/GreenCampus'
import CampusMap from './components/CampusMap'
import QRReporting from './components/QRReporting'
import AICampusAssistant from './components/AICampusAssistant.jsx'
import PredictiveMaintenance from './components/PredictiveMaintenance'
import HelpSupport from './components/HelpSupport'

const API = 'https://pulsegrid-1-sr6i.onrender.com'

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

function App() {
  const [token, setToken] = useState(
    localStorage.getItem('pulsegrid_token') || ''
  )

  const [user, setUser] = useState(() => {
    try {
      return JSON.parse(
        localStorage.getItem('pulsegrid_user') || 'null'
      )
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

  const [selectedFeedbackComplaint, setSelectedFeedbackComplaint] =
    useState(null)

  // API HELPER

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

    const contentType =
      response.headers.get('content-type') || ''

    const data = contentType.includes('application/json')
      ? await response.json()
      : null

    if (!response.ok) {
      throw new Error(
        data?.message || 'Something went wrong'
      )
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

  // AUTHENTICATION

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

      setBackend(
        data.backend || data.status || 'Connected'
      )
    } catch {
      setBackend('Disconnected')
    }
  }

  // DATA LOADING

  async function loadComplaints() {
    const params = new URLSearchParams()

    if (search.trim()) params.set('q', search)
    if (filterStatus !== 'All') {
      params.set('status', filterStatus)
    }
    if (filterPriority !== 'All') {
      params.set('priority', filterPriority)
    }
    if (filterCategory !== 'All') {
      params.set('category', filterCategory)
    }

    const data = await api(
      `/api/complaints?${params.toString()}`
    )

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
    if (
      user?.role === 'Admin' ||
      user?.role === 'Student'
    ) {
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
      loadComplaints()
    }
  }, [search, filterStatus, filterPriority, filterCategory])

  // LOGIN AND REGISTER

  async function handleAuth(event) {
    event.preventDefault()
    setLoading(true)
    setError('')
    setMessage('')

    try {
      const endpoint =
        authMode === 'login'
          ? '/api/auth/login'
          : '/api/auth/register'

      const payload =
        authMode === 'login'
          ? {
              email: authForm.email,
              password: authForm.password
            }
          : authForm

      const data = await api(endpoint, {
        method: 'POST',
        body: JSON.stringify(payload)
      })

      const newToken = data.token
      const newUser = data.user

      localStorage.setItem('pulsegrid_token', newToken)
      localStorage.setItem(
        'pulsegrid_user',
        JSON.stringify(newUser)
      )

      setToken(newToken)
      setUser(newUser)
      setActivePage('Overview')
      showMessage('Welcome to PULSEGRID!')
    } catch (err) {
      showError(err.message)
    } finally {
      setLoading(false)
    }
  }

  // COMPLAINT SUBMISSION

  async function submitComplaint(event) {
    event.preventDefault()
    setLoading(true)

    try {
      const formData = new FormData()

      formData.append('title', complaintForm.title)
      formData.append('category', complaintForm.category)
      formData.append('location', complaintForm.location)
      formData.append(
        'description',
        complaintForm.description
      )
      formData.append('priority', complaintForm.priority)

      if (complaintForm.attachment) {
        formData.append(
          'attachment',
          complaintForm.attachment
        )
      }

      await api('/api/complaints', {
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

      showMessage('Complaint submitted successfully!')
      setActivePage('My Complaints')
      await refreshData()
    } catch (err) {
      showError(err.message)
    } finally {
      setLoading(false)
    }
  }

  // COMPLAINT STATUS UPDATE

  async function updateComplaintStatus(id, status) {
    try {
      await api(`/api/complaints/${id}/status`, {
        method: 'PUT',
        body: JSON.stringify({ status })
      })

      showMessage('Complaint status updated!')
      await refreshData()
    } catch (err) {
      showError(err.message)
    }
  }

  // STAFF MANAGEMENT

  async function addStaff(event) {
    event.preventDefault()
    setLoading(true)

    try {
      await api('/api/staff', {
        method: 'POST',
        body: JSON.stringify(staffForm)
      })

      setStaffForm({
        name: '',
        email: '',
        password: '',
        department: ''
      })

      showMessage('Staff member added successfully!')
      await loadStaff()
    } catch (err) {
      showError(err.message)
    } finally {
      setLoading(false)
    }
  }

  async function deleteStaff(id) {
    if (!window.confirm('Delete this staff member?')) {
      return
    }

    try {
      await api(`/api/staff/${id}`, {
        method: 'DELETE'
      })

      showMessage('Staff member deleted!')
      await loadStaff()
    } catch (err) {
      showError(err.message)
    }
  }

  // FEEDBACK

  async function submitFeedback(event) {
    event.preventDefault()
    setLoading(true)

    try {
      await api('/api/feedback', {
        method: 'POST',
        body: JSON.stringify(feedbackForm)
      })

      setFeedbackForm({
        rating: 5,
        comment: ''
      })

      showMessage('Thank you for your feedback!')
      await loadFeedback()
    } catch (err) {
      showError(err.message)
    } finally {
      setLoading(false)
    }
  }

  // PASSWORD CHANGE

  async function changePassword(event) {
    event.preventDefault()
    setLoading(true)

    try {
      await api('/api/auth/change-password', {
        method: 'POST',
        body: JSON.stringify(passwordForm)
      })

      setPasswordForm({
        old_password: '',
        new_password: ''
      })

      showMessage('Password changed successfully!')
    } catch (err) {
      showError(err.message)
    } finally {
      setLoading(false)
    }
  }

  // COMPLAINT HISTORY

  async function viewHistory(complaint) {
    try {
      const data = await api(
        `/api/complaints/${complaint.id}/history`
      )

      setHistory(data)
      setHistoryComplaint(complaint)
    } catch (err) {
      showError(err.message)
    }
  }

  // ATTACHMENT VIEW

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
        throw new Error('Attachment could not be opened')
      }

      const blob = await response.blob()
      const url = URL.createObjectURL(blob)

      window.open(url, '_blank')
    } catch (err) {
      showError(err.message)
    }
  }

  // NAVIGATION MENU

  const menuItems = {
    Admin: [
      { name: 'Overview', icon: '▦' },
      { name: 'Report an Issue', icon: '＋' },
      { name: 'My Complaints', icon: '▤' },
      { name: 'Staff Management', icon: '♙' },
      { name: 'Analytics', icon: '▥' },
      { name: 'Feedback', icon: '☆' },
      { name: 'Lost & Found', icon: '⌕' },
      { name: 'Campus Events', icon: '▣' },
      { name: 'Resource Booking', icon: '▦' },
      { name: 'Student Suggestions', icon: '✧' },
      { name: 'Green Campus', icon: '♧' },
      { name: 'Campus Map', icon: '⌖' },
      { name: 'QR Reporting', icon: '▦' },
      { name: 'AI Assistant', icon: '✦' },
      { name: 'Predictive Maintenance', icon: '⌁' },
      { name: 'Help & Support', icon: '?' },
      { name: 'Settings', icon: '⚙' }
    ],

    Staff: [
      { name: 'Overview', icon: '▦' },
      { name: 'My Complaints', icon: '▤' },
      { name: 'Analytics', icon: '▥' },
      { name: 'Campus Events', icon: '▣' },
      { name: 'Green Campus', icon: '♧' },
      { name: 'Campus Map', icon: '⌖' },
      { name: 'Predictive Maintenance', icon: '⌁' },
      { name: 'Help & Support', icon: '?' },
      { name: 'Settings', icon: '⚙' }
    ],

    Student: [
      { name: 'Overview', icon: '▦' },
      { name: 'Report an Issue', icon: '＋' },
      { name: 'My Complaints', icon: '▤' },
      { name: 'Feedback', icon: '☆' },
      { name: 'Lost & Found', icon: '⌕' },
      { name: 'Campus Events', icon: '▣' },
      { name: 'Resource Booking', icon: '▦' },
      { name: 'Student Suggestions', icon: '✧' },
      { name: 'Green Campus', icon: '♧' },
      { name: 'Campus Map', icon: '⌖' },
      { name: 'QR Reporting', icon: '▦' },
      { name: 'AI Assistant', icon: '✦' },
      { name: 'Help & Support', icon: '?' },
      { name: 'Settings', icon: '⚙' }
    ]
  }

  const currentMenu =
    menuItems[user?.role] || menuItems.Student

  function navigateTo(page) {
    setActivePage(page)
    setMessage('')
    setError('')
  }

  // AUTHENTICATION SCREEN

  if (!token || !user) {
    return (
      <div className="auth-page">
        <div className="auth-card">
          <div className="auth-logo">P</div>

          <h1>PULSEGRID</h1>
          <p>Intelligent Campus Operations Platform</p>

          <div className="auth-tabs">
            <button
              className={authMode === 'login' ? 'active' : ''}
              onClick={() => setAuthMode('login')}
            >
              Login
            </button>

            <button
              className={authMode === 'register' ? 'active' : ''}
              onClick={() => setAuthMode('register')}
            >
              Register
            </button>
          </div>

          <form onSubmit={handleAuth}>
            {authMode === 'register' && (
              <div className="form-group">
                <label>Full Name</label>
                <input
                  type="text"
                  placeholder="Enter your name"
                  value={authForm.name}
                  onChange={(e) =>
                    setAuthForm({
                      ...authForm,
                      name: e.target.value
                    })
                  }
                  required
                />
              </div>
            )}

            <div className="form-group">
              <label>Email Address</label>
              <input
                type="email"
                placeholder="Enter your email"
                value={authForm.email}
                onChange={(e) =>
                  setAuthForm({
                    ...authForm,
                    email: e.target.value
                  })
                }
                required
              />
            </div>

            <div className="form-group">
              <label>Password</label>
              <input
                type="password"
                placeholder="Enter your password"
                value={authForm.password}
                onChange={(e) =>
                  setAuthForm({
                    ...authForm,
                    password: e.target.value
                  })
                }
                required
              />
            </div>

            {error && <div className="alert error">{error}</div>}

            {message && (
              <div className="alert success">{message}</div>
            )}

            <button
              type="submit"
              className="primary-btn"
              disabled={loading}
            >
              {loading
                ? 'Please wait...'
                : authMode === 'login'
                  ? 'Login to PULSEGRID'
                  : 'Create Account'}
            </button>
          </form>

          <div className="auth-footer">
            Secure Campus Management System
          </div>
        </div>
      </div>
    )
  }

  // MAIN APPLICATION LAYOUT

  return (
    <div className="app-shell">

      {/* SIDEBAR */}

      <aside className="sidebar">
        <div className="sidebar-brand">
          <div className="brand-icon">P</div>

          <div>
            <h2>PULSEGRID</h2>
            <span>Campus Operations</span>
          </div>
        </div>

        <div className="sidebar-section-title">
          MAIN MENU
        </div>

        <nav className="sidebar-menu">
          {currentMenu.map((item) => (
            <button
              key={item.name}
              className={
                activePage === item.name
                  ? 'sidebar-link active'
                  : 'sidebar-link'
              }
              onClick={() => navigateTo(item.name)}
            >
              <span className="menu-icon">{item.icon}</span>
              <span>{item.name}</span>
            </button>
          ))}
        </nav>

        <div className="sidebar-bottom">
          <div className="sidebar-user">
            <div className="user-avatar">
              {(user.name || 'U').charAt(0).toUpperCase()}
            </div>

            <div className="user-info">
              <strong>{user.name || 'User'}</strong>
              <span>{user.role || 'Student'}</span>
            </div>
          </div>

          <button
            className="logout-btn"
            onClick={logout}
          >
            ↪ Logout
          </button>
        </div>
      </aside>

      {/* MAIN CONTENT AREA */}

      <main className="main-area">

        <header className="topbar">
          <div>
            <h2>{activePage}</h2>
            <p>Welcome back, {user.name || 'User'}!</p>
          </div>

          <div className="topbar-right">
            <div className="system-status">
              <span className={
                backend === 'Disconnected'
                  ? 'status-dot offline'
                  : 'status-dot'
              }></span>

              {backend === 'Disconnected'
                ? 'Backend Disconnected'
                : 'System Connected'}
            </div>

            <div className="topbar-avatar">
              {(user.name || 'U').charAt(0).toUpperCase()}
            </div>
          </div>
        </header>

        <section className="page-content">
          {message && (
            <div className="alert success">
              {message}
            </div>
          )}

          {error && (
            <div className="alert error">
              {error}
            </div>
          )}

          {/* OVERVIEW PAGE */}

          {activePage === 'Overview' && (
            <div className="dashboard-page">
              <div className="welcome-banner">
                <div>
                  <h1>Campus Overview</h1>
                  <p>
                    Monitor campus activities and manage operations
                    from one place.
                  </p>
                </div>
                <div className="welcome-icon">🏫</div>
              </div>

              <div className="stat-grid">
                <div className="stat-card">
                  <span>Total Complaints</span>
                  <h2>{dashboard.total || 0}</h2>
                  <small>All reported issues</small>
                </div>

                <div className="stat-card">
                  <span>Pending</span>
                  <h2>{dashboard.pending || 0}</h2>
                  <small>Awaiting action</small>
                </div>

                <div className="stat-card">
                  <span>In Progress</span>
                  <h2>{dashboard.in_progress || 0}</h2>
                  <small>Currently being handled</small>
                </div>

                <div className="stat-card">
                  <span>Resolved</span>
                  <h2>{dashboard.resolved || 0}</h2>
                  <small>Successfully completed</small>
                </div>

                <div className="stat-card">
                  <span>Critical Issues</span>
                  <h2>{dashboard.critical || 0}</h2>
                  <small>High priority complaints</small>
                </div>
              </div>

              <div className="content-card">
                <div className="section-heading">
                  <div>
                    <h2>Recent Complaints</h2>
                    <p>Latest campus issues reported</p>
                  </div>

                  <button
                    className="secondary-btn"
                    onClick={() => navigateTo('My Complaints')}
                  >
                    View All
                  </button>
                </div>

                {complaints.length === 0 ? (
                  <div className="empty-state">
                    <div>📋</div>
                    <h3>No complaints available</h3>
                    <p>New complaints will appear here.</p>
                  </div>
                ) : (
                  <div className="complaint-list">
                    {complaints.slice(0, 5).map((item) => (
                      <div
                        className="complaint-row"
                        key={item.id}
                      >
                        <div>
                          <strong>{item.title}</strong>
                          <p>
                            {item.category} • {item.location}
                          </p>
                        </div>

                        <span className="status-badge">
                          {item.status}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* REPORT AN ISSUE PAGE */}

          {activePage === 'Report an Issue' && (
            <div className="content-card">
              <div className="section-heading">
                <div>
                  <h2>Report a Campus Issue</h2>
                  <p>
                    Submit an issue so the responsible team can review it.
                  </p>
                </div>
              </div>

              <form onSubmit={submitComplaint}>
                <div className="form-grid">
                  <div className="form-group">
                    <label>Issue Title</label>
                    <input
                      type="text"
                      placeholder="e.g. Wi-Fi not working"
                      value={complaintForm.title}
                      onChange={(e) =>
                        setComplaintForm({
                          ...complaintForm,
                          title: e.target.value
                        })
                      }
                      required
                    />
                  </div>

                  <div className="form-group">
                    <label>Category</label>
                    <select
                      value={complaintForm.category}
                      onChange={(e) =>
                        setComplaintForm({
                          ...complaintForm,
                          category: e.target.value
                        })
                      }
                    >
                      {categories.map((category) => (
                        <option key={category} value={category}>
                          {category}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="form-group">
                    <label>Location</label>
                    <input
                      type="text"
                      placeholder="Enter campus location"
                      value={complaintForm.location}
                      onChange={(e) =>
                        setComplaintForm({
                          ...complaintForm,
                          location: e.target.value
                        })
                      }
                      required
                    />
                  </div>

                  <div className="form-group">
                    <label>Priority</label>
                    <select
                      value={complaintForm.priority}
                      onChange={(e) =>
                        setComplaintForm({
                          ...complaintForm,
                          priority: e.target.value
                        })
                      }
                    >
                      <option>Low</option>
                      <option>Medium</option>
                      <option>High</option>
                      <option>Critical</option>
                    </select>
                  </div>

                  <div className="form-group full-width">
                    <label>Description</label>
                    <textarea
                      rows="5"
                      placeholder="Describe the issue in detail..."
                      value={complaintForm.description}
                      onChange={(e) =>
                        setComplaintForm({
                          ...complaintForm,
                          description: e.target.value
                        })
                      }
                      required
                    />
                  </div>

                  <div className="form-group full-width">
                    <label>Attachment (optional)</label>
                    <input
                      type="file"
                      accept="image/*,.pdf"
                      onChange={(e) =>
                        setComplaintForm({
                          ...complaintForm,
                          attachment: e.target.files?.[0] || null
                        })
                      }
                    />
                  </div>
                </div>

                <button
                  className="primary-btn"
                  type="submit"
                  disabled={loading}
                >
                  {loading ? 'Submitting...' : 'Submit Complaint'}
                </button>
              </form>
            </div>
          )}

          {/* MY COMPLAINTS PAGE */}

          {activePage === 'My Complaints' && (
            <div className="content-card">
              <div className="section-heading">
                <div>
                  <h2>Complaint Management</h2>
                  <p>Search and track campus complaints.</p>
                </div>

                <button
                  className="primary-btn"
                  onClick={() => navigateTo('Report an Issue')}
                >
                  + Report Issue
                </button>
              </div>

              <div className="filter-bar">
                <input
                  type="search"
                  placeholder="Search complaints..."
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                />

                <select
                  value={filterStatus}
                  onChange={(e) => setFilterStatus(e.target.value)}
                >
                  <option>All</option>
                  <option>Pending</option>
                  <option>In Progress</option>
                  <option>Resolved</option>
                </select>

                <select
                  value={filterPriority}
                  onChange={(e) => setFilterPriority(e.target.value)}
                >
                  <option>All</option>
                  <option>Low</option>
                  <option>Medium</option>
                  <option>High</option>
                  <option>Critical</option>
                </select>

                <select
                  value={filterCategory}
                  onChange={(e) => setFilterCategory(e.target.value)}
                >
                  <option>All</option>
                  {categories.map((category) => (
                    <option key={category}>{category}</option>
                  ))}
                </select>
              </div>

              {complaints.length === 0 ? (
                <div className="empty-state">
                  <div>📭</div>
                  <h3>No complaints found</h3>
                  <p>Try changing your filters or report a new issue.</p>
                </div>
              ) : (
                <div className="complaint-list">
                  {complaints.map((item) => (
                    <div
                      className="complaint-card"
                      key={item.id}
                    >
                      <div className="complaint-card-top">
                        <div>
                          <h3>{item.title}</h3>
                          <p>
                            {item.category} • {item.location}
                          </p>
                        </div>

                        <span className="status-badge">
                          {item.status}
                        </span>
                      </div>

                      <p>{item.description}</p>

                      <div className="complaint-meta">
                        <span>
                          Priority: {item.priority || 'Medium'}
                        </span>

                        <span>
                          Complaint ID: {item.id}
                        </span>
                      </div>

                      <div className="complaint-actions">
                        <button
                          className="secondary-btn"
                          onClick={() => viewHistory(item)}
                        >
                          View History
                        </button>

                        {item.attachment && (
                          <button
                            className="secondary-btn"
                            onClick={() => viewAttachment(item.id)}
                          >
                            View Attachment
                          </button>
                        )}

                        {user.role === 'Admin' && (
                          <select
                            value={item.status || 'Pending'}
                            onChange={(e) =>
                              updateComplaintStatus(
                                item.id,
                                e.target.value
                              )
                            }
                          >
                            <option>Pending</option>
                            <option>In Progress</option>
                            <option>Resolved</option>
                          </select>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* STAFF MANAGEMENT */}

          {activePage === 'Staff Management' && (
            <div className="content-card">
              <div className="section-heading">
                <div>
                  <h2>Staff Management</h2>
                  <p>Manage campus staff members.</p>
                </div>
              </div>

              <form onSubmit={addStaff}>
                <div className="form-grid">
                  <div className="form-group">
                    <label>Staff Name</label>
                    <input
                      value={staffForm.name}
                      onChange={(e) =>
                        setStaffForm({
                          ...staffForm,
                          name: e.target.value
                        })
                      }
                      placeholder="Enter staff name"
                      required
                    />
                  </div>

                  <div className="form-group">
                    <label>Email</label>
                    <input
                      type="email"
                      value={staffForm.email}
                      onChange={(e) =>
                        setStaffForm({
                          ...staffForm,
                          email: e.target.value
                        })
                      }
                      placeholder="Enter email"
                      required
                    />
                  </div>

                  <div className="form-group">
                    <label>Password</label>
                    <input
                      type="password"
                      value={staffForm.password}
                      onChange={(e) =>
                        setStaffForm({
                          ...staffForm,
                          password: e.target.value
                        })
                      }
                      placeholder="Create password"
                      required
                    />
                  </div>

                  <div className="form-group">
                    <label>Department</label>
                    <input
                      value={staffForm.department}
                      onChange={(e) =>
                        setStaffForm({
                          ...staffForm,
                          department: e.target.value
                        })
                      }
                      placeholder="e.g. IT Department"
                      required
                    />
                  </div>
                </div>

                <button
                  className="primary-btn"
                  type="submit"
                  disabled={loading}
                >
                  Add Staff Member
                </button>
              </form>

              <div className="section-heading">
                <h2>Staff Directory</h2>
              </div>

              {staffMembers.length === 0 ? (
                <div className="empty-state">
                  <h3>No staff members found</h3>
                </div>
              ) : (
                <div className="complaint-list">
                  {staffMembers.map((staff) => (
                    <div className="complaint-row" key={staff.id}>
                      <div>
                        <strong>{staff.name}</strong>
                        <p>{staff.email}</p>
                        <small>{staff.department}</small>
                      </div>

                      <button
                        className="secondary-btn"
                        onClick={() => deleteStaff(staff.id)}
                      >
                        Delete
                      </button>
                    </div>
                  ))}
                </div>
              )}

              {workload.length > 0 && (
                <div className="content-card">
                  <h2>Staff Workload</h2>
                  {workload.map((item, index) => (
                    <div className="complaint-row" key={index}>
                      <strong>
                        {item.name || item.staff_name || 'Staff'}
                      </strong>
                      <span>
                        {item.total || item.complaints || 0} complaints
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* ANALYTICS */}

          {activePage === 'Analytics' && (
            <div className="content-card">
              <h2>Campus Analytics</h2>
              <p>Complaint statistics and performance overview.</p>
              <Analytics complaints={complaints} />
            </div>
          )}

          {/* FEEDBACK */}

          {activePage === 'Feedback' && (
            <div className="content-card">
              <h2>Student Feedback</h2>
              <p>Share your experience with campus services.</p>

              <form onSubmit={submitFeedback}>
                <div className="form-group">
                  <label>Rating</label>
                  <select
                    value={feedbackForm.rating}
                    onChange={(e) =>
                      setFeedbackForm({
                        ...feedbackForm,
                        rating: Number(e.target.value)
                      })
                    }
                  >
                    <option value="5">5 - Excellent</option>
                    <option value="4">4 - Very Good</option>
                    <option value="3">3 - Good</option>
                    <option value="2">2 - Average</option>
                    <option value="1">1 - Needs Improvement</option>
                  </select>
                </div>

                <div className="form-group">
                  <label>Your Feedback</label>
                  <textarea
                    rows="4"
                    value={feedbackForm.comment}
                    onChange={(e) =>
                      setFeedbackForm({
                        ...feedbackForm,
                        comment: e.target.value
                      })
                    }
                    placeholder="Write your feedback..."
                    required
                  />
                </div>

                <button
                  type="submit"
                  className="primary-btn"
                  disabled={loading}
                >
                  Submit Feedback
                </button>
              </form>

              {user.role === 'Admin' && (
                <div className="content-card">
                  <h3>Received Feedback</h3>

                  {feedbackList.length === 0 ? (
                    <p>No feedback received yet.</p>
                  ) : (
                    feedbackList.map((item, index) => (
                      <div className="complaint-row" key={item.id || index}>
                        <div>
                          <strong>
                            Rating: {item.rating || 'N/A'} / 5
                          </strong>
                          <p>{item.comment || item.message}</p>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              )}
            </div>
          )}

          {/* LOST AND FOUND */}

          {activePage === 'Lost & Found' && <LostFound />}

          {/* CAMPUS EVENTS */}

          {activePage === 'Campus Events' && <CampusEvents />}

          {/* RESOURCE BOOKING */}

          {activePage === 'Resource Booking' && <ResourceBooking />}

          {/* STUDENT SUGGESTIONS */}

          {activePage === 'Student Suggestions' && <StudentSuggestions />}

          {/* GREEN CAMPUS */}

          {activePage === 'Green Campus' && <GreenCampus />}

          {/* CAMPUS MAP */}

          {activePage === 'Campus Map' && <CampusMap />}

          {/* QR REPORTING */}

          {activePage === 'QR Reporting' && <QRReporting />}

          {/* AI CAMPUS ASSISTANT */}

          {activePage === 'AI Assistant' && <AICampusAssistant />}

          {/* PREDICTIVE MAINTENANCE */}

          {activePage === 'Predictive Maintenance' && (
            <PredictiveMaintenance />
          )}

          {/* HELP AND SUPPORT */}

          {activePage === 'Help & Support' && <HelpSupport />}

          {/* SETTINGS */}

          {activePage === 'Settings' && (
            <div className="content-card">
              <h2>Account Settings</h2>
              <p>Manage your PULSEGRID account.</p>

              <div className="settings-profile">
                <div className="user-avatar large">
                  {(user.name || 'U').charAt(0).toUpperCase()}
                </div>

                <div>
                  <h3>{user.name}</h3>
                  <p>{user.email}</p>
                  <span>{user.role}</span>
                </div>
              </div>

              <div className="section-heading">
                <h3>Change Password</h3>
              </div>

              <form onSubmit={changePassword}>
                <div className="form-group">
                  <label>Current Password</label>
                  <input
                    type="password"
                    value={passwordForm.old_password}
                    onChange={(e) =>
                      setPasswordForm({
                        ...passwordForm,
                        old_password: e.target.value
                      })
                    }
                    required
                  />
                </div>

                <div className="form-group">
                  <label>New Password</label>
                  <input
                    type="password"
                    minLength="6"
                    value={passwordForm.new_password}
                    onChange={(e) =>
                      setPasswordForm({
                        ...passwordForm,
                        new_password: e.target.value
                      })
                    }
                    required
                  />
                </div>

                <button
                  type="submit"
                  className="primary-btn"
                  disabled={loading}
                >
                  Update Password
                </button>
              </form>

              <div className="section-heading">
                <h3>Account Actions</h3>
              </div>

              <button
                className="secondary-btn"
                onClick={logout}
              >
                Logout from PULSEGRID
              </button>
            </div>
          )}

          {/* COMPLAINT HISTORY POPUP */}

          {historyComplaint && (
            <div className="modal-overlay">
              <div className="modal-card">
                <div className="section-heading">
                  <div>
                    <h2>Complaint History</h2>
                    <p>{historyComplaint.title}</p>
                  </div>

                  <button
                    className="secondary-btn"
                    onClick={() => {
                      setHistoryComplaint(null)
                      setHistory([])
                    }}
                  >
                    Close
                  </button>
                </div>

                {history.length === 0 ? (
                  <p>No history available.</p>
                ) : (
                  history.map((item, index) => (
                    <div className="complaint-row" key={item.id || index}>
                      <div>
                        <strong>
                          {item.status || item.action || 'Update'}
                        </strong>
                        <p>
                          {item.description || item.message || ''}
                        </p>
                        <small>
                          {item.created_at || item.timestamp || ''}
                        </small>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          )}

        </section>

        <footer className="app-footer">
          <p>
            © 2026 PULSEGRID | Intelligent Campus Operations Platform
          </p>
        </footer>

      </main>
    </div>
  )
}

export default App
