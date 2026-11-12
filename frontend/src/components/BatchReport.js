import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { ShieldCheck, Printer, Download, Users, CheckCircle, XCircle, Building2, Filter } from 'lucide-react';
import api from '../Api';
import { downloadCSV } from '../utils/exportCsv';
import './TpiInspection.css';

const BatchReport = () => {
  const [batches, setBatches] = useState([]);
  const [selectedBatch, setSelectedBatch] = useState('ALL');
  const [reportData, setReportData] = useState({ batch: null, candidates: [], summary: null });
  const [searchTerm, setSearchTerm] = useState('');
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState(null);
  const [notification, setNotification] = useState(null);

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
    <div className="tpi-container">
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
      <div className="tpi-card" style={{ padding: '1.25rem 1.5rem' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '1.25rem', flexWrap: 'wrap' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', minWidth: '320px', flex: 1 }}>
            <Filter size={18} color="#6b7280" />
            <span style={{ fontSize: '0.875rem', fontWeight: 700, color: '#374151' }}>Select Batch Number:</span>
            <select
              className="tpi-select"
              value={selectedBatch}
              onChange={(e) => setSelectedBatch(e.target.value)}
              style={{ flex: 1 }}
            >
              <option value="ALL">All Batches (Overall)</option>
              {batches.map((b) => (
                <option key={b.id} value={b.batchNo}>
                  {b.batchNo}{b.city ? ` — ${b.city}` : ''}
                </option>
              ))}
            </select>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', minWidth: '260px', flex: 1 }}>
            <input
              type="text"
              className="tpi-input"
              placeholder="Search candidate name, reg, company..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              style={{ width: '100%' }}
            />
          </div>

          <button
            type="button"
            className="tpi-btn tpi-btn-primary"
            onClick={handleShowReport}
            disabled={loading}
          >
            {loading ? 'Loading...' : 'Show Report'}
          </button>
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
    </div>
  );
};

export default BatchReport;
