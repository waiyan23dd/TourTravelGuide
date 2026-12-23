import React from "react";

/** Reusable pagination controls for admin data lists. */
export default function AdminPagination({ page, pageSize, total, onPageChange }) {
  const pageCount = Math.max(1, Math.ceil(total / pageSize));
  if (total <= pageSize) return null;
  const start = (page - 1) * pageSize + 1;
  const end = Math.min(page * pageSize, total);
  const pages = Array.from({ length: pageCount }, (_, i) => i + 1);
  return (
    <div className="d-flex flex-wrap justify-content-between align-items-center gap-2 px-3 py-3 border-top">
      <small className="text-secondary">Showing {start}–{end} of {total}</small>
      <nav aria-label="Pagination">
        <ul className="pagination pagination-sm mb-0">
          <li className={`page-item ${page === 1 ? "disabled" : ""}`}>
            <button className="page-link" disabled={page === 1} onClick={() => onPageChange(page - 1)}>Previous</button>
          </li>
          {pages.map((number) => (
            <li className={`page-item ${number === page ? "active" : ""}`} key={number}>
              <button className="page-link" aria-current={number === page ? "page" : undefined} onClick={() => onPageChange(number)}>{number}</button>
            </li>
          ))}
          <li className={`page-item ${page === pageCount ? "disabled" : ""}`}>
            <button className="page-link" disabled={page === pageCount} onClick={() => onPageChange(page + 1)}>Next</button>
          </li>
        </ul>
      </nav>
    </div>
  );
}
