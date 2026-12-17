import { useEffect, useState } from "react";

const API_BASE = "http://127.0.0.1:8000/api/complaints";

export default function App() {
  const [view, setView] = useState("citizen");
  const [description, setDescription] = useState("");
  const [latitude, setLatitude] = useState(19.076);
  const [longitude, setLongitude] = useState(72.8777);
  const [complaints, setComplaints] = useState([]);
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

  return (
    <div style={{ maxWidth: 800, margin: "0 auto", padding: 24, fontFamily: "system-ui, sans-serif" }}>
      <h1>Smart Civic Grievance Portal</h1>

      <div style={{ display: "flex", gap: 8, marginBottom: 20 }}>
        <button onClick={() => setView("citizen")} disabled={view === "citizen"}>
          Citizen Portal
        </button>
        <button onClick={() => setView("admin")} disabled={view === "admin"}>
          Admin Dashboard ({complaints.length})
        </button>
      </div>

      {view === "citizen" ? (
        <div>
          <form onSubmit={handleSubmit} style={{ display: "grid", gap: 12 }}>
            <textarea
              rows={4}
              placeholder="Describe the civic issue (e.g., broken streetlight near bus stop for 3 days)..."
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              required
            />
            <div style={{ display: "flex", gap: 12 }}>
              <input
                type="number"
                step="any"
                value={latitude}
                onChange={(e) => setLatitude(e.target.value)}
                placeholder="Latitude"
              />
              <input
                type="number"
                step="any"
                value={longitude}
                onChange={(e) => setLongitude(e.target.value)}
                placeholder="Longitude"
              />
            </div>
            <button type="submit" disabled={loading}>
              {loading ? "Analyzing with AI..." : "Submit Complaint"}
            </button>
          </form>

          {error && <p style={{ color: "crimson" }}>{error}</p>}

          {result && (
            <div style={{ marginTop: 16, padding: 12, border: "1px solid #ccc", borderRadius: 8 }}>
              <strong>Tracking ID:</strong> {result.tracking_id} <br />
              <strong>Department:</strong> {result.department} | <strong>Severity:</strong> {result.severity} <br />
              <strong>Summary:</strong> {result.formal_summary}
            </div>
          )}
        </div>
      ) : (
        <div style={{ display: "grid", gap: 12 }}>
          <button onClick={fetchComplaints}>Refresh List</button>
          {complaints.map((c) => (
            <div key={c.id} style={{ padding: 12, border: "1px solid #ccc", borderRadius: 8 }}>
              <strong>{c.tracking_id}</strong> — {c.department} ({c.severity})
              <p style={{ margin: "6px 0" }}>{c.formal_summary}</p>
              <small>
                Status: {c.status} | Coords: {c.latitude}, {c.longitude}
              </small>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
