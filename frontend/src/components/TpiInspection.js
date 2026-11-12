import React, { useState, useEffect, useMemo } from 'react';
import {
  Plus,
  Search,
  Filter,
  Printer,
  Edit3,
  Trash2,
  X,
  CheckCircle2,
  AlertTriangle,
  XCircle,
  ShieldCheck,
  CheckSquare,
  FileText
} from 'lucide-react';
import api from '../Api';
import DEFAULT_TPI_TEMPLATES from '../constants/tpiTemplates.json';
import { EW_LOGO_BASE64 } from '../constants/ewLogo';
import './TpiInspection.css';

const TpiInspection = () => {
  // Master Templates & Inspections State
  const [templates, setTemplates] = useState(DEFAULT_TPI_TEMPLATES);
  const [inspections, setInspections] = useState([]);
  const [loading, setLoading] = useState(true);
  const [notification, setNotification] = useState(null);

  // Filters & Search
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');

  // Modals
  const [isFormModalOpen, setIsFormModalOpen] = useState(false);
  const [isPrintModalOpen, setIsPrintModalOpen] = useState(false);
  const [printInspection, setPrintInspection] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [isEditing, setIsEditing] = useState(false);

  // Form State
  const initialFormState = {
    id: null,
    inspectionCode: '',
    templateId: 'fall_arrester',
    documentTitle: 'Checklist for Fall Arrester',
    documentNo: 'EW/TPI/CHK/01',
    revision: '00',
    effectiveDate: '2026-01-01',
    siteLocation: '',
    inspectionDate: new Date().toISOString().split('T')[0],
    customerName: '',
    customerAddress: '',
    makeAndModel: '',
    assetCode: '',
    particulars: {},
    checkpoints: [],
    overallStatus: 'ACCEPTABLE',
    nextInspectionDue: '',
    additionalRemarks: '',
    siteAuthorizedPerson: { name: '', designation: '' },
    inspector: { name: 'EazyWorld Inspector', designation: 'Senior TPI Engineer' }
  };

  const [formData, setFormData] = useState(initialFormState);

  // Toast Notification
  const showToast = (message) => {
    setNotification(message);
    setTimeout(() => setNotification(null), 3500);
  };

  // Fetch Templates and Past Inspections
  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    setLoading(true);
    try {
      const [tmplRes, inspRes] = await Promise.all([
        api.get('/tpi/templates'),
        api.get('/tpi/inspections')
      ]);
      if (tmplRes.data && Object.keys(tmplRes.data).length > 0) {
        setTemplates((prev) => ({ ...prev, ...tmplRes.data }));
      }
      if (inspRes.data) {
        setInspections(inspRes.data);
      }
    } catch (err) {
      console.error('Error loading TPI data:', err);
      showToast('Notice: Loaded cached or local templates');
    } finally {
      setLoading(false);
    }
  };

  // Sorted Template Options for Dropdown
  const templateList = useMemo(() => {
    return Object.values(templates).sort((a, b) => {
      const docA = a.documentNo || '';
      const docB = b.documentNo || '';
      return docA.localeCompare(docB, undefined, { numeric: true });
    });
  }, [templates]);

  // Handle Template Selection in Form
  const handleTemplateChange = (tmplId) => {
    const tmpl = templates[tmplId];
    if (!tmpl) return;

    // Build initial checkpoints with default OK
    const initialCheckpoints = (tmpl.checkpoints || []).map((cp) => ({
      sNo: cp.sNo,
      checkpoint: cp.checkpoint,
      result: 'OK',
      remarks: ''
    }));

    // Build initial dynamic particulars
    const initialParticulars = {};
    (tmpl.fields || []).forEach((f) => {
      initialParticulars[f.key] = '';
    });

    // Auto-calculate next due date (1 year from inspection date)
    const inspDate = formData.inspectionDate ? new Date(formData.inspectionDate) : new Date();
    inspDate.setFullYear(inspDate.getFullYear() + 1);
    const defaultNextDue = inspDate.toISOString().split('T')[0];

    setFormData((prev) => ({
      ...prev,
      templateId: tmplId,
      documentTitle: tmpl.documentTitle || `Checklist for ${tmpl.name}`,
      documentNo: tmpl.documentNo || 'EW/TPI/CHK/00',
      revision: tmpl.revision || '00',
      effectiveDate: tmpl.effectiveDate || '2026-01-01',
      checkpoints: initialCheckpoints,
      particulars: initialParticulars,
      nextInspectionDue: defaultNextDue
    }));
  };

  // Open Create Modal
  const handleOpenCreateModal = () => {
    setIsEditing(false);
    const defaultTmplId = templateList[0]?.id || 'fall_arrester';
    const tmpl = templates[defaultTmplId] || {};

    const initialCheckpoints = (tmpl.checkpoints || []).map((cp) => ({
      sNo: cp.sNo,
      checkpoint: cp.checkpoint,
      result: 'OK',
      remarks: ''
    }));

    const initialParticulars = {};
    (tmpl.fields || []).forEach((f) => {
      initialParticulars[f.key] = '';
    });

    const todayStr = new Date().toISOString().split('T')[0];
    const nextYear = new Date();
    nextYear.setFullYear(nextYear.getFullYear() + 1);

    setFormData({
      ...initialFormState,
      templateId: defaultTmplId,
      documentTitle: tmpl.documentTitle || 'Checklist for Fall Arrester',
      documentNo: tmpl.documentNo || 'EW/TPI/CHK/01',
      inspectionDate: todayStr,
      nextInspectionDue: nextYear.toISOString().split('T')[0],
      checkpoints: initialCheckpoints,
      particulars: initialParticulars
    });
    setIsFormModalOpen(true);
  };

  // Open Edit Modal
  const handleOpenEditModal = (inspection) => {
    setIsEditing(true);
    setFormData({
      id: inspection.id,
      inspectionCode: inspection.inspectionCode,
      templateId: inspection.templateId,
      documentTitle: inspection.documentTitle,
      documentNo: inspection.documentNo,
      revision: inspection.revision,
      effectiveDate: inspection.effectiveDate,
      siteLocation: inspection.siteLocation || '',
      inspectionDate: inspection.inspectionDate || '',
      customerName: inspection.customerName || '',
      customerAddress: inspection.customerAddress || '',
      makeAndModel: inspection.makeAndModel || '',
      assetCode: inspection.assetCode || '',
      particulars: inspection.particulars || {},
      checkpoints: inspection.checkpoints || [],
      overallStatus: inspection.overallStatus || 'ACCEPTABLE',
      nextInspectionDue: inspection.nextInspectionDue || '',
      additionalRemarks: inspection.additionalRemarks || '',
      siteAuthorizedPerson: inspection.siteAuthorizedPerson || { name: '', designation: '' },
      inspector: inspection.inspector || { name: 'EazyWorld Inspector', designation: 'Senior TPI Engineer' }
    });
    setIsFormModalOpen(true);
  };

  // Update Checkpoint Result
  const handleCheckpointResultChange = (index, result) => {
    setFormData((prev) => {
      const updated = [...prev.checkpoints];
      updated[index] = { ...updated[index], result };

      // Auto-adjust overall status if a NOT OK is selected
      const hasNotOk = updated.some((c) => c.result === 'NOT OK');
      let newOverall = prev.overallStatus;
      if (hasNotOk && prev.overallStatus === 'ACCEPTABLE') {
        newOverall = 'CONDITIONAL';
      }

      return {
        ...prev,
        checkpoints: updated,
        overallStatus: newOverall
      };
    });
  };

  // Update Checkpoint Remarks
  const handleCheckpointRemarksChange = (index, remarks) => {
    setFormData((prev) => {
      const updated = [...prev.checkpoints];
      updated[index] = { ...updated[index], remarks };
      return { ...prev, checkpoints: updated };
    });
  };

  // Bulk: Mark All Checkpoints OK
  const handleMarkAllOk = () => {
    setFormData((prev) => ({
      ...prev,
      checkpoints: prev.checkpoints.map((cp) => ({ ...cp, result: 'OK' })),
      overallStatus: 'ACCEPTABLE'
    }));
  };

  // Submit Inspection (Save)
  const handleSubmitForm = async (e) => {
    e.preventDefault();
    if (!formData.customerName.trim()) {
      alert('Please enter Customer Name');
      return;
    }
    if (!formData.assetCode.trim()) {
      alert('Please enter Asset Code or Serial Number');
      return;
    }

    try {
      if (isEditing && formData.id) {
        const res = await api.put(`/tpi/inspections/${formData.id}`, formData);
        showToast('Inspection record updated successfully!');
        setInspections((prev) =>
          prev.map((item) => (item.id === formData.id ? res.data.inspection : item))
        );
      } else {
        const res = await api.post('/tpi/inspections', formData);
        showToast('New Checklist created successfully!');
        setInspections((prev) => [res.data.inspection, ...prev]);
      }
      setIsFormModalOpen(false);
    } catch (err) {
      console.error('Save inspection error:', err);
      alert('Failed to save inspection. Please check backend connection.');
    }
  };

  // Delete Inspection
  const handleDeleteInspection = async () => {
    if (!deleteTarget) return;
    try {
      await api.delete(`/tpi/inspections/${deleteTarget.id}`);
      showToast('Inspection deleted successfully');
      setInspections((prev) => prev.filter((i) => i.id !== deleteTarget.id));
      setDeleteTarget(null);
    } catch (err) {
      console.error('Delete inspection error:', err);
      alert('Failed to delete inspection.');
    }
  };

  // Open Print Modal
  const handleOpenPrintModal = (inspection) => {
    setPrintInspection(inspection);
    setIsPrintModalOpen(true);
  };

  useEffect(() => {
    if (isPrintModalOpen) {
      document.body.classList.add('tpi-print-mode');
    } else {
      document.body.classList.remove('tpi-print-mode');
    }
    return () => {
      document.body.classList.remove('tpi-print-mode');
    };
  }, [isPrintModalOpen]);

  // Filtered Inspections List
  const filteredInspections = useMemo(() => {
    return inspections.filter((insp) => {
      const matchStatus =
        statusFilter === 'ALL' || insp.overallStatus === statusFilter;
      const q = searchTerm.toLowerCase().trim();
      const matchSearch =
        !q ||
        (insp.inspectionCode && insp.inspectionCode.toLowerCase().includes(q)) ||
        (insp.documentTitle && insp.documentTitle.toLowerCase().includes(q)) ||
        (insp.documentNo && insp.documentNo.toLowerCase().includes(q)) ||
        (insp.customerName && insp.customerName.toLowerCase().includes(q)) ||
        (insp.assetCode && insp.assetCode.toLowerCase().includes(q)) ||
        (insp.siteLocation && insp.siteLocation.toLowerCase().includes(q));
      return matchStatus && matchSearch;
    });
  }, [inspections, statusFilter, searchTerm]);

  // Statistics
  const stats = useMemo(() => {
    const total = inspections.length;
    const acceptable = inspections.filter((i) => i.overallStatus === 'ACCEPTABLE').length;
    const conditional = inspections.filter((i) => i.overallStatus === 'CONDITIONAL').length;
    const notAcceptable = inspections.filter((i) => i.overallStatus === 'NOT ACCEPTABLE').length;
    return { total, acceptable, conditional, notAcceptable };
  }, [inspections]);

  // Active Template Fields for Form
  const activeTemplateFields = useMemo(() => {
    const tmpl = templates[formData.templateId];
    return tmpl?.fields || [];
  }, [templates, formData.templateId]);

  return (
    <div className="tpi-container">
      {/* Toast Notification */}
      {notification && <div className="tpi-notification">{notification}</div>}

      {/* Header & Quick Action Row */}
      <div className="tpi-header-row">
        <div>
          <h1 className="tpi-title">Checklist</h1>
          <p className="tpi-subtitle">
            Perform, record, and generate 1:1 certified equipment safety checklists across all {templateList.length || 52} equipment categories
          </p>
        </div>
        <button className="tpi-btn tpi-btn-primary" onClick={handleOpenCreateModal}>
          <Plus size={18} />
          <span>New Checklist</span>
        </button>
      </div>

      {/* Stats Grid */}
      <div className="tpi-stats-grid">
        <div className="tpi-stat-card">
          <div className="tpi-stat-icon blue">
            <CheckSquare size={24} />
          </div>
          <div>
            <div className="tpi-stat-val">{stats.total}</div>
            <div className="tpi-stat-label">Total Inspections</div>
          </div>
        </div>

        <div className="tpi-stat-card">
          <div className="tpi-stat-icon green">
            <CheckCircle2 size={24} />
          </div>
          <div>
            <div className="tpi-stat-val">{stats.acceptable}</div>
            <div className="tpi-stat-label">Acceptable / Safe</div>
          </div>
        </div>

        <div className="tpi-stat-card">
          <div className="tpi-stat-icon orange">
            <AlertTriangle size={24} />
          </div>
          <div>
            <div className="tpi-stat-val">{stats.conditional}</div>
            <div className="tpi-stat-label">Conditional Approval</div>
          </div>
        </div>

        <div className="tpi-stat-card">
          <div className="tpi-stat-icon purple">
            <XCircle size={24} />
          </div>
          <div>
            <div className="tpi-stat-val">{stats.notAcceptable}</div>
            <div className="tpi-stat-label">Defects / Unsafe</div>
          </div>
        </div>
      </div>

      {/* Filter and Search Bar */}
      <div className="tpi-card" style={{ padding: '1rem 1.25rem' }}>
        <div style={{ display: 'flex', gap: '1rem', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flex: 1, minWidth: '260px' }}>
            <Search size={18} color="#6b7280" />
            <input
              type="text"
              placeholder="Search by Code, Equipment, Customer, Asset ID..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="tpi-input"
              style={{ width: '100%' }}
            />
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <Filter size={16} color="#6b7280" />
            <span style={{ fontSize: '0.85rem', fontWeight: 600, color: '#4b5563' }}>Status:</span>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="tpi-select"
              style={{ width: 'auto' }}
            >
              <option value="ALL">All Statuses</option>
              <option value="ACCEPTABLE">Acceptable</option>
              <option value="CONDITIONAL">Conditional</option>
              <option value="NOT ACCEPTABLE">Not Acceptable</option>
            </select>
          </div>
        </div>
      </div>

      {/* Inspections Table */}
      <div className="tpi-card">
        <div className="tpi-card-header">
          <h2 className="tpi-card-title">
            <ShieldCheck size={20} color="#584bf7" />
            <span>Inspection Log & Records ({filteredInspections.length})</span>
          </h2>
          <span className="tpi-badge-doc">{templateList.length || 52} Official Templates Active</span>
        </div>

        <div className="tpi-table-container">
          <table className="tpi-check-table">
            <thead>
              <tr>
                <th style={{ width: '50px', textAlign: 'center' }}>#</th>
                <th>Inspection Code</th>
                <th>Document & Equipment</th>
                <th>Customer Name</th>
                <th>Site Location</th>
                <th>Asset / Serial No</th>
                <th>Inspection Date</th>
                <th>Overall Verdict</th>
                <th style={{ textAlign: 'center' }}>Actions</th>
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
                    No checklist records found matching your filters. Click <strong>"New Checklist"</strong> to create one.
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
                    <td style={{ fontWeight: 600, color: '#374151' }}>{insp.customerName}</td>
                    <td style={{ color: '#6b7280' }}>{insp.siteLocation || '—'}</td>
                    <td>
                      <code style={{ background: '#f1f5f9', padding: '2px 6px', borderRadius: '4px', fontSize: '0.8rem' }}>
                        {insp.assetCode || '—'}
                      </code>
                    </td>
                    <td style={{ color: '#374151', fontSize: '0.85rem' }}>{insp.inspectionDate}</td>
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
                          className="tpi-btn tpi-btn-secondary"
                          style={{ padding: '5px 8px' }}
                          title="View & Print 1:1 Certificate"
                          onClick={() => handleOpenPrintModal(insp)}
                        >
                          <Printer size={15} color="#2563eb" />
                        </button>
                        <button
                          className="tpi-btn tpi-btn-secondary"
                          style={{ padding: '5px 8px' }}
                          title="Edit Inspection"
                          onClick={() => handleOpenEditModal(insp)}
                        >
                          <Edit3 size={15} color="#4b5563" />
                        </button>
                        <button
                          className="tpi-btn tpi-btn-secondary"
                          style={{ padding: '5px 8px' }}
                          title="Delete Inspection"
                          onClick={() => setDeleteTarget(insp)}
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

      {/* ==============================================================================
          MODAL: DIGITAL INSPECTION EXECUTION FORM (NEW / EDIT)
          ============================================================================== */}
      {isFormModalOpen && (
        <div className="tpi-modal-overlay">
          <div className="tpi-modal-container">
            <div className="tpi-modal-header">
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                <CheckSquare size={22} color="#ffffff" />
                <h3 style={{ margin: 0, fontSize: '1.15rem', fontWeight: 700 }}>
                  {isEditing ? 'Edit Checklist Record' : 'Create New Checklist'}
                </h3>
              </div>
              <button
                onClick={() => setIsFormModalOpen(false)}
                style={{ background: 'none', border: 'none', color: '#ffffff', cursor: 'pointer', padding: 0 }}
              >
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleSubmitForm} style={{ display: 'flex', flexDirection: 'column', flex: 1, overflow: 'hidden' }}>
              <div className="tpi-modal-body">
                {/* 1. Template & Document Header */}
                <div className="tpi-section" style={{ paddingTop: 0 }}>
                  <div className="tpi-section-title">1. Equipment & Controlled Checklist Template</div>
                  <div className="tpi-form-grid-3">
                    <div className="tpi-form-group">
                      <label>Select Equipment Template *</label>
                      <select
                        className="tpi-select"
                        value={formData.templateId}
                        onChange={(e) => handleTemplateChange(e.target.value)}
                        disabled={isEditing}
                      >
                        {templateList.map((tmpl) => (
                          <option key={tmpl.id} value={tmpl.id}>
                            [{tmpl.documentNo}] {tmpl.name}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div className="tpi-form-group">
                      <label>Document Title</label>
                      <input
                        type="text"
                        className="tpi-input"
                        value={formData.documentTitle}
                        onChange={(e) => setFormData({ ...formData, documentTitle: e.target.value })}
                      />
                    </div>

                    <div className="tpi-form-group">
                      <label>Document Number / Revision</label>
                      <div style={{ display: 'flex', gap: '8px' }}>
                        <input
                          type="text"
                          className="tpi-input"
                          value={formData.documentNo}
                          style={{ flex: 2 }}
                          readOnly
                        />
                        <input
                          type="text"
                          className="tpi-input"
                          value={`Rev. ${formData.revision}`}
                          style={{ flex: 1 }}
                          readOnly
                        />
                      </div>
                    </div>
                  </div>
                </div>

                {/* 2. Customer & Job Site Particulars */}
                <div className="tpi-section">
                  <div className="tpi-section-title">2. Customer & Job Site Particulars</div>
                  <div className="tpi-form-grid-3">
                    <div className="tpi-form-group">
                      <label>Customer / Client Name *</label>
                      <input
                        type="text"
                        className="tpi-input"
                        placeholder="e.g. L&T Construction & Infrastructure"
                        value={formData.customerName}
                        onChange={(e) => setFormData({ ...formData, customerName: e.target.value })}
                        required
                      />
                    </div>

                    <div className="tpi-form-group">
                      <label>Site Location *</label>
                      <input
                        type="text"
                        className="tpi-input"
                        placeholder="e.g. Chennai Metro Rail Project - Corridor 4"
                        value={formData.siteLocation}
                        onChange={(e) => setFormData({ ...formData, siteLocation: e.target.value })}
                        required
                      />
                    </div>

                    <div className="tpi-form-group">
                      <label>Inspection Date *</label>
                      <input
                        type="date"
                        className="tpi-input"
                        value={formData.inspectionDate}
                        onChange={(e) => setFormData({ ...formData, inspectionDate: e.target.value })}
                        required
                      />
                    </div>

                    <div className="tpi-form-group">
                      <label>Asset ID / Serial No / Reg No *</label>
                      <input
                        type="text"
                        className="tpi-input"
                        placeholder="e.g. CRN-MC-40T-08"
                        value={formData.assetCode}
                        onChange={(e) => setFormData({ ...formData, assetCode: e.target.value })}
                        required
                      />
                    </div>

                    <div className="tpi-form-group">
                      <label>Make & Model</label>
                      <input
                        type="text"
                        className="tpi-input"
                        placeholder="e.g. ACE - FX 250 / Sany STC500"
                        value={formData.makeAndModel}
                        onChange={(e) => setFormData({ ...formData, makeAndModel: e.target.value })}
                      />
                    </div>

                    <div className="tpi-form-group">
                      <label>Customer Address</label>
                      <input
                        type="text"
                        className="tpi-input"
                        placeholder="e.g. Perambur, Chennai, Tamil Nadu"
                        value={formData.customerAddress}
                        onChange={(e) => setFormData({ ...formData, customerAddress: e.target.value })}
                      />
                    </div>
                  </div>
                </div>

                {/* 3. Dynamic Technical Specifications */}
                {activeTemplateFields.length > 0 && (
                  <div className="tpi-section">
                    <div className="tpi-section-title">3. Equipment Technical Specifications</div>
                    <div className="tpi-form-grid-3">
                      {activeTemplateFields.map((field) => (
                        <div className="tpi-form-group" key={field.key}>
                          <label>{field.label}</label>
                          <input
                            type="text"
                            className="tpi-input"
                            placeholder={field.placeholder || `Enter ${field.label}`}
                            value={formData.particulars[field.key] || ''}
                            onChange={(e) =>
                              setFormData({
                                ...formData,
                                particulars: {
                                  ...formData.particulars,
                                  [field.key]: e.target.value
                                }
                              })
                            }
                          />
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* 4. Interactive Safety Checkpoints */}
                <div className="tpi-section">
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
                    <div className="tpi-section-title" style={{ margin: 0 }}>
                      4. Safety & Condition Checkpoints ({formData.checkpoints.length} Points)
                    </div>
                    <button
                      type="button"
                      className="tpi-btn tpi-btn-secondary"
                      onClick={handleMarkAllOk}
                      style={{ fontSize: '0.8rem', padding: '0.4rem 0.8rem' }}
                    >
                      <CheckCircle2 size={14} color="#16a34a" />
                      <span>Mark All OK</span>
                    </button>
                  </div>

                  <div className="tpi-table-container">
                    <table className="tpi-check-table">
                      <thead>
                        <tr>
                          <th style={{ width: '45px', textAlign: 'center' }}>S.No</th>
                          <th>Inspection Checkpoint Description</th>
                          <th style={{ width: '220px', textAlign: 'center' }}>Result (OK / NOT OK / N/A)</th>
                          <th style={{ width: '250px' }}>Remarks / Defect Observations</th>
                        </tr>
                      </thead>
                      <tbody>
                        {formData.checkpoints.map((cp, idx) => (
                          <tr
                            key={cp.sNo || idx}
                            style={{
                              backgroundColor: cp.result === 'NOT OK' ? '#fef2f2' : 'transparent'
                            }}
                          >
                            <td style={{ textAlign: 'center', fontWeight: 700 }}>{cp.sNo}</td>
                            <td style={{ fontSize: '0.85rem', color: '#1f2937' }}>{cp.checkpoint}</td>
                            <td style={{ textAlign: 'center' }}>
                              <div className="tpi-result-btn-group">
                                <button
                                  type="button"
                                  className={`tpi-res-btn ok ${cp.result === 'OK' ? 'active' : ''}`}
                                  onClick={() => handleCheckpointResultChange(idx, 'OK')}
                                >
                                  OK
                                </button>
                                <button
                                  type="button"
                                  className={`tpi-res-btn not-ok ${cp.result === 'NOT OK' ? 'active' : ''}`}
                                  onClick={() => handleCheckpointResultChange(idx, 'NOT OK')}
                                >
                                  NOT OK
                                </button>
                                <button
                                  type="button"
                                  className={`tpi-res-btn na ${cp.result === 'N/A' ? 'active' : ''}`}
                                  onClick={() => handleCheckpointResultChange(idx, 'N/A')}
                                >
                                  N/A
                                </button>
                              </div>
                            </td>
                            <td>
                              <input
                                type="text"
                                className="tpi-input"
                                placeholder={cp.result === 'NOT OK' ? 'Enter defect note *' : 'Remarks'}
                                value={cp.remarks || ''}
                                onChange={(e) => handleCheckpointRemarksChange(idx, e.target.value)}
                                style={{
                                  padding: '0.35rem 0.6rem',
                                  fontSize: '0.8rem',
                                  borderColor: cp.result === 'NOT OK' ? '#ef4444' : '#d1d5db'
                                }}
                              />
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>

                {/* 5. Overall Evaluation & Sign-off */}
                <div className="tpi-section" style={{ borderBottom: 'none' }}>
                  <div className="tpi-section-title">5. Overall Assessment & Certification Sign-Off</div>
                  <div className="tpi-form-grid-2" style={{ marginBottom: '1.25rem' }}>
                    <div>
                      <label style={{ display: 'block', fontSize: '0.825rem', fontWeight: 600, color: '#4b5563', marginBottom: '8px' }}>
                        Overall Equipment Safety Status *
                      </label>
                      <div className="tpi-status-selector">
                        <div
                          className={`tpi-status-option acceptable ${
                            formData.overallStatus === 'ACCEPTABLE' ? 'selected' : ''
                          }`}
                          onClick={() => setFormData({ ...formData, overallStatus: 'ACCEPTABLE' })}
                        >
                          <CheckCircle2 size={18} />
                          <span>ACCEPTABLE</span>
                        </div>

                        <div
                          className={`tpi-status-option conditional ${
                            formData.overallStatus === 'CONDITIONAL' ? 'selected' : ''
                          }`}
                          onClick={() => setFormData({ ...formData, overallStatus: 'CONDITIONAL' })}
                        >
                          <AlertTriangle size={18} />
                          <span>CONDITIONAL</span>
                        </div>

                        <div
                          className={`tpi-status-option not-acceptable ${
                            formData.overallStatus === 'NOT ACCEPTABLE' ? 'selected' : ''
                          }`}
                          onClick={() => setFormData({ ...formData, overallStatus: 'NOT ACCEPTABLE' })}
                        >
                          <XCircle size={18} />
                          <span>NOT ACCEPTABLE</span>
                        </div>
                      </div>
                    </div>

                    <div className="tpi-form-group">
                      <label>Next Inspection Due Date *</label>
                      <input
                        type="date"
                        className="tpi-input"
                        value={formData.nextInspectionDue}
                        onChange={(e) => setFormData({ ...formData, nextInspectionDue: e.target.value })}
                        required
                      />
                    </div>
                  </div>

                  <div className="tpi-form-group" style={{ marginBottom: '1.25rem' }}>
                    <label>Additional Inspector Remarks / Safety Recommendations</label>
                    <textarea
                      className="tpi-textarea"
                      placeholder="e.g. Equipment passed all functional tests. Recommended routine lubrication of wire ropes and annual load testing."
                      value={formData.additionalRemarks}
                      onChange={(e) => setFormData({ ...formData, additionalRemarks: e.target.value })}
                    />
                  </div>

                  <div className="tpi-form-grid-2">
                    <div className="tpi-form-group">
                      <label>TPI Inspector Name & Designation</label>
                      <div style={{ display: 'flex', gap: '8px' }}>
                        <input
                          type="text"
                          className="tpi-input"
                          placeholder="Inspector Name"
                          value={formData.inspector.name}
                          onChange={(e) =>
                            setFormData({
                              ...formData,
                              inspector: { ...formData.inspector, name: e.target.value }
                            })
                          }
                          style={{ flex: 1 }}
                        />
                        <input
                          type="text"
                          className="tpi-input"
                          placeholder="Designation"
                          value={formData.inspector.designation}
                          onChange={(e) =>
                            setFormData({
                              ...formData,
                              inspector: { ...formData.inspector, designation: e.target.value }
                            })
                          }
                          style={{ flex: 1 }}
                        />
                      </div>
                    </div>

                    <div className="tpi-form-group">
                      <label>Site Authorized Person (Client Representative)</label>
                      <div style={{ display: 'flex', gap: '8px' }}>
                        <input
                          type="text"
                          className="tpi-input"
                          placeholder="Representative Name"
                          value={formData.siteAuthorizedPerson.name}
                          onChange={(e) =>
                            setFormData({
                              ...formData,
                              siteAuthorizedPerson: { ...formData.siteAuthorizedPerson, name: e.target.value }
                            })
                          }
                          style={{ flex: 1 }}
                        />
                        <input
                          type="text"
                          className="tpi-input"
                          placeholder="Designation"
                          value={formData.siteAuthorizedPerson.designation}
                          onChange={(e) =>
                            setFormData({
                              ...formData,
                              siteAuthorizedPerson: { ...formData.siteAuthorizedPerson, designation: e.target.value }
                            })
                          }
                          style={{ flex: 1 }}
                        />
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              <div className="tpi-modal-footer">
                <button
                  type="button"
                  className="tpi-btn tpi-btn-secondary"
                  onClick={() => setIsFormModalOpen(false)}
                >
                  Cancel
                </button>
                <button type="submit" className="tpi-btn tpi-btn-primary">
                  <CheckSquare size={16} />
                  <span>{isEditing ? 'Save Changes' : 'Complete & Save Inspection'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ==============================================================================
          MODAL: 1:1 CONTROLLED ISO PRINT & CERTIFICATE PREVIEW
          ============================================================================== */}
      {isPrintModalOpen && printInspection && (
        <div className="tpi-modal-overlay" style={{ alignItems: 'flex-start', overflowY: 'auto' }}>
          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', width: '100%', margin: '2rem 0' }}>
            {/* Toolbar */}
            <div className="tpi-print-toolbar">
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                <FileText size={20} color="#584bf7" />
                <span style={{ fontWeight: 700, fontSize: '0.95rem', color: '#1e293b' }}>
                  1:1 Controlled ISO Inspection Report Preview ({printInspection.documentNo})
                </span>
              </div>
              <div style={{ display: 'flex', gap: '8px' }}>
                <button className="tpi-btn tpi-btn-primary" onClick={() => window.print()}>
                  <Printer size={16} />
                  <span>Print / Save PDF</span>
                </button>
                <button className="tpi-btn tpi-btn-secondary" onClick={() => setIsPrintModalOpen(false)}>
                  <X size={16} />
                  <span>Close</span>
                </button>
              </div>
            </div>

            {/* A4 Sheet Replica */}
            <div className="tpi-page-sheet">
              <div>
                {/* Header */}
                <div className="doc-header">
                  <div className="doc-logo-circle">EW</div>
                  <div className="doc-company-details">
                    <h1 className="doc-company-name">EAZYWORLD EHS ENGINEERING PRIVATE LIMITED</h1>
                    <div className="doc-inspection-subtitle">THIRD PARTY INSPECTION / EQUIPMENT SAFETY CHECKLIST</div>
                    <div className="doc-address">
                      Sri Sakthi Sai Flats, No.27/2, B-4 Thiruvengadam Street, Perambur, Chennai, Tamil Nadu 600011
                    </div>
                    <div className="doc-contacts">
                      Mob: 9025321004, 9751131653 &bull; Email: director@eazyworldehsengineering.com
                    </div>
                  </div>
                </div>

                {/* Controlled Metadata Bar */}
                <div style={{ fontSize: '7.5pt', color: '#475569', textAlign: 'center', marginBottom: '4px', fontWeight: 600 }}>
                  Controlled Document | EAZYWORLD EHS ENGINEERING PRIVATE LIMITED | {printInspection.documentTitle} | Rev. {printInspection.revision}
                </div>

                <table className="doc-meta-table">
                  <tbody>
                    <tr>
                      <td className="label-cell">Document Title</td>
                      <td className="val-cell">{printInspection.documentTitle}</td>
                      <td className="label-cell">Document No.</td>
                      <td className="val-cell"><strong>{printInspection.documentNo}</strong></td>
                    </tr>
                    <tr>
                      <td className="label-cell">Revision</td>
                      <td className="val-cell">{printInspection.revision}</td>
                      <td className="label-cell">Effective Date</td>
                      <td className="val-cell">{printInspection.effectiveDate || '01/01/2026'}</td>
                    </tr>
                    <tr>
                      <td className="label-cell">Site Location</td>
                      <td className="val-cell">{printInspection.siteLocation}</td>
                      <td className="label-cell">Inspection Date</td>
                      <td className="val-cell">{printInspection.inspectionDate}</td>
                    </tr>
                  </tbody>
                </table>

                {/* Particulars Heading */}
                <div className="doc-section-heading">EQUIPMENT / INSPECTION PARTICULARS</div>
                <table className="doc-particulars-table">
                  <tbody>
                    <tr>
                      <td className="p-label">Name & address of Customer</td>
                      <td className="p-val">{printInspection.customerName} {printInspection.customerAddress ? `— ${printInspection.customerAddress}` : ''}</td>
                    </tr>
                    <tr>
                      <td className="p-label">Make & Model</td>
                      <td className="p-val">{printInspection.makeAndModel || 'N/A'}</td>
                    </tr>
                    <tr>
                      <td className="p-label">ID No. / Serial No / Asset Code</td>
                      <td className="p-val"><strong>{printInspection.assetCode}</strong></td>
                    </tr>
                    {printInspection.particulars &&
                      Object.entries(printInspection.particulars).map(([k, val]) => (
                        <tr key={k}>
                          <td className="p-label" style={{ textTransform: 'capitalize' }}>
                            {k.replace(/([A-Z])/g, ' $1')}
                          </td>
                          <td className="p-val">{val || '—'}</td>
                        </tr>
                      ))}
                  </tbody>
                </table>

                {/* Condition Checkpoints Heading */}
                <div className="doc-section-heading">
                  CONDITION OF THE EQUIPMENT & SAFETY CHECKPOINTS
                </div>
                <table className="doc-checklist-table">
                  <thead>
                    <tr>
                      <th className="sno-col">S. No.</th>
                      <th className="check-col">Inspection Checkpoint</th>
                      <th className="result-col">Result</th>
                      <th className="remarks-col">Remarks</th>
                    </tr>
                  </thead>
                  <tbody>
                    {(printInspection.checkpoints || []).map((cp) => (
                      <tr key={cp.sNo}>
                        <td className="sno-col">{cp.sNo}</td>
                        <td className="check-col">{cp.checkpoint}</td>
                        <td
                          className="result-col"
                          style={{
                            color:
                              cp.result === 'OK'
                                ? '#16a34a'
                                : cp.result === 'NOT OK'
                                ? '#dc2626'
                                : '#475569'
                          }}
                        >
                          {cp.result}
                        </td>
                        <td className="remarks-col">{cp.remarks || '—'}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>

                {/* Assessment Box */}
                <div className="doc-assessment-box">
                  <div className="doc-assessment-row" style={{ padding: '6px 8px', borderBottom: '1px solid #000000', display: 'flex', justifyContent: 'space-between' }}>
                    <div>
                      <strong>Overall Status: </strong>
                      <span style={{ marginLeft: '6px', fontWeight: 800 }}>
                        [{printInspection.overallStatus === 'ACCEPTABLE' ? '✔' : ' '}] ACCEPTABLE &nbsp;&nbsp;
                        [{printInspection.overallStatus === 'NOT ACCEPTABLE' ? '✔' : ' '}] NOT ACCEPTABLE &nbsp;&nbsp;
                        [{printInspection.overallStatus === 'CONDITIONAL' ? '✔' : ' '}] CONDITIONAL
                      </span>
                    </div>
                    <div>
                      <strong>Next Inspection Due: </strong>
                      <span>{printInspection.nextInspectionDue || 'Within 12 Months'}</span>
                    </div>
                  </div>
                  {printInspection.additionalRemarks && (
                    <div style={{ padding: '4px 8px', fontSize: '7.5pt' }}>
                      <strong>Additional Remarks: </strong> {printInspection.additionalRemarks}
                    </div>
                  )}
                </div>

                {/* Sign-Off Table */}
                <table className="doc-signoff-table" style={{ width: '100%', borderCollapse: 'collapse', marginTop: '6px' }}>
                  <thead>
                    <tr>
                      <th style={{ width: '50%' }}>SITE AUTHORIZED PERSON (CLIENT)</th>
                      <th style={{ width: '50%' }}>INSPECTED BY - EAZYWORLD EHS ENGINEERING PVT LTD</th>
                    </tr>
                  </thead>
                  <tbody>
                    <tr>
                      <td>
                        <div style={{ fontSize: '7.5pt', lineHeight: 1.4 }}>
                          <div><strong>Name / Designation:</strong> {printInspection.siteAuthorizedPerson?.name || '—'} / {printInspection.siteAuthorizedPerson?.designation || 'Site Incharge'}</div>
                          <div style={{ marginTop: '24px' }}><strong>Signature & Date:</strong> _______________________</div>
                        </div>
                      </td>
                      <td>
                        <div style={{ fontSize: '7.5pt', lineHeight: 1.4 }}>
                          <div><strong>Inspector:</strong> {printInspection.inspector?.name || 'EazyWorld Inspector'} ({printInspection.inspector?.designation || 'Senior TPI Engineer'})</div>
                          <div style={{ marginTop: '24px' }}><strong>Signature & Date:</strong> _______________________</div>
                        </div>
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>

              {/* Footer */}
              <div className="doc-controlled-footer">
                EazyWorld EHS Engineering Private Limited &bull; ISO 9001:2015 & OHSAS Certified Inspection Agency &bull; Page 1 of 1
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {deleteTarget && (
        <div className="tpi-modal-overlay">
          <div className="tpi-card" style={{ maxWidth: '420px', padding: '1.5rem', textAlign: 'center' }}>
            <AlertTriangle size={42} color="#dc2626" style={{ margin: '0 auto 1rem' }} />
            <h3 style={{ margin: '0 0 0.5rem', color: '#111827' }}>Delete Inspection Record?</h3>
            <p style={{ fontSize: '0.875rem', color: '#6b7280', margin: '0 0 1.5rem' }}>
              Are you sure you want to delete inspection record <strong>{deleteTarget.inspectionCode}</strong> ({deleteTarget.customerName})? This action cannot be undone.
            </p>
            <div style={{ display: 'flex', gap: '10px', justifyContent: 'center' }}>
              <button className="tpi-btn tpi-btn-secondary" onClick={() => setDeleteTarget(null)}>
                Cancel
              </button>
              <button
                className="tpi-btn"
                style={{ backgroundColor: '#dc2626', color: '#ffffff' }}
                onClick={handleDeleteInspection}
              >
                Delete Record
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default TpiInspection;

