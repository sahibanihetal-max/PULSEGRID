
import { useState } from "react";

function HelpSupport() {
  const [openFAQ, setOpenFAQ] = useState(0);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [subject, setSubject] = useState("");
  const [description, setDescription] = useState("");
  const [tickets, setTickets] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem("pulsegrid_support") || "[]");
    } catch {
      return [];
    }
  });

  const faqs = [
    {
      question: "How can I report a campus complaint?",
      answer: "Open Report an Issue, enter the complaint details and submit it. You can track its progress through My Complaints."
    },
    {
      question: "How can I track my complaint?",
      answer: "Visit My Complaints to view the current status of your submitted complaints."
    },
    {
      question: "How do I book campus resources?",
      answer: "Open Resource Booking, select a facility, choose a date and time, and submit your booking request."
    },
    {
      question: "Where can I find campus events?",
      answer: "Visit Campus Events to explore announcements, workshops, seminars and other activities."
    },
    {
      question: "How can I report a lost item?",
      answer: "Open Lost & Found and submit the details of your missing item."
    }
  ];

  const submitTicket = (e) => {
    e.preventDefault();

    if (!name.trim() || !email.trim() || !subject.trim() || !description.trim()) {
      alert("Please fill in all fields.");
      return;
    }

    const newTicket = {
      id: Date.now(),
      name: name.trim(),
      email: email.trim(),
      subject: subject.trim(),
      description: description.trim(),
      status: "Submitted",
      date: new Date().toLocaleDateString()
    };

    const updated = [newTicket, ...tickets];

    setTickets(updated);
    localStorage.setItem("pulsegrid_support", JSON.stringify(updated));

    setName("");
    setEmail("");
    setSubject("");
    setDescription("");

    alert("Your support request has been submitted!");
  };

  return (
    <div className="lost-found-page">
      <div className="lf-banner">
        <div>
          <span className="lf-badge">STUDENT SUPPORT CENTER</span>
          <h1>Help & Support</h1>
          <p>Find answers and submit your campus support requests.</p>
        </div>
        <div style={{ fontSize: "48px" }}>🎧</div>
      </div>

      <div className="lf-stats">
        <div className="lf-stat">
          <span>Total Support Requests</span>
          <h2>{tickets.length}</h2>
        </div>
        <div className="lf-stat">
          <span>Submitted</span>
          <h2>{tickets.filter((t) => t.status === "Submitted").length}</h2>
        </div>
      </div>

      <div className="lf-form-card">
        <h2>Frequently Asked Questions</h2>
        <p>Quick answers to common questions.</p>

        <div style={{ marginTop: "20px" }}>
          {faqs.map((faq, index) => (
            <div
              key={index}
              style={{
                border: "1px solid #e2e8f0",
                borderRadius: "10px",
                marginBottom: "12px",
                overflow: "hidden"
              }}
            >
              <button
                type="button"
                onClick={() => setOpenFAQ(openFAQ === index ? -1 : index)}
                style={{
                  width: "100%",
                  padding: "16px",
                  textAlign: "left",
                  background: "#f8fafc",
                  border: "none",
                  cursor: "pointer",
                  color: "#172554",
                  fontWeight: 600
                }}
              >
                {openFAQ === index ? "−" : "+"} {faq.question}
              </button>

              {openFAQ === index && (
                <p style={{ padding: "16px", color: "#475569", margin: 0 }}>
                  {faq.answer}
                </p>
              )}
            </div>
          ))}
        </div>
      </div>

      <div className="lf-form-card">
        <h2>Submit a Support Request</h2>
        <p>Describe your problem and submit a request to the support team.</p>

        <form className="lf-form" onSubmit={submitTicket}>
          <label>Your Name</label>
          <input
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Enter your name"
            required
          />

          <label>Email Address</label>
          <input
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="Enter your email"
            required
          />

          <label>Subject</label>
          <input
            value={subject}
            onChange={(e) => setSubject(e.target.value)}
            placeholder="Enter request subject"
            required
          />

          <label>Describe Your Issue</label>
          <textarea
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Explain how we can help..."
            rows={4}
            required
          />

          <button type="submit" className="lf-submit">
            Submit Support Request
          </button>
        </form>
      </div>

      <div className="lf-form-card">
        <h2>Your Support Requests</h2>

        {tickets.length === 0 ? (
          <div className="lf-empty">
            No support requests submitted yet.
          </div>
        ) : (
          <div className="lf-items">
            {tickets.map((ticket) => (
              <div className="lf-item" key={ticket.id}>
                <h3>{ticket.subject}</h3>
                <p>{ticket.description}</p>
                <p>Submitted by: {ticket.name}</p>
                <p>Date: {ticket.date}</p>
                <span className="lf-badge">{ticket.status}</span>
              </div>
            ))}
          </div>
        )}
      </div>

      <p style={{ color: "#64748b", fontSize: "12px" }}>
        Demo: Support requests are stored locally in this browser. They are
        not yet sent to a real support team.
      </p>
    </div>
  );
}

export default HelpSupport;
