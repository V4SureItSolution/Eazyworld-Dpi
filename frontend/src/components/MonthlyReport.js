import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { ShieldCheck, Printer, Download, Users, CheckSquare, CheckCircle, AlertTriangle, Filter } from 'lucide-react';
import api from '../Api';
import { downloadCSV } from '../utils/exportCsv';
import InspectionCertificateModal from './InspectionCertificateModal';
import './TpiInspection.css';

const MonthlyReport = () => {
  const [organizations, setOrganizations] = useState([]);
  const [selectedOrg, setSelectedOrg] = useState('ALL');
  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');
  const [reportData, setReportData] = useState({ candidates: [], inspections: [], summary: null });
  const [activeTab, setActiveTab] = useState('inspections'); // 'inspections' | 'candidates'
  const [searchTerm, setSearchTerm] = useState('');
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState(null);
  const [notification, setNotification] = useState(null);
  const [printModalInspection, setPrintModalInspection] = useState(null);

  const showToast = (msg) => {
    setNotification(msg);
    setTimeout(() => setNotification(null), 3000);
  };

  const loadOrganizations = useCallback(async () => {
    try {
      const res = await api.get('/organization-details');
      if (Array.isArray(res.data)) {
        setOrganizations(res.data);
      }
    } catch (err) {
      console.warn('Could not load organizations:', err);
    }
  }, []);

  const fetchReport = useCallback(async (org = 'ALL', from = '', to = '', showBanner = false) => {
    setLoading(true);
    setErrorMsg(null);
    try {
      const params = {};
      if (org && org !== 'ALL') params.organization = org;
      if (from) params.fromDate = from;
      if (to) params.toDate = to;
      const res = await api.get('/reports/monthly', { params });
      setReportData({
        candidates: Array.isArray(res.data?.candidates) ? res.data.candidates : [],
        inspections: Array.isArray(res.data?.inspections) ? res.data.inspections : [],
        summary: res.data?.summary || null
      });
      if (showBanner) {
        showToast(
          `Loaded Monthly Report (${org === 'ALL' ? 'All Organizations' : org}${from || to ? `, ${from || 'Start'} to ${to || 'End'}` : ''})`
        );
      }
    } catch (err) {
      console.error('Monthly report fetch failed:', err);
      setErrorMsg(err.response?.data?.error || 'Failed to load monthly report from backend.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadOrganizations();
    fetchReport('ALL', '', '', false);
  }, [loadOrganizations, fetchReport]);

  const handleViewReport = () => {
    fetchReport(selectedOrg, fromDate, toDate, true);
  };

  const filteredInspections = useMemo(() => {
    const q = searchTerm.toLowerCase().trim();
    if (!q) return reportData.inspections;
    return reportData.inspections.filter((i) =>
      (i.inspectionCode && i.inspectionCode.toLowerCase().includes(q)) ||
      (i.documentNo && i.documentNo.toLowerCase().includes(q)) ||
      (i.documentTitle && i.documentTitle.toLowerCase().includes(q)) ||
      (i.customerName && i.customerName.toLowerCase().includes(q)) ||
      (i.siteLocation && i.siteLocation.toLowerCase().includes(q)) ||
      (i.assetCode && i.assetCode.toLowerCase().includes(q))
    );
  }, [reportData.inspections, searchTerm]);

  const filteredCandidates = useMemo(() => {
    const q = searchTerm.toLowerCase().trim();
    if (!q) return reportData.candidates;
    return reportData.candidates.filter((c) =>
      (c.regNo && c.regNo.toLowerCase().includes(q)) ||
      (c.batchNo && c.batchNo.toLowerCase().includes(q)) ||
      (c.name && c.name.toLowerCase().includes(q)) ||
      (c.company && c.company.toLowerCase().includes(q)) ||
      (c.designation && c.designation.toLowerCase().includes(q))
    );
  }, [reportData.candidates, searchTerm]);

  const handleExportCSV = () => {
    if (activeTab === 'candidates') {
      const rows = filteredCandidates.map((c, idx) => ({
        '#': idx + 1,
        'Reg Code': c.regNo,
        'Candidate Name': c.name,
        'Batch No': c.batchNo || '—',
        'Company': c.company || '—',
        'Designation': c.designation || '—',
        'Contact / Mobile': c.mobile || c.aadharNo || '—',
        'Registration Date': c.date || '—',
        'Status': c.status || 'Active'
      }));
      downloadCSV(rows, 'Monthly_Report_Candidates');
    } else {
      const rows = filteredInspections.map((i, idx) => ({
        '#': idx + 1,
        'Inspection Code': i.inspectionCode,
        'Document No': i.documentNo,
        'Equipment / Title': i.documentTitle,
        'Customer Name': i.customerName || '—',
        'Site Location': i.siteLocation || '—',
        'Asset / Serial No': i.assetCode || '—',
        'Inspection Date': i.inspectionDate || '—',
        'Overall Verdict': i.overallStatus
      }));
      downloadCSV(rows, 'Monthly_Report_Checklists');
    }
  };

  return (
    <div className="tpi-container">
      {/* Header Row */}
      <div className="tpi-header-row">
        <div>
          <h1 className="tpi-title">Monthly Analytics Report</h1>
          <p className="tpi-subtitle">
            Date-bounded periodic audit of equipment safety checklists and candidate enrollments
          </p>
        </div>
        <div style={{ display: 'flex', gap: '10px' }}>
          <button
            type="button"
            className="tpi-btn tpi-btn-secondary"
            onClick={handleExportCSV}
            title="Download active records as CSV"
          >
            <Download size={16} />
            <span>Export CSV</span>
          </button>
          <button
            type="button"
            className="tpi-btn tpi-btn-primary"
            onClick={() => window.print()}
            title="Print Report"
          >
            <Printer size={16} />
            <span>Print Report</span>
          </button>
        </div>
      </div>

      {notification && (
        <div style={{
          padding: '0.75rem 1.25rem',
          backgroundColor: '#f0fdf4',
          color: '#16a34a',
          border: '1px solid #bbf7d0',
          borderRadius: '8px',
          fontSize: '0.9rem',
          fontWeight: 600
        }}>
          {notification}
        </div>
      )}

      {errorMsg && (
        <div style={{
          padding: '0.75rem 1.25rem',
          backgroundColor: '#fef2f2',
          color: '#b91c1c',
          border: '1px solid #fecaca',
          borderRadius: '8px',
          fontSize: '0.9rem',
          fontWeight: 600
        }}>
          {errorMsg}
        </div>
      )}

      {/* Filter Card */}
      <div className="tpi-card" style={{ padding: '1.25rem 1.5rem' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '1.25rem', flexWrap: 'wrap' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', minWidth: '240px', flex: 1 }}>
            <Filter size={18} color="#6b7280" />
            <span style={{ fontSize: '0.875rem', fontWeight: 700, color: '#374151' }}>Organization:</span>
            <select
              className="tpi-select"
              value={selectedOrg}
              onChange={(e) => setSelectedOrg(e.target.value)}
              style={{ flex: 1 }}
            >
              <option value="ALL">All Organizations</option>
              {organizations.map((o) => (
                <option key={o.id} value={o.name}>
                  {o.name}
                </option>
              ))}
            </select>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', minWidth: '180px' }}>
            <span style={{ fontSize: '0.875rem', fontWeight: 700, color: '#374151' }}>From:</span>
            <input
              type="date"
              className="tpi-input"
              value={fromDate}
              onChange={(e) => setFromDate(e.target.value)}
              style={{ flex: 1 }}
            />
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', minWidth: '180px' }}>
            <span style={{ fontSize: '0.875rem', fontWeight: 700, color: '#374151' }}>To:</span>
            <input
              type="date"
              className="tpi-input"
              value={toDate}
              onChange={(e) => setToDate(e.target.value)}
              style={{ flex: 1 }}
            />
          </div>

          <div style={{ minWidth: '200px', flex: 1 }}>
            <input
              type="text"
              className="tpi-input"
              placeholder="Quick search in results..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              style={{ width: '100%' }}
            />
          </div>

          <button
            type="button"
            className="tpi-btn tpi-btn-primary"
            onClick={handleViewReport}
            disabled={loading}
          >
            {loading ? 'Loading...' : 'View Report'}
          </button>
        </div>
      </div>

      {/* Stat Cards */}
      {reportData.summary && (
        <div className="tpi-stats-grid">
          <div className="tpi-stat-card">
            <div className="tpi-stat-icon blue">
              <CheckSquare size={22} />
            </div>
            <div>
              <div className="tpi-stat-val">{reportData.summary.totalInspections}</div>
              <div className="tpi-stat-label">Checklist Inspections</div>
            </div>
          </div>
          <div className="tpi-stat-card">
            <div className="tpi-stat-icon green">
              <CheckCircle size={22} />
            </div>
            <div>
              <div className="tpi-stat-val" style={{ color: '#16a34a' }}>{reportData.summary.acceptableCount}</div>
              <div className="tpi-stat-label">Acceptable Status</div>
            </div>
          </div>
          <div className="tpi-stat-card">
            <div className="tpi-stat-icon red">
              <AlertTriangle size={22} />
            </div>
            <div>
              <div className="tpi-stat-val" style={{ color: '#dc2626' }}>
                {(reportData.summary.conditionalCount || 0) + (reportData.summary.notAcceptableCount || 0)}
              </div>
              <div className="tpi-stat-label">Conditional / Not OK</div>
            </div>
          </div>
          <div className="tpi-stat-card">
            <div className="tpi-stat-icon yellow">
              <Users size={22} />
            </div>
            <div>
              <div className="tpi-stat-val" style={{ color: '#0284c7' }}>{reportData.summary.totalCandidates}</div>
              <div className="tpi-stat-label">Candidates Registered</div>
            </div>
          </div>
        </div>
      )}

      {/* Tabs */}
      <div style={{ display: 'flex', gap: '8px' }}>
        <button
          type="button"
          className={`tpi-btn ${activeTab === 'inspections' ? 'tpi-btn-primary' : 'tpi-btn-secondary'}`}
          onClick={() => setActiveTab('inspections')}
        >
          Equipment Checklists ({filteredInspections.length})
        </button>
        <button
          type="button"
          className={`tpi-btn ${activeTab === 'candidates' ? 'tpi-btn-primary' : 'tpi-btn-secondary'}`}
          onClick={() => setActiveTab('candidates')}
        >
          Candidate Registrations ({filteredCandidates.length})
        </button>
      </div>

      {/* Results Card (Exact Match to Photo) */}
      {activeTab === 'inspections' && (
        <div className="tpi-card">
          <div className="tpi-card-header">
            <h2 className="tpi-card-title">
              <ShieldCheck size={20} color="#584bf7" />
              <span>Inspection Log &amp; Records ({filteredInspections.length})</span>
            </h2>
            <span className="tpi-badge-doc">52 Official Templates Active</span>
          </div>

          <div className="tpi-table-container">
            <table className="tpi-check-table">
              <thead>
                <tr>
                  <th style={{ width: '50px', textAlign: 'center' }}>#</th>
                  <th>INSPECTION CODE</th>
                  <th>DOCUMENT &amp; EQUIPMENT</th>
                  <th>CUSTOMER NAME</th>
                  <th>SITE LOCATION</th>
                  <th>ASSET / SERIAL NO</th>
                  <th>INSPECTION DATE</th>
                  <th>OVERALL VERDICT</th>
                  <th style={{ textAlign: 'center' }}>ACTIONS</th>
                </tr>
              </thead>
              <tbody>
                {loading ? (
                  <tr>
                    <td colSpan="9" style={{ textAlign: 'center', padding: '2.5rem', color: '#6b7280' }}>
                      Loading monthly checklist records...
                    </td>
                  </tr>
                ) : filteredInspections.length === 0 ? (
                  <tr>
                    <td colSpan="9" style={{ textAlign: 'center', padding: '2.5rem', color: '#6b7280' }}>
                      No checklist records found matching your filters.
                    </td>
                  </tr>
                ) : (
                  filteredInspections.map((insp, idx) => (
                    <tr key={insp.id || idx}>
                      <td style={{ textAlign: 'center', fontWeight: 600, color: '#6b7280' }}>{idx + 1}</td>
                      <td>
                        <span style={{ fontWeight: 700, color: '#1e3a8a', letterSpacing: '0.02em' }}>
                          {insp.inspectionCode}
                        </span>
                      </td>
                      <td>
                        <div>
                          <strong style={{ color: '#111827' }}>{insp.documentTitle}</strong>
                          <div style={{ fontSize: '0.75rem', color: '#4338ca', fontWeight: 600 }}>
                            {insp.documentNo}
                          </div>
                        </div>
                      </td>
                      <td style={{ fontWeight: 600, color: '#374151' }}>{insp.customerName || '—'}</td>
                      <td style={{ color: '#6b7280' }}>{insp.siteLocation || '—'}</td>
                      <td>
                        <code style={{ background: '#f1f5f9', padding: '2px 6px', borderRadius: '4px', fontSize: '0.8rem', color: '#334155' }}>
                          {insp.assetCode || '—'}
                        </code>
                      </td>
                      <td style={{ color: '#374151', fontSize: '0.85rem' }}>{insp.inspectionDate || '—'}</td>
                      <td>
                        <span
                          className={`tpi-res-btn ${
                            insp.overallStatus === 'ACCEPTABLE'
                              ? 'ok active'
                              : insp.overallStatus === 'CONDITIONAL'
                              ? 'na active'
                              : 'not-ok active'
                          }`}
                          style={{ borderRadius: '6px', cursor: 'default', display: 'inline-block' }}
                        >
                          {insp.overallStatus}
                        </span>
                      </td>
                      <td>
                        <div style={{ display: 'flex', gap: '6px', justifyContent: 'center' }}>
                          <button
                            type="button"
                            className="tpi-btn tpi-btn-secondary"
                            style={{ padding: '5px 8px' }}
                            title="Print 1:1 ISO Certificate"
                            onClick={() => setPrintModalInspection(insp)}
                          >
                            <Printer size={15} color="#2563eb" />
                          </button>
                          <button
                            type="button"
                            className="tpi-btn tpi-btn-secondary"
                            style={{ padding: '5px 8px' }}
                            title="Download CSV"
                            onClick={handleExportCSV}
                          >
                            <Download size={15} color="#4b5563" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Candidate Registrations Tab (Exact Match to Photo) */}
      {activeTab === 'candidates' && (
        <div className="tpi-card">
          <div className="tpi-card-header">
            <h2 className="tpi-card-title">
              <ShieldCheck size={20} color="#584bf7" />
              <span>Candidate Enrollment Records ({filteredCandidates.length})</span>
            </h2>
            <span className="tpi-badge-doc">
              {selectedOrg === 'ALL' ? 'All Organizations Active' : `${selectedOrg} Active`}
            </span>
          </div>

          <div className="tpi-table-container">
            <table className="tpi-check-table">
              <thead>
                <tr>
                  <th style={{ width: '50px', textAlign: 'center' }}>#</th>
                  <th>REGISTRATION CODE</th>
                  <th>CANDIDATE &amp; BATCH</th>
                  <th>COMPANY / SPONSOR</th>
                  <th>DESIGNATION / ROLE</th>
                  <th>CONTACT / MOBILE</th>
                  <th>REGISTRATION DATE</th>
                  <th>STATUS</th>
                  <th style={{ textAlign: 'center' }}>ACTIONS</th>
                </tr>
              </thead>
              <tbody>
                {loading ? (
                  <tr>
                    <td colSpan="9" style={{ textAlign: 'center', padding: '2.5rem', color: '#6b7280' }}>
                      Loading candidate records...
                    </td>
                  </tr>
                ) : filteredCandidates.length === 0 ? (
                  <tr>
                    <td colSpan="9" style={{ textAlign: 'center', padding: '2.5rem', color: '#6b7280' }}>
                      No candidate records found matching your filters.
                    </td>
                  </tr>
                ) : (
                  filteredCandidates.map((cand, idx) => (
                    <tr key={cand.id || idx}>
                      <td style={{ textAlign: 'center', fontWeight: 600, color: '#6b7280' }}>{idx + 1}</td>
                      <td>
                        <span style={{ fontWeight: 700, color: '#1e3a8a', letterSpacing: '0.02em' }}>
                          {cand.regNo}
                        </span>
                      </td>
                      <td>
                        <div>
                          <strong style={{ color: '#111827' }}>{cand.name}</strong>
                          <div style={{ fontSize: '0.75rem', color: '#4338ca', fontWeight: 600 }}>
                            {cand.batchNo || '—'}
                          </div>
                        </div>
                      </td>
                      <td style={{ fontWeight: 600, color: '#374151' }}>{cand.company || '—'}</td>
                      <td style={{ color: '#6b7280' }}>{cand.designation || '—'}</td>
                      <td>
                        <code style={{ background: '#f1f5f9', padding: '2px 6px', borderRadius: '4px', fontSize: '0.8rem', color: '#334155' }}>
                          {cand.mobile || cand.aadharNo || '—'}
                        </code>
                      </td>
                      <td style={{ color: '#374151', fontSize: '0.85rem' }}>{cand.date || '—'}</td>
                      <td>
                        <span
                          className={`tpi-res-btn ${
                            (cand.status || 'Active').toLowerCase() === 'active' ? 'ok active' : 'not-ok active'
                          }`}
                          style={{ borderRadius: '6px', cursor: 'default', display: 'inline-block' }}
                        >
                          {(cand.status || 'Active').toUpperCase() === 'ACTIVE' ? 'ACCEPTABLE' : (cand.status || 'Active').toUpperCase()}
                        </span>
                      </td>
                      <td>
                        <div style={{ display: 'flex', gap: '6px', justifyContent: 'center' }}>
                          <button
                            type="button"
                            className="tpi-btn tpi-btn-secondary"
                            style={{ padding: '5px 8px' }}
                            title="Print Record"
                            onClick={() => window.print()}
                          >
                            <Printer size={15} color="#2563eb" />
                          </button>
                          <button
                            type="button"
                            className="tpi-btn tpi-btn-secondary"
                            style={{ padding: '5px 8px' }}
                            title="Download CSV"
                            onClick={handleExportCSV}
                          >
                            <Download size={15} color="#4b5563" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* 1:1 ISO Controlled Certificate Modal */}
      <InspectionCertificateModal
        isOpen={Boolean(printModalInspection)}
        inspection={printModalInspection}
        onClose={() => setPrintModalInspection(null)}
      />
    </div>
  );
};

export default MonthlyReport;
