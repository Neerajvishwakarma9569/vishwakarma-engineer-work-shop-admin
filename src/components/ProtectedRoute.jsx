import React from "react";
import { Navigate, useLocation } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

export default function ProtectedRoute({ children }) {
  const { user, loading } = useAuth();
  const location = useLocation();

  if (loading) {
    return (
      <div style={{
        display: "flex",
        flexDirection: "column",
        justifyContent: "center",
        alignItems: "center",
        minHeight: "60vh",
        color: "#687990",
        gap: "12px",
        fontSize: "14px"
      }}>
        <div style={{
          width: "36px",
          height: "36px",
          border: "3px solid #dce5ef",
          borderTopColor: "#e5a900",
          borderRadius: "50%",
          animation: "spin 1s linear infinite"
        }}></div>
        <p>Verifying admin session...</p>
        <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
      </div>
    );
  }

  if (!user || user.role !== "admin") {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  return children;
}
