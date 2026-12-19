
import { useState } from "react";

export default function GreenCampus() {
  const [reports, setReports] = useState(() => {
    try {
      return JSON.parse(
        localStorage.getItem("pulsegrid_green") || "[]"
      );
    } catch {
      return [];
    }
  });

  const [form, setForm] = useState({
    type: "Water Leakage",
    location: "",
    description: "",
  });

  const saveReports = (updated) => {
    setReports(updated);
    localStorage.setItem(
      "pulsegrid_green",
      JSON.stringify(updated)
    );
  };

  const submitReport = (e) => {
    e.preventDefault();

    saveReports([
      {
        ...form,
        id: crypto.randomUUID(),
        status: "Reported",
        date: new Date().toLocaleDateString(),
      },
      ...reports,
    ]);

    setForm({
      type: "Water Leakage",
      location: "",
      description: "",
    });
  };

  const updateStatus = (id) => {
    saveReports(
      reports.map((report) =>
        report.id === id
          ? { ...report, status: "Resolved" }
          : report
      )
    );
  };

  const types = [
    "Water Leakage",
    "Electricity Wastage",
    "Waste Management",
    "Cleanliness",
    "Tree Plantation",
    "Other",
  ];

  return (
    <div className="lost-found-page">
      <div className="lf-banner">
        <h1>Green Campus Monitoring</h1>
        <p>
          Building a cleaner, greener and more sustainable campus.
        </p>
      </div>

      <div className="lf-stats">
        <div className="lf-stat">
          <span>Total Green Reports</span>
          <h2>{reports.length}</h2>
        </div>

        <div className="lf-stat">
          <span>Water Issues</span>
          <h2>
            {reports.filter(
              (r) => r.type === "Water Leakage"
            ).length}
          </h2>
        </div>

        <div className="lf-stat">
          <span>Electricity Issues</span>
          <h2>
            {reports.filter(
              (r) => r.type === "Electricity Wastage"
            ).length}
          </h2>
        </div>

        <div className="lf-stat">
          <span>Resolved Reports</span>
          <h2>
            {reports.filter(
              (r) => r.status === "Resolved"
            ).length}
          </h2>
        </div>
      </div>

      <div className="lf-form-card">
        <h2>Report a Sustainability Issue</h2>

        <form className="lf-form" onSubmit={submitReport}>
          <label>Issue Category</label>

          <select
            value={form.type}
            onChange={(e) =>
              setForm({ ...form, type: e.target.value })
            }
          >
            {types.map((type) => (
              <option key={type}>{type}</option>
            ))}
          </select>

          <label>Campus Location</label>
          <input
            placeholder="Example: Near Library"
            value={form.location}
            onChange={(e) =>
              setForm({ ...form, location: e.target.value })
            }
            required
          />

          <label>Description</label>
          <textarea
            placeholder="Describe the sustainability issue..."
            value={form.description}
            onChange={(e) =>
              setForm({
                ...form,
                description: e.target.value,
              })
            }
            required
          />

          <button type="submit">
            Submit Green Report
          </button>
        </form>
      </div>

      <div className="lf-list">
        <h2>Environmental Reports</h2>

        {reports.length === 0 ? (
          <div className="lf-empty">
            <h3>No green reports yet</h3>
            <p>Campus sustainability reports will appear here.</p>
          </div>
        ) : (
          <div className="lf-items">
            {reports.map((report) => (
              <div className="lf-item" key={report.id}>
                <span className="lf-badge found">
                  {report.status}
                </span>

                <h3>{report.type}</h3>
                <p>Location: {report.location}</p>
                <p>{report.description}</p>
                <p>Reported: {report.date}</p>

                {report.status !== "Resolved" && (
                  <button
                    onClick={() => updateStatus(report.id)}
                  >
                    Mark as Resolved
                  </button>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
