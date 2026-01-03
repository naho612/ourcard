import React from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import 'bootstrap/dist/css/bootstrap.min.css';
import 'bootstrap/dist/js/bootstrap.bundle.min.js';
import './App.css';

// Import components
import { AuthProvider } from './context/AuthContext';
import PrivateRoute from './components/PrivateRoute';
import AdminRoute from './components/AdminRoute';
import Navbar from './components/Navbar';

// Import pages
import HomePage from './pages/HomePage';
import LoginPage from './pages/LoginPage';
import RegisterPage from './pages/RegisterPage';
import Dashboard from './pages/Dashboard';
import AddMoneyPage from './pages/AddMoneyPage';
import CardsPage from './pages/CardsPage';
import TransactionsPage from './pages/TransactionsPage';
import ProfilePage from './pages/ProfilePage';

// Import admin pages
import AdminDashboard from './pages/admin/AdminDashboard';
import AdminUsers from './pages/admin/AdminUsers';
import AdminTransactions from './pages/admin/AdminTransactions';
import AdminDeposits from './pages/admin/AdminDeposits';
import PaymentMethodsPage from './pages/admin/PaymentMethodsPage';

function App() {
  return (
    <AuthProvider>
      <Router>
        <div className="App">
          <Routes>
            {/* Public routes */}
            <Route path="/" element={<HomePage />} />
            <Route path="/login" element={<LoginPage />} />
            <Route path="/register" element={<RegisterPage />} />
            
            {/* Protected user routes */}
            <Route path="/dashboard" element={
              <PrivateRoute>
                <>
                  <Navbar />
                  <Dashboard />
                </>
              </PrivateRoute>
            } />
            
            <Route path="/add-money" element={
              <PrivateRoute>
                <>
                  <Navbar />
                  <AddMoneyPage />
                </>
              </PrivateRoute>
            } />
            
            <Route path="/cards" element={
              <PrivateRoute>
                <>
                  <Navbar />
                  <CardsPage />
                </>
              </PrivateRoute>
            } />
            
            <Route path="/transactions" element={
              <PrivateRoute>
                <>
                  <Navbar />
                  <TransactionsPage />
                </>
              </PrivateRoute>
            } />
            
            <Route path="/profile" element={
              <PrivateRoute>
                <>
                  <Navbar />
                  <ProfilePage />
                </>
              </PrivateRoute>
            } />
            
            {/* Admin routes */}
            <Route path="/admin" element={
              <AdminRoute>
                <>
                  <Navbar />
                  <AdminDashboard />
                </>
              </AdminRoute>
            } />
            
            <Route path="/admin/users" element={
              <AdminRoute>
                <>
                  <Navbar />
                  <AdminUsers />
                </>
              </AdminRoute>
            } />
            
            <Route path="/admin/transactions" element={
              <AdminRoute>
                <>
                  <Navbar />
                  <AdminTransactions />
                </>
              </AdminRoute>
            } />
            
            <Route path="/admin/deposits" element={
              <AdminRoute>
                <>
                  <Navbar />
                  <AdminDeposits />
                </>
              </AdminRoute>
            } />
            
            <Route path="/admin/payment-methods" element={
              <AdminRoute>
                <>
                  <Navbar />
                  <PaymentMethodsPage />
                </>
              </AdminRoute>
            } />
            
            {/* Catch all route */}
            <Route path="*" element={<Navigate to="/" />} />
          </Routes>
        </div>
      </Router>
    </AuthProvider>
  );
}

export default App;