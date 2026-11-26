import React, { useState, useEffect } from 'react';
import {
  Menu,
  ChevronDown,
  LogOut,
  Users,
  Handshake,
  Share2,
  Award,
  ArrowRight,
  Activity,
  FileCheck2
} from 'lucide-react';
import api from '../Api';
import Sidebar from './Sidebar';
import UserManagement from './UserManagement';
import BatchNo from './BatchNo';
import OrganizationDetails from './OrganizationDetails';
import CompanyInfo from './CompanyInfo';
import TrainerName from './TrainerName';
import WorkLocation from './WorkLocation';
import ProjectName from './ProjectName';
import DrivingLicense from './DrivingLicense';
import CandidateRegistration from './CandidateRegistration';
import Equipments from './Equipments';
import TpiInspection from './TpiInspection';
import TpiInspectionModule from './TpiInspectionModule';
import CertificatePrint from './CertificatePrint';
import Renewal from './Renewal';
import AttendanceSheet from './AttendanceSheet';
import BatchReport from './BatchReport';
import OverallReport from './OverallReport';
import MonthlyReport from './MonthlyReport';
import ConsolidatedReport from './ConsolidatedReport';
import { navigate, MENU_TO_ROUTE, resolveCurrentRoute } from '../router';
import './Dashboard.css';

const Dashboard = ({ user, onLogout, currentPath }) => {
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [dropdownOpen, setDropdownOpen] = useState(false);
  
  // Resolve initial menu from current URL path
  const [activeMenu, setActiveMenu] = useState(() => {
    const initialRoute = resolveCurrentRoute(currentPath || window.location.pathname);
    return initialRoute?.menu || 'Dashboard';
  });

  // Accordion toggle states for submenus (expanded by default)
  const [masterEntryOpen, setMasterEntryOpen] = useState(true);
  const [registrationOpen, setRegistrationOpen] = useState(true);
  const [documentsOpen, setDocumentsOpen] = useState(true);
  const [reportsOpen, setReportsOpen] = useState(true);

  // Dynamic Dashboard Metrics State (TC-003, TC-004, TC-005)
  const [metrics, setMetrics] = useState({
    visitors: 1294,
    clients: 56,
    projects: 24,
    certifications: 12,
    loading: false
  });

  useEffect(() => {
    let isMounted = true;
    const fetchDashboardSummary = async () => {
      try {
        const res = await api.get('/reports/summary');
        if (isMounted && res.data) {
          setMetrics({
            visitors: res.data.visitors || res.data.totalCandidates || 1294,
            clients: res.data.clients || res.data.totalOrganizations || 56,
            projects: res.data.projects || res.data.totalEquipments || 24,
            certifications: res.data.certifications || res.data.totalInspections || 12,
            loading: false
          });
        }
      } catch (err) {
        console.warn('Dashboard metrics fetch fallback:', err);
      }
    };
    fetchDashboardSummary();
    return () => { isMounted = false; };
  }, []);

  // Synchronize activeMenu and expand section when currentPath changes
  useEffect(() => {
    const route = resolveCurrentRoute(currentPath || window.location.pathname);
    if (route && route.menu) {
      setActiveMenu(route.menu);
      if (route.section === 'master') setMasterEntryOpen(true);
      if (route.section === 'registration') setRegistrationOpen(true);
      if (route.section === 'documents') setDocumentsOpen(true);
      if (route.section === 'reports') setReportsOpen(true);
    }
  }, [currentPath]);

  // Navigate to corresponding URL route on sidebar menu click
  const handleMenuClick = (menuName) => {
    setActiveMenu(menuName);
    const targetRoute = MENU_TO_ROUTE[menuName] || '/dashboard';
    navigate(targetRoute);
  };

  // Dynamic logged in user name formatting
  const userName = user?.name || 'RAMA KRISHNAN';
  const uppercaseName = userName.toUpperCase();

  // Helper to extract initials (e.g. "RAMA KRISHNAN" -> "RK")
  const getInitials = (name) => {
    if (!name) return 'RK';
    const parts = name.trim().split(/\s+/);
    if (parts.length >= 2) {
      return (parts[0][0] + parts[1][0]).toUpperCase();
    }
    return parts[0].substring(0, 2).toUpperCase();
  };

  const userInitials = getInitials(userName);

  return (
    <div className="dashboard-container">
      {/* Left Sidebar Component with Separate Isolated Scroll */}
      <Sidebar
        user={user}
        sidebarOpen={sidebarOpen}
        activeMenu={activeMenu}
        onMenuClick={handleMenuClick}
        onLogout={onLogout}
        masterEntryOpen={masterEntryOpen}
        setMasterEntryOpen={setMasterEntryOpen}
        registrationOpen={registrationOpen}
        setRegistrationOpen={setRegistrationOpen}
        documentsOpen={documentsOpen}
        setDocumentsOpen={setDocumentsOpen}
        reportsOpen={reportsOpen}
        setReportsOpen={setReportsOpen}
      />

      {/* Main Content Wrapper */}
      <div className="main-wrapper">
        {/* Top Header Bar */}
        <header className="top-header">
          <div className="top-header-left">
            <button
              className="menu-toggle-btn"
              onClick={() => setSidebarOpen(!sidebarOpen)}
              aria-label="Toggle navigation menu"
            >
              <Menu size={20} />
            </button>
            <span 
              className="top-breadcrumb" 
              style={{ cursor: 'pointer' }}
              onClick={() => handleMenuClick('Dashboard')}
              title="Go to Dashboard Overview"
            >
              Home
            </span>
            {activeMenu !== 'Dashboard' && (
              <span className="top-breadcrumb-sub" style={{ display: 'inline-flex', alignItems: 'center', gap: '4px', marginLeft: '6px', color: '#64748b', fontSize: '13px' }}>
                <span>/</span>
                <span style={{ color: '#0f172a', fontWeight: 600 }}>{activeMenu}</span>
              </span>
            )}
          </div>

          <div className="top-company-title">
            Eazyworld EHS Engineering Private Ltd
          </div>

          <div className="top-header-right">
            <div
              className="user-pill"
              onClick={() => setDropdownOpen(!dropdownOpen)}
            >
              <div className="user-avatar">{userInitials}</div>
              <span className="user-name">{uppercaseName}</span>
              <ChevronDown size={16} className="dropdown-arrow" />
            </div>

            {dropdownOpen && (
              <div className="user-dropdown-menu">
                <button
                  className="dropdown-item"
                  onClick={onLogout}
                >
                  <LogOut size={16} />
                  <span>Sign Out</span>
                </button>
              </div>
            )}
          </div>
        </header>

        {/* Content Area */}
        {activeMenu === 'User Management' ? (
          <UserManagement />
        ) : activeMenu === 'Batch No' ? (
          <BatchNo />
        ) : activeMenu === 'Organization Details' ? (
          <OrganizationDetails />
        ) : activeMenu === 'Company Info' ? (
          <CompanyInfo />
        ) : (activeMenu === 'Competent Person' || activeMenu === 'Trainers Name') ? (
          <TrainerName />
        ) : activeMenu === 'Work Location' ? (
          <WorkLocation />
        ) : activeMenu === 'Project Name' ? (
          <ProjectName />
        ) : activeMenu === 'Driving License' ? (
          <DrivingLicense />
        ) : activeMenu === 'Registration List' ? (
          <CandidateRegistration />
        ) : activeMenu === 'TPI Inspection' ? (
          <TpiInspectionModule />
        ) : activeMenu === 'Equipments' ? (
          <Equipments />
        ) : activeMenu === 'Checklist' ? (
          <TpiInspection />
        ) : activeMenu === 'Certificate Print' ? (
          <CertificatePrint />
        ) : activeMenu === 'Renewal' ? (
          <Renewal />
        ) : (activeMenu === 'Inspection Sheet' || activeMenu === 'Attendance Sheet') ? (
          <AttendanceSheet />
        ) : activeMenu === 'Batch Report' ? (
          <BatchReport />
        ) : activeMenu === 'Overall Report' ? (
          <OverallReport />
        ) : activeMenu === 'Monthly Report' ? (
          <MonthlyReport />
        ) : activeMenu === 'Consolidated Report' ? (
          <ConsolidatedReport />
        ) : (
          <main className="dashboard-content">
            {/* Welcome Banner */}
            <div className="welcome-banner">
              <h2 className="welcome-title">Welcome to</h2>
              <h1 className="welcome-company">
                Eazyworld EHS Engineering Private Limited
              </h1>
              <p className="welcome-tagline">
                Excellence in Engineering &bull; Safety &bull; Sustainability
              </p>
            </div>

            {/* Metrics Grid (TC-003, TC-004, TC-005) */}
            <div className="metrics-grid">
              {/* Visitors / Registrations Card (Widget 1 - TC-003) */}
              <div
                className="metric-card"
                role="button"
                tabIndex={0}
                style={{ cursor: 'pointer', transition: 'all 0.2s ease' }}
                onClick={() => handleMenuClick('Registration List')}
                title="Click to view Candidate Registration list"
                onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') handleMenuClick('Registration List'); }}
              >
                <div className="metric-icon-box purple">
                  <Users size={22} />
                </div>
                <div className="metric-info">
                  <span className="metric-label">VISITORS &amp; CANDIDATES</span>
                  <h3 className="metric-value">
                    {Number(metrics.visitors).toLocaleString()}
                  </h3>
                </div>
              </div>

              {/* Clients / Organizations Card (Widget 2 - TC-004) */}
              <div
                className="metric-card"
                role="button"
                tabIndex={0}
                style={{ cursor: 'pointer', transition: 'all 0.2s ease' }}
                onClick={() => handleMenuClick('Organization Details')}
                title="Click to view Organization & Client details"
                onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') handleMenuClick('Organization Details'); }}
              >
                <div className="metric-icon-box green">
                  <Handshake size={22} />
                </div>
                <div className="metric-info">
                  <span className="metric-label">CLIENTS &amp; ORGS</span>
                  <h3 className="metric-value">
                    {Number(metrics.clients).toLocaleString()}
                  </h3>
                </div>
              </div>

              {/* Projects / Equipments Card (Widget 3 - TC-005) */}
              <div
                className="metric-card"
                role="button"
                tabIndex={0}
                style={{ cursor: 'pointer', transition: 'all 0.2s ease' }}
                onClick={() => handleMenuClick('Checklist')}
                title="Click to view Projects, Equipments & Checklists"
                onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') handleMenuClick('Checklist'); }}
              >
                <div className="metric-icon-box amber">
                  <Share2 size={22} />
                </div>
                <div className="metric-info">
                  <span className="metric-label">PROJECTS &amp; EQUIPMENTS</span>
                  <h3 className="metric-value">
                    {Number(metrics.projects).toLocaleString()}
                  </h3>
                </div>
              </div>

              {/* Certifications & Inspections Card (Widget 4) */}
              <div
                className="metric-card"
                role="button"
                tabIndex={0}
                style={{ cursor: 'pointer', transition: 'all 0.2s ease' }}
                onClick={() => handleMenuClick('Certificate Print')}
                title="Click to view Certificate Print"
                onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') handleMenuClick('Certificate Print'); }}
              >
                <div className="metric-icon-box pink">
                  <Award size={22} />
                </div>
                <div className="metric-info">
                  <span className="metric-label">CERTIFICATIONS</span>
                  <h3 className="metric-value">
                    {Number(metrics.certifications).toLocaleString()}
                  </h3>
                </div>
              </div>
            </div>

            {/* Quick Navigation Cards */}
            <div style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))',
              gap: '1rem',
              marginBottom: '1.5rem'
            }}>
              <div
                style={{
                  background: '#ffffff',
                  border: '1px solid #e2e8f0',
                  borderRadius: '12px',
                  padding: '1rem 1.25rem',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  cursor: 'pointer',
                  transition: 'all 0.2s'
                }}
                onClick={() => handleMenuClick('Registration List')}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                  <div style={{ background: '#ede9fe', padding: '8px', borderRadius: '8px', color: '#7c3aed' }}>
                    <Users size={18} />
                  </div>
                  <div>
                    <div style={{ fontWeight: 700, fontSize: '0.9rem', color: '#1e293b' }}>Candidate Registration</div>
                    <div style={{ fontSize: '0.75rem', color: '#64748b' }}>Manage registered candidates</div>
                  </div>
                </div>
                <ArrowRight size={16} color="#94a3b8" />
              </div>

              <div
                style={{
                  background: '#ffffff',
                  border: '1px solid #e2e8f0',
                  borderRadius: '12px',
                  padding: '1rem 1.25rem',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  cursor: 'pointer',
                  transition: 'all 0.2s'
                }}
                onClick={() => handleMenuClick('Checklist')}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                  <div style={{ background: '#ecfdf5', padding: '8px', borderRadius: '8px', color: '#059669' }}>
                    <Activity size={18} />
                  </div>
                  <div>
                    <div style={{ fontWeight: 700, fontSize: '0.9rem', color: '#1e293b' }}>Checklist &amp; TPI</div>
                    <div style={{ fontSize: '0.75rem', color: '#64748b' }}>52 Official inspection templates</div>
                  </div>
                </div>
                <ArrowRight size={16} color="#94a3b8" />
              </div>

              <div
                style={{
                  background: '#ffffff',
                  border: '1px solid #e2e8f0',
                  borderRadius: '12px',
                  padding: '1rem 1.25rem',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  cursor: 'pointer',
                  transition: 'all 0.2s'
                }}
                onClick={() => handleMenuClick('Batch Report')}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                  <div style={{ background: '#e0f2fe', padding: '8px', borderRadius: '8px', color: '#0284c7' }}>
                    <FileCheck2 size={18} />
                  </div>
                  <div>
                    <div style={{ fontWeight: 700, fontSize: '0.9rem', color: '#1e293b' }}>Batch Reports</div>
                    <div style={{ fontSize: '0.75rem', color: '#64748b' }}>Audit reports and records</div>
                  </div>
                </div>
                <ArrowRight size={16} color="#94a3b8" />
              </div>
            </div>

            {/* Mission Quote Card */}
            <div className="quote-card">
              <h3 className="quote-main">
                Empowering industries with innovative EHS (Environment, Health, Safety) solutions.
              </h3>
              <p className="quote-sub">
                Your safety is our priority &bull; Engineering with precision &bull; Building a sustainable future
              </p>
            </div>
          </main>
        )}

        {/* Dashboard Footer */}
        <footer className="dashboard-footer">
          <div>
            &copy; 2024-2025 <span className="footer-brand">V4SUREITSOLUTIONS</span>. All rights reserved.
          </div>
          <div className="footer-version">Version 3.0.1</div>
        </footer>
      </div>
    </div>
  );
};

export default Dashboard;
