import React from "react";
import {
  BrowserRouter as Router,
  Routes,
  Route,
  Navigate,
} from "react-router-dom";
import Navbar from "./components/Navbar";
import Dashboard from "./pages/Dashboard";
import DecisionList from "./pages/DecisionList";
import AddDecision from "./pages/AddDecision";
import DecisionDetail from "./pages/DecisionDetail";
import EditDecision from "./pages/EditDecision";
import Login from "./pages/Login";
import Profile from "./pages/Profile";
import "./index.css";

const PrivateRoute = ({ children }) => {
  const token = localStorage.getItem("token");
  return token ? children : <Navigate to="/login" replace />;
};

function App() {
  return (
    <Router>
      <Routes>
        <Route path="/login" element={<Login />} />
        <Route
          path="/*"
          element={
            <PrivateRoute>
              <>
                <Navbar />
                <div className="container">
                  <Routes>
                    <Route path="/" element={<Dashboard />} />
                    <Route path="/dashboard" element={<Dashboard />} />
                    <Route path="/decisions" element={<DecisionList />} />
                    <Route path="/decisions/add" element={<AddDecision />} />
                    <Route path="/decisions/:id" element={<DecisionDetail />} />
                    <Route
                      path="/decisions/:id/edit"
                      element={<EditDecision />}
                    />
                    <Route path="/profile" element={<Profile />} />
                  </Routes>
                </div>
              </>
            </PrivateRoute>
          }
        />
      </Routes>
    </Router>
  );
}

export default App;
