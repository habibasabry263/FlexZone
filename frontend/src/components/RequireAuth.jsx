import React from 'react';
import { Navigate, useLocation } from 'react-router-dom';

/**
 * يحمي المسارات — إذا لم يكن المستخدم مسجّل الدخول يوجّه إلى /login
 */
export default function RequireAuth({ children }) {
  const location = useLocation();
  const token = typeof localStorage !== 'undefined' ? localStorage.getItem('token') : null;

  if (!token) {
    return <Navigate to="/login" state={{ from: location.pathname }} replace />;
  }

  return children;
}
