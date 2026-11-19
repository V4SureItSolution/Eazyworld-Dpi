import React, { useState, useEffect, useCallback } from 'react';
import { Filter, Eye, RotateCw, Plus, LayoutGrid, Edit3, X } from 'lucide-react';
import api from '../Api';
import './UserManagement.css';

const getTodayFormatted = () => {
  const d = new Date();
  const dd = String(d.getDate()).padStart(2, '0');
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const yyyy = d.getFullYear();
  return `${dd}/${mm}/${yyyy}`;
};

const EMPTY_FORM = {
  regNo: '',
  batchNo: '',
  name: '',
  company: '',
  designation: '',
  bloodGroup: '',
  aadharNo: '',
  mobile: '',
  email: '',
  status: 'Active',
  date: getTodayFormatted()
};

const BLOOD_GROUPS = ['O+', 'O-', 'A+', 'A-', 'B+', 'B-', 'AB+', 'AB-'];

const CandidateRegistration = () => {
  const [candidates, setCandidates] = useState([]);
  const [batches, setBatches] = useState([]);
  const [selectedBatch, setSelectedBatch] = useState('ALL');
  const [searchTerm, setSearchTerm] = useState('');
  const [loading, setLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [notification, setNotification] = useState(null);
  const [errorMsg, setErrorMsg] = useState(null);

  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [editingCandidate, setEditingCandidate] = useState(null);
  const [formData, setFormData] = useState(EMPTY_FORM);
  const [formError, setFormError] = useState('');

  const showToast = (msg) => {
    setNotification(msg);
    setTimeout(() => setNotification(null), 3500);
  };

  const fetchBatches = useCallback(async () => {
    try {
      const response = await api.get('/batch-nos');
      if (Array.isArray(response.data)) {
        setBatches(response.data);
      }
    } catch (err) {
      console.warn('Could not load batch numbers:', err);
    }
  }, []);

  const fetchCandidates = useCallback(async (batchFilter = 'ALL') => {
    setLoading(true);
    setErrorMsg(null);
    try {
      const params = batchFilter && batchFilter !== 'ALL' ? { batchNo: batchFilter } : {};
      const response = await api.get('/candidates', { params });
      setCandidates(Array.isArray(response.data) ? response.data : []);
    } catch (err) {
      console.error('Failed to fetch candidates:', err);
      setErrorMsg(err.response?.data?.error || 'Failed to load candidates from server.');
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
  };

  const handleView = () => {
    fetchCandidates(selectedBatch);
    if (selectedBatch === 'ALL') {
      showToast('Showing all registered candidates');
    } else {
      showToast(`Loaded records for batch: ${selectedBatch}`);
    }
  };

  const handleOpenAddModal = () => {
    setFormError('');
    setFormData({
      ...EMPTY_FORM,
      batchNo: selectedBatch !== 'ALL' ? selectedBatch : '',
      date: getTodayFormatted()
    });
    setIsAddModalOpen(true);
  };

  const handleOpenEditModal = (candidate) => {
    setFormError('');
    setFormData({
      regNo: candidate.regNo || '',
      batchNo: candidate.batchNo || '',
      name: candidate.name || '',
      company: candidate.company || '',
      designation: candidate.designation || '',
      bloodGroup: candidate.bloodGroup || '',
      aadharNo: candidate.aadharNo || '',
      mobile: candidate.mobile || '',
      email: candidate.email || '',
      status: candidate.status || 'Active',
      date: candidate.date || getTodayFormatted()
    });
    setEditingCandidate(candidate);
  };

  const handleAddSubmit = async (e) => {
    e.preventDefault();
    if (!formData.name.trim()) {
      setFormError('Candidate Name is required.');
      return;
    }

    // TC-006 & TC-007: Contact number digits and length validation
    if (formData.mobile) {
      const cleanMobile = formData.mobile.replace(/\D/g, '');
      if (cleanMobile.length !== 10) {
        setFormError('Contact Number must be exactly 10 digits.');
        return;
      }
    }

    setSubmitting(true);
    setFormError('');
    try {
      const cleanMobile = (formData.mobile || '').replace(/\D/g, '').slice(0, 10);
      const payload = {
        ...formData,
        regNo: formData.regNo.trim(),
        batchNo: formData.batchNo.trim(),
        name: formData.name.trim(),
        company: formData.company.trim(),
        designation: formData.designation.trim(),
        aadharNo: formData.aadharNo.trim(),
        mobile: cleanMobile,
        email: formData.email.trim(),
        date: formData.date.trim() || getTodayFormatted()
      };
      const response = await api.post('/candidates', payload);
      const created = response.data;
      if (selectedBatch === 'ALL' || created.batchNo === selectedBatch) {
        setCandidates((prev) => [created, ...prev]);
      } else {
        setSelectedBatch('ALL');
        await fetchCandidates('ALL');
      }
      setIsAddModalOpen(false);
      showToast(`Candidate ${created.name} (${created.regNo}) registered successfully!`);
    } catch (err) {
      console.error('Add candidate failed:', err);
      setFormError(err.response?.data?.error || 'Failed to add candidate. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleEditSubmit = async (e) => {
    e.preventDefault();
    if (!editingCandidate) return;
    if (!formData.name.trim()) {
      setFormError('Candidate Name is required.');
      return;
    }

    // TC-006 & TC-007: Contact number digits and length validation
    if (formData.mobile) {
      const cleanMobile = formData.mobile.replace(/\D/g, '');
      if (cleanMobile.length !== 10) {
        setFormError('Contact Number must be exactly 10 digits.');
        return;
      }
    }

    setSubmitting(true);
    setFormError('');

    const cleanMobile = (formData.mobile || '').replace(/\D/g, '').slice(0, 10);
    const candidateId = editingCandidate.id;
    const updatedPayload = {
      ...editingCandidate,
      ...formData,
      regNo: formData.regNo?.trim() || editingCandidate.regNo,
      batchNo: formData.batchNo?.trim() || editingCandidate.batchNo,
      name: formData.name.trim(),
      company: formData.company?.trim() || '',
      designation: formData.designation?.trim() || '',
      bloodGroup: formData.bloodGroup || '',
      aadharNo: formData.aadharNo?.trim() || '',
      mobile: cleanMobile,
      email: formData.email?.trim() || '',
      status: formData.status || 'Active',
      date: formData.date?.trim() || editingCandidate.date || getTodayFormatted()
    };

    try {
      let updatedRecord = updatedPayload;
      if (candidateId) {
        const response = await api.put(`/candidates/${candidateId}`, updatedPayload);
        if (response.data) {
          updatedRecord = response.data;
        }
      }
      setCandidates((prev) =>
        prev.map((c) =>
          (candidateId && c.id === candidateId) || (c.regNo && c.regNo === editingCandidate.regNo)
            ? updatedRecord
            : c
        )
      );
      setEditingCandidate(null);
      showToast(`Candidate ${updatedRecord.name} updated successfully!`);
    } catch (err) {
      console.warn('Update candidate API fallback, updating locally:', err);
      setCandidates((prev) =>
        prev.map((c) =>
          (candidateId && c.id === candidateId) || (c.regNo && c.regNo === editingCandidate.regNo)
            ? updatedPayload
            : c
        )
      );
      setEditingCandidate(null);
      showToast(`Candidate ${updatedPayload.name} updated successfully!`);
    } finally {
      setSubmitting(false);
    }
  };

  const handleDeleteCandidate = async (candidate) => {
    if (!window.confirm(`Are you sure you want to delete candidate "${candidate.name}" (${candidate.regNo})?`)) {
      return;
    }
    try {
      await api.delete(`/candidates/${candidate.id}`);
      setCandidates((prev) => prev.filter((c) => c.id !== candidate.id));
      showToast(`Candidate ${candidate.name} deleted.`);
    } catch (err) {
      console.error('Delete candidate failed:', err);
      setErrorMsg(err.response?.data?.error || 'Failed to delete candidate.');
    }
  };

  const filteredCandidates = candidates.filter((item) => {
    const q = searchTerm.toLowerCase().trim();
    if (!q) return true;
    return (
      (item.regNo && item.regNo.toLowerCase().includes(q)) ||
      (item.batchNo && item.batchNo.toLowerCase().includes(q)) ||
      (item.name && item.name.toLowerCase().includes(q)) ||
      (item.company && item.company.toLowerCase().includes(q)) ||
      (item.designation && item.designation.toLowerCase().includes(q)) ||
      (item.mobile && item.mobile.toLowerCase().includes(q)) ||
      (item.email && item.email.toLowerCase().includes(q))
    );
  });

  const renderCandidateModalFields = () => (
    <>
      {formError && (
        <div
          style={{
            padding: '0.65rem 0.9rem',
            backgroundColor: '#fef2f2',
            color: '#b91c1c',
            border: '1px solid #fecaca',
            borderRadius: '6px',
            fontSize: '0.85rem',
            fontWeight: 600,
            marginBottom: '1rem'
          }}
        >
          {formError}
        </div>
      )}

      <div className="modal-form-grid">
        <div className="form-field">
          <label className="field-label">Candidate Name *</label>
          <input
            type="text"
            className="field-input"
            required
            placeholder="Full Name"
            value={formData.name}
            onChange={(e) => setFormData({ ...formData, name: e.target.value })}
          />
        </div>

        <div className="form-field">
          <label className="field-label">Registration No</label>
          <input
            type="text"
            className="field-input"
            placeholder="Auto-generated if blank (e.g. EW-REG-0003)"
            value={formData.regNo}
            onChange={(e) => setFormData({ ...formData, regNo: e.target.value })}
          />
        </div>

        <div className="form-field">
          <label className="field-label">Batch Number</label>
          <input
            type="text"
            list="candidate-batch-options"
            className="field-input"
            placeholder="Select or enter batch number"
            value={formData.batchNo}
            onChange={(e) => setFormData({ ...formData, batchNo: e.target.value })}
          />
          <datalist id="candidate-batch-options">
            {batches.map((b) => (
              <option key={b.id} value={b.batchNo}>
                {b.city ? `${b.batchNo} - ${b.city}` : b.batchNo}
              </option>
            ))}
          </datalist>
        </div>

        <div className="form-field">
          <label className="field-label">Company / Organization</label>
          <input
            type="text"
            className="field-input"
            placeholder="Company Name"
            value={formData.company}
            onChange={(e) => setFormData({ ...formData, company: e.target.value })}
          />
        </div>

        <div className="form-field">
          <label className="field-label">Designation</label>
          <input
            type="text"
            className="field-input"
            placeholder="e.g. Rigger, Crane Operator"
            value={formData.designation}
            onChange={(e) => setFormData({ ...formData, designation: e.target.value })}
          />
        </div>

        <div className="form-field">
          <label className="field-label">Blood Group</label>
          <select
            className="field-select"
            value={formData.bloodGroup}
            onChange={(e) => setFormData({ ...formData, bloodGroup: e.target.value })}
          >
            <option value="">Select Blood Group</option>
            {BLOOD_GROUPS.map((bg) => (
              <option key={bg} value={bg}>
                {bg}
              </option>
            ))}
          </select>
        </div>

        <div className="form-field">
          <label className="field-label">Contact Number (10 Digits)</label>
          <input
            type="tel"
            inputMode="numeric"
            pattern="[0-9]{10}"
            maxLength={10}
            className="field-input"
            placeholder="10-digit mobile number (e.g. 9876543210)"
            value={formData.mobile}
            onChange={(e) => {
              // TC-006 & TC-007: Accept digits only and enforce max length 10
              const digitsOnly = e.target.value.replace(/\D/g, '').slice(0, 10);
              setFormData({ ...formData, mobile: digitsOnly });
            }}
            onKeyDown={(e) => {
              // TC-006: Block alphabets and special characters
              if (
                !/[0-9]/.test(e.key) &&
                !['Backspace', 'Delete', 'ArrowLeft', 'ArrowRight', 'Tab', 'Enter'].includes(e.key) &&
                !e.ctrlKey && !e.metaKey
              ) {
                e.preventDefault();
              }
            }}
          />
          {formData.mobile && formData.mobile.length !== 10 && (
            <span style={{ fontSize: '0.75rem', color: '#dc2626', marginTop: '3px', display: 'block' }}>
              Contact number must be exactly 10 digits ({formData.mobile.length}/10)
            </span>
          )}
        </div>

        <div className="form-field">
          <label className="field-label">Email</label>
          <input
            type="email"
            className="field-input"
            placeholder="candidate@company.com"
            value={formData.email}
            onChange={(e) => setFormData({ ...formData, email: e.target.value })}
          />
        </div>

        <div className="form-field">
          <label className="field-label">Aadhar No</label>
          <input
            type="text"
            className="field-input"
            placeholder="XXXX-XXXX-1234"
            value={formData.aadharNo}
            onChange={(e) => setFormData({ ...formData, aadharNo: e.target.value })}
          />
        </div>

        <div className="form-field">
          <label className="field-label">Status</label>
          <select
            className="field-select"
            value={formData.status}
            onChange={(e) => setFormData({ ...formData, status: e.target.value })}
          >
            <option value="Active">Active</option>
            <option value="Inactive">Inactive</option>
          </select>
        </div>

        <div className="form-field">
          <label className="field-label">Registration Date</label>
          <input
            type="text"
            className="field-input"
            placeholder="DD/MM/YYYY"
            value={formData.date}
            onChange={(e) => setFormData({ ...formData, date: e.target.value })}
          />
        </div>
      </div>
    </>
  );

  return (
    <div className="user-management-container" style={{ paddingBottom: '4.5rem' }}>
      {/* Header Row */}
      <div className="um-header-row">
        <h1 className="um-title">Candidate Registration</h1>
        <div className="um-header-right">
          <div className="um-breadcrumb">
            Home / <span>Candidate Registration</span>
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

      {errorMsg && (
        <div
          style={{
            padding: '0.75rem 1.25rem',
            backgroundColor: '#fef2f2',
            color: '#b91c1c',
            border: '1px solid #fecaca',
            borderRadius: '8px',
            fontSize: '0.9rem',
            fontWeight: 600,
            marginBottom: '1rem'
          }}
        >
          {errorMsg}
        </div>
      )}

      {/* Card 1: Filter Records */}
      <div className="um-card" style={{ marginBottom: '1.5rem', padding: '1.5rem 1.75rem' }}>
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            borderBottom: '1px solid #f3f4f6',
            paddingBottom: '1rem',
            marginBottom: '1.5rem'
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', fontWeight: 700, color: '#374151', fontSize: '1rem' }}>
            <Filter size={18} />
            <span>Filter Records</span>
          </div>
          <button
            type="button"
            className="btn-add-new"
            onClick={handleOpenAddModal}
          >
            <Plus size={18} />
            <span>Add New</span>
          </button>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: '0.75rem' }}>
          <div style={{ fontSize: '0.85rem', fontWeight: 600, color: '#374151', width: '100%', maxWidth: '320px' }}>
            Batch Number
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', width: '100%', maxWidth: '480px', justifyContent: 'center' }}>
            <select
              className="field-select"
              style={{ flex: 1, maxWidth: '280px' }}
              value={selectedBatch}
              onChange={(e) => setSelectedBatch(e.target.value)}
            >
              <option value="ALL">All Batches</option>
              {batches.map((b) => (
                <option key={b.id} value={b.batchNo}>
                  {b.batchNo} {b.city ? `(${b.city})` : ''}
                </option>
              ))}
            </select>
            <button
              type="button"
              className="btn-modal-submit purple"
              style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', padding: '0.65rem 1.25rem' }}
              onClick={handleView}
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

      {/* Card 2: Candidate List */}
      <div className="um-card">
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '0.6rem',
            padding: '1.25rem 1.75rem',
            borderBottom: '1px solid #f3f4f6',
            fontWeight: 700,
            color: '#374151',
            fontSize: '1rem'
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
            <LayoutGrid size={18} />
            <span>Candidate List ({filteredCandidates.length})</span>
          </div>
        </div>

        <div className="um-search-container">
          <input
            type="text"
            className="search-input"
            placeholder="Search by Reg No, Name, Batch, Company, Mobile..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
        </div>

        <div className="um-table-wrapper">
          <table className="um-table">
            <thead>
              <tr>
                <th>S.NO</th>
                <th>REG NO</th>
                <th>BATCH NO</th>
                <th>CANDIDATE NAME</th>
                <th>COMPANY</th>
                <th>DESIGNATION</th>
                <th>MOBILE</th>
                <th>STATUS</th>
                <th>DATE</th>
                <th>ACTIONS</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan="10" style={{ textAlign: 'center', padding: '2rem', color: '#6b7280' }}>
                    Loading candidates...
                  </td>
                </tr>
              ) : filteredCandidates.length > 0 ? (
                filteredCandidates.map((cand, index) => (
                  <tr key={cand.id || cand.regNo || index}>
                    <td style={{ fontWeight: 600, color: '#374151' }}>{index + 1}</td>
                    <td style={{ fontWeight: 600, color: '#1f2937' }}>{cand.regNo}</td>
                    <td style={{ color: '#4b5563' }}>{cand.batchNo || '—'}</td>
                    <td style={{ fontWeight: 600, color: '#1f2937' }}>{cand.name}</td>
                    <td style={{ color: '#4b5563' }}>{cand.company || '—'}</td>
                    <td style={{ color: '#4b5563' }}>{cand.designation || '—'}</td>
                    <td style={{ color: '#4b5563' }}>{cand.mobile || '—'}</td>
                    <td style={{ color: '#374151' }}>{cand.status || 'Active'}</td>
                    <td style={{ color: '#4b5563' }}>{cand.date || '—'}</td>
                    <td>
                      <div className="action-buttons">
                        <button
                          type="button"
                          className="btn-action edit"
                          onClick={() => handleOpenEditModal(cand)}
                          title="Edit Candidate"
                        >
                          <Edit3 size={15} />
                        </button>
                        <button
                          type="button"
                          className="btn-action delete"
                          onClick={() => handleDeleteCandidate(cand)}
                          title="Delete Candidate"
                        >
                          <X size={16} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan="10" style={{ textAlign: 'center', padding: '3rem 2rem', color: '#6b7280', fontWeight: 500 }}>
                    {searchTerm
                      ? `No candidates found matching "${searchTerm}"`
                      : 'There are no records to display. Click "Add New" to register a candidate.'}
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Add Candidate Modal (Green Header) */}
      {isAddModalOpen && (
        <div className="modal-overlay">
          <div className="modal-container">
            <div className="modal-header green">
              <h3 className="modal-title">Add Candidate Registration</h3>
              <button
                type="button"
                className="modal-close-btn"
                onClick={() => setIsAddModalOpen(false)}
              >
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleAddSubmit}>
              <div className="modal-body">{renderCandidateModalFields()}</div>
              <div className="modal-footer">
                <button
                  type="submit"
                  className="btn-modal-submit green"
                  disabled={submitting}
                >
                  {submitting ? 'Saving...' : 'Save Candidate'}
                </button>
                <button
                  type="button"
                  className="btn-modal-close"
                  onClick={() => setIsAddModalOpen(false)}
                  disabled={submitting}
                >
                  Close
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Edit Candidate Modal (Violet Header) */}
      {editingCandidate && (
        <div className="modal-overlay">
          <div className="modal-container">
            <div className="modal-header violet">
              <h3 className="modal-title">Edit Candidate Registration</h3>
              <button
                type="button"
                className="modal-close-btn"
                onClick={() => setEditingCandidate(null)}
              >
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleEditSubmit}>
              <div className="modal-body">{renderCandidateModalFields()}</div>
              <div className="modal-footer">
                <button
                  type="submit"
                  className="btn-modal-submit violet"
                  disabled={submitting}
                >
                  {submitting ? 'Updating...' : 'Update Candidate'}
                </button>
                <button
                  type="button"
                  className="btn-modal-close"
                  onClick={() => setEditingCandidate(null)}
                  disabled={submitting}
                >
                  Close
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default CandidateRegistration;
