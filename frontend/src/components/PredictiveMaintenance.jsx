
import { useMemo } from "react";

function PredictiveMaintenance() {
  const maintenanceData = [
    {
      facility: "Computer Lab",
      issue: "Computer / Hardware",
      complaints: 18,
      resolved: 12,
      lastIssue: "2 days ago"
    },
    {
      facility: "Washroom",
      issue: "Water Leakage",
      complaints: 14,
      resolved: 8,
      lastIssue: "1 day ago"
    },
    {
      facility: "Library",
      issue: "Electrical",
      complaints: 6,
      resolved: 5,
      lastIssue: "8 days ago"
    },
    {
      facility: "Classrooms",
      issue: "Furniture",
      complaints: 9,
      resolved: 6,
      lastIssue: "3 days ago"
    },
    {
      facility: "Cafeteria",
      issue: "Cleanliness",
      complaints: 4,
      resolved: 4,
      lastIssue: "12 days ago"
    }
  ];

  const getRisk = (item) => {
    if (item.complaints >= 14) {
      return { label: "High Risk", color: "#dc2626", background: "#fee2e2" };
    }

    if (item.complaints >= 8) {
      return { label: "Medium Risk", color: "#d97706", background: "#fef3c7" };
    }

    return { label: "Low Risk", color: "#15803d", background: "#dcfce7" };
  };

  const summary = useMemo(() => {
    return maintenanceData.reduce(
      (result, item) => {
        const risk = getRisk(item).label;
        result[risk] += 1;
        return result;
      },
      { "High Risk": 0, "Medium Risk": 0, "Low Risk": 0 }
    );
  }, []);

  return (
    <div className="lost-found-page">
      <div className="lf-banner">
        <div>
          <span className="lf-badge">SMART CAMPUS FEATURE</span>
          <h1>Predictive Maintenance</h1>
          <p>Identify campus facilities that may need attention.</p>
        </div>
        <div style={{ fontSize: "48px" }}>📊</div>
      </div>

      <div className="lf-stats">
        <div className="lf-stat">
          <span>High Risk</span>
          <h2 style={{ color: "#dc2626" }}>{summary["High Risk"]}</h2>
        </div>
        <div className="lf-stat">
          <span>Medium Risk</span>
          <h2 style={{ color: "#d97706" }}>{summary["Medium Risk"]}</h2>
        </div>
        <div className="lf-stat">
          <span>Low Risk</span>
          <h2 style={{ color: "#15803d" }}>{summary["Low Risk"]}</h2>
        </div>
      </div>

      <div className="lf-form-card">
        <h2>Facility Maintenance Analysis</h2>
        <p>Sample complaint trends and suggested maintenance priorities.</p>

        <div className="lf-items">
          {maintenanceData.map((item) => {
            const risk = getRisk(item);
            const percentage = Math.round(
              (item.resolved / item.complaints) * 100
            );

            return (
              <div className="lf-item" key={item.facility}>
                <div
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    gap: "12px",
                    flexWrap: "wrap"
                  }}
                >
                  <div>
                    <h3>{item.facility}</h3>
                    <p>{item.issue}</p>
                  </div>

                  <span
                    style={{
                      color: risk.color,
                      background: risk.background,
                      padding: "6px 12px",
                      borderRadius: "20px",
                      height: "fit-content",
                      fontSize: "12px",
                      fontWeight: 700
                    }}
                  >
                    {risk.label}
                  </span>
                </div>

                <div style={{ marginTop: "16px" }}>
                  <p>Total Complaints: <strong>{item.complaints}</strong></p>
                  <p>Resolved: <strong>{item.resolved}</strong></p>
                  <p>Last Reported: <strong>{item.lastIssue}</strong></p>

                  <div
                    style={{
                      height: "8px",
                      background: "#e2e8f0",
                      borderRadius: "20px",
                      overflow: "hidden",
                      marginTop: "12px"
                    }}
                  >
                    <div
                      style={{
                        width: `${percentage}%`,
                        height: "100%",
                        background: "#2563eb",
                        borderRadius: "20px"
                      }}
                    />
                  </div>

                  <p style={{ fontSize: "12px", marginTop: "6px" }}>
                    Resolution Rate: {percentage}%
                  </p>
                </div>

                <div
                  style={{
                    marginTop: "12px",
                    padding: "12px",
                    background: "#f8fafc",
                    borderRadius: "8px",
                    color: "#334155",
                    fontSize: "13px"
                  }}
                >
                  <strong>Suggested Action:</strong>{" "}
                  {risk.label === "High Risk"
                    ? "Prioritize inspection and schedule maintenance."
                    : risk.label === "Medium Risk"
                    ? "Monitor the facility and plan preventive maintenance."
                    : "Continue routine monitoring."}
                </div>
              </div>
            );
          })}
        </div>

        <p style={{ color: "#64748b", fontSize: "12px", marginTop: "18px" }}>
          Prototype: Risk levels are rule-based and use sample data. This is
          not a trained machine-learning prediction model.
        </p>
      </div>
    </div>
  );
}

export default PredictiveMaintenance;
