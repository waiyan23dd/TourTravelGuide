import { useEffect, useState } from "react";
import {
  createAdminEvent,
  deleteAdminEvent,
  getAdminDestinations,
  getAdminEvents,
  updateAdminEvent,
} from "../api/adminAPI";
import AdminPagination from "./AdminPagination";
const blank = { name: "", description: "", destination: "", datetime: "" };
const localInput = (value) => {
  if (!value) return "";
  const d = new Date(value);
  const offset = d.getTimezoneOffset();
  return new Date(d.getTime() - offset * 60000).toISOString().slice(0, 16);
};
export default function AdminEvents() {
  const [events, setEvents] = useState([]),
    [destinations, setDestinations] = useState([]),
    [form, setForm] = useState(blank),
    [editing, setEditing] = useState(null),
    [loading, setLoading] = useState(true),
    [saving, setSaving] = useState(false),
    [error, setError] = useState("");
  const [page, setPage] = useState(1);
  const pageSize = 10;
  const pageItems = events.slice((page - 1) * pageSize, page * pageSize);
  const load = async () => {
    setLoading(true);
    try {
      const [e, d] = await Promise.all([
        getAdminEvents(),
        getAdminDestinations(),
      ]);
      setEvents(Array.isArray(e) ? e : e.results || []);
      setDestinations(Array.isArray(d) ? d : d.results || []);
    } catch (err) {
      setError(JSON.stringify(err.response?.data || err.message));
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => {
    load();
  }, []);
  const change = (key, value) => setForm((v) => ({ ...v, [key]: value }));
  const reset = () => {
    setForm(blank);
    setEditing(null);
  };
  const save = async (e) => {
    e.preventDefault();
    setSaving(true);
    setError("");
    try {
      const payload = {
        ...form,
        destination: Number(form.destination),
        datetime: new Date(form.datetime).toISOString(),
      };
      if (editing) await updateAdminEvent(editing, payload);
      else await createAdminEvent(payload);
      reset();
      await load();
    } catch (err) {
      setError(JSON.stringify(err.response?.data || err.message));
    } finally {
      setSaving(false);
    }
  };
  const edit = (x) => {
    setEditing(x.id);
    setForm({
      name: x.name,
      description: x.description,
      destination: String(x.destination),
      datetime: localInput(x.datetime),
    });
  };
  const remove = async (x) => {
    if (!window.confirm(`Delete event “${x.name}”?`)) return;
    try {
      await deleteAdminEvent(x.id);
      await load();
    } catch (err) {
      setError(JSON.stringify(err.response?.data || err.message));
    }
  };
  return (
    <section className="content-wrap">
      <div className="mb-4">
        <div className="eyebrow">TRAVEL CONTENT</div>
        <h2 className="h4 fw-bold mb-1">Events management</h2>
        <p className="text-secondary mb-0">
          Schedule festivals, seasonal activities and events at destinations.
        </p>
      </div>
      {error && <div className="alert alert-danger">{error}</div>}
      <div className="row g-4">
        <div className="col-12 col-xl-4">
          <div className="section-card p-4">
            <h3 className="h6 fw-bold mb-3">
              {editing ? "Edit event" : "Add event"}
            </h3>
            <form onSubmit={save}>
              <label className="form-label">Event name</label>
              <input
                className="form-control mb-3"
                value={form.name}
                onChange={(e) => change("name", e.target.value)}
                required
                maxLength={255}
              />
              <label className="form-label">Destination</label>
              <select
                className="form-select mb-3"
                value={form.destination}
                onChange={(e) => change("destination", e.target.value)}
                required
              >
                <option value="">Choose destination</option>
                {destinations.map((d) => (
                  <option key={d.id} value={d.id}>
                    {d.name}
                  </option>
                ))}
              </select>
              <label className="form-label">Date and time</label>
              <input
                type="datetime-local"
                className="form-control mb-3"
                value={form.datetime}
                onChange={(e) => change("datetime", e.target.value)}
                required
              />
              <label className="form-label">Description</label>
              <textarea
                className="form-control mb-3"
                rows="4"
                value={form.description}
                onChange={(e) => change("description", e.target.value)}
                required
              />
              <div className="d-flex gap-2">
                <button
                  className="btn btn-primary"
                  disabled={saving || !destinations.length}
                >
                  {saving
                    ? "Saving…"
                    : editing
                      ? "Save changes"
                      : "Create event"}
                </button>
                {editing && (
                  <button
                    type="button"
                    className="btn btn-light"
                    onClick={reset}
                  >
                    Cancel
                  </button>
                )}
              </div>
            </form>
          </div>
        </div>
        <div className="col-12 col-xl-8">
          <div className="section-card">
            <div className="section-head">
              <div>
                <h3 className="h6 fw-bold mb-1">Scheduled events</h3>
                <p className="small text-secondary mb-0">
                  {events.length} events in the catalogue.
                </p>
              </div>
              <button
                className="btn btn-sm btn-outline-secondary"
                onClick={load}
              >
                Refresh
              </button>
            </div>
            <div className="table-responsive">
              <table className="table admin-table mb-0">
                <thead>
                  <tr>
                    <th>EVENT</th>
                    <th>DESTINATION</th>
                    <th>DATE</th>
                    <th className="text-end">ACTIONS</th>
                  </tr>
                </thead>
                <tbody>
                  {loading ? (
                    <tr>
                      <td colSpan="4" className="text-center py-4">
                        Loading…
                      </td>
                    </tr>
                  ) : (
                    pageItems.map((x) => (
                      <tr key={x.id}>
                        <td>
                          <strong>{x.name}</strong>
                          <div className="small text-secondary">
                            {x.description}
                          </div>
                        </td>
                        <td>
                          {x.destination_name ||
                            destinations.find((d) => d.id === x.destination)
                              ?.name ||
                            `#${x.destination}`}
                        </td>
                        <td>{new Date(x.datetime).toLocaleString()}</td>
                        <td className="text-end text-nowrap">
                          <button
                            className="btn btn-sm btn-light me-1"
                            onClick={() => edit(x)}
                          >
                            <i className="fa-solid fa-pen" />
                          </button>
                          <button
                            className="btn btn-sm btn-light-danger"
                            onClick={() => remove(x)}
                          >
                            <i className="fa-solid fa-trash" />
                          </button>
                        </td>
                      </tr>
                    ))
                  )}
                  {!loading && !events.length && (
                    <tr>
                      <td
                        colSpan="4"
                        className="text-center text-secondary py-4"
                      >
                        No events have been added.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
              <AdminPagination page={page} pageSize={pageSize} total={events.length} onPageChange={setPage} />
          </div>
        </div>
      </div>
    </section>
  );
}
