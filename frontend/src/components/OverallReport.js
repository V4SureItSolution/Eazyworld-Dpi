import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { ShieldCheck, Printer, Download, Users, CheckSquare, CheckCircle, AlertTriangle, Filter, FileSpreadsheet } from 'lucide-react';
import api from '../Api';
import { downloadCSV } from '../utils/exportCsv';
import InspectionCertificateModal from './InspectionCertificateModal';
import TpiRecordsReportTable, { filterTpiRecords, exportTpiRecordsCSV } from './TpiRecordsReportTable';
import { EW_LOGO_BASE64 } from '../constants/ewLogo';
import './TpiInspection.css';

const OverallReport = () => {
  const [batches, setBatches] = useState([]);
  const [organizations, setOrganizations] = useState([]);
  const [selectedBatch, setSelectedBatch] = useState('ALL');
  const [selectedOrg, setSelectedOrg] = useState('ALL');
  const [reportData, setReportData] = useState({ candidates: [], inspections: [], tpiRecords: [], summary: null });
  const [activeTab, setActiveTab] = useState('inspections'); // 'inspections' | 'tpiRecords' | 'candidates'
  const [searchTerm, setSearchTerm] = useState('');
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState(null);
  const [notification, setNotification] = useState(null);
  const [printModalInspection, setPrintModalInspection] = useState(null);

  const showToast = (msg) => {
    setNotification(msg);
    setTimeout(() => setNotification(null), 3000);
  };

  const loadFilters = useCallback(async () => {
    try {
      const [batchRes, orgRes] = await Promise.all([
        api.get('/batch-nos'),
        api.get('/organization-details')
      ]);
      if (Array.isArray(batchRes.data)) setBatches(batchRes.data);
      if (Array.isArray(orgRes.data)) setOrganizations(orgRes.data);
    } catch (err) {
      console.warn('Could not load filter options:', err);
    }
  }, []);

  const fetchReport = useCallback(async (batch = 'ALL', org = 'ALL', showBanner = false) => {
    setLoading(true);
    setErrorMsg(null);
    try {
      const params = {};
      if (batch && batch !== 'ALL') params.batchNo = batch;
      if (org && org !== 'ALL') params.organization = org;
      const res = await api.get('/reports/overall', { params });
      setReportData({
        candidates: Array.isArray(res.data?.candidates) ? res.data.candidates : [],
        inspections: Array.isArray(res.data?.inspections) ? res.data.inspections : [],
        tpiRecords: Array.isArray(res.data?.tpiRecords) ? res.data.tpiRecords : [],
        summary: res.data?.summary || null
      });
      if (showBanner) {
        showToast(
          `Loaded Overall Report (Batch: ${batch === 'ALL' ? 'All' : batch}, Org: ${org === 'ALL' ? 'All' : org})`
        );
      }
    } catch (err) {
      console.error('Overall report fetch failed:', err);
      setErrorMsg(err.response?.data?.error || 'Failed to load overall report from backend.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadFilters();
    fetchReport('ALL', 'ALL', false);
  }, [loadFilters, fetchReport]);

  const handleView = () => {
    fetchReport(selectedBatch, selectedOrg, true);
  };

  const filteredInspections = useMemo(() => {
    const q = searchTerm.toLowerCase().trim();
    if (!q) return reportData.inspections;
    return reportData.inspections.filter((i) =>
      (i.inspectionCode && i.inspectionCode.toLowerCase().includes(q)) ||
      (i.documentNo && i.documentNo.toLowerCase().includes(q)) ||
      (i.documentTitle && i.documentTitle.toLowerCase().includes(q)) ||
      (i.customerName && i.customerName.toLowerCase().includes(q)) ||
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
      (c.company && c.company.toLowerCase().includes(q))
    );
  }, [reportData.candidates, searchTerm]);

  const filteredTpiRecords = useMemo(
    () => filterTpiRecords(reportData.tpiRecords, searchTerm),
    [reportData.tpiRecords, searchTerm]
  );

  const handleExportCSV = () => {
    if (activeTab === 'tpiRecords') {
      exportTpiRecordsCSV(filteredTpiRecords, 'Overall_Report_TPI_Inspections');
    } else if (activeTab === 'candidates') {
      const rows = filteredCandidates.map((c, idx) => ({
        '#': idx + 1,
        'Reg Code': c.regNo,
        'Batch No': c.batchNo,
        'Candidate Name': c.name,
        'Company': c.company,
        'Designation': c.designation,
        'Status': c.status,
        'Date': c.date
      }));
      downloadCSV(rows, 'Overall_Report_Candidates');
    } else {
      const rows = filteredInspections.map((i, idx) => ({
        '#': idx + 1,
        'Inspection Code': i.inspectionCode,
        'Document No': i.documentNo,
        'Equipment / Title': i.documentTitle,
        'Customer': i.customerName,
        'Site Location': i.siteLocation,
        'Asset Code': i.assetCode,
        'Inspection Date': i.inspectionDate,
        'Overall Verdict': i.overallStatus
      }));
      downloadCSV(rows, 'Overall_Report_Checklists');
    }
  };

  return (
    <div className="tpi-container tpi-report-view" style={{ paddingBottom: '4.5rem' }}>
      {/* Toast Notification */}
      {notification && <div className="tpi-notification">{notification}</div>}

      {/* Header Row */}
      <div className="tpi-header-row">
        <div>
          <h1 className="tpi-title">Overall Summary Report</h1>
          <p className="tpi-subtitle">
            Cross-functional audit log of certified equipment safety checklists and registered personnel
          </p>
        </div>
        <div style={{ display: 'flex', gap: '10px' }}>
          <button
            type="button"
            className="tpi-btn tpi-btn-secondary"
            onClick={handleExportCSV}
            title="Download CSV"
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
      <div className="tpi-card report-filter-card" style={{ padding: '1.25rem 1.5rem', marginBottom: '1.25rem' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '1rem', flexWrap: 'wrap' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', minWidth: '220px', flex: '1 1 220px' }}>
            <Filter size={18} color="#6b7280" />
            <span style={{ fontSize: '0.875rem', fontWeight: 700, color: '#374151', whiteSpace: 'nowrap' }}>Batch:</span>
            <select
              className="tpi-select"
              value={selectedBatch}
              onChange={(e) => setSelectedBatch(e.target.value)}
              style={{ flex: 1, height: '38px', boxSizing: 'border-box' }}
            >
              <option value="ALL">All Batches</option>
              {batches.map((b) => (
                <option key={b.id} value={b.batchNo}>
                  {b.batchNo}{b.city ? ` — ${b.city}` : ''}
                </option>
              ))}
            </select>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', minWidth: '240px', flex: '1 1 240px' }}>
            <span style={{ fontSize: '0.875rem', fontWeight: 700, color: '#374151', whiteSpace: 'nowrap' }}>Organization:</span>
            <select
              className="tpi-select"
              value={selectedOrg}
              onChange={(e) => setSelectedOrg(e.target.value)}
              style={{ flex: 1, height: '38px', boxSizing: 'border-box' }}
            >
              <option value="ALL">All Organizations</option>
              {organizations.map((o) => (
                <option key={o.id} value={o.name}>
                  {o.name}
                </option>
              ))}
            </select>
          </div>

          <div style={{ minWidth: '220px', flex: '1 1 220px' }}>
            <input
              type="text"
              className="tpi-input"
              placeholder="Search keyword..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              style={{ width: '100%', height: '38px', boxSizing: 'border-box' }}
            />
          </div>

          <button
            type="button"
            className="tpi-btn tpi-btn-primary"
            onClick={handleView}
            disabled={loading}
            style={{ height: '38px', display: 'inline-flex', alignItems: 'center', gap: '6px', whiteSpace: 'nowrap', padding: '0 1.25rem' }}
          >
            {loading ? 'Loading...' : 'Show Report'}
          </button>
        </div>
      </div>

      {/* Official Print Letterhead Banner (Visible exclusively when printed) */}
      <div className="report-print-banner">
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', borderBottom: '2px solid #1e3a8a', paddingBottom: '10px', marginBottom: '10px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
            {EW_LOGO_BASE64 && (
              <img
                src={EW_LOGO_BASE64}
                alt="Eazyworld Logo"
                style={{ height: '46px', width: 'auto', objectFit: 'contain' }}
              />
            )}
            <div>
              <div style={{ fontSize: '12pt', fontWeight: 800, color: '#1e3a8a', letterSpacing: '0.03em', textTransform: 'uppercase', lineHeight: 1.2 }}>
                Eazyworld EHS Engineering Private Limited
              </div>
              <div style={{ fontSize: '8pt', fontWeight: 700, color: '#1e293b', marginTop: '2px' }}>
                THIRD PARTY INSPECTION &amp; SAFETY AUDIT DIVISION
              </div>
              <div style={{ fontSize: '7pt', color: '#64748b' }}>
                Sri Sakthi Sai Flats, No.27/2, B-4 Thiruvengadam Street, Perambur, Chennai - 600011 | Mob: 9025321004 | Email: director@eazyworldehsengineering.com
              </div>
            </div>
          </div>
          <div style={{ textAlign: 'right' }}>
            <div style={{ fontSize: '11pt', fontWeight: 800, color: '#0f172a', textTransform: 'uppercase' }}>
              Overall Summary Report
            </div>
            <div style={{ fontSize: '7.5pt', color: '#64748b', marginTop: '2px' }}>
              Generated: {new Date().toLocaleDateString('en-GB')} {new Date().toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' })}
            </div>
            <div style={{ fontSize: '7.5pt', fontWeight: 600, color: '#1e3a8a' }}>
              Status: OFFICIAL AUDIT RECORD
            </div>
          </div>
        </div>

        {/* Audit Filter Scope & KPI Summary Strip */}
        <div style={{ display: 'flex', justifyContent: 'space-between', background: '#f8fafc', border: '1px solid #cbd5e1', borderRadius: '4px', padding: '6px 12px', fontSize: '7.5pt', marginBottom: '12px' }}>
          <div>
            <strong>Batch:</strong> {selectedBatch === 'ALL' ? 'All Batches' : selectedBatch}
            <span style={{ margin: '0 8px', color: '#94a3b8' }}>|</span>
            <strong>Organization:</strong> {selectedOrg === 'ALL' ? 'All Organizations' : selectedOrg}
            <span style={{ margin: '0 8px', color: '#94a3b8' }}>|</span>
            <strong>Active Records:</strong>{' '}
            {activeTab === 'inspections'
              ? filteredInspections.length
              : activeTab === 'tpiRecords'
              ? filteredTpiRecords.length
              : filteredCandidates.length}
          </div>
          {reportData.summary && (
            <div style={{ display: 'flex', gap: '14px', fontWeight: 700 }}>
              <span>Checklist Records: {reportData.summary.totalInspections}</span>
              <span style={{ color: '#7e22ce' }}>TPI Inspection: {reportData.summary.totalTpiRecords ?? filteredTpiRecords.length}</span>
              <span style={{ color: '#15803d' }}>Acceptable: {reportData.summary.acceptableInspections}</span>
              <span style={{ color: '#b91c1c' }}>Not Acceptable: {reportData.summary.notAcceptableInspections || 0}</span>
              <span style={{ color: '#0369a1' }}>Candidates: {reportData.summary.totalCandidates}</span>
            </div>
          )}
        </div>
      </div>

      {/* KPI Stats Grid */}
      {reportData.summary && (
        <div className="tpi-stats-grid">
          <div className="tpi-stat-card">
            <div className="tpi-stat-icon blue">
              <CheckSquare size={22} />
            </div>
            <div>
              <div className="tpi-stat-val">{reportData.summary.totalInspections}</div>
              <div className="tpi-stat-label">Checklist Records</div>
            </div>
          </div>
          <div className="tpi-stat-card">
            <div className="tpi-stat-icon green">
              <CheckCircle size={22} />
            </div>
            <div>
              <div className="tpi-stat-val" style={{ color: '#16a34a' }}>{reportData.summary.acceptableInspections}</div>
              <div className="tpi-stat-label">Acceptable Status</div>
            </div>
          </div>
          <div className="tpi-stat-card">
            <div className="tpi-stat-icon red">
              <AlertTriangle size={22} />
            </div>
            <div>
              <div className="tpi-stat-val" style={{ color: '#dc2626' }}>{reportData.summary.notAcceptableInspections}</div>
              <div className="tpi-stat-label">Not Acceptable</div>
            </div>
          </div>
          <div className="tpi-stat-card">
            <div className="tpi-stat-icon purple">
              <FileSpreadsheet size={22} />
            </div>
            <div>
              <div className="tpi-stat-val" style={{ color: '#9333ea' }}>
                {reportData.summary.totalTpiRecords ?? filteredTpiRecords.length}
              </div>
              <div className="tpi-stat-label">TPI Inspection</div>
            </div>
          </div>
          <div className="tpi-stat-card">
            <div className="tpi-stat-icon yellow">
              <Users size={22} />
            </div>
            <div>
              <div className="tpi-stat-val" style={{ color: '#0284c7' }}>{reportData.summary.totalCandidates}</div>
              <div className="tpi-stat-label">Registered Candidates</div>
            </div>
          </div>
        </div>
      )}

      {/* Tabs */}
      <div className="tpi-tabs-row" style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
        <button
          type="button"
          className={`tpi-btn ${activeTab === 'inspections' ? 'tpi-btn-primary' : 'tpi-btn-secondary'}`}
          onClick={() => setActiveTab('inspections')}
        >
          Checklist Records ({filteredInspections.length})
        </button>
        <button
          type="button"
          className={`tpi-btn ${activeTab === 'tpiRecords' ? 'tpi-btn-primary' : 'tpi-btn-secondary'}`}
          onClick={() => setActiveTab('tpiRecords')}
        >
          TPI Inspection ({filteredTpiRecords.length})
        </button>
        <button
          type="button"
          className={`tpi-btn ${activeTab === 'candidates' ? 'tpi-btn-primary' : 'tpi-btn-secondary'}`}
          onClick={() => setActiveTab('candidates')}
        >
          Registered Candidates ({filteredCandidates.length})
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

          <div className="tpi-table-container" style={{ paddingBottom: '14px', overflowX: 'auto' }}>
            <table className="tpi-check-table">
              <thead>
                <tr>
                  <th style={{ width: '45px', textAlign: 'center' }}>#</th>
                  <th>INSPECTION CODE</th>
                  <th>DOCUMENT &amp; EQUIPMENT</th>
                  <th>CUSTOMER NAME</th>
                  <th>SITE LOCATION</th>
                  <th style={{ textAlign: 'center' }}>ASSET / SERIAL NO</th>
                  <th style={{ textAlign: 'center' }}>INSPECTION DATE</th>
                  <th style={{ textAlign: 'center' }}>OVERALL VERDICT</th>
                  <th style={{ textAlign: 'center' }}>ACTIONS</th>
                </tr>
              </thead>
              <tbody>
                {loading ? (
                  <tr>
                    <td colSpan="9" style={{ textAlign: 'center', padding: '2.5rem', color: '#6b7280' }}>
                      Loading checklist records...
                    </td>
                  </tr>
                ) : filteredInspections.length === 0 ? (
                  <tr>
                    <td colSpan="9" style={{ textAlign: 'center', padding: '2.5rem', color: '#6b7280' }}>
                      No inspection records match your filters.
                    </td>
                  </tr>
                ) : (
                  filteredInspections.map((insp, idx) => (
                    <tr key={insp.id || idx}>
                      <td style={{ textAlign: 'center', fontWeight: 600, color: '#6b7280', width: '45px' }}>{idx + 1}</td>
                      <td>
                        <span style={{ fontWeight: 700, color: '#1e3a8a', letterSpacing: '0.02em' }}>
                          {insp.inspectionCode}
                        </span>
                      </td>
                      <td>
                        <div>
                          <strong style={{ color: '#111827', display: 'block', fontSize: '0.85rem' }}>{insp.documentTitle}</strong>
                          <div style={{ fontSize: '0.75rem', color: '#4338ca', fontWeight: 600 }}>
                            {insp.documentNo}
                          </div>
                        </div>
                      </td>
                      <td style={{ fontWeight: 600, color: '#374151' }}>{insp.customerName || '—'}</td>
                      <td style={{ color: '#6b7280' }}>{insp.siteLocation || '—'}</td>
                      <td style={{ textAlign: 'center' }}>
                        <code style={{ background: '#f1f5f9', padding: '2px 6px', borderRadius: '4px', fontSize: '0.8rem', color: '#334155' }}>
                          {insp.assetCode || '—'}
                        </code>
                      </td>
                      <td style={{ textAlign: 'center', color: '#374151', fontSize: '0.825rem' }}>{insp.inspectionDate || '—'}</td>
                      <td style={{ textAlign: 'center' }}>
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
                      <td style={{ textAlign: 'center' }}>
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

      {activeTab === 'tpiRecords' && (
        <TpiRecordsReportTable
          records={filteredTpiRecords}
          loading={loading}
          onExportCSV={handleExportCSV}
        />
      )}

      {activeTab === 'candidates' && (
        <div className="tpi-card">
          <div className="tpi-card-header">
            <h2 className="tpi-card-title">
              <ShieldCheck size={20} color="#584bf7" />
              <span>Inspection Log &amp; Records ({filteredCandidates.length})</span>
            </h2>
            <span className="tpi-badge-doc">Candidate Registrations</span>
          </div>

          <div className="tpi-table-container" style={{ paddingBottom: '14px', overflowX: 'auto' }}>
            <table className="tpi-check-table">
              <thead>
                <tr>
                  <th style={{ width: '45px', textAlign: 'center' }}>#</th>
                  <th>INSPECTION CODE</th>
                  <th>DOCUMENT &amp; EQUIPMENT</th>
                  <th>CUSTOMER NAME</th>
                  <th>SITE LOCATION</th>
                  <th style={{ textAlign: 'center' }}>ASSET / SERIAL NO</th>
                  <th style={{ textAlign: 'center' }}>INSPECTION DATE</th>
                  <th style={{ textAlign: 'center' }}>OVERALL VERDICT</th>
                  <th style={{ textAlign: 'center' }}>ACTIONS</th>
                </tr>
              </thead>
              <tbody>
                {filteredCandidates.length === 0 ? (
                  <tr>
                    <td colSpan="9" style={{ textAlign: 'center', padding: '2.5rem', color: '#6b7280' }}>
                      No candidate records found.
                    </td>
                  </tr>
                ) : (
                  filteredCandidates.map((cand, idx) => (
                    <tr key={cand.id || idx}>
                      <td style={{ textAlign: 'center', fontWeight: 600, color: '#6b7280', width: '45px' }}>{idx + 1}</td>
                      <td>
                        <span style={{ fontWeight: 700, color: '#1e3a8a', letterSpacing: '0.02em' }}>
                          {cand.regNo}
                        </span>
                      </td>
                      <td>
                        <div>
                          <strong style={{ color: '#111827', display: 'block', fontSize: '0.85rem' }}>{cand.name}</strong>
                          <div style={{ fontSize: '0.75rem', color: '#4338ca', fontWeight: 600 }}>
                            {cand.batchNo || '—'}
                          </div>
                        </div>
                      </td>
                      <td style={{ fontWeight: 600, color: '#374151' }}>{cand.company || '—'}</td>
                      <td style={{ color: '#6b7280' }}>{cand.designation || '—'}</td>
                      <td style={{ textAlign: 'center' }}>
                        <code style={{ background: '#f1f5f9', padding: '2px 6px', borderRadius: '4px', fontSize: '0.8rem', color: '#334155' }}>
                          {cand.mobile || '—'}
                        </code>
                      </td>
                      <td style={{ textAlign: 'center', color: '#374151', fontSize: '0.825rem' }}>{cand.date || '—'}</td>
                      <td style={{ textAlign: 'center' }}>
                        <span
                          className={`tpi-res-btn ${
                            (cand.status || 'Active').toLowerCase() === 'active' ? 'ok active' : 'not-ok active'
                          }`}
                          style={{ borderRadius: '6px', cursor: 'default', display: 'inline-block' }}
                        >
                          {(cand.status || 'Active').toUpperCase() === 'ACTIVE' ? 'ACCEPTABLE' : (cand.status || 'Active').toUpperCase()}
                        </span>
                      </td>
                      <td style={{ textAlign: 'center', whiteSpace: 'nowrap' }}>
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

export default OverallReport;
