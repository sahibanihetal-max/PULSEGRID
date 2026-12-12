
function Analytics({ complaints }) {
  const total = complaints.length

  const pending = complaints.filter(
    item => item.status === 'Pending'
  ).length

  const inProgress = complaints.filter(
    item => item.status === 'In Progress'
  ).length

  const resolved = complaints.filter(
    item => item.status === 'Resolved'
  ).length

  const categories = {}

  complaints.forEach(item => {
    categories[item.category] =
      (categories[item.category] || 0) + 1
  })

  const categoryData = Object.entries(categories)

  function getPercentage(value) {
    return total === 0 ? 0 : (value / total) * 100
  }

  return (
    <div className="analytics-container">

      <div className="analytics-summary">
        <div className="analytics-card">
          <h3>Total Complaints</h3>
          <p>{total}</p>
        </div>

        <div className="analytics-card">
          <h3>Pending</h3>
          <p>{pending}</p>
        </div>

        <div className="analytics-card">
          <h3>In Progress</h3>
          <p>{inProgress}</p>
        </div>

        <div className="analytics-card">
          <h3>Resolved</h3>
          <p>{resolved}</p>
        </div>
      </div>

      <div className="analytics-section">
        <h2>Complaint Status Distribution</h2>

        {total === 0 ? (
          <p>No complaint data available yet.</p>
        ) : (
          <>
            <div className="chart-row">
              <span>Pending</span>
              <div className="bar-background">
                <div
                  className="bar pending-bar"
                  style={{ width: `${getPercentage(pending)}%` }}
                />
              </div>
              <strong>{pending}</strong>
            </div>

            <div className="chart-row">
              <span>In Progress</span>
              <div className="bar-background">
                <div
                  className="bar progress-bar"
                  style={{ width: `${getPercentage(inProgress)}%` }}
                />
              </div>
              <strong>{inProgress}</strong>
            </div>

            <div className="chart-row">
              <span>Resolved</span>
              <div className="bar-background">
                <div
                  className="bar resolved-bar"
                  style={{ width: `${getPercentage(resolved)}%` }}
                />
              </div>
              <strong>{resolved}</strong>
            </div>
          </>
        )}
      </div>

      <div className="analytics-section">
        <h2>Category-wise Complaints</h2>

        {categoryData.length === 0 ? (
          <p>No category data available yet.</p>
        ) : (
          categoryData.map(([category, count]) => (
            <div className="chart-row" key={category}>
              <span>{category}</span>

              <div className="bar-background">
                <div
                  className="bar category-bar"
                  style={{ width: `${getPercentage(count)}%` }}
                />
              </div>

              <strong>{count}</strong>
            </div>
          ))
        )}
      </div>

    </div>
  )
}

export default Analytics
