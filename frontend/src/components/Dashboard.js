import React, { useState, useEffect } from 'react';
import {
  Menu,
  ChevronDown,
  LogOut,
  Users,
  Handshake,
  Share2,
  Award
} from 'lucide-react';
import Sidebar from './Sidebar';
import UserManagement from './UserManagement';
import TrainingTitle from './TrainingTitle';
import BatchNo from './BatchNo';
import OrganizationDetails from './OrganizationDetails';
import CompanyInfo from './CompanyInfo';
import TrainerName from './TrainerName';
import WorkLocation from './WorkLocation';
import ProjectName from './ProjectName';
import DrivingLicense from './DrivingLicense';
import CandidateRegistration from './CandidateRegistration';
import Equipments from './Equipments';
import Checklist from './Checklist';
import TpiInspection from './TpiInspection';
import ParticipantFeedback from './ParticipantFeedback';
import PersonalEvaluations from './PersonalEvaluations';
import EvaluationForm from './EvaluationForm';
import ViewEvaluation from './ViewEvaluation';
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
  const [evaluationOpen, setEvaluationOpen] = useState(true);
  const [documentsOpen, setDocumentsOpen] = useState(true);
  const [reportsOpen, setReportsOpen] = useState(true);

  // Synchronize activeMenu and expand section when currentPath changes
  useEffect(() => {
    const route = resolveCurrentRoute(currentPath || window.location.pathname);
    if (route && route.menu) {
      setActiveMenu(route.menu);
      if (route.section === 'master') setMasterEntryOpen(true);
      if (route.section === 'registration') setRegistrationOpen(true);
      if (route.section === 'evaluation') setEvaluationOpen(true);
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
        evaluationOpen={evaluationOpen}
        setEvaluationOpen={setEvaluationOpen}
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
        ) : activeMenu === 'Training Title' ? (
          <TrainingTitle />
        ) : activeMenu === 'Batch No' ? (
          <BatchNo />
        ) : activeMenu === 'Organization Details' ? (
          <OrganizationDetails />
        ) : activeMenu === 'Company Info' ? (
          <CompanyInfo />
        ) : activeMenu === 'Trainers Name' ? (
          <TrainerName />
        ) : activeMenu === 'Work Location' ? (
          <WorkLocation />
        ) : activeMenu === 'Project Name' ? (
          <ProjectName />
        ) : activeMenu === 'Driving License' ? (
          <DrivingLicense />
        ) : activeMenu === 'Registration List' ? (
          <CandidateRegistration />
        ) : activeMenu === 'Equipments' ? (
          <Equipments />
        ) : activeMenu === 'Checklist' ? (
          <Checklist />
        ) : activeMenu === 'TPI Inspection' ? (
          <TpiInspection />
        ) : activeMenu === 'Participant Feedback' ? (
          <ParticipantFeedback />
        ) : activeMenu === 'Personal Evaluations' ? (
          <PersonalEvaluations />
        ) : activeMenu === 'Evaluation Form' ? (
          <EvaluationForm />
        ) : activeMenu === 'View Evaluation' ? (
          <ViewEvaluation />
        ) : activeMenu === 'Certificate Print' ? (
          <CertificatePrint />
        ) : activeMenu === 'Renewal' ? (
          <Renewal />
        ) : activeMenu === 'Attendance Sheet' ? (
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

            {/* Metrics Grid */}
            <div className="metrics-grid">
              {/* Visitors Card */}
              <div className="metric-card">
                <div className="metric-icon-box purple">
                  <Users size={22} />
                </div>
                <div className="metric-info">
                  <span className="metric-label">VISITORS</span>
                  <h3 className="metric-value">1,294</h3>
                </div>
              </div>

              {/* Clients Card */}
              <div className="metric-card">
                <div className="metric-icon-box green">
                  <Handshake size={22} />
                </div>
                <div className="metric-info">
                  <span className="metric-label">CLIENTS</span>
                  <h3 className="metric-value">56</h3>
                </div>
              </div>

              {/* Projects Card */}
              <div className="metric-card">
                <div className="metric-icon-box amber">
                  <Share2 size={22} />
                </div>
                <div className="metric-info">
                  <span className="metric-label">PROJECTS</span>
                  <h3 className="metric-value">24</h3>
                </div>
              </div>

              {/* Certifications Card */}
              <div className="metric-card">
                <div className="metric-icon-box pink">
                  <Award size={22} />
                </div>
                <div className="metric-info">
                  <span className="metric-label">CERTIFICATIONS</span>
                  <h3 className="metric-value">12</h3>
                </div>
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
