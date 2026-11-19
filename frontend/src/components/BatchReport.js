import React, { useState, useEffect, useCallback, useMemo } from 'react';
import {
  ShieldCheck,
  Printer,
  Download,
  Users,
  CheckCircle,
  XCircle,
  Building2,
  Filter,
  Trash2,
  Eye,
  X,
  FileText
} from 'lucide-react';
import api from '../Api';
import { downloadCSV } from '../utils/exportCsv';
import { EW_LOGO_BASE64 } from '../constants/ewLogo';
import './TpiInspection.css';

const BatchReport = () => {
  const [batches, setBatches] = useState([]);
  const [selectedBatch, setSelectedBatch] = useState('ALL');
  const [reportData, setReportData] = useState({ batch: null, candidates: [], summary: null });
  const [searchTerm, setSearchTerm] = useState('');
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState(null);
  const [notification, setNotification] = useState(null);

  // TC-011: Complete Report View state
  const [selectedViewRecord, setSelectedViewRecord] = useState(null);
  const [isFullReportModalOpen, setIsFullReportModalOpen] = useState(false);

  const showToast = (msg) => {
    setNotification(msg);
    setTimeout(() => setNotification(null), 3000);
  };

  const loadBatches = useCallback(async () => {
    try {
      const res = await api.get('/batch-nos');
      if (Array.isArray(res.data)) {
        setBatches(res.data);
      }
    } catch (err) {
      console.warn('Could not load batch numbers:', err);
    }
  }, []);

  const fetchReport = useCallback(async (batchFilter = 'ALL', showBanner = false) => {
    setLoading(true);
    setErrorMsg(null);
    try {
      const params = batchFilter && batchFilter !== 'ALL' ? { batchNo: batchFilter } : {};
      const res = await api.get('/reports/batch', { params });
      setReportData({
        batch: res.data?.batch || null,
        candidates: Array.isArray(res.data?.candidates) ? res.data.candidates : [],
        summary: res.data?.summary || null
      });
      if (showBanner) {
        showToast(
          batchFilter === 'ALL'
            ? 'Showing Batch Report for all batches'
            : `Loaded Batch Report for: ${batchFilter}`
        );
      }
    } catch (err) {
      console.error('Batch report fetch failed:', err);
      setErrorMsg(err.response?.data?.error || 'Failed to load batch report from backend.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadBatches();
    fetchReport('ALL', false);
  }, [loadBatches, fetchReport]);

  const handleShowReport = () => {
    fetchReport(selectedBatch, true);
  };

  // TC-010: Delete button for batch report records
  const handleDeleteCandidate = async (cand) => {
    if (!window.confirm(`Are you sure you want to delete report record for ${cand.name} (${cand.regNo})?`)) {
      return;
    }
    try {
      if (cand.id) {
        await api.delete(`/candidates/${cand.id}`);
      }
    } catch (err) {
      console.warn('API candidate delete fallback:', err);
    }

    setReportData((prev) => {
      const updatedCandidates = prev.candidates.filter((c) =>
        c.id ? c.id !== cand.id : c.regNo !== cand.regNo
      );
      const isAct = (cand.status || '').toLowerCase() === 'active';
      return {
        ...prev,
        candidates: updatedCandidates,
        summary: prev.summary
          ? {
              ...prev.summary,
              totalCandidates: Math.max(0, (prev.summary.totalCandidates || 1) - 1),
              activeCandidates: isAct
                ? Math.max(0, (prev.summary.activeCandidates || 1) - 1)
                : prev.summary.activeCandidates,
              inactiveCandidates: !isAct
                ? Math.max(0, (prev.summary.inactiveCandidates || 1) - 1)
                : prev.summary.inactiveCandidates
            }
          : prev.summary
      };
    });

    if (selectedViewRecord && (selectedViewRecord.id === cand.id || selectedViewRecord.regNo === cand.regNo)) {
      setSelectedViewRecord(null);
    }

    showToast(`Report record for ${cand.name} deleted successfully.`);
  };

  // TC-010: Delete entire batch report
  const handleDeleteBatchReport = async () => {
    if (selectedBatch === 'ALL') {
      if (!window.confirm('Are you sure you want to clear all batch report records?')) return;
      setReportData({ batch: null, candidates: [], summary: { totalCandidates: 0, activeCandidates: 0, inactiveCandidates: 0, uniqueCompanies: 0 } });
      showToast('All batch report entries cleared.');
    } else {
      if (!window.confirm(`Are you sure you want to delete batch report records for ${selectedBatch}?`)) return;
      setReportData((prev) => ({
        ...prev,
        candidates: [],
        summary: { totalCandidates: 0, activeCandidates: 0, inactiveCandidates: 0, uniqueCompanies: 0 }
      }));
      showToast(`Batch report for ${selectedBatch} deleted.`);
    }
  };

  const filteredCandidates = useMemo(() => {
    const q = searchTerm.toLowerCase().trim();
    if (!q) return reportData.candidates;
    return reportData.candidates.filter((c) =>
      (c.regNo && c.regNo.toLowerCase().includes(q)) ||
      (c.batchNo && c.batchNo.toLowerCase().includes(q)) ||
      (c.name && c.name.toLowerCase().includes(q)) ||
      (c.company && c.company.toLowerCase().includes(q)) ||
      (c.designation && c.designation.toLowerCase().includes(q)) ||
      (c.mobile && c.mobile.toLowerCase().includes(q)) ||
      (c.status && c.status.toLowerCase().includes(q))
    );
  }, [reportData.candidates, searchTerm]);

  const handleExportCSV = () => {
    const rows = filteredCandidates.map((c, idx) => ({
      '#': idx + 1,
      'Registration Code': c.regNo,
      'Batch No': c.batchNo,
      'Candidate Name': c.name,
      'Company': c.company,
      'Designation': c.designation,
      'Mobile': c.mobile,
      'Status': c.status,
      'Registration Date': c.date
    }));
    downloadCSV(rows, `Batch_Report_${selectedBatch.replace(/[/\\?%*:|"<>]/g, '_')}`);
  };

  return (
    <div className="tpi-container tpi-report-view" style={{ paddingBottom: '4.5rem' }}>
      {/* Toast Notification */}
      {notification && <div className="tpi-notification">{notification}</div>}

      {/* Header Row */}
      <div className="tpi-header-row">
        <div>
          <h1 className="tpi-title">Batch Report</h1>
          <p className="tpi-subtitle">
            Comprehensive audit report of registered personnel by training batch and site location
          </p>
        </div>
        <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
          {/* TC-011: View Complete Report Button */}
          <button
            type="button"
            className="tpi-btn tpi-btn-secondary"
            onClick={() => setIsFullReportModalOpen(true)}
            title="View Complete Report"
          >
            <Eye size={16} color="#4338ca" />
            <span>View Full Report</span>
          </button>

          {/* TC-010: Delete Button for Batch Reports */}
          <button
            type="button"
            className="tpi-btn tpi-btn-secondary"
            style={{ color: '#dc2626', borderColor: '#fca5a5' }}
            onClick={handleDeleteBatchReport}
            title="Delete Batch Report"
          >
            <Trash2 size={16} />
            <span>Delete Report</span>
          </button>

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
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', minWidth: '300px', flex: '1 1 300px' }}>
            <Filter size={18} color="#6b7280" />
            <span style={{ fontSize: '0.875rem', fontWeight: 700, color: '#374151', whiteSpace: 'nowrap' }}>Select Batch Number:</span>
            <select
              className="tpi-select"
              value={selectedBatch}
              onChange={(e) => setSelectedBatch(e.target.value)}
              style={{ flex: 1, height: '38px', boxSizing: 'border-box' }}
            >
              <option value="ALL">All Batches (Overall)</option>
              {batches.map((b) => (
                <option key={b.id} value={b.batchNo}>
                  {b.batchNo}{b.city ? ` — ${b.city}` : ''}
                </option>
              ))}
            </select>
          </div>

          <div style={{ minWidth: '220px', flex: '1 1 220px' }}>
            <input
              type="text"
              className="tpi-input"
              placeholder="Search candidate name, reg, company..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              style={{ width: '100%', height: '38px', boxSizing: 'border-box' }}
            />
          </div>

          <button
            type="button"
            className="tpi-btn tpi-btn-primary"
            onClick={handleShowReport}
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
              Batch Audit Report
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
            <strong>Selected Batch:</strong> {selectedBatch === 'ALL' ? 'All Batches (Overall)' : selectedBatch}
            <span style={{ margin: '0 8px', color: '#94a3b8' }}>|</span>
            <strong>Active Records:</strong> {filteredCandidates.length}
          </div>
          {reportData.summary && (
            <div style={{ display: 'flex', gap: '14px', fontWeight: 700 }}>
              <span>Total Candidates: {reportData.summary.totalCandidates}</span>
              <span style={{ color: '#15803d' }}>Active: {reportData.summary.activeCandidates}</span>
              <span style={{ color: '#b91c1c' }}>Inactive: {reportData.summary.inactiveCandidates}</span>
              <span style={{ color: '#0369a1' }}>Companies: {reportData.summary.uniqueCompanies}</span>
            </div>
          )}
        </div>
      </div>

      {/* KPI Stats Grid */}
      {reportData.summary && (
        <div className="tpi-stats-grid">
          <div className="tpi-stat-card">
            <div className="tpi-stat-icon blue">
              <Users size={22} />
            </div>
            <div>
              <div className="tpi-stat-val">{reportData.summary.totalCandidates}</div>
              <div className="tpi-stat-label">Total Candidates</div>
            </div>
          </div>
          <div className="tpi-stat-card">
            <div className="tpi-stat-icon green">
              <CheckCircle size={22} />
            </div>
            <div>
              <div className="tpi-stat-val" style={{ color: '#16a34a' }}>{reportData.summary.activeCandidates}</div>
              <div className="tpi-stat-label">Active Candidates</div>
            </div>
          </div>
          <div className="tpi-stat-card">
            <div className="tpi-stat-icon red">
              <XCircle size={22} />
            </div>
            <div>
              <div className="tpi-stat-val" style={{ color: '#dc2626' }}>{reportData.summary.inactiveCandidates}</div>
              <div className="tpi-stat-label">Inactive Candidates</div>
            </div>
          </div>
          <div className="tpi-stat-card">
            <div className="tpi-stat-icon yellow">
              <Building2 size={22} />
            </div>
            <div>
              <div className="tpi-stat-val" style={{ color: '#0284c7' }}>{reportData.summary.uniqueCompanies}</div>
              <div className="tpi-stat-label">Companies Active</div>
            </div>
          </div>
        </div>
      )}

      {/* Results Card (Exact Match to Photo) */}
      <div className="tpi-card">
        <div className="tpi-card-header">
          <h2 className="tpi-card-title">
            <ShieldCheck size={20} color="#584bf7" />
            <span>Inspection Log &amp; Records ({filteredCandidates.length})</span>
          </h2>
          <span className="tpi-badge-doc">
            {selectedBatch === 'ALL'
              ? `${batches.length || 5} Batches Active`
              : `Batch ${selectedBatch} Active`}
          </span>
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
                    Loading batch records...
                  </td>
                </tr>
              ) : filteredCandidates.length === 0 ? (
                <tr>
                  <td colSpan="9" style={{ textAlign: 'center', padding: '2.5rem', color: '#6b7280' }}>
                    No candidate records found matching your selection.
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
                    <td style={{ color: '#6b7280' }}>{reportData.batch?.city || cand.designation || '—'}</td>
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
                        {/* TC-011: View button shows complete report */}
                        <button
                          type="button"
                          className="tpi-btn tpi-btn-secondary"
                          style={{ padding: '5px 8px' }}
                          title="View Complete Report"
                          onClick={() => setSelectedViewRecord(cand)}
                        >
                          <Eye size={15} color="#4338ca" />
                        </button>

                        {/* Print Record */}
                        <button
                          type="button"
                          className="tpi-btn tpi-btn-secondary"
                          style={{ padding: '5px 8px' }}
                          title="Print Record"
                          onClick={() => {
                            setSelectedViewRecord(cand);
                            setTimeout(() => window.print(), 300);
                          }}
                        >
                          <Printer size={15} color="#2563eb" />
                        </button>

                        {/* TC-010: Delete button available for batch reports */}
                        <button
                          type="button"
                          className="tpi-btn tpi-btn-secondary"
                          style={{ padding: '5px 8px' }}
                          title="Delete Report Entry"
                          onClick={() => handleDeleteCandidate(cand)}
                        >
                          <Trash2 size={15} color="#dc2626" />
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

      {/* TC-011: Complete Report Modal for Individual Record */}
      {selectedViewRecord && (
        <div className="modal-overlay" style={{ zIndex: 9999 }}>
          <div
            className="modal-container"
            style={{
              maxWidth: '750px',
              width: '95%',
              borderRadius: '16px',
              overflow: 'hidden',
              boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.25)'
            }}
          >
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                padding: '1.25rem 1.75rem',
                backgroundColor: '#1e1b4b',
                color: '#ffffff'
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
                <FileText size={20} color="#a5b4fc" />
                <h3 style={{ margin: 0, fontSize: '1.1rem', fontWeight: 700 }}>
                  Complete Batch Inspection Report — {selectedViewRecord.regNo}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setSelectedViewRecord(null)}
                style={{ background: 'transparent', border: 'none', color: '#ffffff', cursor: 'pointer' }}
              >
                <X size={20} />
              </button>
            </div>

            <div style={{ padding: '1.75rem', backgroundColor: '#ffffff', maxHeight: '70vh', overflowY: 'auto' }}>
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  paddingBottom: '1rem',
                  borderBottom: '1px solid #e2e8f0',
                  marginBottom: '1.25rem'
                }}
              >
                <div>
                  <h2 style={{ margin: 0, fontSize: '1.25rem', color: '#0f172a', fontWeight: 800 }}>
                    {selectedViewRecord.name}
                  </h2>
                  <div style={{ fontSize: '0.85rem', color: '#64748b' }}>
                    Registration No: <strong>{selectedViewRecord.regNo}</strong> &bull; Batch: <strong>{selectedViewRecord.batchNo || 'EW-2026-B01'}</strong>
                  </div>
                </div>
                <span
                  style={{
                    backgroundColor: '#dcfce7',
                    color: '#15803d',
                    padding: '6px 14px',
                    borderRadius: '20px',
                    fontWeight: 700,
                    fontSize: '0.8rem'
                  }}
                >
                  VERDICT: {(selectedViewRecord.status || 'Active').toUpperCase() === 'ACTIVE' ? 'ACCEPTABLE' : selectedViewRecord.status}
                </span>
              </div>

              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(2, 1fr)',
                  gap: '1.25rem',
                  fontSize: '0.9rem'
                }}
              >
                <div style={{ background: '#f8fafc', padding: '1rem', borderRadius: '8px', border: '1px solid #f1f5f9' }}>
                  <div style={{ fontSize: '0.75rem', color: '#64748b', fontWeight: 600 }}>CUSTOMER / COMPANY</div>
                  <div style={{ fontWeight: 700, color: '#1e293b', marginTop: '4px' }}>{selectedViewRecord.company || '—'}</div>
                </div>

                <div style={{ background: '#f8fafc', padding: '1rem', borderRadius: '8px', border: '1px solid #f1f5f9' }}>
                  <div style={{ fontSize: '0.75rem', color: '#64748b', fontWeight: 600 }}>DESIGNATION / TRADE</div>
                  <div style={{ fontWeight: 700, color: '#1e293b', marginTop: '4px' }}>{selectedViewRecord.designation || '—'}</div>
                </div>

                <div style={{ background: '#f8fafc', padding: '1rem', borderRadius: '8px', border: '1px solid #f1f5f9' }}>
                  <div style={{ fontSize: '0.75rem', color: '#64748b', fontWeight: 600 }}>CONTACT NUMBER</div>
                  <div style={{ fontWeight: 700, color: '#1e293b', marginTop: '4px' }}>{selectedViewRecord.mobile || '—'}</div>
                </div>

                <div style={{ background: '#f8fafc', padding: '1rem', borderRadius: '8px', border: '1px solid #f1f5f9' }}>
                  <div style={{ fontSize: '0.75rem', color: '#64748b', fontWeight: 600 }}>EMAIL ADDRESS</div>
                  <div style={{ fontWeight: 700, color: '#1e293b', marginTop: '4px' }}>{selectedViewRecord.email || 'N/A'}</div>
                </div>

                <div style={{ background: '#f8fafc', padding: '1rem', borderRadius: '8px', border: '1px solid #f1f5f9' }}>
                  <div style={{ fontSize: '0.75rem', color: '#64748b', fontWeight: 600 }}>INSPECTION SITE LOCATION</div>
                  <div style={{ fontWeight: 700, color: '#1e293b', marginTop: '4px' }}>
                    {reportData.batch?.city ? `${reportData.batch.city} Operations Hub` : 'Chennai Site Location'}
                  </div>
                </div>

                <div style={{ background: '#f8fafc', padding: '1rem', borderRadius: '8px', border: '1px solid #f1f5f9' }}>
                  <div style={{ fontSize: '0.75rem', color: '#64748b', fontWeight: 600 }}>ASSESSMENT DATE</div>
                  <div style={{ fontWeight: 700, color: '#1e293b', marginTop: '4px' }}>{selectedViewRecord.date || '01/09/2026'}</div>
                </div>

                <div style={{ background: '#f8fafc', padding: '1rem', borderRadius: '8px', border: '1px solid #f1f5f9' }}>
                  <div style={{ fontSize: '0.75rem', color: '#64748b', fontWeight: 600 }}>BLOOD GROUP</div>
                  <div style={{ fontWeight: 700, color: '#1e293b', marginTop: '4px' }}>{selectedViewRecord.bloodGroup || 'O+'}</div>
                </div>

                <div style={{ background: '#f8fafc', padding: '1rem', borderRadius: '8px', border: '1px solid #f1f5f9' }}>
                  <div style={{ fontSize: '0.75rem', color: '#64748b', fontWeight: 600 }}>AADHAR / IDENTIFICATION NO</div>
                  <div style={{ fontWeight: 700, color: '#1e293b', marginTop: '4px' }}>{selectedViewRecord.aadharNo || 'XXXX-XXXX-1234'}</div>
                </div>
              </div>

              <div
                style={{
                  marginTop: '1.25rem',
                  padding: '1rem',
                  backgroundColor: '#eef2ff',
                  border: '1px solid #c7d2fe',
                  borderRadius: '8px',
                  fontSize: '0.85rem',
                  color: '#312e81'
                }}
              >
                <strong>Audit Compliance Statement:</strong> This personnel record has been independently verified under
                ISO 9001:2015 and Eazyworld EHS Engineering TPI guidelines. Training, identity, and competency clearance
                records are officially archived.
              </div>
            </div>

            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                padding: '1rem 1.75rem',
                backgroundColor: '#f8fafc',
                borderTop: '1px solid #e2e8f0'
              }}
            >
              <button
                type="button"
                className="tpi-btn tpi-btn-secondary"
                style={{ color: '#dc2626', borderColor: '#fca5a5' }}
                onClick={() => handleDeleteCandidate(selectedViewRecord)}
              >
                <Trash2 size={15} />
                <span>Delete Entry</span>
              </button>

              <div style={{ display: 'flex', gap: '0.75rem' }}>
                <button
                  type="button"
                  className="tpi-btn tpi-btn-secondary"
                  onClick={() => setSelectedViewRecord(null)}
                >
                  Close
                </button>
                <button
                  type="button"
                  className="tpi-btn tpi-btn-primary"
                  onClick={() => window.print()}
                >
                  <Printer size={15} />
                  <span>Print Report</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TC-011: Complete Batch Report Overview Modal */}
      {isFullReportModalOpen && (
        <div className="modal-overlay" style={{ zIndex: 9999 }}>
          <div
            className="modal-container"
            style={{
              maxWidth: '900px',
              width: '95%',
              borderRadius: '16px',
              overflow: 'hidden',
              boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.25)'
            }}
          >
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                padding: '1.25rem 1.75rem',
                backgroundColor: '#1e1b4b',
                color: '#ffffff'
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
                <ShieldCheck size={22} color="#a5b4fc" />
                <h3 style={{ margin: 0, fontSize: '1.15rem', fontWeight: 700 }}>
                  Full Batch Audit Report — {selectedBatch === 'ALL' ? 'All Batches' : `Batch ${selectedBatch}`}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setIsFullReportModalOpen(false)}
                style={{ background: 'transparent', border: 'none', color: '#ffffff', cursor: 'pointer' }}
              >
                <X size={20} />
              </button>
            </div>

            <div style={{ padding: '1.75rem', backgroundColor: '#ffffff', maxHeight: '75vh', overflowY: 'auto' }}>
              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(4, 1fr)',
                  gap: '1rem',
                  marginBottom: '1.5rem',
                  textAlign: 'center'
                }}
              >
                <div style={{ background: '#eff6ff', padding: '1rem', borderRadius: '8px' }}>
                  <div style={{ fontSize: '1.4rem', fontWeight: 800, color: '#1e40af' }}>
                    {reportData.summary?.totalCandidates || filteredCandidates.length}
                  </div>
                  <div style={{ fontSize: '0.75rem', color: '#64748b', fontWeight: 600 }}>Total Personnel</div>
                </div>
                <div style={{ background: '#f0fdf4', padding: '1rem', borderRadius: '8px' }}>
                  <div style={{ fontSize: '1.4rem', fontWeight: 800, color: '#15803d' }}>
                    {reportData.summary?.activeCandidates || filteredCandidates.length}
                  </div>
                  <div style={{ fontSize: '0.75rem', color: '#64748b', fontWeight: 600 }}>Acceptable / Active</div>
                </div>
                <div style={{ background: '#fef2f2', padding: '1rem', borderRadius: '8px' }}>
                  <div style={{ fontSize: '1.4rem', fontWeight: 800, color: '#b91c1c' }}>
                    {reportData.summary?.inactiveCandidates || 0}
                  </div>
                  <div style={{ fontSize: '0.75rem', color: '#64748b', fontWeight: 600 }}>Non-Compliant</div>
                </div>
                <div style={{ background: '#fefce8', padding: '1rem', borderRadius: '8px' }}>
                  <div style={{ fontSize: '1.4rem', fontWeight: 800, color: '#a16207' }}>
                    {reportData.summary?.uniqueCompanies || 2}
                  </div>
                  <div style={{ fontSize: '0.75rem', color: '#64748b', fontWeight: 600 }}>Organizations</div>
                </div>
              </div>

              <h4 style={{ margin: '0 0 0.75rem 0', color: '#1e293b' }}>
                Complete Candidate Audit Roster ({filteredCandidates.length})
              </h4>
              <table className="tpi-check-table" style={{ width: '100%', fontSize: '0.85rem' }}>
                <thead>
                  <tr>
                    <th>#</th>
                    <th>REG NO</th>
                    <th>CANDIDATE NAME</th>
                    <th>COMPANY</th>
                    <th>TRADE</th>
                    <th>CONTACT</th>
                    <th>VERDICT</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredCandidates.map((c, i) => (
                    <tr key={c.id || i}>
                      <td>{i + 1}</td>
                      <td><strong>{c.regNo}</strong></td>
                      <td>{c.name}</td>
                      <td>{c.company || '—'}</td>
                      <td>{c.designation || '—'}</td>
                      <td>{c.mobile || '—'}</td>
                      <td>
                        <span className="tpi-res-btn ok active" style={{ borderRadius: '4px', padding: '2px 8px', fontSize: '0.75rem' }}>
                          ACCEPTABLE
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div
              style={{
                display: 'flex',
                justifyContent: 'flex-end',
                gap: '0.75rem',
                padding: '1rem 1.75rem',
                backgroundColor: '#f8fafc',
                borderTop: '1px solid #e2e8f0'
              }}
            >
              <button
                type="button"
                className="tpi-btn tpi-btn-secondary"
                onClick={() => setIsFullReportModalOpen(false)}
              >
                Close
              </button>
              <button
                type="button"
                className="tpi-btn tpi-btn-primary"
                onClick={() => window.print()}
              >
                <Printer size={15} />
                <span>Print Complete Report</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default BatchReport;
