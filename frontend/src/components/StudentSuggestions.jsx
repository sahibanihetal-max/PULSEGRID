
import { useState } from "react";

export default function StudentSuggestions() {
  const [suggestions, setSuggestions] = useState(() => {
    try {
      return JSON.parse(
        localStorage.getItem("pulsegrid_suggestions") || "[]"
      );
    } catch {
      return [];
    }
  });

  const [form, setForm] = useState({
    title: "",
    category: "Infrastructure",
    description: "",
  });

  const [filter, setFilter] = useState("All");

  const saveSuggestions = (updated) => {
    setSuggestions(updated);
    localStorage.setItem(
      "pulsegrid_suggestions",
      JSON.stringify(updated)
    );
  };

  const handleSubmit = (e) => {
    e.preventDefault();

    const updated = [
      {
        ...form,
        id: crypto.randomUUID(),
        votes: 0,
        status: "Under Review",
      },
      ...suggestions,
    ];

    saveSuggestions(updated);

    setForm({
      title: "",
      category: "Infrastructure",
      description: "",
    });
  };

  const vote = (id) => {
    const updated = suggestions.map((item) =>
      item.id === id
        ? { ...item, votes: item.votes + 1 }
        : item
    );

    saveSuggestions(updated);
  };

  const filtered = suggestions
    .filter(
      (item) =>
        filter === "All" || item.category === filter
    )
    .sort((a, b) => b.votes - a.votes);

  const categories = [
    "Infrastructure",
    "Cleanliness",
    "Technology",
    "Library",
    "Sports",
    "Other",
  ];

  return (
    <div className="lost-found-page">
      <div className="lf-banner">
        <h1>Student Suggestions & Ideas</h1>
        <p>
          Share your ideas and help make our campus better.
        </p>
      </div>

      <div className="lf-stats">
        <div className="lf-stat">
          <span>Total Suggestions</span>
          <h2>{suggestions.length}</h2>
        </div>

        <div className="lf-stat">
          <span>Total Votes</span>
          <h2>
            {suggestions.reduce(
              (total, item) => total + item.votes,
              0
            )}
          </h2>
        </div>

        <div className="lf-stat">
          <span>Top Voted Idea</span>
          <h2>
            {suggestions.length
              ? Math.max(...suggestions.map((i) => i.votes))
              : 0}
          </h2>
        </div>

        <div className="lf-stat">
          <span>Categories</span>
          <h2>{categories.length}</h2>
        </div>
      </div>

      <div className="lf-form-card">
        <h2>Submit Your Suggestion</h2>

        <form className="lf-form" onSubmit={handleSubmit}>
          <label>Suggestion Title</label>
          <input
            placeholder="Example: Improve campus Wi-Fi"
            value={form.title}
            onChange={(e) =>
              setForm({ ...form, title: e.target.value })
            }
            required
          />

          <label>Category</label>
          <select
            value={form.category}
            onChange={(e) =>
              setForm({ ...form, category: e.target.value })
            }
          >
            {categories.map((category) => (
              <option key={category}>{category}</option>
            ))}
          </select>

          <label>Description</label>
          <textarea
            placeholder="Explain your idea..."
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
            Submit Suggestion
          </button>
        </form>
      </div>

      <div className="lf-list">
        <h2>Campus Improvement Ideas</h2>

        <div className="lf-filters">
          {["All", ...categories].map((category) => (
            <button
              key={category}
              className={filter === category ? "active" : ""}
              onClick={() => setFilter(category)}
            >
              {category}
            </button>
          ))}
        </div>

        {filtered.length === 0 ? (
          <div className="lf-empty">
            <h3>No suggestions yet</h3>
            <p>Be the first to share an idea!</p>
          </div>
        ) : (
          <div className="lf-items">
            {filtered.map((item) => (
              <div className="lf-item" key={item.id}>
                <span className="lf-badge found">
                  {item.category}
                </span>

                <h3>{item.title}</h3>
                <p>{item.description}</p>
                <p>Status: {item.status}</p>

                <button onClick={() => vote(item.id)}>
                  ▲ Vote ({item.votes})
                </button>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

