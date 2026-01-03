import React, { createContext, useState, useContext, useEffect } from 'react';
import axios from 'axios';

const AuthContext = createContext({});

export const AuthProvider = ({ children }) => {
  const [auth, setAuth] = useState({
    token: null,
    user: null,
    isAuthenticated: false,
    isAdmin: false,
    loading: true
  });

  // Initialize auth from localStorage
  useEffect(() => {
    const token = localStorage.getItem('token');
    const user = localStorage.getItem('user');
    
    if (token && user) {
      setAuth({
        token,
        user: JSON.parse(user),
        isAuthenticated: true,
        isAdmin: JSON.parse(user)?.isAdmin || false,
        loading: false
      });
      
      // Set default axios header
      axios.defaults.headers.common['Authorization'] = `Bearer ${token}`;
    } else {
      setAuth(prev => ({ ...prev, loading: false }));
    }
  }, []);

  // Login function
  const login = async (email, password) => {
    try {
      const response = await axios.post('http://localhost:5000/api/auth/login', {
        email,
        password
      });
      
      const { token, user } = response.data;
      
      // Store in localStorage
      localStorage.setItem('token', token);
      localStorage.setItem('user', JSON.stringify(user));
      
      // Set axios header
      axios.defaults.headers.common['Authorization'] = `Bearer ${token}`;
      
      // Update state
      setAuth({
        token,
        user,
        isAuthenticated: true,
        isAdmin: user.isAdmin || false,
        loading: false
      });
      
      return { success: true, data: response.data };
    } catch (error) {
      return { 
        success: false, 
        message: error.response?.data?.message || 'Login failed' 
      };
    }
  };

  // Register function
  const register = async (userData) => {
    try {
      const response = await axios.post('http://localhost:5000/api/auth/register', userData);
      
      const { token, user } = response.data;
      
      // Store in localStorage
      localStorage.setItem('token', token);
      localStorage.setItem('user', JSON.stringify(user));
      
      // Set axios header
      axios.defaults.headers.common['Authorization'] = `Bearer ${token}`;
      
      // Update state
      setAuth({
        token,
        user,
        isAuthenticated: true,
        isAdmin: user.isAdmin || false,
        loading: false
      });
      
      return { success: true, data: response.data };
    } catch (error) {
      return { 
        success: false, 
        message: error.response?.data?.message || 'Registration failed' 
      };
    }
  };

  // Logout function
  const logout = () => {
    // Clear localStorage
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    
    // Remove axios header
    delete axios.defaults.headers.common['Authorization'];
    
    // Update state
    setAuth({
      token: null,
      user: null,
      isAuthenticated: false,
      isAdmin: false,
      loading: false
    });
  };

  // Update user data
  const updateUser = (userData) => {
    const updatedUser = { ...auth.user, ...userData };
    localStorage.setItem('user', JSON.stringify(updatedUser));
    setAuth(prev => ({
      ...prev,
      user: updatedUser,
      isAdmin: updatedUser.isAdmin || false
    }));
  };

  return (
    <AuthContext.Provider value={{ 
      auth, 
      login, 
      register, 
      logout,
      updateUser
    }}>
      {children}
    </AuthContext.Provider>
  );
};

// Custom hook to use auth context
export const useAuth = () => useContext(AuthContext);