
function Analytics({ complaints = [] }) {
  const safeComplaints = Array.isArray(complaints) ? complaints : []

  const total = safeComplaints.length

  const pending = safeComplaints.filter(
    item => item.status === 'Pending'
  ).length

  const inProgress = safeComplaints.filter(
    item => item.status === 'In Progress'
  ).length

  const resolved = safeComplaints.filter(
    item => item.status === 'Resolved'
  ).length

  const categories = {}

  safeComplaints.forEach(item => {
    const category = item.category || 'Other'
    categories[category] = (categories[category] || 0) + 1
  })

  const categoryData = Object.entries(categories).sort(
    (a, b) => b[1] - a[1]
  )

  const getPercentage = value => {
    return total === 0 ? 0 : Math.round((value / total) * 100)
  }

  const statusCards = [
    {
      title: 'Total Complaints',
      value: total,
      description: 'All reported issues',
      className: 'total'
    },
    {
      title: 'Pending',
      value: pending,
      description: `${getPercentage(pending)}% of total complaints`,
      className: 'pending'
    },
    {
      title: 'In Progress',
      value: inProgress,
      description: `${getPercentage(inProgress)}% of total complaints`,
      className: 'progress'
    },
    {
      title: 'Resolved',
      value: resolved,
      description: `${getPercentage(resolved)}% of total complaints`,
      className: 'resolved'
    }
  ]

  const statusRows = [
    { label: 'Pending', value: pending, className: 'pending-bar' },
    { label: 'In Progress', value: inProgress, className: 'progress-bar' },
    { label: 'Resolved', value: resolved, className: 'resolved-bar' }
  ]

  return (
    <div className="analytics-container">

      <div className="page-heading">
        <h1>Analytics Overview</h1>
        <p>Monitor campus complaints and track resolution performance.</p>
      </div>

      {/* SUMMARY CARDS */}

      <div className="analytics-summary">
        {statusCards.map(card => (
          <div
            className={`analytics-card analytics-${card.className}`}
            key={card.title}
          >
            <h3>{card.title}</h3>
            <p>{card.value}</p>
            <span>{card.description}</span>
          </div>
        ))}
      </div>

      {/* STATUS DISTRIBUTION */}

      <div className="analytics-section">
        <div className="analytics-section-heading">
          <div>
            <h2>Complaint Status Distribution</h2>
            <p>Overview of current complaint progress</p>
          </div>
          <span className="analytics-total">{total} Total</span>
        </div>

        {total === 0 ? (
          <div className="analytics-empty">
            <h3>No complaint data available</h3>
            <p>Complaint statistics will appear here when issues are reported.</p>
          </div>
        ) : (
          statusRows.map(row => (
            <div className="chart-row" key={row.label}>
              <span>{row.label}</span>

              <div
                className="bar-background"
                role="progressbar"
                aria-label={`${row.label} complaints`}
                aria-valuenow={getPercentage(row.value)}
                aria-valuemin="0"
                aria-valuemax="100"
              >
                <div
                  className={`bar ${row.className}`}
                  style={{ width: `${getPercentage(row.value)}%` }}
                />
              </div>

              <strong>
                {row.value} ({getPercentage(row.value)}%)
              </strong>
            </div>
          ))
        )}
      </div>

      {/* CATEGORY DISTRIBUTION */}

      <div className="analytics-section">
        <div className="analytics-section-heading">
          <div>
            <h2>Category-wise Complaints</h2>
            <p>Understand which campus areas need attention.</p>
          </div>
        </div>

        {categoryData.length === 0 ? (
          <div className="analytics-empty">
            <h3>No categories available</h3>
            <p>Category statistics will appear once complaints are submitted.</p>
          </div>
        ) : (
          categoryData.map(([category, count]) => (
            <div className="chart-row" key={category}>
              <span>{category}</span>

              <div
                className="bar-background"
                role="progressbar"
                aria-label={`${category} complaints`}
                aria-valuenow={getPercentage(count)}
                aria-valuemin="0"
                aria-valuemax="100"
              >
                <div
                  className="bar category-bar"
                  style={{ width: `${getPercentage(count)}%` }}
                />
              </div>

              <strong>{count} ({getPercentage(count)}%)</strong>
            </div>
          ))
        )}
      </div>

    </div>
  )
}

export default Analytics
