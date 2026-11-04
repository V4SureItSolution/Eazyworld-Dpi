import React, { useState } from 'react';
import { 
  Shield, 
  UserCheck, 
  Award, 
  BarChart3, 
  User, 
  Eye, 
  EyeOff,
  LogIn,
  KeyRound,
  AlertCircle,
  CheckCircle2
} from 'lucide-react';
import api from '../Api';
import './Login.css';

const Login = ({ onLoginSuccess }) => {
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [rememberMe, setRememberMe] = useState(true);
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [alert, setAlert] = useState(null);

  // Quick fill demo/admin credentials
  const fillCredentials = (userLogin, userPass) => {
    setIdentifier(userLogin);
    setPassword(userPass);
    setAlert(null);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setAlert(null);

    const trimmedId = identifier.trim();
    const trimmedPass = password.trim();

    if (!trimmedId || !trimmedPass) {
      setAlert({ 
        type: 'error', 
        message: 'Please enter both username/email and password.' 
      });
      return;
    }

    setLoading(true);

    try {
      // Connect to backend /api/login endpoint
      const response = await api.post('/login', {
        email: trimmedId,
        username: trimmedId,
        password: trimmedPass
      });

      if (response.data && response.data.user) {
        setAlert({ 
          type: 'success', 
          message: response.data.message || 'Login successful! Redirecting to dashboard...' 
        });

        // Store session and pass authenticated user data
        setTimeout(() => {
          if (onLoginSuccess) {
            onLoginSuccess(response.data.user);
          }
        }, 500);
      } else {
        throw new Error('Invalid response received from authentication server.');
      }
    } catch (err) {
      console.error('Login error:', err);
      let errorMsg = 'Failed to connect to the authentication service.';
      
      if (err.response?.data?.error) {
        errorMsg = err.response.data.error;
      } else if (!err.response) {
        errorMsg = 'Cannot reach backend server. Please verify backend is running on http://localhost:5000.';
      }

      setAlert({ type: 'error', message: errorMsg });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="login-page">
      {/* Left Column: Brand Showcase */}
      <div className="login-left">
        <div className="left-brand">
          <div className="brand-icon-box">
            <Shield size={22} />
          </div>
          <span className="brand-name">Eazyworld EHS Engineering</span>
        </div>

        <div className="left-content">
          <h1 className="left-headline">
            Excellence in Engineering,<br />
            Safety &amp; Compliance
          </h1>
          <p className="left-description">
            Unified platform for candidate registration, technical inspections (TPI),
            certification tracking, and environmental health &amp; safety compliance reporting.
          </p>

          <div className="feature-list">
            <div className="feature-item">
              <div className="feature-icon-box">
                <UserCheck size={20} />
              </div>
              <div className="feature-details">
                <div className="feature-title">Candidate Evaluation</div>
                <div className="feature-desc">
                  Track candidates from initial registration through practical evaluations.
                </div>
              </div>
            </div>

            <div className="feature-item">
              <div className="feature-icon-box">
                <Award size={20} />
              </div>
              <div className="feature-details">
                <div className="feature-title">Certifications &amp; Renewals</div>
                <div className="feature-desc">
                  Generate verified certificates and stay ahead of upcoming expiry dates.
                </div>
              </div>
            </div>

            <div className="feature-item">
              <div className="feature-icon-box">
                <BarChart3 size={20} />
              </div>
              <div className="feature-details">
                <div className="feature-title">Audits &amp; Compliance Reporting</div>
                <div className="feature-desc">
                  Instant analytics, batch-wise audit logs, and consolidated reports.
                </div>
              </div>
            </div>
          </div>
        </div>

        <div className="left-footer">
          <span>&copy; {new Date().getFullYear()} Eazyworld Engineering Solutions Private Ltd.</span>
        </div>
      </div>

      {/* Right Column: Login Form */}
      <div className="login-right">
        <div className="form-wrapper">
          <div className="form-header">
            <div className="form-logo-box">
              <Shield size={26} />
            </div>
            <h2 className="form-title">Welcome Back</h2>
            <p className="form-subtitle">Sign in to your Eazyworld portal account</p>
          </div>

          {alert && (
            <div className={`form-alert ${alert.type}`}>
              {alert.type === 'error' ? (
                <AlertCircle size={18} className="alert-icon" />
              ) : (
                <CheckCircle2 size={18} className="alert-icon" />
              )}
              <span>{alert.message}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="login-form">
            <div className="form-field">
              <label className="field-label">Username or Email</label>
              <div className="input-group">
                <input
                  type="text"
                  className="form-input"
                  placeholder="e.g. admin or ramakrishnan@eazyworldengineering.com"
                  value={identifier}
                  onChange={(e) => setIdentifier(e.target.value)}
                  autoComplete="username"
                  required
                />
                <span className="input-icon">
                  <User size={18} />
                </span>
              </div>
            </div>

            <div className="form-field">
              <label className="field-label">Password</label>
              <div className="input-group">
                <input
                  type={showPassword ? 'text' : 'password'}
                  className="form-input"
                  placeholder="Enter your password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  autoComplete="current-password"
                  required
                />
                <button
                  type="button"
                  className="input-icon-button"
                  onClick={() => setShowPassword(!showPassword)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  tabIndex="-1"
                >
                  {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
              </div>
            </div>

            <div className="form-options">
              <label className="remember-label">
                <input
                  type="checkbox"
                  className="checkbox-custom"
                  checked={rememberMe}
                  onChange={(e) => setRememberMe(e.target.checked)}
                />
                <span>Remember me on this device</span>
              </label>
            </div>

            <button
              type="submit"
              className="submit-btn"
              disabled={loading}
            >
              {loading ? (
                <span className="btn-loading">
                  <span className="spinner"></span> Signing in...
                </span>
              ) : (
                <span className="btn-content">
                  <LogIn size={18} />
                  <span>Sign In</span>
                </span>
              )}
            </button>
          </form>

          {/* Quick Demo Credentials for Fast Testing */}
          <div className="demo-accounts">
            <div className="demo-title">
              <KeyRound size={14} />
              <span>Quick Test Admin Accounts</span>
            </div>
            <div className="demo-chips">
              <button
                type="button"
                className="demo-chip"
                onClick={() => fillCredentials('admin', 'password123')}
                title="Fill RAMA KRISHNAN credentials"
              >
                <strong>admin</strong> (Rama Krishnan)
              </button>
              <button
                type="button"
                className="demo-chip"
                onClick={() => fillCredentials('admin1', 'password123')}
                title="Fill SANTHOSH K credentials"
              >
                <strong>admin1</strong> (Santhosh K)
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Login;
