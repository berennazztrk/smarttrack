import React, { Suspense, lazy } from "react";
import {
  BrowserRouter as Router,
  Routes,
  Route,
  Navigate,
} from "react-router-dom";
import Navbar from "./components/Navbar";

const Dashboard = lazy(() => import("./pages/Dashboard"));
const DecisionList = lazy(() => import("./pages/DecisionList"));
const AddDecision = lazy(() => import("./pages/AddDecision"));
const DecisionDetail = lazy(() => import("./pages/DecisionDetail"));
const EditDecision = lazy(() => import("./pages/EditDecision"));
const Login = lazy(() => import("./pages/Login"));
const Profile = lazy(() => import("./pages/Profile"));

const LoadingSpinner = () => (
  <div
    style={{
      display: "flex",
      alignItems: "center",
      justifyContent: "center",
      minHeight: "60vh",
      flexDirection: "column",
      gap: 16,
    }}
  >
    <div
      style={{
        width: 40,
        height: 40,
        border: "4px solid #e8eaf0",
        borderTop: "4px solid #7c6cff",
        borderRadius: "50%",
        animation: "spin 1s linear infinite",
      }}
    />
    <p style={{ color: "#636e72", fontSize: 14 }}>Loading...</p>
    <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
  </div>
);

const PrivateRoute = ({ children }) => {
  const token = localStorage.getItem("token");
  return token ? children : <Navigate to="/login" replace />;
};

function App() {
  return (
    <Router>
      <Suspense fallback={<LoadingSpinner />}>
        <Routes>
          <Route path="/login" element={<Login />} />
          <Route
            path="/*"
            element={
              <PrivateRoute>
                <>
                  <Navbar />
                  <div className="container">
                    <Suspense fallback={<LoadingSpinner />}>
                      <Routes>
                        <Route path="/" element={<Dashboard />} />
                        <Route path="/dashboard" element={<Dashboard />} />
                        <Route path="/decisions" element={<DecisionList />} />
                        <Route
                          path="/decisions/add"
                          element={<AddDecision />}
                        />
                        <Route
                          path="/decisions/:id"
                          element={<DecisionDetail />}
                        />
                        <Route
                          path="/decisions/:id/edit"
                          element={<EditDecision />}
                        />
                        <Route path="/profile" element={<Profile />} />
                      </Routes>
                    </Suspense>
                  </div>
                </>
              </PrivateRoute>
            }
          />
        </Routes>
      </Suspense>
    </Router>
  );
}

export default App;
