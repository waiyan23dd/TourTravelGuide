import { useEffect, useState } from "react";
import {
  createAdminCategory,
  deleteAdminCategory,
  getAdminCategories,
  updateAdminCategory,
} from "../api/adminAPI";
import AdminPagination from "./AdminPagination";

export default function AdminCategories() {
  const [items, setItems] = useState([]);
  const [name, setName] = useState("");
  const [editing, setEditing] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [page, setPage] = useState(1);
  const pageSize = 10;
  const pageItems = items.slice((page - 1) * pageSize, page * pageSize);
  const load = async () => {
    setLoading(true);
    try {
      const data = await getAdminCategories();
      setItems(Array.isArray(data) ? data : data.results || []);
    } catch (e) {
      setError(e.response?.data?.detail || "Could not load categories.");
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => {
    load();
  }, []);
  const reset = () => {
    setName("");
    setEditing(null);
  };
  const save = async (e) => {
    e.preventDefault();
    setSaving(true);
    setError("");
    try {
      if (editing) await updateAdminCategory(editing, { name: name.trim() });
      else await createAdminCategory({ name: name.trim() });
      reset();
      await load();
    } catch (e) {
      setError(JSON.stringify(e.response?.data || e.message));
    } finally {
      setSaving(false);
    }
  };
  const remove = async (item) => {
    if (!window.confirm(`Delete category “${item.name}”?`)) return;
    try {
      await deleteAdminCategory(item.id);
      await load();
    } catch (e) {
      setError(JSON.stringify(e.response?.data || e.message));
    }
  };
  return (
    <section className="content-wrap">
      <div className="d-flex flex-wrap justify-content-between align-items-center gap-3 mb-4">
        <div>
          <div className="eyebrow">DESTINATION CATALOGUE</div>
          <h2 className="h4 fw-bold mb-1">Destination categories</h2>
          <p className="text-secondary mb-0">
            Create and maintain the categories used to classify destinations.
          </p>
        </div>
        <span className="badge text-bg-light fs-6">
          {items.length} categories
        </span>
      </div>
      {error && <div className="alert alert-danger">{error}</div>}
      <div className="row g-4">
        <div className="col-12 col-lg-4">
          <div className="section-card p-4">
            <h3 className="h6 fw-bold mb-3">
              {editing ? "Edit category" : "Add category"}
            </h3>
            <form onSubmit={save}>
              <label className="form-label">Category name</label>
              <input
                className="form-control mb-3"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. Nature, Culture, Food"
                required
                maxLength={100}
              />
              <div className="d-flex gap-2">
                <button className="btn btn-primary" disabled={saving}>
                  {saving
                    ? "Saving…"
                    : editing
                      ? "Save changes"
                      : "Add category"}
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
        <div className="col-12 col-lg-8">
          <div className="section-card">
            <div className="section-head">
              <div>
                <h3 className="h6 fw-bold mb-1">Existing categories</h3>
                <p className="small text-secondary mb-0">
                  These options are available when editing a destination.
                </p>
              </div>
              <button
                className="btn btn-sm btn-outline-secondary"
                onClick={load}
              >
                <i className="fa-solid fa-rotate me-1" />
                Refresh
              </button>
            </div>
            <div className="table-responsive">
              <table className="table admin-table mb-0">
                <thead>
                  <tr>
                    <th>NAME</th>
                    <th>ID</th>
                    <th className="text-end">ACTIONS</th>
                  </tr>
                </thead>
                <tbody>
                  {loading ? (
                    <tr>
                      <td colSpan="3" className="text-center py-4">
                        Loading…
                      </td>
                    </tr>
                  ) : (
                    pageItems.map((x) => (
                      <tr key={x.id}>
                        <td>
                          <span className="category-pill">{x.name}</span>
                        </td>
                        <td>#{x.id}</td>
                        <td className="text-end">
                          <button
                            className="btn btn-sm btn-light me-1"
                            onClick={() => {
                              setEditing(x.id);
                              setName(x.name);
                            }}
                            aria-label="Edit"
                          >
                            <i className="fa-solid fa-pen" />
                          </button>
                          <button
                            className="btn btn-sm btn-light-danger"
                            onClick={() => remove(x)}
                            aria-label="Delete"
                          >
                            <i className="fa-solid fa-trash" />
                          </button>
                        </td>
                      </tr>
                    ))
                  )}
                  {!loading && !items.length && (
                    <tr>
                      <td
                        colSpan="3"
                        className="text-center text-secondary py-4"
                      >
                        No categories yet.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
              <AdminPagination page={page} pageSize={pageSize} total={items.length} onPageChange={setPage} />
          </div>
        </div>
      </div>
    </section>
  );
}
