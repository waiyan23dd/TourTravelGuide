import { useEffect, useState } from "react";
import { useDispatch } from "react-redux";
import { Navigate } from "react-router-dom";
import { checkAdminAccess, resetAdminAccess } from "../reducers/AdminSlice";

export default function AdminGuard({ children }) {
  const dispatch = useDispatch();
  const token = localStorage.getItem("accessToken");
  const [verifiedToken, setVerifiedToken] = useState(null);
  const [denied, setDenied] = useState(false);

  useEffect(() => {
    let active = true;
    setVerifiedToken(null);
    setDenied(false);

    if (!token) {
      dispatch(resetAdminAccess());
      setDenied(true);
      return () => { active = false; };
    }

    // Do not render protected content until this exact token has been checked.
    dispatch(checkAdminAccess()).unwrap()
      .then(() => {
        if (active) setVerifiedToken(token);
      })
      .catch(() => {
        if (active) setDenied(true);
      });

    return () => { active = false; };
  }, [dispatch, token]);

  if (!token || denied) return <Navigate to="/" replace state={{ adminDenied: true }} />;
  if (verifiedToken !== token) {
    return <div className="admin-loading-screen"><div className="spinner-border text-primary" /><p>Verifying administrator access…</p></div>;
  }
  return children;
}
