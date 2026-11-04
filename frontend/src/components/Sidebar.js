import React, { useState, useEffect, useRef, useCallback, useMemo } from 'react';
import {
  Gauge,
  Users,
  Layers,
  ClipboardList,
  UserCheck,
  BarChart3,
  ChevronRight,
  ChevronDown,
  Award,
  Tv,
  Building2,
  Factory,
  User,
  MapPin,
  Building,
  CreditCard,
  UserPlus,
  FileEdit,
  CheckSquare,
  ShieldCheck,
  MessageSquare,
  Search,
  RotateCw,
  Printer,
  Calendar,
  LogOut,
  ChevronsDown,
  ChevronsUp,
  X
} from 'lucide-react';

// ==============================================================================
// SIDEBAR STANDALONE HELPER FUNCTIONS
// ==============================================================================

/**
 * Enables separate, isolated scrolling for the sidebar container.
 * Prevents wheel and touch scroll propagation to the parent window (stops scroll chaining).
 *
 * @param {HTMLElement} element - The scrollable sidebar DOM node
 * @returns {Function} cleanup - Cleanup function to remove event listeners
 */
export const enableSeparateScroll = (element) => {
  if (!element) return () => {};

  // Wheel event listener for desktop
  const handleWheel = (e) => {
    const { scrollTop, scrollHeight, clientHeight } = element;
    const isAtTop = scrollTop <= 0 && e.deltaY < 0;
    const isAtBottom = Math.ceil(scrollTop + clientHeight) >= scrollHeight && e.deltaY > 0;

    // Prevent wheel scrolling from propagating to the main window when hitting top/bottom edges
    if (isAtTop || isAtBottom) {
      e.preventDefault();
    }
    e.stopPropagation();
  };

  // Touch event listeners for mobile / touchpads
  let touchStartY = 0;
  const handleTouchStart = (e) => {
    if (e.touches.length === 1) {
      touchStartY = e.touches[0].clientY;
    }
  };

  const handleTouchMove = (e) => {
    if (e.touches.length !== 1) return;
    const touchY = e.touches[0].clientY;
    const deltaY = touchStartY - touchY;
    const { scrollTop, scrollHeight, clientHeight } = element;

    const isAtTop = scrollTop <= 0 && deltaY < 0;
    const isAtBottom = Math.ceil(scrollTop + clientHeight) >= scrollHeight && deltaY > 0;

    if (isAtTop || isAtBottom) {
      e.preventDefault();
    }
    e.stopPropagation();
  };

  element.addEventListener('wheel', handleWheel, { passive: false });
  element.addEventListener('touchstart', handleTouchStart, { passive: true });
  element.addEventListener('touchmove', handleTouchMove, { passive: false });

  return () => {
    element.removeEventListener('wheel', handleWheel);
    element.removeEventListener('touchstart', handleTouchStart);
    element.removeEventListener('touchmove', handleTouchMove);
  };
};

/**
 * Persists the sidebar scroll position to sessionStorage so the user's
 * scroll location is remembered across page transitions and reloads.
 *
 * @param {HTMLElement} element - The scrollable sidebar DOM node
 */
export const saveSidebarScroll = (element) => {
  if (element) {
    try {
      sessionStorage.setItem('eazyworld_sidebar_scroll_pos', String(element.scrollTop));
    } catch (e) {
      // Ignore sessionStorage quota / privacy restrictions
    }
  }
};

/**
 * Restores the sidebar scroll position from sessionStorage.
 *
 * @param {HTMLElement} element - The scrollable sidebar DOM node
 */
export const restoreSidebarScroll = (element) => {
  if (element) {
    try {
      const saved = sessionStorage.getItem('eazyworld_sidebar_scroll_pos');
      if (saved !== null) {
        element.scrollTop = parseInt(saved, 10) || 0;
      }
    } catch (e) {
      // Ignore
    }
  }
};

/**
 * Smoothly scrolls the sidebar viewport to bring the currently active menu item into view.
 *
 * @param {HTMLElement} container - The scrollable sidebar container
 * @param {string} activeMenu - The active menu name
 */
export const scrollToActiveItem = (container, activeMenu) => {
  if (!container || !activeMenu) return;

  const activeElement = container.querySelector(`.sub-nav-item.active, .nav-item.active`);
  if (!activeElement) return;

  const containerRect = container.getBoundingClientRect();
  const elemRect = activeElement.getBoundingClientRect();

  const isAbove = elemRect.top < containerRect.top;
  const isBelow = elemRect.bottom > containerRect.bottom;

  if (isAbove || isBelow) {
    activeElement.scrollIntoView({
      behavior: 'smooth',
      block: 'nearest'
    });
  }
};

/**
 * Helper to expand or collapse all accordion sections at once.
 *
 * @param {Array<Function>} setters - Array of React state setters for accordion sections
 * @param {boolean} isOpen - Whether to open (true) or collapse (false)
 */
export const setAllAccordions = (setters, isOpen) => {
  if (Array.isArray(setters)) {
    setters.forEach((setFn) => {
      if (typeof setFn === 'function') setFn(isOpen);
    });
  }
};

// ==============================================================================
// SIDEBAR REACT COMPONENT
// ==============================================================================

const Sidebar = ({
  user,
  sidebarOpen = true,
  activeMenu,
  onMenuClick,
  onLogout,
  masterEntryOpen,
  setMasterEntryOpen,
  registrationOpen,
  setRegistrationOpen,
  evaluationOpen,
  setEvaluationOpen,
  documentsOpen,
  setDocumentsOpen,
  reportsOpen,
  setReportsOpen
}) => {
  const navRef = useRef(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [showSearch, setShowSearch] = useState(false);

  // Dynamic user name
  const userName = user?.name || 'RAMA KRISHNAN';
  const uppercaseName = userName.toUpperCase();

  // 1. Separate Scroll Functionality:
  // Bind separate scroll handling to the sidebar navigation container
  useEffect(() => {
    const navElem = navRef.current;
    if (!navElem) return;

    // Attach isolated wheel and touch scrolling
    const cleanupScroll = enableSeparateScroll(navElem);

    // Restore previously saved scroll position
    restoreSidebarScroll(navElem);

    // Track scroll events to persist position
    const handleScroll = () => saveSidebarScroll(navElem);
    navElem.addEventListener('scroll', handleScroll, { passive: true });

    return () => {
      cleanupScroll();
      navElem.removeEventListener('scroll', handleScroll);
    };
  }, []);

  // 2. Auto-scroll active item into view when activeMenu changes
  useEffect(() => {
    if (navRef.current && activeMenu) {
      // Delay slightly to allow accordions to finish expanding
      const timer = setTimeout(() => {
        scrollToActiveItem(navRef.current, activeMenu);
      }, 150);
      return () => clearTimeout(timer);
    }
  }, [activeMenu]);

  // Memoized accordion setters array
  const accordionSetters = useMemo(() => [
    setMasterEntryOpen,
    setRegistrationOpen,
    setEvaluationOpen,
    setDocumentsOpen,
    setReportsOpen
  ], [
    setMasterEntryOpen,
    setRegistrationOpen,
    setEvaluationOpen,
    setDocumentsOpen,
    setReportsOpen
  ]);

  const handleExpandAll = useCallback(() => {
    setAllAccordions(accordionSetters, true);
  }, [accordionSetters]);

  const handleCollapseAll = useCallback(() => {
    setAllAccordions(accordionSetters, false);
  }, [accordionSetters]);

  // Quick filter matching logic
  const isMatch = useCallback((title) => {
    if (!searchQuery.trim()) return true;
    return title.toLowerCase().includes(searchQuery.toLowerCase().trim());
  }, [searchQuery]);

  // Automatically expand all sections if user is actively searching
  useEffect(() => {
    if (searchQuery.trim()) {
      handleExpandAll();
    }
  }, [searchQuery, handleExpandAll]);

  return (
    <aside className={`sidebar ${sidebarOpen ? 'open' : ''}`}>
      {/* Sidebar Header */}
      <div className="sidebar-header">
        <div className="sidebar-brand-badge">EW</div>
        <div className="sidebar-brand-info">
          <span className="sidebar-brand-title">Eazyworld EHS</span>
          <span className="sidebar-user-greeting">HI, {uppercaseName}</span>
        </div>
      </div>

      {/* Quick Search & Accordion Controls Bar */}
      <div className="sidebar-toolbar" style={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        padding: '0.5rem 0.85rem',
        borderBottom: '1px solid rgba(255, 255, 255, 0.05)',
        backgroundColor: 'rgba(0, 0, 0, 0.15)'
      }}>
        {showSearch ? (
          <div style={{ display: 'flex', alignItems: 'center', width: '100%', gap: '6px' }}>
            <Search size={14} color="#9ca3af" />
            <input
              type="text"
              placeholder="Search menus..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              autoFocus
              style={{
                flex: 1,
                background: 'rgba(255, 255, 255, 0.08)',
                border: '1px solid rgba(255, 255, 255, 0.15)',
                borderRadius: '4px',
                color: '#ffffff',
                fontSize: '12px',
                padding: '3px 8px',
                outline: 'none'
              }}
            />
            <button
              onClick={() => { setShowSearch(false); setSearchQuery(''); }}
              style={{ background: 'none', border: 'none', color: '#9ca3af', cursor: 'pointer', padding: 0 }}
              title="Close search"
            >
              <X size={14} />
            </button>
          </div>
        ) : (
          <>
            <button
              onClick={() => setShowSearch(true)}
              style={{
                background: 'none',
                border: 'none',
                color: '#9ca3af',
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                gap: '4px',
                fontSize: '11px',
                fontWeight: 600,
                letterSpacing: '0.04em'
              }}
              title="Search menu items"
            >
              <Search size={13} />
              <span>SEARCH</span>
            </button>
            <div style={{ display: 'flex', gap: '8px' }}>
              <button
                onClick={handleExpandAll}
                style={{ background: 'none', border: 'none', color: '#9ca3af', cursor: 'pointer', padding: '2px' }}
                title="Expand all sections"
              >
                <ChevronsDown size={14} />
              </button>
              <button
                onClick={handleCollapseAll}
                style={{ background: 'none', border: 'none', color: '#9ca3af', cursor: 'pointer', padding: '2px' }}
                title="Collapse all sections"
              >
                <ChevronsUp size={14} />
              </button>
            </div>
          </>
        )}
      </div>

      {/* Scrollable Navigation Body with Separate Isolated Scroll */}
      <nav className="sidebar-nav" ref={navRef}>
        {/* Dashboard */}
        {isMatch('Dashboard') && (
          <div
            className={`nav-item ${activeMenu === 'Dashboard' ? 'active' : ''}`}
            onClick={() => onMenuClick('Dashboard')}
          >
            <div className="nav-item-left">
              <span className="nav-icon"><Gauge size={18} /></span>
              <span>Dashboard</span>
            </div>
          </div>
        )}

        {/* Administration Section */}
        {isMatch('User Management') && (
          <>
            <div className="nav-section-title">ADMINISTRATION</div>
            <div
              className={`nav-item ${activeMenu === 'User Management' ? 'active' : ''}`}
              onClick={() => onMenuClick('User Management')}
            >
              <div className="nav-item-left">
                <span className="nav-icon"><Users size={18} /></span>
                <span>User Management</span>
              </div>
            </div>
          </>
        )}

        {/* Manage Section */}
        <div className="nav-section-title">MANAGE</div>

        {/* Master Entry Parent */}
        <div
          className={`nav-item ${activeMenu === 'Master Entry' ? 'active' : ''}`}
          onClick={() => setMasterEntryOpen(!masterEntryOpen)}
        >
          <div className="nav-item-left">
            <span className="nav-icon"><Layers size={18} /></span>
            <span>Master Entry</span>
          </div>
          {masterEntryOpen ? (
            <ChevronDown size={16} className="chevron-icon" />
          ) : (
            <ChevronRight size={16} className="chevron-icon" />
          )}
        </div>

        {/* Master Entry Submenus */}
        {masterEntryOpen && (
          <div className="sub-nav-container">
            {isMatch('Training Title') && (
              <div
                className={`sub-nav-item ${activeMenu === 'Training Title' ? 'active' : ''}`}
                onClick={() => onMenuClick('Training Title')}
              >
                <span className="nav-icon"><Tv size={16} /></span>
                <span>Training Title</span>
              </div>
            )}

            {isMatch('Batch No') && (
              <div
                className={`sub-nav-item ${activeMenu === 'Batch No' ? 'active' : ''}`}
                onClick={() => onMenuClick('Batch No')}
              >
                <span className="nav-icon"><Layers size={16} /></span>
                <span>Batch No</span>
              </div>
            )}

            {isMatch('Organization Details') && (
              <div
                className={`sub-nav-item ${activeMenu === 'Organization Details' ? 'active' : ''}`}
                onClick={() => onMenuClick('Organization Details')}
              >
                <span className="nav-icon"><Building2 size={16} /></span>
                <span>Organization Details</span>
              </div>
            )}

            {isMatch('Company Info') && (
              <div
                className={`sub-nav-item ${activeMenu === 'Company Info' ? 'active' : ''}`}
                onClick={() => onMenuClick('Company Info')}
              >
                <span className="nav-icon"><Factory size={16} /></span>
                <span>Company Info</span>
              </div>
            )}

            {isMatch('Trainers Name') && (
              <div
                className={`sub-nav-item ${activeMenu === 'Trainers Name' ? 'active' : ''}`}
                onClick={() => onMenuClick('Trainers Name')}
              >
                <span className="nav-icon"><User size={16} /></span>
                <span>Trainers Name</span>
              </div>
            )}

            {isMatch('Work Location') && (
              <div
                className={`sub-nav-item ${activeMenu === 'Work Location' ? 'active' : ''}`}
                onClick={() => onMenuClick('Work Location')}
              >
                <span className="nav-icon"><MapPin size={16} /></span>
                <span>Work Location</span>
              </div>
            )}

            {isMatch('Project Name') && (
              <div
                className={`sub-nav-item ${activeMenu === 'Project Name' ? 'active' : ''}`}
                onClick={() => onMenuClick('Project Name')}
              >
                <span className="nav-icon"><Building size={16} /></span>
                <span>Project Name</span>
              </div>
            )}

            {isMatch('Driving License') && (
              <div
                className={`sub-nav-item ${activeMenu === 'Driving License' ? 'active' : ''}`}
                onClick={() => onMenuClick('Driving License')}
              >
                <span className="nav-icon"><CreditCard size={16} /></span>
                <span>Driving License</span>
              </div>
            )}
          </div>
        )}

        {/* Registration Parent */}
        <div
          className={`nav-item ${activeMenu === 'Registration' ? 'active' : ''}`}
          onClick={() => setRegistrationOpen(!registrationOpen)}
        >
          <div className="nav-item-left">
            <span className="nav-icon"><ClipboardList size={18} /></span>
            <span>Registration</span>
          </div>
          {registrationOpen ? (
            <ChevronDown size={16} className="chevron-icon" />
          ) : (
            <ChevronRight size={16} className="chevron-icon" />
          )}
        </div>

        {/* Registration Submenus */}
        {registrationOpen && (
          <div className="sub-nav-container">
            {isMatch('Registration List') && (
              <div
                className={`sub-nav-item ${activeMenu === 'Registration List' ? 'active' : ''}`}
                onClick={() => onMenuClick('Registration List')}
              >
                <span className="nav-icon"><UserPlus size={16} /></span>
                <span>Registration List</span>
              </div>
            )}

            {isMatch('Equipments') && (
              <div
                className={`sub-nav-item ${activeMenu === 'Equipments' ? 'active' : ''}`}
                onClick={() => onMenuClick('Equipments')}
              >
                <span className="nav-icon"><FileEdit size={16} /></span>
                <span>Equipments</span>
              </div>
            )}

            {isMatch('Checklist') && (
              <div
                className={`sub-nav-item ${activeMenu === 'Checklist' ? 'active' : ''}`}
                onClick={() => onMenuClick('Checklist')}
              >
                <span className="nav-icon"><CheckSquare size={16} /></span>
                <span>Checklist</span>
              </div>
            )}

            {isMatch('TPI Inspection') && (
              <div
                className={`sub-nav-item ${activeMenu === 'TPI Inspection' ? 'active' : ''}`}
                onClick={() => onMenuClick('TPI Inspection')}
              >
                <span className="nav-icon"><ShieldCheck size={16} /></span>
                <span>TPI Inspection</span>
              </div>
            )}
          </div>
        )}

        {/* EVALUATION Section */}
        <div className="nav-section-title">EVALUATION</div>

        {/* Evaluation Parent */}
        <div
          className={`nav-item ${activeMenu === 'Evaluation' ? 'active' : ''}`}
          onClick={() => setEvaluationOpen(!evaluationOpen)}
        >
          <div className="nav-item-left">
            <span className="nav-icon"><UserCheck size={18} /></span>
            <span>Evaluation</span>
          </div>
          {evaluationOpen ? (
            <ChevronDown size={16} className="chevron-icon" />
          ) : (
            <ChevronRight size={16} className="chevron-icon" />
          )}
        </div>

        {/* Evaluation Submenus */}
        {evaluationOpen && (
          <div className="sub-nav-container">
            {isMatch('Participant Feedback') && (
              <div
                className={`sub-nav-item ${activeMenu === 'Participant Feedback' ? 'active' : ''}`}
                onClick={() => onMenuClick('Participant Feedback')}
              >
                <span className="nav-icon"><MessageSquare size={16} /></span>
                <span>Participant Feedback</span>
              </div>
            )}

            {isMatch('Personal Evaluations') && (
              <div
                className={`sub-nav-item ${activeMenu === 'Personal Evaluations' ? 'active' : ''}`}
                onClick={() => onMenuClick('Personal Evaluations')}
              >
                <span className="nav-icon"><UserCheck size={16} /></span>
                <span>Personal Evaluations</span>
              </div>
            )}

            {isMatch('Evaluation Form') && (
              <div
                className={`sub-nav-item ${activeMenu === 'Evaluation Form' ? 'active' : ''}`}
                onClick={() => onMenuClick('Evaluation Form')}
              >
                <span className="nav-icon"><ClipboardList size={16} /></span>
                <span>Evaluation Form</span>
              </div>
            )}

            {isMatch('View Evaluation') && (
              <div
                className={`sub-nav-item ${activeMenu === 'View Evaluation' ? 'active' : ''}`}
                onClick={() => onMenuClick('View Evaluation')}
              >
                <span className="nav-icon"><Search size={16} /></span>
                <span>View Evaluation</span>
              </div>
            )}
          </div>
        )}

        {/* DOCUMENTS Section */}
        <div className="nav-section-title">DOCUMENTS</div>

        {/* Documents Parent */}
        <div
          className={`nav-item ${activeMenu === 'Documents' ? 'active' : ''}`}
          onClick={() => setDocumentsOpen(!documentsOpen)}
        >
          <div className="nav-item-left">
            <span className="nav-icon"><Award size={18} /></span>
            <span>Documents</span>
          </div>
          {documentsOpen ? (
            <ChevronDown size={16} className="chevron-icon" />
          ) : (
            <ChevronRight size={16} className="chevron-icon" />
          )}
        </div>

        {/* Documents Submenus */}
        {documentsOpen && (
          <div className="sub-nav-container">
            {isMatch('Certificate Print') && (
              <div
                className={`sub-nav-item ${activeMenu === 'Certificate Print' ? 'active' : ''}`}
                onClick={() => onMenuClick('Certificate Print')}
              >
                <span className="nav-icon"><Award size={16} /></span>
                <span>Certificate Print</span>
              </div>
            )}

            {isMatch('Renewal') && (
              <div
                className={`sub-nav-item ${activeMenu === 'Renewal' ? 'active' : ''}`}
                onClick={() => onMenuClick('Renewal')}
              >
                <span className="nav-icon"><RotateCw size={16} /></span>
                <span>Renewal</span>
              </div>
            )}

            {isMatch('Attendance Sheet') && (
              <div
                className={`sub-nav-item ${activeMenu === 'Attendance Sheet' ? 'active' : ''}`}
                onClick={() => onMenuClick('Attendance Sheet')}
              >
                <span className="nav-icon"><Printer size={16} /></span>
                <span>Attendance Sheet</span>
              </div>
            )}
          </div>
        )}

        {/* REPORTS Section */}
        <div className="nav-section-title">REPORTS</div>

        {/* Reports Parent */}
        <div
          className={`nav-item ${activeMenu === 'Reports' ? 'active' : ''}`}
          onClick={() => setReportsOpen(!reportsOpen)}
        >
          <div className="nav-item-left">
            <span className="nav-icon"><BarChart3 size={18} /></span>
            <span>Reports</span>
          </div>
          {reportsOpen ? (
            <ChevronDown size={16} className="chevron-icon" />
          ) : (
            <ChevronRight size={16} className="chevron-icon" />
          )}
        </div>

        {/* Reports Submenus */}
        {reportsOpen && (
          <div className="sub-nav-container">
            {isMatch('Batch Report') && (
              <div
                className={`sub-nav-item ${activeMenu === 'Batch Report' ? 'active' : ''}`}
                onClick={() => onMenuClick('Batch Report')}
              >
                <span className="nav-icon"><Users size={16} /></span>
                <span>Batch Report</span>
              </div>
            )}

            {isMatch('Overall Report') && (
              <div
                className={`sub-nav-item ${activeMenu === 'Overall Report' ? 'active' : ''}`}
                onClick={() => onMenuClick('Overall Report')}
              >
                <span className="nav-icon"><ClipboardList size={16} /></span>
                <span>Overall Report</span>
              </div>
            )}

            {isMatch('Monthly Report') && (
              <div
                className={`sub-nav-item ${activeMenu === 'Monthly Report' ? 'active' : ''}`}
                onClick={() => onMenuClick('Monthly Report')}
              >
                <span className="nav-icon"><Calendar size={16} /></span>
                <span>Monthly Report</span>
              </div>
            )}

            {isMatch('Consolidated Report') && (
              <div
                className={`sub-nav-item ${activeMenu === 'Consolidated Report' ? 'active' : ''}`}
                onClick={() => onMenuClick('Consolidated Report')}
              >
                <span className="nav-icon"><Layers size={16} /></span>
                <span>Consolidated Report</span>
              </div>
            )}
          </div>
        )}
      </nav>

      {/* Sidebar Pinned Bottom Action */}
      <div className="sidebar-bottom-action">
        <button
          className="sidebar-logout-btn"
          onClick={onLogout}
          title="Sign Out of Eazyworld"
        >
          <LogOut size={16} />
          <span>Sign Out</span>
        </button>
      </div>
    </aside>
  );
};

export default Sidebar;
