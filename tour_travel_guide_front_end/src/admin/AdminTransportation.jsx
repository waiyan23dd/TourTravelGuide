import { useEffect, useState } from "react";
import {
  createAdminTransportationFare,
  createAdminTransportationMethod,
  deleteAdminTransportationFare,
  deleteAdminTransportationMethod,
  getAdminDestinations,
  getAdminTransportationFares,
  getAdminTransportationMethods,
  updateAdminTransportationFare,
  updateAdminTransportationMethod,
} from "../api/adminAPI";
import AdminPagination from "./AdminPagination";
const methodBlank = {
  code: "",
  name: "",
  routing_profile: "driving",
  fare_basis: "PER_PERSON",
  vehicle_capacity: 1,
  is_active: true,
  sort_order: 0,
};
const fareBlank = {
  method: "",
  from_destination: "",
  origin_label: "",
  to_destination: "",
  fare_min: "",
  fare_max: "",
  currency: "JPY",
  duration_min: "",
  duration_max: "",
  frequency: "",
  source_note: "",
  is_active: true,
};
export default function AdminTransportation() {
  const [tab, setTab] = useState("fares"),
    [methods, setMethods] = useState([]),
    [fares, setFares] = useState([]),
    [destinations, setDestinations] = useState([]),
    [methodForm, setMethodForm] = useState(methodBlank),
    [fareForm, setFareForm] = useState(fareBlank),
    [methodEditing, setMethodEditing] = useState(null),
    [fareEditing, setFareEditing] = useState(null),
    [loading, setLoading] = useState(true),
    [saving, setSaving] = useState(false),
    [error, setError] = useState("");
  const [methodPage, setMethodPage] = useState(1);
  const [farePage, setFarePage] = useState(1);
  const pageSize = 10;
  const methodPageItems = methods.slice((methodPage - 1) * pageSize, methodPage * pageSize);
  const farePageItems = fares.slice((farePage - 1) * pageSize, farePage * pageSize);
  const load = async () => {
    setLoading(true);
    setError("");
    try {
      const [m, f, d] = await Promise.all([
        getAdminTransportationMethods(),
        getAdminTransportationFares(),
        getAdminDestinations(),
      ]);
      setMethods(Array.isArray(m) ? m : m.results || []);
      setFares(Array.isArray(f) ? f : f.results || []);
      setDestinations(Array.isArray(d) ? d : d.results || []);
    } catch (e) {
      setError(JSON.stringify(e.response?.data || e.message));
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => {
    load();
  }, []);
  const updateMethod = (k, v) => setMethodForm((s) => ({ ...s, [k]: v }));
  const updateFare = (k, v) => setFareForm((s) => ({ ...s, [k]: v }));
  const resetMethod = () => {
    setMethodForm(methodBlank);
    setMethodEditing(null);
  };
  const resetFare = () => {
    setFareForm(fareBlank);
    setFareEditing(null);
  };
  const saveMethod = async (e) => {
    e.preventDefault();
    setSaving(true);
    setError("");
    try {
      const payload = {
        ...methodForm,
        vehicle_capacity: Number(methodForm.vehicle_capacity),
        sort_order: Number(methodForm.sort_order),
      };
      if (methodEditing)
        await updateAdminTransportationMethod(methodEditing, payload);
      else await createAdminTransportationMethod(payload);
      resetMethod();
      await load();
    } catch (e) {
      setError(JSON.stringify(e.response?.data || e.message));
    } finally {
      setSaving(false);
    }
  };
  const editMethod = (m) => {
    setMethodEditing(m.id);
    setMethodForm({ ...m });
    setTab("methods");
  };
  const removeMethod = async (m) => {
    if (!window.confirm(`Delete transportation method “${m.name}”?`)) return;
    try {
      await deleteAdminTransportationMethod(m.id);
      await load();
    } catch (e) {
      setError(JSON.stringify(e.response?.data || e.message));
    }
  };
  const saveFare = async (e) => {
    e.preventDefault();
    setSaving(true);
    setError("");
    try {
      const payload = {
        ...fareForm,
        method: Number(fareForm.method),
        from_destination: fareForm.from_destination
          ? Number(fareForm.from_destination)
          : null,
        to_destination: Number(fareForm.to_destination),
        fare_min: fareForm.fare_min,
        fare_max: fareForm.fare_max,
        duration_min:
          fareForm.duration_min === "" ? null : Number(fareForm.duration_min),
        duration_max:
          fareForm.duration_max === "" ? null : Number(fareForm.duration_max),
      };
      if (fareEditing)
        await updateAdminTransportationFare(fareEditing, payload);
      else await createAdminTransportationFare(payload);
      resetFare();
      await load();
    } catch (e) {
      setError(JSON.stringify(e.response?.data || e.message));
    } finally {
      setSaving(false);
    }
  };
  const editFare = (f) => {
    setFareEditing(f.id);
    setFareForm({
      method: String(f.method),
      from_destination: f.from_destination ? String(f.from_destination) : "",
      origin_label: f.origin_label || "",
      to_destination: String(f.to_destination),
      fare_min: String(f.fare_min),
      fare_max: String(f.fare_max),
      currency: f.currency || "JPY",
      duration_min: f.duration_min ?? "",
      duration_max: f.duration_max ?? "",
      frequency: f.frequency || "",
      source_note: f.source_note || "",
      is_active: f.is_active,
    });
    setTab("fares");
  };
  const removeFare = async (f) => {
    if (!window.confirm("Delete this fare record?")) return;
    try {
      await deleteAdminTransportationFare(f.id);
      await load();
    } catch (e) {
      setError(JSON.stringify(e.response?.data || e.message));
    }
  };
  const destName = (id) =>
    destinations.find((d) => d.id === id)?.name || `#${id}`;
  return (
    <section className="content-wrap">
      <div className="d-flex flex-wrap align-items-start justify-content-between gap-3 mb-4">
        <div>
          <div className="eyebrow">AI & MANUAL PLANNER DATA</div>
          <h2 className="h4 fw-bold mb-1">Transportation management</h2>
          <p className="text-secondary mb-0">
            Manage travel modes and destination-to-destination fare estimates
            used by the planner.
          </p>
        </div>
        <button className="btn btn-outline-secondary" onClick={load}>
          <i className="fa-solid fa-rotate me-2" />
          Refresh data
        </button>
      </div>
      {error && <div className="alert alert-danger">{error}</div>}
      <div className="d-flex gap-2 mb-3">
        <button
          className={`btn ${tab === "fares" ? "btn-primary" : "btn-light"}`}
          onClick={() => setTab("fares")}
        >
          Fare records ({fares.length})
        </button>
        <button
          className={`btn ${tab === "methods" ? "btn-primary" : "btn-light"}`}
          onClick={() => setTab("methods")}
        >
          Travel methods ({methods.length})
        </button>
      </div>
      {tab === "methods" ? (
        <div className="row g-4">
          <div className="col-12 col-xl-4">
            <div className="section-card p-4">
              <h3 className="h6 fw-bold mb-3">
                {methodEditing ? "Edit travel method" : "Add travel method"}
              </h3>
              <form onSubmit={saveMethod}>
                <label className="form-label">Method code</label>
                <input
                  className="form-control mb-3"
                  value={methodForm.code}
                  onChange={(e) =>
                    updateMethod("code", e.target.value.toUpperCase())
                  }
                  placeholder="e.g. SHINKANSEN"
                  required
                  maxLength={20}
                />
                <label className="form-label">Display name</label>
                <input
                  className="form-control mb-3"
                  value={methodForm.name}
                  onChange={(e) => updateMethod("name", e.target.value)}
                  placeholder="e.g. Shinkansen"
                  required
                />
                <label className="form-label">OSRM routing profile</label>
                <select
                  className="form-select mb-3"
                  value={methodForm.routing_profile}
                  onChange={(e) =>
                    updateMethod("routing_profile", e.target.value)
                  }
                >
                  <option value="driving">Driving</option>
                  <option value="cycling">Cycling</option>
                  <option value="walking">Walking</option>
                </select>
                <label className="form-label">Fare basis</label>
                <select
                  className="form-select mb-3"
                  value={methodForm.fare_basis}
                  onChange={(e) => updateMethod("fare_basis", e.target.value)}
                >
                  <option value="PER_PERSON">Per person</option>
                  <option value="PER_VEHICLE">Per vehicle</option>
                  <option value="PER_TRIP">Per trip</option>
                </select>
                <div className="row g-2">
                  <div className="col-6">
                    <label className="form-label">Vehicle capacity</label>
                    <input
                      type="number"
                      min="1"
                      className="form-control"
                      value={methodForm.vehicle_capacity}
                      onChange={(e) =>
                        updateMethod("vehicle_capacity", e.target.value)
                      }
                      required
                    />
                  </div>
                  <div className="col-6">
                    <label className="form-label">Sort order</label>
                    <input
                      type="number"
                      min="0"
                      className="form-control"
                      value={methodForm.sort_order}
                      onChange={(e) =>
                        updateMethod("sort_order", e.target.value)
                      }
                    />
                  </div>
                </div>
                <div className="form-check my-3">
                  <input
                    className="form-check-input"
                    type="checkbox"
                    checked={methodForm.is_active}
                    onChange={(e) =>
                      updateMethod("is_active", e.target.checked)
                    }
                    id="methodActive"
                  />
                  <label className="form-check-label" htmlFor="methodActive">
                    Available to planner
                  </label>
                </div>
                <div className="d-flex gap-2">
                  <button className="btn btn-primary" disabled={saving}>
                    {saving
                      ? "Saving…"
                      : methodEditing
                        ? "Save changes"
                        : "Add method"}
                  </button>
                  {methodEditing && (
                    <button
                      type="button"
                      className="btn btn-light"
                      onClick={resetMethod}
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
                  <h3 className="h6 fw-bold mb-1">Travel methods</h3>
                  <p className="small text-secondary mb-0">
                    These codes connect planner selections to routing profiles
                    and fare rules.
                  </p>
                </div>
              </div>
              <div className="table-responsive">
                <table className="table admin-table mb-0">
                  <thead>
                    <tr>
                      <th>METHOD</th>
                      <th>PROFILE</th>
                      <th>FARE BASIS</th>
                      <th>STATUS</th>
                      <th className="text-end">ACTIONS</th>
                    </tr>
                  </thead>
                  <tbody>
                    {loading ? (
                      <tr>
                        <td colSpan="5" className="text-center py-4">
                          Loading…
                        </td>
                      </tr>
                    ) : (
                      methodPageItems.map((m) => (
                        <tr key={m.id}>
                          <td>
                            <strong>{m.name}</strong>
                            <div className="small text-secondary">{m.code}</div>
                          </td>
                          <td>{m.routing_profile}</td>
                          <td>{m.fare_basis.replaceAll("_", " ")}</td>
                          <td>
                            <span
                              className={`badge ${m.is_active ? "text-bg-success" : "text-bg-secondary"}`}
                            >
                              {m.is_active ? "Active" : "Inactive"}
                            </span>
                          </td>
                          <td className="text-end text-nowrap">
                            <button
                              className="btn btn-sm btn-light me-1"
                              onClick={() => editMethod(m)}
                            >
                              <i className="fa-solid fa-pen" />
                            </button>
                            <button
                              className="btn btn-sm btn-light-danger"
                              onClick={() => removeMethod(m)}
                            >
                              <i className="fa-solid fa-trash" />
                            </button>
                          </td>
                        </tr>
                      ))
                    )}
                    {!loading && !methods.length && (
                      <tr>
                        <td colSpan="5" className="text-center py-4">
                          No methods added.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
              <AdminPagination page={methodPage} pageSize={pageSize} total={methods.length} onPageChange={setMethodPage} />
            </div>
          </div>
        </div>
      ) : (
        <div className="row g-4">
          <div className="col-12 col-xl-4">
            <div className="section-card p-4">
              <h3 className="h6 fw-bold mb-3">
                {fareEditing ? "Edit fare record" : "Add fare record"}
              </h3>
              <form onSubmit={saveFare}>
                <label className="form-label">Transportation method</label>
                <select
                  className="form-select mb-3"
                  value={fareForm.method}
                  onChange={(e) => updateFare("method", e.target.value)}
                  required
                >
                  <option value="">Choose method</option>
                  {methods.map((m) => (
                    <option key={m.id} value={m.id}>
                      {m.name} ({m.code})
                    </option>
                  ))}
                </select>
                <label className="form-label">
                  Origin destination (optional)
                </label>
                <select
                  className="form-select mb-3"
                  value={fareForm.from_destination}
                  onChange={(e) =>
                    updateFare("from_destination", e.target.value)
                  }
                >
                  <option value="">Hub / station origin</option>
                  {destinations.map((d) => (
                    <option key={d.id} value={d.id}>
                      {d.name}
                    </option>
                  ))}
                </select>
                {!fareForm.from_destination && (
                  <>
                    <label className="form-label">Origin station / label</label>
                    <input
                      className="form-control mb-3"
                      value={fareForm.origin_label}
                      onChange={(e) =>
                        updateFare("origin_label", e.target.value)
                      }
                      placeholder="e.g. Tokyo Station"
                      required
                    />
                  </>
                )}
                <label className="form-label">Destination</label>
                <select
                  className="form-select mb-3"
                  value={fareForm.to_destination}
                  onChange={(e) => updateFare("to_destination", e.target.value)}
                  required
                >
                  <option value="">Choose destination</option>
                  {destinations.map((d) => (
                    <option key={d.id} value={d.id}>
                      {d.name}
                    </option>
                  ))}
                </select>
                <div className="row g-2">
                  <div className="col-6">
                    <label className="form-label">Minimum fare</label>
                    <input
                      type="number"
                      min="0"
                      step="0.01"
                      className="form-control"
                      value={fareForm.fare_min}
                      onChange={(e) => updateFare("fare_min", e.target.value)}
                      required
                    />
                  </div>
                  <div className="col-6">
                    <label className="form-label">Maximum fare</label>
                    <input
                      type="number"
                      min="0"
                      step="0.01"
                      className="form-control"
                      value={fareForm.fare_max}
                      onChange={(e) => updateFare("fare_max", e.target.value)}
                      required
                    />
                  </div>
                </div>
                <label className="form-label mt-3">Currency</label>
                <input
                  className="form-control mb-3"
                  maxLength="3"
                  value={fareForm.currency}
                  onChange={(e) =>
                    updateFare("currency", e.target.value.toUpperCase())
                  }
                  required
                />
                <div className="row g-2">
                  <div className="col-6">
                    <label className="form-label">Min duration (min)</label>
                    <input
                      type="number"
                      min="0"
                      className="form-control"
                      value={fareForm.duration_min}
                      onChange={(e) =>
                        updateFare("duration_min", e.target.value)
                      }
                    />
                  </div>
                  <div className="col-6">
                    <label className="form-label">Max duration (min)</label>
                    <input
                      type="number"
                      min="0"
                      className="form-control"
                      value={fareForm.duration_max}
                      onChange={(e) =>
                        updateFare("duration_max", e.target.value)
                      }
                    />
                  </div>
                </div>
                <label className="form-label mt-3">Frequency</label>
                <input
                  className="form-control mb-3"
                  value={fareForm.frequency}
                  onChange={(e) => updateFare("frequency", e.target.value)}
                  placeholder="e.g. Every 20 minutes"
                />
                <label className="form-label">Source / notes</label>
                <textarea
                  className="form-control mb-3"
                  rows="3"
                  value={fareForm.source_note}
                  onChange={(e) => updateFare("source_note", e.target.value)}
                />
                <div className="form-check mb-3">
                  <input
                    className="form-check-input"
                    type="checkbox"
                    checked={fareForm.is_active}
                    onChange={(e) => updateFare("is_active", e.target.checked)}
                    id="fareActive"
                  />
                  <label className="form-check-label" htmlFor="fareActive">
                    Active fare
                  </label>
                </div>
                <div className="d-flex gap-2">
                  <button
                    className="btn btn-primary"
                    disabled={saving || !methods.length || !destinations.length}
                  >
                    {saving
                      ? "Saving…"
                      : fareEditing
                        ? "Save changes"
                        : "Add fare"}
                  </button>
                  {fareEditing && (
                    <button
                      type="button"
                      className="btn btn-light"
                      onClick={resetFare}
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
                  <h3 className="h6 fw-bold mb-1">Fare records</h3>
                  <p className="small text-secondary mb-0">
                    Fare ranges and durations used by the trip planner.
                  </p>
                </div>
              </div>
              <div className="table-responsive">
                <table className="table admin-table mb-0">
                  <thead>
                    <tr>
                      <th>ROUTE</th>
                      <th>METHOD</th>
                      <th>FARE RANGE</th>
                      <th>DURATION</th>
                      <th>STATUS</th>
                      <th className="text-end">ACTIONS</th>
                    </tr>
                  </thead>
                  <tbody>
                    {loading ? (
                      <tr>
                        <td colSpan="6" className="text-center py-4">
                          Loading…
                        </td>
                      </tr>
                    ) : (
                      farePageItems.map((f) => (
                        <tr key={f.id}>
                          <td>
                            <strong>
                              {f.from_name || "Hub"} →{" "}
                              {f.to_name || destName(f.to_destination)}
                            </strong>
                            <div className="small text-secondary">
                              {f.origin_label}
                            </div>
                          </td>
                          <td>
                            {f.method_name ||
                              methods.find((m) => m.id === f.method)?.name ||
                              `#${f.method}`}
                          </td>
                          <td>
                            {f.fare_min}–{f.fare_max} {f.currency}
                          </td>
                          <td>
                            {f.duration_min ?? "—"}–{f.duration_max ?? "—"} min
                          </td>
                          <td>
                            <span
                              className={`badge ${f.is_active ? "text-bg-success" : "text-bg-secondary"}`}
                            >
                              {f.is_active ? "Active" : "Inactive"}
                            </span>
                          </td>
                          <td className="text-end text-nowrap">
                            <button
                              className="btn btn-sm btn-light me-1"
                              onClick={() => editFare(f)}
                            >
                              <i className="fa-solid fa-pen" />
                            </button>
                            <button
                              className="btn btn-sm btn-light-danger"
                              onClick={() => removeFare(f)}
                            >
                              <i className="fa-solid fa-trash" />
                            </button>
                          </td>
                        </tr>
                      ))
                    )}
                    {!loading && !fares.length && (
                      <tr>
                        <td colSpan="6" className="text-center py-4">
                          No fares added.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
              <AdminPagination page={farePage} pageSize={pageSize} total={fares.length} onPageChange={setFarePage} />
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
