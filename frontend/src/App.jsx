import { useEffect, useState } from "react";
import "./App.css";

const API_BASE = "http://127.0.0.1:8000/api/complaints";

function getSeverityClass(severity) {
  const level = (severity || "").toLowerCase();
  if (level === "low") return "badge badge-low";
  if (level === "medium") return "badge badge-medium";
  if (level === "high") return "badge badge-high";
  if (level === "critical") return "badge badge-critical";
  return "badge badge-medium";
}

export default function App() {
  const [view, setView] = useState("citizen");
  const [description, setDescription] = useState("");
  const [latitude, setLatitude] = useState(19.076);
  const [longitude, setLongitude] = useState(72.8777);
  const [complaints, setComplaints] = useState([]);
  const [deptFilter, setDeptFilter] = useState("All");
  const [result, setResult] = useState(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function fetchComplaints() {
    try {
      const res = await fetch(API_BASE);
      const data = await res.json();
      setComplaints(data);
    } catch {
      setError("Could not reach backend at http://127.0.0.1:8000");
    }
  }

  useEffect(() => {
    fetchComplaints();
  }, []);

  async function handleSubmit(e) {
    e.preventDefault();
    setLoading(true);
    setError("");
    setResult(null);

    try {
      const res = await fetch(API_BASE, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          description,
          latitude: Number(latitude),
          longitude: Number(longitude),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.detail || "Complaint rejected");
      } else {
        setResult(data);
        setDescription("");
        fetchComplaints();
      }
    } catch {
      setError("Network error. Is uvicorn main:app --reload running?");
    } finally {
      setLoading(false);
    }
  }

  const departments = ["All", ...new Set(complaints.map((c) => c.department).filter(Boolean))];
  const filteredComplaints =
    deptFilter === "All"
      ? complaints
      : complaints.filter((c) => c.department === deptFilter);

  return (
    <div className="portal-container">
      <header className="portal-header">
        <h1>Smart Civic Grievance Portal</h1>
        <p className="portal-subtitle">
          Report local issues and let AI route them to the right department.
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
          Admin Dashboard ({complaints.length})
        </button>
      </nav>

      {view === "citizen" ? (
        <div className="card">
          <form onSubmit={handleSubmit} className="form-grid">
            <div className="form-group">
              <label htmlFor="description">Issue Description</label>
              <textarea
                id="description"
                rows={4}
                placeholder="Describe the civic issue (e.g., broken streetlight near bus stop for 3 days)..."
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                required
              />
            </div>

            <div className="coords-row">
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
            </div>
          )}
        </div>
      ) : (
        <div>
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
            <button className="btn-secondary" onClick={fetchComplaints}>
              Refresh List
            </button>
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
                    </div>
                    <span className={getSeverityClass(c.severity)}>
                      {c.severity}
                    </span>
                  </div>
                  <p className="complaint-summary">{c.formal_summary}</p>
                  <div className="complaint-meta">
                    <span>
                      <strong>Status:</strong> {c.status}
                    </span>
                    <span>
                      <strong>Coords:</strong> {c.latitude}, {c.longitude}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}