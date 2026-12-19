
import { useState } from "react";

export default function ResourceBooking() {
  const resources = [
    "Seminar Hall",
    "Computer Lab",
    "Conference Room",
    "Library Discussion Room",
    "Sports Ground",
    "Projector",
    "Auditorium",
  ];

  const [bookings, setBookings] = useState(() => {
    try {
      return JSON.parse(
        localStorage.getItem("pulsegrid_bookings") || "[]"
      );
    } catch {
      return [];
    }
  });

  const [form, setForm] = useState({
    resource: "Seminar Hall",
    department: "",
    date: "",
    startTime: "",
    endTime: "",
    purpose: "",
  });

  const [message, setMessage] = useState("");

  const handleChange = (e) => {
    setForm({
      ...form,
      [e.target.name]: e.target.value,
    });
    setMessage("");
  };

  const saveBookings = (updated) => {
    setBookings(updated);
    localStorage.setItem(
      "pulsegrid_bookings",
      JSON.stringify(updated)
    );
  };

  const handleSubmit = (e) => {
    e.preventDefault();

    if (form.endTime <= form.startTime) {
      setMessage("End time must be after start time.");
      return;
    }

    const conflict = bookings.some(
      (booking) =>
        booking.resource === form.resource &&
        booking.date === form.date &&
        booking.status !== "Cancelled" &&
        form.startTime < booking.endTime &&
        form.endTime > booking.startTime
    );

    if (conflict) {
      setMessage("This resource is already booked for that time.");
      return;
    }

    saveBookings([
      {
        ...form,
        id: crypto.randomUUID(),
        status: "Pending",
      },
      ...bookings,
    ]);

    setMessage("Booking request submitted successfully!");

    setForm({
      resource: "Seminar Hall",
      department: "",
      date: "",
      startTime: "",
      endTime: "",
      purpose: "",
    });
  };

  const updateStatus = (id, status) => {
    saveBookings(
      bookings.map((booking) =>
        booking.id === id
          ? { ...booking, status }
          : booking
      )
    );
  };

  return (
    <div className="lost-found-page">
      <div className="lf-banner">
        <h1>Campus Resource Booking</h1>
        <p>
          Book campus facilities and equipment
          through one smart platform.
        </p>
      </div>

      <div className="lf-stats">
        <div className="lf-stat">
          <span>Campus Resources</span>
          <h2>{resources.length}</h2>
        </div>

        <div className="lf-stat">
          <span>Total Bookings</span>
          <h2>{bookings.length}</h2>
        </div>

        <div className="lf-stat">
          <span>Pending Requests</span>
          <h2>
            {bookings.filter(
              (b) => b.status === "Pending"
            ).length}
          </h2>
        </div>

        <div className="lf-stat">
          <span>Approved Bookings</span>
          <h2>
            {bookings.filter(
              (b) => b.status === "Approved"
            ).length}
          </h2>
        </div>
      </div>

      <div className="lf-form-card">
        <h2>Book a Resource</h2>

        <form className="lf-form" onSubmit={handleSubmit}>
          <label>Select Resource</label>

          <select
            name="resource"
            value={form.resource}
            onChange={handleChange}
          >
            {resources.map((resource) => (
              <option key={resource}>{resource}</option>
            ))}
          </select>

          <label>Department</label>
          <input
            name="department"
            placeholder="Example: Computer Science"
            value={form.department}
            onChange={handleChange}
            required
          />

          <label>Booking Date</label>
          <input
            type="date"
            name="date"
            value={form.date}
            onChange={handleChange}
            required
          />

          <label>Start Time</label>
          <input
            type="time"
            name="startTime"
            value={form.startTime}
            onChange={handleChange}
            required
          />

          <label>End Time</label>
          <input
            type="time"
            name="endTime"
            value={form.endTime}
            onChange={handleChange}
            required
          />

          <label>Booking Purpose</label>
          <textarea
            name="purpose"
            placeholder="Example: PBL Project Presentation"
            value={form.purpose}
            onChange={handleChange}
            required
          />

          <button type="submit">
            Request Booking
          </button>

          {message && (
            <p role="status">{message}</p>
          )}
        </form>
      </div>

      <div className="lf-list">
        <h2>Booking Requests</h2>

        {bookings.length === 0 ? (
          <div className="lf-empty">
            <h3>No bookings yet</h3>
            <p>Resource bookings will appear here.</p>
          </div>
        ) : (
          <div className="lf-items">
            {bookings.map((booking) => (
              <div className="lf-item" key={booking.id}>
                <span className="lf-badge found">
                  {booking.status}
                </span>

                <h3>{booking.resource}</h3>

                <p>Department: {booking.department}</p>
                <p>Date: {booking.date}</p>

                <p>
                  Time: {booking.startTime} - {booking.endTime}
                </p>

                <p>Purpose: {booking.purpose}</p>

                <div style={{
                  display: "flex",
                  gap: "10px",
                  flexWrap: "wrap"
                }}>
                  {booking.status === "Pending" && (
                    <button
                      onClick={() =>
                        updateStatus(booking.id, "Approved")
                      }
                    >
                      Approve
                    </button>
                  )}

                  {booking.status !== "Cancelled" && (
                    <button
                      style={{ background: "#dc2626" }}
                      onClick={() =>
                        updateStatus(booking.id, "Cancelled")
                      }
                    >
                      Cancel
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
