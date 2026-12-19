
import { useState } from "react";

function AICampusAssistant() {
  const [message, setMessage] = useState("");
  const [chat, setChat] = useState([
    {
      sender: "bot",
      text: "Hello! I am PULSEGRID Campus Assistant. Ask me about complaints, events, library, bookings or campus facilities."
    }
  ]);

  const getReply = (question) => {
    const q = question.toLowerCase();

    if (q.includes("complaint") || q.includes("issue")) {
      return "You can report a campus issue through the Report an Issue section. You can also track its status in My Complaints.";
    }

    if (q.includes("event") || q.includes("workshop") || q.includes("hackathon")) {
      return "Visit the Campus Events section to explore upcoming workshops, seminars, hackathons and college announcements.";
    }

    if (q.includes("library") || q.includes("book")) {
      return "You can find library information in the Campus Map. For resource reservations, visit Resource Booking.";
    }

    if (q.includes("booking") || q.includes("reserve")) {
      return "Open Resource Booking, select a facility, choose your date and time, and submit your booking request.";
    }

    if (q.includes("lost") || q.includes("found")) {
      return "Visit Lost & Found to report a missing item or check whether someone has found it.";
    }

    if (q.includes("staff") || q.includes("contact")) {
      return "Please visit the Staff Management or Help & Support section for available campus contact information.";
    }

    if (q.includes("green") || q.includes("environment") || q.includes("water")) {
      return "You can report water leakage, electricity wastage, waste management and cleanliness issues through Green Campus.";
    }

    if (q.includes("map") || q.includes("location")) {
      return "Open Digital Campus Map to explore important campus locations and facilities.";
    }

    if (q.includes("hello") || q.includes("hi") || q.includes("hey")) {
      return "Hello! How can I help you with your campus activities today?";
    }

    if (q.includes("thank")) {
      return "You're welcome! Feel free to ask me whenever you need campus assistance.";
    }

    return "I am still learning! Please try asking about complaints, campus events, bookings, Lost & Found, Green Campus or campus locations.";
  };

  const sendMessage = () => {
    if (!message.trim()) return;

    const userMessage = message.trim();
    const reply = getReply(userMessage);

    setChat((previous) => [
      ...previous,
      { sender: "user", text: userMessage },
      { sender: "bot", text: reply }
    ]);

    setMessage("");
  };

  return (
    <div className="lost-found-page">
      <div className="lf-banner">
        <div>
          <span className="lf-badge">SMART CAMPUS FEATURE</span>
          <h1>AI Campus Assistant</h1>
          <p>Your digital campus helpdesk, available anytime.</p>
        </div>
        <div style={{ fontSize: "48px" }}>🤖</div>
      </div>

      <div className="lf-form-card">
        <h2>Chat with PULSEGRID</h2>
        <p>Ask questions about campus services and facilities.</p>

        <div
          style={{
            height: "360px",
            overflowY: "auto",
            padding: "18px",
            background: "#f8fafc",
            borderRadius: "12px",
            marginTop: "20px",
            display: "flex",
            flexDirection: "column",
            gap: "14px"
          }}
        >
          {chat.map((item, index) => (
            <div
              key={index}
              style={{
                alignSelf: item.sender === "user" ? "flex-end" : "flex-start",
                maxWidth: "82%",
                padding: "13px 16px",
                borderRadius: "12px",
                background: item.sender === "user" ? "#2563eb" : "#ffffff",
                color: item.sender === "user" ? "#ffffff" : "#1e293b",
                border: item.sender === "bot" ? "1px solid #e2e8f0" : "none",
                lineHeight: "1.5"
              }}
            >
              {item.text}
            </div>
          ))}
        </div>

        <div style={{ display: "flex", gap: "10px", marginTop: "18px" }}>
          <input
            type="text"
            value={message}
            placeholder="Ask something about your campus..."
            onChange={(e) => setMessage(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") sendMessage();
            }}
            style={{
              flex: 1,
              padding: "13px",
              border: "1px solid #dbe3ef",
              borderRadius: "9px",
              minWidth: 0
            }}
          />

          <button
            type="button"
            className="lf-submit"
            onClick={sendMessage}
          >
            Send
          </button>
        </div>

        <p style={{ fontSize: "12px", color: "#64748b", marginTop: "14px" }}>
          Prototype: This assistant uses predefined responses, not a connected AI model.
        </p>
      </div>
    </div>
  );
}

export default AICampusAssistant;
