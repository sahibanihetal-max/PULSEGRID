
import { useState } from "react";

export default function CampusEvents() {
  const [events, setEvents] = useState(() => {
    try {
      return JSON.parse(
        localStorage.getItem("pulsegrid_events") || "[]"
      );
    } catch {
      return [];
    }
  });

  const [form, setForm] = useState({
    title: "",
    category: "Workshop",
    date: "",
    time: "",
    venue: "",
    description: "",
  });

  const [filter, setFilter] = useState("All");

  const handleChange = (e) => {
    setForm({
      ...form,
      [e.target.name]: e.target.value,
    });
  };

  const addEvent = (e) => {
    e.preventDefault();

    const updated = [
      { ...form, id: crypto.randomUUID() },
      ...events,
    ];

    setEvents(updated);
    localStorage.setItem(
      "pulsegrid_events",
      JSON.stringify(updated)
    );

    setForm({
      title: "",
      category: "Workshop",
      date: "",
      time: "",
      venue: "",
      description: "",
    });
  };

  const deleteEvent = (id) => {
    const updated = events.filter((event) => event.id !== id);

    setEvents(updated);
    localStorage.setItem(
      "pulsegrid_events",
      JSON.stringify(updated)
    );
  };

  const categories = [
    "Workshop",
    "Seminar",
    "Hackathon",
    "Sports",
    "Cultural",
    "Announcement",
    "Holiday",
  ];

  const filteredEvents = events.filter(
    (event) =>
      filter === "All" || event.category === filter
  );

  return (
    <div className="lost-found-page">
      <div className="lf-banner">
        <h1>Campus Events & Notices</h1>
        <p>
          Stay updated with campus activities,
          opportunities and announcements.
        </p>
      </div>

      <div className="lf-stats">
        <div className="lf-stat">
          <span>Total Events & Notices</span>
          <h2>{events.length}</h2>
        </div>

        <div className="lf-stat">
          <span>Workshops</span>
          <h2>
            {events.filter(
              (e) => e.category === "Workshop"
            ).length}
          </h2>
        </div>

        <div className="lf-stat">
          <span>Hackathons</span>
          <h2>
            {events.filter(
              (e) => e.category === "Hackathon"
            ).length}
          </h2>
        </div>

        <div className="lf-stat">
          <span>Announcements</span>
          <h2>
            {events.filter(
              (e) => e.category === "Announcement"
            ).length}
          </h2>
        </div>
      </div>

      <div className="lf-form-card">
        <h2>Create New Event or Notice</h2>

        <form className="lf-form" onSubmit={addEvent}>
          <label>Event Title</label>
          <input
            name="title"
            placeholder="Example: AI & ML Workshop"
            value={form.title}
            onChange={handleChange}
            required
          />

          <label>Category</label>
          <select
            name="category"
            value={form.category}
            onChange={handleChange}
          >
            {categories.map((category) => (
              <option key={category}>
                {category}
              </option>
            ))}
          </select>

          <label>Date</label>
          <input
            type="date"
            name="date"
            value={form.date}
            onChange={handleChange}
            required
          />

          <label>Time</label>
          <input
            type="time"
            name="time"
            value={form.time}
            onChange={handleChange}
          />

          <label>Venue</label>
          <input
            name="venue"
            placeholder="Example: Seminar Hall"
            value={form.venue}
            onChange={handleChange}
          />

          <label>Description</label>
          <textarea
            name="description"
            placeholder="Enter event or notice details..."
            value={form.description}
            onChange={handleChange}
            required
          />

          <button type="submit">
            Publish Event
          </button>
        </form>
      </div>

      <div className="lf-list">
        <h2>Events & Announcements</h2>

        <div className="lf-filters"
          style={{ flexWrap: "wrap" }}>
          {["All", ...categories].map((category) => (
            <button
              key={category}
              className={
                filter === category ? "active" : ""
              }
              onClick={() => setFilter(category)}
            >
              {category}
            </button>
          ))}
        </div>

        {filteredEvents.length === 0 ? (
          <div className="lf-empty">
            <h3>No events available</h3>
            <p>Published events will appear here.</p>
          </div>
        ) : (
          <div className="lf-items">
            {filteredEvents.map((event) => (
              <div className="lf-item" key={event.id}>
                <span className="lf-badge found">
                  {event.category}
                </span>

                <h3>{event.title}</h3>
                <p>{event.description}</p>
                <p>📅 Date: {event.date}</p>
                <p>🕒 Time: {event.time || "Not specified"}</p>
                <p>📍 Venue: {event.venue || "Not specified"}</p>

                <button
                  onClick={() => deleteEvent(event.id)}
                  style={{ background: "#dc2626" }}
                >
                  Delete Event
                </button>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
