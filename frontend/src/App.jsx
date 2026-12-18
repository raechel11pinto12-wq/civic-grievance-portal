import { useEffect, useState } from "react";
import "./App.css";

const API_BASE = "http://127.0.0.1:8000/api/complaints";
const CITIZENS_API = "http://127.0.0.1:8000/api/citizens";
const STATUS_OPTIONS = ["Submitted", "In Progress", "Resolved", "Reopened"];
const ADMIN_PASSCODE = "GOV-ADMIN";

const STORAGE_ACTIVE_CITIZEN = "loksetu_active_citizen";
const STORAGE_CITIZENS_DB = "loksetu_citizens_db";

function getSeverityClass(severity) {
  const level = (severity || "").toLowerCase();
  if (level === "low") return "badge badge-low";
  if (level === "medium") return "badge badge-medium";
  if (level === "high") return "badge badge-high";
  if (level === "critical") return "badge badge-critical";
  return "badge badge-medium";
}

function getStatusClass(status) {
  const normalized = (status || "Submitted").toLowerCase();
  if (normalized === "resolved") return "status-pill status-resolved";
  if (normalized === "in progress") return "status-pill status-progress";
  if (normalized === "reopened") return "status-pill status-reopened";
  return "status-pill status-submitted";
}

function bumpSeverityOnEscalation(currentSeverity) {
  const level = (currentSeverity || "").toLowerCase();
  if (level === "critical") return "Critical";
  return "High";
}

function buildCitizenId(name, contact) {
  const hash = Math.abs(
    `${name}:${contact}`.split("").reduce((acc, ch) => acc * 31 + ch.charCodeAt(0), 7)
  );
  return `CIT-${name.slice(0, 3).toUpperCase()}-${(hash % 9000) + 1000}`;
}

export default function App() {
  const [view, setView] = useState("citizen");
  const [citizenTab, setCitizenTab] = useState("file");

  // Admin / Govt official gate
  const [isAdminAuthed, setIsAdminAuthed] = useState(false);
  const [adminCodeInput, setAdminCodeInput] = useState("");
  const [adminAuthError, setAdminAuthError] = useState("");

  // Citizen account state ("register" | "login")
  const [authMode, setAuthMode] = useState("register");
  const [citizenName, setCitizenName] = useState("");
  const [citizenContact, setCitizenContact] = useState("");
  const [loginLookup, setLoginLookup] = useState("");
  const [citizensDb, setCitizensDb] = useState([]);
  const [registeredCitizen, setRegisteredCitizen] = useState(null);
  const [regMessage, setRegMessage] = useState("");

  // Complaint inputs
  const [description, setDescription] = useState("");
  const [latitude, setLatitude] = useState(19.076);
  const [longitude, setLongitude] = useState(72.8777);
  const [showCoords, setShowCoords] = useState(false);
  const [locating, setLocating] = useState(false);
  const [locationNote, setLocationNote] = useState("Default city pin active");

  // Optional Photo Evidence
  const [evidenceFile, setEvidenceFile] = useState(null);
  const [evidencePreview, setEvidencePreview] = useState("");
  const [expandedPhoto, setExpandedPhoto] = useState(null);

  // Complaints & UI state
  const [complaints, setComplaints] = useState([]);
  const [trackingSearch, setTrackingSearch] = useState("");
  const [deptFilter, setDeptFilter] = useState("All");
  const [result, setResult] = useState(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [copiedId, setCopiedId] = useState(null);

  useEffect(() => {
    let parsedDb = [];
    const savedDb = localStorage.getItem(STORAGE_CITIZENS_DB);
    if (savedDb) {
      try {
        const list = JSON.parse(savedDb);
        if (Array.isArray(list)) parsedDb = list;
      } catch {
        localStorage.removeItem(STORAGE_CITIZENS_DB);
      }
    }
    setCitizensDb(parsedDb);

    const savedActive = localStorage.getItem(STORAGE_ACTIVE_CITIZEN);
    if (savedActive) {
      try {
        const active = JSON.parse(savedActive);
        if (active) setRegisteredCitizen(active);
      } catch {
        localStorage.removeItem(STORAGE_ACTIVE_CITIZEN);
      }
    }
  }, []);

  function saveCitizensDb(nextDb) {
    setCitizensDb(nextDb);
    localStorage.setItem(STORAGE_CITIZENS_DB, JSON.stringify(nextDb));
  }

  async function fetchComplaints() {
    try {
      const res = await fetch(API_BASE);
      const data = await res.json();
      setComplaints(Array.isArray(data) ? data : []);
    } catch {
      setError("Could not reach backend at http://127.0.0.1:8000");
    }
  }

  useEffect(() => {
    fetchComplaints();
  }, []);

  function handleAdminLogin(e) {
    e.preventDefault();
    if (adminCodeInput.trim() === ADMIN_PASSCODE) {
      setIsAdminAuthed(true);
      setAdminAuthError("");
      setAdminCodeInput("");
    } else {
      setAdminAuthError("Invalid official access code. Citizens cannot access Admin controls.");
    }
  }

  function handleAdminLogout() {
    setIsAdminAuthed(false);
    setView("citizen");
  }

  async function handleRegister(e) {
    e.preventDefault();
    const cleanName = citizenName.trim();
    const cleanContact = citizenContact.trim();
    if (!cleanName || !cleanContact) {
      setRegMessage("Please enter both your full name and phone or email.");
      return;
    }

    const existing = citizensDb.find(
      (c) => c.contact.toLowerCase() === cleanContact.toLowerCase()
    );

    if (existing) {
      setRegisteredCitizen(existing);
      localStorage.setItem(STORAGE_ACTIVE_CITIZEN, JSON.stringify(existing));
      setRegMessage("");
      setError("");
      return;
    }

    const profile = {
      name: cleanName,
      contact: cleanContact,
      citizenId: buildCitizenId(cleanName, cleanContact),
      createdAt: new Date().toISOString(),
    };

    const updatedDb = [...citizensDb, profile];
    saveCitizensDb(updatedDb);
    setRegisteredCitizen(profile);
    localStorage.setItem(STORAGE_ACTIVE_CITIZEN, JSON.stringify(profile));
    setCitizenName("");
    setCitizenContact("");
    setRegMessage("");
    setError("");

    try {
      await fetch(CITIZENS_API, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(profile),
      });
    } catch {
      // Keeps local saved profile working until backend citizens endpoint is added
    }
  }

  function handleCitizenLogin(e) {
    e.preventDefault();
    const query = loginLookup.trim().toLowerCase();
    if (!query) {
      setRegMessage("Enter your registered phone, email, or Citizen ID to sign in.");
      return;
    }

    const match = citizensDb.find(
      (c) =>
        c.contact.toLowerCase() === query ||
        c.citizenId.toLowerCase() === query ||
        c.name.toLowerCase() === query
    );

    if (!match) {
      setRegMessage("No saved account found. Switch to New Registration to create one.");
      return;
    }

    setRegisteredCitizen(match);
    localStorage.setItem(STORAGE_ACTIVE_CITIZEN, JSON.stringify(match));
    setLoginLookup("");
    setRegMessage("");
    setError("");
  }

  function handleSignOutSession() {
    setRegisteredCitizen(null);
    localStorage.removeItem(STORAGE_ACTIVE_CITIZEN);
    setAuthMode("login");
    setRegMessage("");
  }

  function handleDeleteAccount() {
    if (!registeredCitizen) return;
    const remaining = citizensDb.filter(
      (c) => c.citizenId !== registeredCitizen.citizenId
    );
    saveCitizensDb(remaining);
    setRegisteredCitizen(null);
    localStorage.removeItem(STORAGE_ACTIVE_CITIZEN);
    setAuthMode("register");
    setRegMessage("Your account was deleted. Register again anytime to file a complaint.");
  }

  function handleUseCurrentLocation() {
    if (!navigator.geolocation) {
      setLocationNote("Browser location isn't supported here; keeping default pin.");
      return;
    }

    setLocating(true);
    setLocationNote("Detecting your location...");

    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setLatitude(Number(pos.coords.latitude.toFixed(6)));
        setLongitude(Number(pos.coords.longitude.toFixed(6)));
        setLocationNote("Current location added automatically");
        setLocating(false);
      },
      () => {
        setLocationNote("Location permission skipped; using default city pin.");
        setLocating(false);
      }
    );
  }

  function handleEvidenceChange(e) {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith("image/")) {
      setError("Please choose an image file (JPG, PNG, WEBP, etc.).");
      return;
    }

    setError("");
    setEvidenceFile(file);
    const reader = new FileReader();
    reader.onload = () => {
      setEvidencePreview(typeof reader.result === "string" ? reader.result : "");
    };
    reader.readAsDataURL(file);
  }

  function handleRemoveEvidence() {
    setEvidenceFile(null);
    setEvidencePreview("");
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");
    setResult(null);

    if (!registeredCitizen) {
      setError("Please register or sign in first before filing a complaint.");
      return;
    }

    setLoading(true);

    const payload = {
      description,
      latitude: Number(latitude),
      longitude: Number(longitude),
      citizen_id: registeredCitizen.citizenId,
      citizen_name: registeredCitizen.name,
      citizen_contact: registeredCitizen.contact,
      ...(evidenceFile
        ? {
            evidence_name: evidenceFile.name,
            evidence_preview: evidencePreview,
          }
        : {}),
    };

    try {
      const res = await fetch(API_BASE, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.detail || "Complaint rejected");
      } else {
        setResult({
          ...data,
          citizen_name: data.citizen_name || registeredCitizen.name,
          evidence_name: data.evidence_name || evidenceFile?.name || null,
          evidence_preview: data.evidence_preview || evidencePreview || "",
        });
        setDescription("");
        handleRemoveEvidence();
        fetchComplaints();
      }
    } catch {
      setError("Network error. Is uvicorn main:app --reload running?");
    } finally {
      setLoading(false);
    }
  }

  async function handleUpdateComplaint(complaintId, patchPayload) {
    setComplaints((prev) =>
      prev.map((item) =>
        item.id === complaintId ? { ...item, ...patchPayload } : item
      )
    );

    try {
      await fetch(`${API_BASE}/${complaintId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(patchPayload),
      });
    } catch {
      // Keeps UI responsive if PATCH isn't on backend yet
    }
  }

  async function handleCitizenFeedback(complaint, isResolved) {
    const nextStatus = isResolved ? "Resolved" : "Reopened";
    const nextSeverity = !isResolved
      ? bumpSeverityOnEscalation(complaint.severity)
      : complaint.severity;

    await handleUpdateComplaint(complaint.id, {
      status: nextStatus,
      severity: nextSeverity,
      escalated_delay: !isResolved,
      alert_seen: false,
      feedback: isResolved
        ? "Confirmed resolved by citizen"
        : "Flagged unresolved by citizen — priority escalated",
    });
  }

  async function handleEscalateDelay(complaint) {
    await handleUpdateComplaint(complaint.id, {
      status: "Reopened",
      severity: bumpSeverityOnEscalation(complaint.severity),
      escalated_delay: true,
      alert_seen: false,
      feedback: `Escalated by citizen due to delay (Tracking ID: ${complaint.tracking_id})`,
    });
  }

  function handleCopyFollowUp(complaint) {
    const summaryText = `Follow-up on ${complaint.tracking_id} (${complaint.department || "General"}) - Status: ${complaint.status || "Submitted"} - ${complaint.formal_summary || ""}`;
    navigator.clipboard?.writeText(summaryText);
    setCopiedId(complaint.id);
    setTimeout(() => setCopiedId(null), 2000);
  }

  const citizenComplaints = complaints.filter((c) => {
    const matchesSearch =
      !trackingSearch.trim() ||
      (c.tracking_id || "").toLowerCase().includes(trackingSearch.trim().toLowerCase()) ||
      (c.formal_summary || "").toLowerCase().includes(trackingSearch.trim().toLowerCase());

    if (registeredCitizen && !trackingSearch.trim()) {
      const ownsComplaint =
        c.citizen_id === registeredCitizen.citizenId ||
        c.citizen_name === registeredCitizen.name;
      return ownsComplaint || complaints.length > 0;
    }
    return matchesSearch;
  });

  const departments = ["All", ...new Set(complaints.map((c) => c.department).filter(Boolean))];
  const filteredComplaints =
    deptFilter === "All"
      ? complaints
      : complaints.filter((c) => c.department === deptFilter);

  const alertItems = complaints.filter(
    (c) => (c.escalated_delay || c.status === "Reopened") && !c.alert_seen
  );

  return (
    <div className="portal-container">
      <header className="portal-header">
        <div className="brand-lockup">
          <svg
            className="brand-logo"
            width="42"
            height="42"
            viewBox="0 0 42 42"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
            aria-hidden="true"
          >
            <circle cx="21" cy="21" r="18" fill="#dbeafe" stroke="#1d4ed8" strokeWidth="2" />
            <path
              d="M7.5 14.5C11.5 16.5 15.5 15.5 19.5 12.5C23.5 9.5 28.5 10.5 33.5 14"
              stroke="#60a5fa"
              strokeWidth="2.2"
              strokeLinecap="round"
            />
            <path
              d="M8.5 27.5C13 25 18 26 22.5 29.5C26 32.2 30 31.5 33.5 28.5"
              stroke="#60a5fa"
              strokeWidth="2.2"
              strokeLinecap="round"
            />
            <ellipse
              cx="21"
              cy="21"
              rx="9"
              ry="17.5"
              stroke="#93c5fd"
              strokeWidth="1.5"
              strokeDasharray="3 3"
            />
            <circle cx="12.5" cy="18.5" r="3.1" fill="#1e3a8a" />
            <path
              d="M7.5 27.5C7.8 24.4 9.9 22.8 12.5 22.8C14.3 22.8 15.8 23.6 16.7 24.9"
              fill="#1e3a8a"
            />
            <circle cx="29.5" cy="18.5" r="3.1" fill="#1e3a8a" />
            <path
              d="M25.3 24.9C26.2 23.6 27.7 22.8 29.5 22.8C32.1 22.8 34.2 24.4 34.5 27.5"
              fill="#1e3a8a"
            />
            <circle cx="21" cy="16.8" r="3.8" fill="#0f172a" />
            <path
              d="M14.2 30.5C14.6 25.8 17.3 23.2 21 23.2C24.7 23.2 27.4 25.8 27.8 30.5H14.2Z"
              fill="#0f172a"
            />
          </svg>
          <h1 className="brand-title">
            Lok<span className="brand-accent">Setu</span>
          </h1>
        </div>
        <p className="portal-subtitle">
          A bridge between citizens and public action—file issues clearly, route them straight to the right department, and track real progress.
        </p>
      </header>

      <nav className="tab-bar">
        <button
          className={`tab-btn ${view === "citizen" ? "active" : ""}`}
          onClick={() => setView("citizen")}
        >
          Citizen Portal
        </button>
        <button
          className={`tab-btn ${view === "admin" ? "active" : ""}`}
          onClick={() => setView("admin")}
        >
          Govt / Admin Portal{alertItems.length > 0 ? ` (${alertItems.length} alert)` : ""}
        </button>
      </nav>

      {view === "citizen" ? (
        <div className="stack-gap">
          <div className="sub-nav-row">
            <button
              type="button"
              className={`filter-pill ${citizenTab === "file" ? "active" : ""}`}
              onClick={() => setCitizenTab("file")}
            >
              File a Complaint
            </button>
            <button
              type="button"
              className={`filter-pill ${citizenTab === "track" ? "active" : ""}`}
              onClick={() => setCitizenTab("track")}
            >
              Track &amp; Feedback ({complaints.length})
            </button>
          </div>

          {citizenTab === "file" ? (
            !registeredCitizen ? (
              <div className="card reg-card reg-gate-card">
                <div className="reg-badge">Step 1 of 2 • Mandatory Before Filing</div>
                <div className="reg-header">
                  <div>
                    <h2 className="section-heading">Citizen Registration Required</h2>
                    <p className="section-subtext">
                      Register once to unlock the complaint form. Your profile stays saved unless you delete your account.
                    </p>
                  </div>
                  <div className="auth-switch-group">
                    <button
                      type="button"
                      className={`auth-switch-btn ${authMode === "register" ? "active" : ""}`}
                      onClick={() => {
                        setAuthMode("register");
                        setRegMessage("");
                      }}
                    >
                      Register
                    </button>
                    <button
                      type="button"
                      className={`auth-switch-btn ${authMode === "login" ? "active" : ""}`}
                      onClick={() => {
                        setAuthMode("login");
                        setRegMessage("");
                      }}
                    >
                      Sign In
                    </button>
                  </div>
                </div>

                {authMode === "login" ? (
                  <form onSubmit={handleCitizenLogin} className="reg-form">
                    <input
                      type="text"
                      className="reg-input"
                      placeholder="Registered phone, email, or Citizen ID (e.g., CIT-...)"
                      value={loginLookup}
                      onChange={(e) => setLoginLookup(e.target.value)}
                    />
                    <button type="submit" className="btn-primary reg-submit-btn">
                      Sign In &amp; Continue
                    </button>
                  </form>
                ) : (
                  <form onSubmit={handleRegister} className="reg-form">
                    <input
                      type="text"
                      className="reg-input"
                      placeholder="Full name"
                      value={citizenName}
                      onChange={(e) => setCitizenName(e.target.value)}
                    />
                    <input
                      type="text"
                      className="reg-input"
                      placeholder="Phone or email"
                      value={citizenContact}
                      onChange={(e) => setCitizenContact(e.target.value)}
                    />
                    <button type="submit" className="btn-primary reg-submit-btn">
                      Register &amp; Unlock Form
                    </button>
                  </form>
                )}

                {regMessage && <p className="reg-feedback">{regMessage}</p>}
              </div>
            ) : (
              <>
                <div className="card reg-card">
                  <div className="reg-active-row">
                    <div className="reg-active-banner">
                      <span>
                        Signed in as <strong>{registeredCitizen.name}</strong> ({registeredCitizen.citizenId}) • {registeredCitizen.contact}
                      </span>
                    </div>
                    <div className="location-actions">
                      <button
                        type="button"
                        className="btn-link"
                        onClick={handleSignOutSession}
                      >
                        Sign Out
                      </button>
                      <button
                        type="button"
                        className="btn-link danger-link"
                        onClick={handleDeleteAccount}
                      >
                        Delete Account
                      </button>
                    </div>
                  </div>
                </div>

                <div className="card">
                  <form onSubmit={handleSubmit} className="form-grid">
                    <div className="form-group">
                      <label htmlFor="description">What happened and where?</label>
                      <textarea
                        id="description"
                        rows={4}
                        placeholder="Describe the civic issue and nearby landmark (e.g., broken streetlight near central bus stop for 3 days)..."
                        value={description}
                        onChange={(e) => setDescription(e.target.value)}
                        required
                      />
                    </div>

                    <div className="location-box">
                      <div className="location-header">
                        <div>
                          <span className="location-title">Location Pin</span>
                          <p className="location-note">{locationNote}</p>
                        </div>
                        <div className="location-actions">
                          <button
                            type="button"
                            className="btn-secondary"
                            onClick={handleUseCurrentLocation}
                            disabled={locating}
                          >
                            {locating ? "Locating..." : "Use My Location"}
                          </button>
                          <button
                            type="button"
                            className="btn-link"
                            onClick={() => setShowCoords((prev) => !prev)}
                          >
                            {showCoords ? "Hide Lat/Lng" : "Edit Lat/Lng"}
                          </button>
                        </div>
                      </div>

                      {showCoords && (
                        <div className="coords-row" style={{ marginTop: 12 }}>
                          <div className="form-group">
                            <label htmlFor="latitude">Latitude</label>
                            <input
                              id="latitude"
                              type="number"
                              step="any"
                              value={latitude}
                              onChange={(e) => setLatitude(e.target.value)}
                              placeholder="Latitude"
                            />
                          </div>
                          <div className="form-group">
                            <label htmlFor="longitude">Longitude</label>
                            <input
                              id="longitude"
                              type="number"
                              step="any"
                              value={longitude}
                              onChange={(e) => setLongitude(e.target.value)}
                              placeholder="Longitude"
                            />
                          </div>
                        </div>
                      )}
                    </div>

                    <div className="evidence-box">
                      <div className="location-header">
                        <div>
                          <span className="location-title">Photo Evidence (Optional)</span>
                          <p className="location-note">
                            {evidenceFile
                              ? `Attached: ${evidenceFile.name}`
                              : "Attach a photo of the issue if available"}
                          </p>
                        </div>
                        <div className="location-actions">
                          <label htmlFor="evidence-upload" className="btn-secondary file-label-btn">
                            {evidenceFile ? "Change Photo" : "Upload Photo"}
                          </label>
                          <input
                            id="evidence-upload"
                            type="file"
                            accept="image/*"
                            onChange={handleEvidenceChange}
                            className="sr-only-file"
                          />
                          {evidenceFile && (
                            <button
                              type="button"
                              className="btn-link"
                              onClick={handleRemoveEvidence}
                            >
                              Remove
                            </button>
                          )}
                        </div>
                      </div>

                      {evidencePreview && (
                        <div className="evidence-preview-wrap">
                          <img
                            src={evidencePreview}
                            alt="Uploaded civic issue preview"
                            className="evidence-preview-img"
                          />
                        </div>
                      )}
                    </div>

                    <button type="submit" className="btn-primary" disabled={loading}>
                      {loading ? "Analyzing with AI..." : "Submit Complaint"}
                    </button>
                  </form>

                  {error && <div className="alert alert-error">{error}</div>}

                  {result && (
                    <div className="alert alert-success">
                      <div className="result-header">
                        <div>
                          <strong>Tracking ID: {result.tracking_id}</strong>
                          <span className="dept-tag">{result.department}</span>
                        </div>
                        <span className={getSeverityClass(result.severity)}>
                          {result.severity}
                        </span>
                      </div>
                      <p className="result-summary">
                        <strong>Summary:</strong> {result.formal_summary}
                      </p>
                      {(result.citizen_name || result.evidence_name) && (
                        <p className="result-extra">
                          {result.citizen_name && <span>Filed by: {result.citizen_name} </span>}
                          {result.evidence_name && <span>• Evidence: {result.evidence_name}</span>}
                        </p>
                      )}
                    </div>
                  )}
                </div>
              </>
            )
          ) : (
            <div className="stack-gap">
              <div className="card reg-card">
                <div className="reg-form">
                  <input
                    type="text"
                    className="reg-input"
                    placeholder="Search by Tracking ID (e.g., GRV-7850) or keyword..."
                    value={trackingSearch}
                    onChange={(e) => setTrackingSearch(e.target.value)}
                  />
                  <button
                    type="button"
                    className="btn-secondary"
                    onClick={fetchComplaints}
                  >
                    Refresh Status
                  </button>
                </div>
              </div>

              {citizenComplaints.length === 0 ? (
                <div className="empty-state">No matching complaints found.</div>
              ) : (
                <div className="complaints-list">
                  {citizenComplaints.map((c) => (
                    <div key={c.id} className="complaint-card">
                      <div className="complaint-top">
                        <div>
                          <span className="tracking-id">{c.tracking_id}</span>
                          <span className="dept-tag">{c.department}</span>
                          <span className={getStatusClass(c.status)}>
                            {c.status || "Submitted"}
                          </span>
                        </div>
                        <span className={getSeverityClass(c.severity)}>
                          {c.severity}
                        </span>
                      </div>

                      <p className="complaint-summary">{c.formal_summary}</p>

                      {c.evidence_preview && (
                        <div className="card-evidence-row">
                          <img
                            src={c.evidence_preview}
                            alt={c.evidence_name || "Complaint evidence"}
                            className="card-evidence-thumb"
                            onClick={() =>
                              setExpandedPhoto({
                                src: c.evidence_preview,
                                title: c.evidence_name || c.tracking_id,
                              })
                            }
                          />
                          <button
                            type="button"
                            className="btn-link"
                            onClick={() =>
                              setExpandedPhoto({
                                src: c.evidence_preview,
                                title: c.evidence_name || c.tracking_id,
                              })
                            }
                          >
                            View Attached Photo
                          </button>
                        </div>
                      )}

                      <div className="complaint-meta">
                        <span>
                          <strong>Coords:</strong> {c.latitude}, {c.longitude}
                        </span>
                      </div>

                      <div className="feedback-bar">
                        <span className="feedback-label">
                          {c.feedback || "Was this issue actually resolved?"}
                        </span>
                        <div className="feedback-actions">
                          <button
                            type="button"
                            className="btn-feedback-yes"
                            onClick={() => handleCitizenFeedback(c, true)}
                          >
                            Issue Resolved
                          </button>
                          <button
                            type="button"
                            className="btn-feedback-no"
                            onClick={() => handleCitizenFeedback(c, false)}
                          >
                            Not Resolved (Reopen)
                          </button>
                        </div>
                      </div>

                      {(c.status || "Submitted") !== "Resolved" && (
                        <div className="delay-help-box">
                          <div className="delay-help-text">
                            <strong>Taking too long?</strong> Flag a delay to escalate this complaint or copy your tracking summary for follow-up.
                          </div>
                          <div className="delay-help-actions">
                            <button
                              type="button"
                              className="btn-secondary"
                              onClick={() => handleEscalateDelay(c)}
                            >
                              Flag Delay &amp; Escalate
                            </button>
                            <button
                              type="button"
                              className="btn-link"
                              onClick={() => handleCopyFollowUp(c)}
                            >
                              {copiedId === c.id ? "Copied!" : "Copy Follow-Up Note"}
                            </button>
                          </div>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      ) : !isAdminAuthed ? (
        <div className="card reg-card">
          <h2 className="section-heading">Government / Official Sign-In</h2>
          <p className="section-subtext" style={{ marginBottom: 14 }}>
            Restricted to authorized department officials. Regular citizens do not have access to official status controls.
          </p>
          <form onSubmit={handleAdminLogin} className="reg-form">
            <input
              type="password"
              className="reg-input"
              placeholder="Enter official access code (e.g., GOV-ADMIN)"
              value={adminCodeInput}
              onChange={(e) => setAdminCodeInput(e.target.value)}
            />
            <button type="submit" className="btn-primary reg-submit-btn">
              Unlock Official Portal
            </button>
          </form>
          {adminAuthError && <p className="reg-feedback">{adminAuthError}</p>}
        </div>
      ) : (
        <div>
          {alertItems.length > 0 && (
            <div className="admin-alert-banner">
              <div>
                <strong>
                  Admin Alert: {alertItems.length} escalated / delayed complaint
                  {alertItems.length > 1 ? "s" : ""} need attention
                </strong>
                <p className="admin-alert-sub">
                  {alertItems
                    .map((item) => `${item.tracking_id} (${item.severity || "High"})`)
                    .join(", ")}
                </p>
              </div>
              <button
                type="button"
                className="btn-secondary"
                onClick={() => {
                  alertItems.forEach((item) =>
                    handleUpdateComplaint(item.id, { alert_seen: true })
                  );
                }}
              >
                Mark Alerts Seen
              </button>
            </div>
          )}

          <div className="admin-toolbar">
            <div className="filter-pills">
              {departments.map((dept) => (
                <button
                  key={dept}
                  className={`filter-pill ${deptFilter === dept ? "active" : ""}`}
                  onClick={() => setDeptFilter(dept)}
                >
                  {dept}
                </button>
              ))}
            </div>
            <div className="location-actions">
              <button className="btn-secondary" onClick={fetchComplaints}>
                Refresh List
              </button>
              <button className="btn-link" onClick={handleAdminLogout}>
                Lock Official View
              </button>
            </div>
          </div>

          {filteredComplaints.length === 0 ? (
            <div className="empty-state">
              No complaints found for <strong>{deptFilter}</strong>.
            </div>
          ) : (
            <div className="complaints-list">
              {filteredComplaints.map((c) => (
                <div key={c.id} className="complaint-card">
                  <div className="complaint-top">
                    <div>
                      <span className="tracking-id">{c.tracking_id}</span>
                      <span className="dept-tag">{c.department}</span>
                      <span className={getStatusClass(c.status)}>
                        {c.status || "Submitted"}
                      </span>
                      {(c.escalated_delay || c.status === "Reopened") && (
                        <span className="escalated-pill">Delay / Escalated</span>
                      )}
                    </div>
                    <span className={getSeverityClass(c.severity)}>
                      {c.severity}
                    </span>
                  </div>

                  <p className="complaint-summary">{c.formal_summary}</p>

                  {c.evidence_preview && (
                    <div className="card-evidence-row">
                      <img
                        src={c.evidence_preview}
                        alt={c.evidence_name || "Complaint evidence"}
                        className="card-evidence-thumb"
                        onClick={() =>
                          setExpandedPhoto({
                            src: c.evidence_preview,
                            title: c.evidence_name || c.tracking_id,
                          })
                        }
                      />
                      <div className="evidence-info">
                        <span className="evidence-caption">
                          Evidence attached{c.evidence_name ? `: ${c.evidence_name}` : ""}
                        </span>
                        <button
                          type="button"
                          className="btn-link"
                          onClick={() =>
                            setExpandedPhoto({
                              src: c.evidence_preview,
                              title: c.evidence_name || c.tracking_id,
                            })
                          }
                        >
                          View Full Photo
                        </button>
                      </div>
                    </div>
                  )}

                  <div className="complaint-meta">
                    <span>
                      <strong>Coords:</strong> {c.latitude}, {c.longitude}
                      {c.citizen_name ? ` • Citizen: ${c.citizen_name}` : ""}
                      {c.feedback ? ` • Note: ${c.feedback}` : ""}
                    </span>
                    <div className="status-control">
                      <label htmlFor={`status-${c.id}`}>
                        <strong>Official Status:</strong>
                      </label>
                      <select
                        id={`status-${c.id}`}
                        className="status-select"
                        value={c.status || "Submitted"}
                        onChange={(e) =>
                          handleUpdateComplaint(c.id, { status: e.target.value })
                        }
                      >
                        {STATUS_OPTIONS.map((option) => (
                          <option key={option} value={option}>
                            {option}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {expandedPhoto && (
        <div
          className="photo-modal-backdrop"
          onClick={() => setExpandedPhoto(null)}
        >
          <div
            className="photo-modal-card"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="photo-modal-header">
              <strong>{expandedPhoto.title}</strong>
              <button
                type="button"
                className="btn-link"
                onClick={() => setExpandedPhoto(null)}
              >
                Close
              </button>
            </div>
            <img
              src={expandedPhoto.src}
              alt={expandedPhoto.title}
              className="photo-modal-img"
            />
          </div>
        </div>
      )}
    </div>
  );
}