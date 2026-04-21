import { Routes, Route, Navigate, useLocation } from 'react-router-dom';
import { useEffect, useState } from 'react';
import Login from './pages/Login';
import Dashboard from './pages/Dashboard';
import AdminDashboard from './pages/admin/Dashboard';
import Developers from './pages/Developers';
import './App.css';
import './index.css';
import Properties from './pages/Properties';
import Documents from './pages/Documents';
import Reports from './pages/Reports';
import Accounts from './pages/admin/Accounts';
import Employees from './pages/admin/Employees';
import Logs from './pages/admin/Logs';
import Supplies from './pages/admin/Supplies';
import Departments from './pages/admin/Departments';
import SetPassword from './pages/SetPassword';
import PasswordSuccess from './pages/PasswordSuccess';


function RequireAuth({ children, allowedRoles = [] }) {
  const userID = localStorage.getItem("userID");
  const userRole = localStorage.getItem("userRole");

  if (!userID) {
    return <Navigate to="/login" replace />;
  }

  if (allowedRoles.length > 0 && !allowedRoles.includes(userRole)) {
    // Redirect to appropriate page based on role
    if (userRole === "documentViewer") {
      return <Navigate to="/documents" replace />;
    } else if (userRole === "propertyViewer") {
      return <Navigate to="/properties" replace />;
    } else {
      return <Navigate to="/dashboard" replace />;
    }
  }

  return children;
}

function RequireAdmin({ children }) {
  const userID = localStorage.getItem("userID");
  const userRole = localStorage.getItem("userRole");
  const isAdmin = userRole === "admin" || userRole === "superadmin";

  if (!userID) {
    return <Navigate to="/login" replace />;
  }

  if (!isAdmin) {
    return <Navigate to="/dashboard" replace />;
  }

  return children;
}

function RequireSuperAdmin({ children }) {
  const userID = localStorage.getItem("userID");
  const userRole = localStorage.getItem("userRole");
  const isSuperAdmin = userRole === "superadmin";

  if (!userID) {
    return <Navigate to="/login" replace />;
  }

  if (!isSuperAdmin) {
    return <Navigate to="/dashboard" replace />;
  }

  return children;
}

function DashboardRouter() {
  const [userRole, setUserRole] = useState(localStorage.getItem("userRole"));
  const location = useLocation();

  // Update userRole when location changes (after login/logout)
  useEffect(() => {
    setUserRole(localStorage.getItem("userRole"));
  }, [location]);

  return (userRole === "admin" || userRole === "superadmin") ? <AdminDashboard key={userRole} /> : <Dashboard key={userRole} />;
}

function App() {
  return (
    <Routes>
      <Route path="/" element={<Login />} />
      <Route path="/login" element={<Login />} />
      <Route path="/set-password" element={<SetPassword />} />
      <Route path="/password-success" element={<PasswordSuccess />} />
      
      {/* Dashboard - accessible to superadmin, admin, documentManager, propertyCustodian */}
      <Route path="/dashboard" element={
        <RequireAuth allowedRoles={["superadmin", "admin", "documentManager", "propertyCustodian"]}>
          <DashboardRouter />
        </RequireAuth>
      } />
      
      <Route path="/developers" element={<Developers />} />
      
      {/* Documents - accessible to superadmin, admin, documentManager, documentViewer */}
      <Route path="/documents" element={
        <RequireAuth allowedRoles={["superadmin", "admin", "documentManager", "documentViewer"]}>
          <Documents />
        </RequireAuth>
      } />
      
      {/* Properties - accessible to superadmin, admin, propertyCustodian, propertyViewer */}
      <Route path="/properties" element={
        <RequireAuth allowedRoles={["superadmin", "admin", "propertyCustodian", "propertyViewer"]}>
          <Properties />
        </RequireAuth>
      } />
      
      {/* Supplies - accessible to superadmin, admin, propertyCustodian, propertyViewer */}
      <Route path="/supplies" element={
        <RequireAuth allowedRoles={["superadmin", "admin", "propertyCustodian", "propertyViewer"]}>
          <Supplies />
        </RequireAuth>
      } />
      
      {/* Reports - accessible to all authenticated users */}
      <Route path="/reports" element={
        <RequireAuth>
          <Reports />
        </RequireAuth>
      } />
      
      {/* Admin pages - accessible to superadmin and admin */}
      <Route path="/accounts" element={<RequireAdmin><Accounts /></RequireAdmin>} />
      <Route path="/employees" element={<RequireAdmin><Employees /></RequireAdmin>} />
      <Route path="/logs" element={<RequireAdmin><Logs /></RequireAdmin>} />
      
      {/* Departments - accessible to superadmin only */}
      <Route path="/departments" element={<RequireSuperAdmin><Departments /></RequireSuperAdmin>} />
    </Routes>
  );
}

export default App;
