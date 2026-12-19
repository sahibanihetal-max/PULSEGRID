
import { useState } from "react";
import { QRCodeSVG } from "qrcode.react";

function QRReporting() {
  const [location, setLocation] = useState("Computer Lab");
  const [copied, setCopied] = useState(false);

  const locations = [
    "Main Building",
    "Computer Lab",
    "Central Library",
    "Seminar Hall",
    "Sports Ground",
    "Medical Room",
    "Cafeteria",
    "Parking Area",
    "Washroom",
    "Other"
  ];

  const reportURL = `${window.location.origin}/?reportLocation=${encodeURIComponent(location)}`;

  const copyLink = async () => {
    try {
      await navigator.clipboard.writeText(reportURL);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  };

  return (
    <div className="lost-found-page">
      <div className="lf-banner">
        <div>
          <span className="lf-badge">SMART CAMPUS FEATURE</span>
          <h1>QR Complaint Reporting</h1>
          <p>
            Generate location-based QR codes so students can quickly access
            the complaint reporting page.
          </p>
        </div>
        <div style={{ fontSize: "48px" }}>▦</div>
      </div>

      <div className="lf-form-card">
        <h2>Generate Campus QR Code</h2>
        <p>Select a campus location to create its QR code.</p>

        <div className="lf-form">
          <label htmlFor="qr-location">Select Location</label>
          <select
            id="qr-location"
            value={location}
            onChange={(e) => setLocation(e.target.value)}
          >
            {locations.map((place) => (
              <option key={place} value={place}>
                {place}
              </option>
            ))}
          </select>
        </div>

        <div
          style={{
            margin: "28px auto",
            padding: "24px",
            width: "fit-content",
            background: "#ffffff",
            border: "1px solid #e5eaf2",
            borderRadius: "16px",
            textAlign: "center"
          }}
        >
          <QRCodeSVG value={reportURL} size={210} level="H" />
          <h3 style={{ color: "#172554", marginBottom: "5px" }}>
            {location}
          </h3>
          <p style={{ color: "#64748b", fontSize: "13px" }}>
            Scan to open PULSEGRID
          </p>
        </div>

        <div style={{ display: "flex", gap: "12px", flexWrap: "wrap" }}>
          <button
            className="lf-submit"
            type="button"
            onClick={copyLink}
          >
            {copied ? "Link Copied!" : "Copy QR Link"}
          </button>

          <button
            className="lf-submit"
            type="button"
            onClick={() => {
              const svg = document.querySelector("#pulsegrid-qr svg");
              if (!svg) return;

              const svgData = new XMLSerializer().serializeToString(svg);
              const blob = new Blob([svgData], {
                type: "image/svg+xml;charset=utf-8"
              });
              const url = URL.createObjectURL(blob);
              const link = document.createElement("a");
              link.href = url;
              link.download = `PULSEGRID-${location.replace(/\s+/g, "-")}-QR.svg`;
              link.click();
              URL.revokeObjectURL(url);
            }}
          >
            Download QR
          </button>
        </div>

        <p style={{ color: "#64748b", fontSize: "13px", marginTop: "18px" }}>
          Note: This prototype generates location-specific QR links.
          Complaint form auto-prefill will be connected during final integration.
        </p>
      </div>
    </div>
  );
}

export default QRReporting;
