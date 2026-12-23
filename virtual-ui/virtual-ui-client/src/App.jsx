import React, { useEffect, useState } from 'react';
import { Navigate, Route, Routes } from 'react-router-dom';
import axios from 'axios';
import { useDispatch, useSelector } from 'react-redux';

import Home from './pages/Home';
import AdminDashboard from './pages/AdminDashboard';
import ComponentGenerator from './pages/ComponentGenerator';
import PricingPage from './pages/Pricingpage';
import ComponentsPage from './pages/Componentspage';
import MyComponentsPage from './pages/MyComponentsPage';

import {
  setAllComponents,
  setAllUsers,
  setUserData
} from './redux/userSlice';

export const ServerUrl = (
  import.meta.env.VITE_API_URL || "http://localhost:8000"
).replace(/\/$/, "");

function ProtectedRoute({ user, authChecked, adminOnly = false, children }) {
  if (!authChecked) {
    return <div className="min-h-screen bg-[#050511]" />;
  }
  if (!user) return <Navigate to="/" replace />;
  if (adminOnly && user.role !== "admin") return <Navigate to="/" replace />;
  return children;
}

function App() {
  const dispatch = useDispatch();
  const userData = useSelector((state) => state.user.userData);

  const [authChecked, setAuthChecked] = useState(false);

  // ✅ Auth check (NON-BLOCKING)
  useEffect(() => {
    const fetchUser = async () => {
      try {
        const res = await axios.get(
          `${ServerUrl}/api/user/currentuser`,
          { withCredentials: true }
        );
        dispatch(setUserData(res.data));
      } catch {
        dispatch(setUserData(null)); // guest user
      } finally {
        setAuthChecked(true);
      }
    };

    fetchUser();
  }, [dispatch]);

  // ✅ Fetch extra data ONLY if admin/user exists
  useEffect(() => {
    if (!userData) return;

    const fetchExtraData = async () => {
      try {
        const componentsRes = await axios.get(
          `${ServerUrl}/api/component/all-components`,
          { withCredentials: true }
        );
        dispatch(setAllComponents(componentsRes.data));

        if (userData.role === "admin") {
          const usersRes = await axios.get(`${ServerUrl}/api/user/all-users`, {
            withCredentials: true
          });
          dispatch(setAllUsers(usersRes.data));
        }

      } catch (error) {
        console.error("Extra API Error:", error);
      }
    };

    fetchExtraData();
  }, [userData, dispatch]);

  // ❌ REMOVE full screen loader
  // ✔️ Instead allow render immediately

  return (
    <>
      {/* Optional: small top loader */}
      {!authChecked && (
        <div className="fixed top-0 left-0 w-full h-1 bg-purple-500 animate-pulse z-50" />
      )}

      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/admin" element={
          <ProtectedRoute user={userData} authChecked={authChecked} adminOnly>
            <AdminDashboard />
          </ProtectedRoute>
        } />
        <Route path="/generate" element={
          <ProtectedRoute user={userData} authChecked={authChecked}>
            <ComponentGenerator />
          </ProtectedRoute>
        } />
        <Route path="/pricing" element={
          <ProtectedRoute user={userData} authChecked={authChecked}>
            <PricingPage />
          </ProtectedRoute>
        } />
        <Route path="/component" element={<ComponentsPage />} />
        <Route path="/my-components" element={
          <ProtectedRoute user={userData} authChecked={authChecked}>
            <MyComponentsPage />
          </ProtectedRoute>
        } />
      </Routes>
    </>
  );
}

export default App;
