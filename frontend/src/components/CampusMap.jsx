
import { useState } from "react";

export default function CampusMap() {
  const locations = [
    {
      name: "Main Building",
      category: "Academic",
      description: "Administration and academic offices.",
      floor: "Ground and upper floors",
      icon: "🏢",
    },
    {
      name: "Computer Lab",
      category: "Academic",
      description: "Computer practical and programming labs.",
      floor: "Second Floor",
      icon: "💻",
    },
    {
      name: "Central Library",
      category: "Facilities",
      description: "Books, study areas and reading rooms.",
      floor: "First Floor",
      icon: "📚",
    },
    {
      name: "Seminar Hall",
      category: "Facilities",
      description: "Workshops, seminars and presentations.",
      floor: "Ground Floor",
      icon: "🎤",
    },
    {
      name: "Sports Ground",
      category: "Sports",
      description: "Outdoor sports and activities.",
      floor: "Outdoor Area",
      icon: "⚽",
    },
    {
      name: "Medical Room",
      category: "Support",
      description: "First-aid and basic medical assistance.",
      floor: "Ground Floor",
      icon: "🏥",
    },
    {
      name: "Cafeteria",
      category: "Facilities",
      description: "Food and refreshment area.",
      floor: "Ground Floor",
      icon: "🍽️",
    },
    {
      name: "Parking Area",
      category: "Support",
      description: "Campus vehicle parking area.",
      floor: "Outside Main Building",
      icon: "🅿️",
    },
  ];

  const [filter, setFilter] = useState("All");
  const [selected, setSelected] = useState(locations[0]);

  const categories = [
    "All",
    "Academic",
    "Facilities",
    "Sports",
    "Support",
  ];

  const filtered = locations.filter(
    (location) =>
      filter === "All" || location.category === filter
  );

  return (
    <div className="lost-found-page">
      <div className="lf-banner">
        <h1>Digital Campus Map</h1>
        <p>
          Explore campus buildings, facilities and important locations.
        </p>
      </div>

      <div className="lf-stats">
        <div className="lf-stat">
          <span>Total Locations</span>
          <h2>{locations.length}</h2>
        </div>

        <div className="lf-stat">
          <span>Academic</span>
          <h2>
            {locations.filter(
              (l) => l.category === "Academic"
            ).length}
          </h2>
        </div>

        <div className="lf-stat">
          <span>Facilities</span>
          <h2>
            {locations.filter(
              (l) => l.category === "Facilities"
            ).length}
          </h2>
        </div>

        <div className="lf-stat">
          <span>Support</span>
          <h2>
            {locations.filter(
              (l) => l.category === "Support"
            ).length}
          </h2>
        </div>
      </div>

      <div className="lf-form-card">
        <h2>Explore Campus Locations</h2>

        <div className="lf-filters" style={{ flexWrap: "wrap" }}>
          {categories.map((category) => (
            <button
              key={category}
              className={filter === category ? "active" : ""}
              onClick={() => setFilter(category)}
            >
              {category}
            </button>
          ))}
        </div>

        <div className="lf-items">
          {filtered.map((location) => (
            <button
              key={location.name}
              onClick={() => setSelected(location)}
              style={{
                textAlign: "left",
                border: selected.name === location.name
                  ? "2px solid #2563eb"
                  : "1px solid #e2eaf5",
                borderRadius: "12px",
                background: "#fff",
                padding: "18px",
                cursor: "pointer",
                color: "#172b4d",
              }}
            >
              <span style={{ fontSize: "26px" }}>
                {location.icon}
              </span>
              <h3>{location.name}</h3>
              <p>{location.category}</p>
            </button>
          ))}
        </div>
      </div>

      <div className="lf-form-card">
        <h2>Location Details</h2>

        <div style={{
          background: "#eff6ff",
          borderRadius: "14px",
          padding: "24px",
        }}>
          <div style={{ fontSize: "40px" }}>
            {selected.icon}
          </div>

          <h2>{selected.name}</h2>
          <p>{selected.description}</p>
          <p>
            <strong>Category:</strong> {selected.category}
          </p>
          <p>
            <strong>Location:</strong> {selected.floor}
          </p>
        </div>
      </div>
    </div>
  );
}
