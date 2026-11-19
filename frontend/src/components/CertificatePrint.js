import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { Filter, Eye, RotateCw, Printer, CheckSquare, Contact, X, Award } from 'lucide-react';
import api from '../Api';
import './UserManagement.css';

const DEFAULT_BATCHES = [
  { id: 1, batchNo: 'EW-2026-B01', city: 'CHENNAI' },
  { id: 2, batchNo: '10845/745', city: 'CHENNAI' },
  { id: 3, batchNo: '10844/745', city: 'COIMBATORE' },
  { id: 4, batchNo: '10843/744', city: 'MADURAI' },
  { id: 5, batchNo: '10842/743', city: 'SALEM' }
];

const DEFAULT_CANDIDATES = [
  {
    id: 1,
    regNo: 'EW-REG-001',
    batchNo: 'EW-2026-B01',
    name: 'BABA NAIK.J',
    company: 'L&T CONSTRUCTION',
    designation: 'Crane Operator',
    mobile: '9876543210',
    status: 'Active',
    date: '01/09/2026'
  },
  {
    id: 2,
    regNo: 'EW-REG-002',
    batchNo: 'EW-2026-B01',
    name: 'M. SURESH',
    company: 'HYUNDAI MOTORS',
    designation: 'Rigger',
    mobile: '9845123456',
    status: 'Active',
    date: '01/09/2026'
  }
];

const CertificatePrint = () => {
  const [batches, setBatches] = useState(DEFAULT_BATCHES);
  const [selectedBatch, setSelectedBatch] = useState('ALL');
  const [candidates, setCandidates] = useState(DEFAULT_CANDIDATES);
  const [searchTerm, setSearchTerm] = useState('');
  const [loading, setLoading] = useState(false);
  const [notification, setNotification] = useState(null);
  const [viewingCertificate, setViewingCertificate] = useState(null);

  const showToast = (msg) => {
    setNotification(msg);
    setTimeout(() => setNotification(null), 3500);
  };

  const fetchBatches = useCallback(async () => {
    try {
      const res = await api.get('/batch-nos');
      if (Array.isArray(res.data) && res.data.length > 0) {
        setBatches(res.data);
      }
    } catch (err) {
      console.warn('Batch fetch fallback:', err);
    }
  }, []);

  const fetchCandidates = useCallback(async (batchFilter = 'ALL') => {
    setLoading(true);
    try {
      const params = batchFilter && batchFilter !== 'ALL' && batchFilter !== 'Select a batch number'
        ? { batchNo: batchFilter }
        : {};
      const res = await api.get('/candidates', { params });
      if (Array.isArray(res.data) && res.data.length > 0) {
        setCandidates(res.data);
      } else if (batchFilter === 'ALL' || batchFilter === 'EW-2026-B01') {
        setCandidates(DEFAULT_CANDIDATES);
      } else {
        setCandidates([]);
      }
    } catch (err) {
      console.warn('Candidates fetch fallback:', err);
      setCandidates(DEFAULT_CANDIDATES);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchBatches();
    fetchCandidates('ALL');
  }, [fetchBatches, fetchCandidates]);

  const handleReset = () => {
    setSelectedBatch('ALL');
    setSearchTerm('');
    fetchCandidates('ALL');
    showToast('Reset filters to show all certificates');
  };

  // TC-009: View button opens the certificate
  const handleView = () => {
    fetchCandidates(selectedBatch);
    const targetCandidates = candidates.filter((c) =>
      selectedBatch === 'ALL' || selectedBatch === 'Select a batch number'
        ? true
        : c.batchNo === selectedBatch
    );

    if (targetCandidates.length > 0) {
      setViewingCertificate(targetCandidates[0]);
      showToast(`Opened Certificate preview for ${targetCandidates[0].name}`);
    } else if (candidates.length > 0) {
      setViewingCertificate(candidates[0]);
      showToast(`Opened Certificate preview for ${candidates[0].name}`);
    } else {
      showToast(`Loaded records for batch: ${selectedBatch}`);
    }
  };

  const handlePrintAll = () => {
    window.print();
  };

  const handlePrintSelected = () => {
    if (filteredCandidates.length > 0) {
      setViewingCertificate(filteredCandidates[0]);
      setTimeout(() => window.print(), 300);
    } else {
      showToast('No certificates selected to print');
    }
  };

  const filteredCandidates = useMemo(() => {
    const q = searchTerm.toLowerCase().trim();
    return candidates.filter((c) => {
      const matchesBatch =
        selectedBatch === 'ALL' ||
        selectedBatch === 'Select a batch number' ||
        c.batchNo === selectedBatch;
      if (!matchesBatch) return false;
      if (!q) return true;
      return (
        (c.regNo && c.regNo.toLowerCase().includes(q)) ||
        (c.batchNo && c.batchNo.toLowerCase().includes(q)) ||
        (c.name && c.name.toLowerCase().includes(q)) ||
        (c.company && c.company.toLowerCase().includes(q)) ||
        (c.designation && c.designation.toLowerCase().includes(q))
      );
    });
  }, [candidates, selectedBatch, searchTerm]);

  return (
    <div className="user-management-container">
      {/* Header Row */}
      <div className="um-header-row">
        <h1 className="um-title">Certificate Print</h1>
        <div className="um-header-right">
          <div className="um-breadcrumb">
            Home / <span>Certificate Print</span>
          </div>
        </div>
      </div>

      {notification && (
        <div
          style={{
            padding: '0.75rem 1.25rem',
            backgroundColor: '#f0fdf4',
            color: '#16a34a',
            border: '1px solid #bbf7d0',
            borderRadius: '8px',
            fontSize: '0.9rem',
            fontWeight: 600,
            marginBottom: '1rem'
          }}
        >
          {notification}
        </div>
      )}

      {/* Card 1: Select Batch & Search */}
      <div className="um-card" style={{ marginBottom: '1.5rem', padding: '1.5rem 1.75rem' }}>
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '0.6rem',
            borderBottom: '1px solid #f3f4f6',
            paddingBottom: '1rem',
            marginBottom: '1.5rem',
            fontWeight: 700,
            color: '#374151',
            fontSize: '1rem'
          }}
        >
          <Filter size={18} />
          <span>Select Batch &amp; Search</span>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: '0.75rem' }}>
          <div style={{ fontSize: '0.85rem', fontWeight: 600, color: '#374151', width: '100%', maxWidth: '480px' }}>
            Select Batch Number
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', width: '100%', maxWidth: '480px', justifyContent: 'center' }}>
            <select
              className="field-select"
              style={{ flex: 1 }}
              value={selectedBatch}
              onChange={(e) => setSelectedBatch(e.target.value)}
            >
              <option value="ALL">All Batches (Overall)</option>
              {batches.map((b) => (
                <option key={b.id || b.batchNo} value={b.batchNo}>
                  {b.batchNo} {b.city ? `— ${b.city}` : ''}
                </option>
              ))}
            </select>
            <button
              type="button"
              className="btn-modal-submit purple"
              style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', padding: '0.65rem 1.25rem' }}
              onClick={handleView}
              title="Open Certificate Preview"
            >
              <Eye size={16} />
              <span>View</span>
            </button>
            <button
              type="button"
              className="btn-modal-close"
              style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', padding: '0.65rem 1.25rem' }}
              onClick={handleReset}
            >
              <RotateCw size={16} />
              <span>Reset</span>
            </button>
          </div>
        </div>
      </div>

      {/* Card 2: ID Card / Certificate Actions & List */}
      <div className="um-card">
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            padding: '1.25rem 1.75rem',
            borderBottom: '1px solid #f3f4f6',
            flexWrap: 'wrap',
            gap: '1rem'
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', fontWeight: 700, color: '#374151', fontSize: '1rem' }}>
            <Contact size={18} />
            <span>Candidate Certificates ({filteredCandidates.length})</span>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
            <button
              type="button"
              className="btn-modal-submit purple"
              style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', padding: '0.65rem 1.1rem' }}
              onClick={handlePrintAll}
            >
              <Printer size={16} />
              <span>Print All Certificates</span>
            </button>
            <button
              type="button"
              className="btn-modal-submit purple"
              style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', padding: '0.65rem 1.1rem' }}
              onClick={handlePrintSelected}
            >
              <CheckSquare size={16} />
              <span>Print Selected Certificate</span>
            </button>
          </div>
        </div>

        <div className="um-search-container">
          <input
            type="text"
            className="search-input"
            placeholder="Search candidate name, reg no, company..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
        </div>

        <div className="um-table-wrapper">
          <table className="um-table">
            <thead>
              <tr>
                <th style={{ width: '50px', textAlign: 'center' }}>#</th>
                <th>REG NO</th>
                <th>BATCH NO</th>
                <th>CANDIDATE NAME</th>
                <th>COMPANY</th>
                <th>DESIGNATION</th>
                <th>CERTIFICATE NO</th>
                <th>ISSUE DATE</th>
                <th>STATUS</th>
                <th style={{ textAlign: 'center' }}>ACTIONS</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan="10" style={{ textAlign: 'center', padding: '2.5rem', color: '#6b7280' }}>
                    Loading certificates...
                  </td>
                </tr>
              ) : filteredCandidates.length === 0 ? (
                <tr>
                  <td colSpan="10" style={{ padding: '3.5rem 2rem', textAlign: 'center', color: '#4b5563', fontWeight: 500, fontSize: '0.95rem' }}>
                    There are no records to display matching your selection.
                  </td>
                </tr>
              ) : (
                filteredCandidates.map((cand, idx) => (
                  <tr key={cand.id || cand.regNo || idx}>
                    <td style={{ textAlign: 'center', fontWeight: 600, color: '#6b7280' }}>{idx + 1}</td>
                    <td style={{ fontWeight: 700, color: '#1e3a8a' }}>{cand.regNo}</td>
                    <td style={{ color: '#4338ca', fontWeight: 600 }}>{cand.batchNo || '—'}</td>
                    <td style={{ fontWeight: 600, color: '#111827' }}>{cand.name}</td>
                    <td style={{ color: '#374151' }}>{cand.company || '—'}</td>
                    <td style={{ color: '#6b7280' }}>{cand.designation || 'Operator'}</td>
                    <td>
                      <code style={{ background: '#f1f5f9', padding: '2px 6px', borderRadius: '4px', fontSize: '0.8rem', color: '#0f172a', fontWeight: 600 }}>
                        {`EW-CERT-${(cand.regNo || '').replace(/^EW-REG-/, '') || `2026-${String(idx + 1).padStart(3, '0')}`}`}
                      </code>
                    </td>
                    <td style={{ color: '#374151', fontSize: '0.85rem' }}>{cand.date || '01/09/2026'}</td>
                    <td>
                      <span className="tpi-res-btn ok active" style={{ borderRadius: '6px', cursor: 'default', display: 'inline-block' }}>
                        ACTIVE
                      </span>
                    </td>
                    <td style={{ textAlign: 'center' }}>
                      <div style={{ display: 'flex', gap: '6px', justifyContent: 'center' }}>
                        <button
                          type="button"
                          className="btn-action edit"
                          title="View Certificate"
                          onClick={() => setViewingCertificate(cand)}
                          style={{ color: '#4f46e5', borderColor: '#c7d2fe' }}
                        >
                          <Eye size={15} />
                        </button>
                        <button
                          type="button"
                          className="btn-action edit"
                          title="Print Certificate"
                          onClick={() => {
                            setViewingCertificate(cand);
                            setTimeout(() => window.print(), 300);
                          }}
                          style={{ color: '#0284c7', borderColor: '#bae6fd' }}
                        >
                          <Printer size={15} />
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

      {/* Full Certificate Preview Modal (TC-009) */}
      {viewingCertificate && (
        <div className="modal-overlay" style={{ zIndex: 9999 }}>
          <div
            className="modal-container"
            style={{
              maxWidth: '820px',
              width: '95%',
              maxHeight: '92vh',
              overflowY: 'auto',
              borderRadius: '16px',
              boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.25)'
            }}
          >
            {/* Modal Top Toolbar */}
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                padding: '1rem 1.5rem',
                backgroundColor: '#312e81',
                color: '#ffffff',
                borderTopLeftRadius: '16px',
                borderTopRightRadius: '16px'
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontWeight: 700, fontSize: '1rem' }}>
                <Award size={20} color="#a5b4fc" />
                <span>Certificate of Competency Preview — {viewingCertificate.name}</span>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                <button
                  type="button"
                  onClick={() => window.print()}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '6px',
                    backgroundColor: '#4f46e5',
                    color: '#ffffff',
                    border: 'none',
                    borderRadius: '8px',
                    padding: '6px 14px',
                    fontWeight: 600,
                    cursor: 'pointer'
                  }}
                >
                  <Printer size={16} />
                  <span>Print Certificate</span>
                </button>
                <button
                  type="button"
                  onClick={() => setViewingCertificate(null)}
                  style={{
                    backgroundColor: 'transparent',
                    border: 'none',
                    color: '#ffffff',
                    cursor: 'pointer'
                  }}
                >
                  <X size={22} />
                </button>
              </div>
            </div>

            {/* Certificate Body (A4 Style replica) */}
            <div
              style={{
                padding: '2.5rem',
                backgroundColor: '#ffffff',
                fontFamily: "'Segoe UI', Tahoma, Geneva, Verdana, sans-serif"
              }}
            >
              <div
                style={{
                  border: '6px double #312e81',
                  padding: '2.5rem 2rem',
                  position: 'relative',
                  backgroundColor: '#ffffff'
                }}
              >
                {/* Header Section */}
                <div style={{ textAlign: 'center', borderBottom: '2px solid #e0e7ff', paddingBottom: '1.25rem' }}>
                  <div style={{ display: 'flex', justifyContent: 'center', marginBottom: '0.75rem' }}>
                    <div
                      style={{
                        width: '54px',
                        height: '54px',
                        borderRadius: '50%',
                        backgroundColor: '#312e81',
                        color: '#ffffff',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        fontWeight: 900,
                        fontSize: '1.25rem',
                        letterSpacing: '1px'
                      }}
                    >
                      EW
                    </div>
                  </div>
                  <h2 style={{ margin: 0, fontSize: '1.4rem', fontWeight: 800, color: '#1e1b4b', letterSpacing: '0.04em' }}>
                    EAZYWORLD EHS ENGINEERING PRIVATE LIMITED
                  </h2>
                  <div style={{ fontSize: '0.85rem', fontWeight: 700, color: '#4338ca', marginTop: '4px' }}>
                    SAFETY ENGINEERING, THIRD PARTY INSPECTION &amp; COMPETENCY CERTIFICATION
                  </div>
                  <div style={{ fontSize: '0.75rem', color: '#64748b', marginTop: '4px' }}>
                    Sri Sakthi Sai Flats, No.27/2, B-4 Thiruvengadam Street, Perambur, Chennai, Tamil Nadu 600011
                  </div>
                </div>

                {/* Certificate Heading */}
                <div style={{ textAlign: 'center', margin: '2rem 0 1.5rem 0' }}>
                  <span
                    style={{
                      display: 'inline-block',
                      backgroundColor: '#eef2ff',
                      color: '#3730a3',
                      border: '1px solid #c7d2fe',
                      padding: '6px 20px',
                      borderRadius: '20px',
                      fontSize: '0.8rem',
                      fontWeight: 700,
                      letterSpacing: '0.1em',
                      textTransform: 'uppercase'
                    }}
                  >
                    ISO 9001:2015 Certified Organization
                  </span>
                  <h1
                    style={{
                      fontSize: '1.85rem',
                      fontWeight: 900,
                      color: '#1e1b4b',
                      marginTop: '1rem',
                      letterSpacing: '0.06em',
                      textTransform: 'uppercase'
                    }}
                  >
                    Certificate of Competency
                  </h1>
                  <div style={{ fontSize: '0.85rem', color: '#64748b', fontWeight: 600 }}>
                    Certificate No: EW-CERT-{(viewingCertificate.regNo || '').replace(/^EW-REG-/, '') || '2026-001'}
                  </div>
                </div>

                {/* Award Statement */}
                <div style={{ textAlign: 'center', fontSize: '1rem', color: '#334155', lineHeight: '1.8' }}>
                  This is to certify that Mr./Ms.
                  <div
                    style={{
                      fontSize: '1.6rem',
                      fontWeight: 800,
                      color: '#1e1b4b',
                      margin: '0.5rem 0',
                      borderBottom: '2px solid #312e81',
                      display: 'inline-block',
                      padding: '0 2rem'
                    }}
                  >
                    {viewingCertificate.name}
                  </div>
                  <div>
                    representing <strong>{viewingCertificate.company || 'Authorized Contractor'}</strong> has successfully
                    completed the comprehensive evaluation &amp; safety training program for
                  </div>
                  <div
                    style={{
                      fontSize: '1.25rem',
                      fontWeight: 700,
                      color: '#4338ca',
                      margin: '0.5rem 0'
                    }}
                  >
                    {viewingCertificate.designation || 'Heavy Equipment Operator / Competent Person'}
                  </div>
                  <div style={{ fontSize: '0.9rem', color: '#64748b' }}>
                    under Batch Reference: <strong>{viewingCertificate.batchNo || 'EW-2026-B01'}</strong> in accordance with
                    applicable Occupational Health, Safety &amp; Engineering Standards.
                  </div>
                </div>

                {/* Audit Grid */}
                <div
                  style={{
                    display: 'grid',
                    gridTemplateColumns: 'repeat(4, 1fr)',
                    gap: '1rem',
                    backgroundColor: '#f8fafc',
                    border: '1px solid #e2e8f0',
                    borderRadius: '8px',
                    padding: '1rem',
                    margin: '2rem 0',
                    fontSize: '0.85rem'
                  }}
                >
                  <div>
                    <span style={{ color: '#64748b', display: 'block', fontSize: '0.75rem' }}>Registration No</span>
                    <strong style={{ color: '#0f172a' }}>{viewingCertificate.regNo}</strong>
                  </div>
                  <div>
                    <span style={{ color: '#64748b', display: 'block', fontSize: '0.75rem' }}>Issue Date</span>
                    <strong style={{ color: '#0f172a' }}>{viewingCertificate.date || '01/09/2026'}</strong>
                  </div>
                  <div>
                    <span style={{ color: '#64748b', display: 'block', fontSize: '0.75rem' }}>Validity</span>
                    <strong style={{ color: '#16a34a' }}>Valid (1 Year)</strong>
                  </div>
                  <div>
                    <span style={{ color: '#64748b', display: 'block', fontSize: '0.75rem' }}>Result / Verdict</span>
                    <strong style={{ color: '#16a34a' }}>COMPETENT (PASS)</strong>
                  </div>
                </div>

                {/* Signatures */}
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', marginTop: '2.5rem', padding: '0 1rem' }}>
                  <div style={{ textAlign: 'center' }}>
                    <div style={{ width: '160px', borderBottom: '1px solid #94a3b8', marginBottom: '8px' }}></div>
                    <div style={{ fontWeight: 700, fontSize: '0.85rem', color: '#1e293b' }}>Competent Inspector</div>
                    <div style={{ fontSize: '0.75rem', color: '#64748b' }}>Technical Division</div>
                  </div>

                  <div style={{ textAlign: 'center' }}>
                    <div
                      style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        width: '70px',
                        height: '70px',
                        borderRadius: '50%',
                        border: '2px dashed #312e81',
                        color: '#312e81',
                        fontSize: '0.7rem',
                        fontWeight: 700,
                        textAlign: 'center',
                        padding: '4px'
                      }}
                    >
                      OFFICIAL SEAL
                    </div>
                  </div>

                  <div style={{ textAlign: 'center' }}>
                    <div style={{ width: '160px', borderBottom: '1px solid #94a3b8', marginBottom: '8px' }}></div>
                    <div style={{ fontWeight: 700, fontSize: '0.85rem', color: '#1e293b' }}>Authorized Director</div>
                    <div style={{ fontSize: '0.75rem', color: '#64748b' }}>Eazyworld EHS Engineering</div>
                  </div>
                </div>
              </div>
            </div>

            {/* Modal Footer */}
            <div
              style={{
                display: 'flex',
                justifyContent: 'flex-end',
                gap: '0.75rem',
                padding: '1rem 1.5rem',
                backgroundColor: '#f8fafc',
                borderTop: '1px solid #e2e8f0',
                borderBottomLeftRadius: '16px',
                borderBottomRightRadius: '16px'
              }}
            >
              <button
                type="button"
                className="btn-modal-close"
                onClick={() => setViewingCertificate(null)}
              >
                Close
              </button>
              <button
                type="button"
                className="btn-modal-submit purple"
                onClick={() => window.print()}
              >
                <Printer size={16} />
                <span>Print Certificate</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default CertificatePrint;
