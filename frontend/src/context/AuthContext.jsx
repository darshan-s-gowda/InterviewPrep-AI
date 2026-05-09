import React, { createContext, useContext, useState, useEffect, useCallback } from 'react'
import api from '../services/api'

// Create the authentication context
const AuthContext = createContext(null)

// Custom hook to use auth context anywhere in the app
export const useAuth = () => {
  const context = useContext(AuthContext)
  if (!context) throw new Error('useAuth must be used within AuthProvider')
  return context
}

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null)
  const [loading, setLoading] = useState(true) // True while checking auth status
  const [darkMode, setDarkMode] = useState(() => {
    // Load dark mode preference from localStorage
    return localStorage.getItem('darkMode') === 'true'
  })

  // Apply dark mode class to HTML element
  useEffect(() => {
    if (darkMode) {
      document.documentElement.classList.add('dark')
    } else {
      document.documentElement.classList.remove('dark')
    }
    localStorage.setItem('darkMode', darkMode)
  }, [darkMode])

  // Check if user is already logged in when app loads
  useEffect(() => {
    const checkAuth = async () => {
      const token = localStorage.getItem('token')
      if (token) {
        try {
          // Verify token is still valid by fetching profile
          const response = await api.get('/auth/profile')
          setUser(response.data.user)
        } catch (error) {
          // Token expired or invalid - clear it
          localStorage.removeItem('token')
          setUser(null)
        }
      }
      setLoading(false)
    }
    checkAuth()
  }, [])

  const login = useCallback(async (email, password) => {
    const response = await api.post('/auth/login', { email, password })
    const { access_token, user: userData } = response.data
    
    // Store JWT token in localStorage
    localStorage.setItem('token', access_token)
    setUser(userData)
    return response.data
  }, [])

  const register = useCallback(async (userData) => {
    const response = await api.post('/auth/register', userData)
    const { access_token, user: newUser } = response.data
    
    localStorage.setItem('token', access_token)
    setUser(newUser)
    return response.data
  }, [])

  const logout = useCallback(() => {
    localStorage.removeItem('token')
    setUser(null)
  }, [])

  const updateUser = useCallback((updatedUser) => {
    setUser(updatedUser)
  }, [])

  const toggleDarkMode = useCallback(() => {
    setDarkMode(prev => !prev)
  }, [])

  const value = {
    user,
    loading,
    darkMode,
    login,
    register,
    logout,
    updateUser,
    toggleDarkMode,
    isAuthenticated: !!user,
  }

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}
