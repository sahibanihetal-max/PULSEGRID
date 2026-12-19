
import { useState } from "react";

export default function LostFound() {
  const [items, setItems] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem("pulsegrid_items") || "[]");
    } catch {
      return [];
    }
  });

  const [form, setForm] = useState({
    title: "",
    type: "Lost",
    location: "",
    description: "",
    date: "",
  });

  const [filter, setFilter] = useState("All");

  const handleChange = (e) => {
    setForm({
      ...form,
      [e.target.name]: e.target.value,
    });
  };

  const handleSubmit = (e) => {
    e.preventDefault();

    const newItems = [
      {
        ...form,
        id: crypto.randomUUID(),
        status: "Open",
      },
      ...items,
    ];

    setItems(newItems);
    localStorage.setItem(
      "pulsegrid_items",
      JSON.stringify(newItems)
    );

    setForm({
      title: "",
      type: "Lost",
      location: "",
      description: "",
      date: "",
    });
  };

  const markReturned = (id) => {
    const updated = items.map((item) =>
      item.id === id
        ? { ...item, status: "Returned" }
        : item
    );

    setItems(updated);
    localStorage.setItem(
      "pulsegrid_items",
      JSON.stringify(updated)
    );
  };

  const filteredItems = items.filter(
    (item) => filter === "All" || item.type === filter
  );

  return (
    <div className="lost-found-page">
      <div className="lf-banner">
        <h1>Lost & Found Portal</h1>
        <p>
          Helping our campus reconnect with lost belongings.
        </p>
      </div>

      <div className="lf-stats">
        <div className="lf-stat">
          <span>Total Reports</span>
          <h2>{items.length}</h2>
        </div>

        <div className="lf-stat">
          <span>Lost Items</span>
          <h2>
            {items.filter((i) => i.type === "Lost").length}
          </h2>
        </div>

        <div className="lf-stat">
          <span>Found Items</span>
          <h2>
            {items.filter((i) => i.type === "Found").length}
          </h2>
        </div>

        <div className="lf-stat">
          <span>Returned Items</span>
          <h2>
            {items.filter((i) => i.status === "Returned").length}
          </h2>
        </div>
      </div>

      <div className="lf-form-card">
        <h2>Report an Item</h2>

        <form onSubmit={handleSubmit} className="lf-form">
          <label>Item Name</label>
          <input
            name="title"
            placeholder="Example: College ID Card"
            value={form.title}
            onChange={handleChange}
            required
          />

          <label>Report Type</label>
          <select
            name="type"
            value={form.type}
            onChange={handleChange}
          >
            <option value="Lost">Lost Item</option>
            <option value="Found">Found Item</option>
          </select>

          <label>Campus Location</label>
          <input
            name="location"
            placeholder="Example: Computer Lab"
            value={form.location}
            onChange={handleChange}
            required
          />

          <label>Date</label>
          <input
            type="date"
            name="date"
            value={form.date}
            onChange={handleChange}
            required
          />

          <label>Description</label>
          <textarea
            name="description"
            placeholder="Describe the item without sharing personal information..."
            value={form.description}
            onChange={handleChange}
            required
          />

          <button type="submit">
            Submit Report
          </button>
        </form>
      </div>

      <div className="lf-list">
        <h2>Reported Items</h2>

        <div className="lf-filters">
          {["All", "Lost", "Found"].map((type) => (
            <button
              key={type}
              className={filter === type ? "active" : ""}
              onClick={() => setFilter(type)}
            >
              {type}
            </button>
          ))}
        </div>

        {filteredItems.length === 0 ? (
          <div className="lf-empty">
            <h3>No items reported yet</h3>
            <p>Reported items will appear here.</p>
          </div>
        ) : (
          <div className="lf-items">
            {filteredItems.map((item) => (
              <div className="lf-item" key={item.id}>
                <span className={`lf-badge ${item.type.toLowerCase()}`}>
                  {item.type}
                </span>

                <h3>{item.title}</h3>
                <p>{item.description}</p>
                <p>Location: {item.location}</p>
                <p>Date: {item.date}</p>
                <p>Status: {item.status}</p>

                {item.status !== "Returned" && (
                  <button onClick={() => markReturned(item.id)}>
                    Mark as Returned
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
