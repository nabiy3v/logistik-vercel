import React from "react";
import { BrowserRouter as Router, Routes, Route, Navigate } from "react-router-dom";
import Login from "../pages/auth/login";
import Cars from "../pages/cars/index";
import Register from "../pages/auth/register";
import ProtectedRoute from "./protectedRouter";
import PublicRoute from "./publicRoute";
import Loads from "../pages/loads";

const ReactRouter: React.FC = () => {
  return (
    <Router>
      <Routes>
        <Route 
          path="/login" 
          element={
            <PublicRoute>
              <Login />
            </PublicRoute>
          } 
        />
        <Route 
          path="/register" 
          element={
            <PublicRoute>
              <Register />
            </PublicRoute>
          } 
        />
        <Route 
          path="/cars" 
          element={
            <ProtectedRoute>
              <Cars />
            </ProtectedRoute>
          } 
        />
        <Route 
          path="/loads" 
          element={
            <ProtectedRoute>
              <Loads />
            </ProtectedRoute>
          } 
        />
        <Route path="*" element={<Navigate to="/cars" />} />
      </Routes>
    </Router>
  );
};

export default ReactRouter;