import { useState } from 'react';
import { useAuth } from './hooks/useAuth';
import Login from './components/Auth/Login';
import Register from './components/Auth/Register';
import Dashboard from './components/Dashboard/Dashboard';
import './App.css';

function App() {
  const { isLoggedIn, loading } = useAuth();
  const [authPage, setAuthPage] = useState('login');

  if (loading) {
    return (
      <div className="loading-screen">
        <div className="spinner"></div>
        <p>Loading...</p>
      </div>
    );
  }

  if (isLoggedIn) {
    return <Dashboard />;
  }

  return (
    <div className="app">
      {authPage === 'login' ? (
        <Login onSwitchToRegister={() => setAuthPage('register')} />
      ) : (
        <Register onSwitchToLogin={() => setAuthPage('login')} />
      )}
    </div>
  );
}

export default App;
