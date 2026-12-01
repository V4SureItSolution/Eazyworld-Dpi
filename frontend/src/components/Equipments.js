import React, { useState, useEffect, useMemo, useCallback } from 'react';
import {
  Plus,
  Edit3,
  X,
  Eye,
  CheckSquare,
  ChevronLeft,
  ChevronRight,
  ChevronsLeft,
  ChevronsRight,
  FileUp,
  Trash2
} from 'lucide-react';
import api from '../Api';
import DEFAULT_TPI_TEMPLATES from '../constants/tpiTemplates.json';
import './UserManagement.css';

const resizeCheckpointList = (currentList, targetCount) => {
  const safeCount = Math.max(0, Math.min(100, Number(targetCount) || 0));
  const list = Array.isArray(currentList) ? currentList : [];
  return Array.from({ length: safeCount }, (_, idx) => ({
    sNo: idx + 1,
    checkpoint: list[idx]?.checkpoint || ''
  }));
};

const ChecklistPointsEditor = ({ checkpointList, onChangeList }) => {
  const handlePointChange = (index, value) => {
    const updated = checkpointList.map((item, i) =>
      i === index ? { ...item, sNo: i + 1, checkpoint: value } : { ...item, sNo: i + 1 }
    );
    onChangeList(updated);
  };

  const handleRemovePoint = (index) => {
    const updated = checkpointList
      .filter((_, i) => i !== index)
      .map((item, i) => ({ ...item, sNo: i + 1 }));
    onChangeList(updated);
  };

  const handleAddPoint = () => {
    onChangeList([
      ...checkpointList,
      { sNo: checkpointList.length + 1, checkpoint: '' }
    ]);
  };

  if (!checkpointList || checkpointList.length === 0) return null;

  return (
    <div style={{ marginTop: '1rem', borderTop: '1px solid #e5e7eb', paddingTop: '0.85rem' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.6rem' }}>
        <span style={{ fontSize: '0.85rem', fontWeight: 700, color: '#1f2937' }}>
          Checklist Points ({checkpointList.length})
        </span>
        <button
          type="button"
          onClick={handleAddPoint}
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '4px',
            padding: '0.3rem 0.65rem',
            fontSize: '0.78rem',
            fontWeight: 600,
            borderRadius: '6px',
            border: '1px solid #d1d5db',
            backgroundColor: '#f9fafb',
            color: '#374151',
            cursor: 'pointer'
          }}
        >
          <Plus size={13} />
          <span>Add Point</span>
        </button>
      </div>
      <div style={{ maxHeight: '220px', overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: '0.5rem', paddingRight: '4px' }}>
        {checkpointList.map((cp, idx) => (
          <div key={idx} style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <span style={{ minWidth: '28px', fontSize: '0.8rem', fontWeight: 700, color: '#4f46e5', textAlign: 'right' }}>
              {idx + 1}.
            </span>
            <input
              type="text"
              className="field-input"
              placeholder={`Enter checklist point ${idx + 1}`}
              value={cp.checkpoint}
              onChange={(e) => handlePointChange(idx, e.target.value)}
              style={{ flex: 1 }}
            />
            <button
              type="button"
              onClick={() => handleRemovePoint(idx)}
              title="Remove point"
              style={{
                padding: '0.4rem',
                borderRadius: '6px',
                border: '1px solid #fecaca',
                backgroundColor: '#fef2f2',
                color: '#dc2626',
                cursor: 'pointer',
                display: 'inline-flex',
                alignItems: 'center'
              }}
            >
              <Trash2 size={14} />
            </button>
          </div>
        ))}
      </div>
    </div>
  );
};

const LEGACY_DUMMY_CODES = new Set([
  'EQ-CRN-01',
  'EQ-FL-04',
  'EQ-TCR-02',
  'EQ-OH-07',
  'EQ-EXC-03',
  'EQ-BP-05',
  'EQ-AWP-09'
]);

const extractChecklistNumber = (docNo) => {
  const match = String(docNo || '').match(/(\d+)\s*$/);
  return match ? parseInt(match[1], 10) : 9999;
};

const mapTemplatesToEquipments = (templatesMap) => {
  if (!templatesMap || typeof templatesMap !== 'object') return [];
  return Object.values(templatesMap)
    .map((tmpl, idx) => {
      const num = extractChecklistNumber(tmpl.documentNo);
      const checkpointList = Array.isArray(tmpl.checkpoints) ? tmpl.checkpoints : [];
      return {
        id: `chk-${tmpl.id || idx}`,
        templateId: tmpl.id,
        masId: num !== 9999 ? num : idx + 1,
        name: (tmpl.name || '').toUpperCase(),
        code: tmpl.documentNo || `EW/TPI/CHK/${String(idx + 1).padStart(2, '0')}`,
        category: tmpl.documentTitle || `Checklist for ${tmpl.name}`,
        checkpoints: checkpointList.length,
        checkpointList,
        fields: Array.isArray(tmpl.fields) ? tmpl.fields : [],
        revision: tmpl.revision || '00',
        status: 'Active',
        date: tmpl.effectiveDate || '2026-01-01',
        source: 'checklist'
      };
    })
    .sort((a, b) => extractChecklistNumber(a.code) - extractChecklistNumber(b.code));
};

const Equipments = () => {
  const [checklistEquipments, setChecklistEquipments] = useState(() =>
    mapTemplatesToEquipments(DEFAULT_TPI_TEMPLATES)
  );
  const [customEquipments, setCustomEquipments] = useState([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [rowsPerPage, setRowsPerPage] = useState(25);
  const [currentPage, setCurrentPage] = useState(1);

  const [viewingEquipment, setViewingEquipment] = useState(null);
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [promptTarget, setPromptTarget] = useState(null);
  const [editingRecord, setEditingRecord] = useState(null);
  const [notification, setNotification] = useState(null);

  const [addFormData, setAddFormData] = useState({
    name: '',
    code: '',
    category: 'Select',
    checkpoints: '',
    checkpointList: [],
    fields: [],
    status: 'Select',
    date: ''
  });
  const [pdfParsing, setPdfParsing] = useState(false);
  const [pdfMessage, setPdfMessage] = useState(null);

  const [editFormData, setEditFormData] = useState({
    id: null,
    name: '',
    code: '',
    category: 'Lifting Equipment',
    checkpoints: '',
    checkpointList: [],
    fields: [],
    status: 'Active',
    date: ''
  });

  const fetchData = useCallback(async () => {
    try {
      const [tmplRes, eqRes] = await Promise.allSettled([
        api.get('/tpi/templates'),
        api.get('/equipments')
      ]);

      if (
        tmplRes.status === 'fulfilled' &&
        tmplRes.value.data &&
        Object.keys(tmplRes.value.data).length > 0
      ) {
        setChecklistEquipments(mapTemplatesToEquipments(tmplRes.value.data));
      }

      if (eqRes.status === 'fulfilled' && Array.isArray(eqRes.value.data)) {
        const customOnly = eqRes.value.data.filter(
          (item) => !LEGACY_DUMMY_CODES.has((item.code || '').toUpperCase())
        );
        setCustomEquipments(
          customOnly.map((item) => ({
            ...item,
            checkpointList: Array.isArray(item.checkpointList) ? item.checkpointList : [],
            fields: Array.isArray(item.fields) ? item.fields : [],
            source: 'custom'
          }))
        );
      }
    } catch (err) {
      console.warn('API fallback for equipments/templates:', err);
    }
  }, []);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const allEquipments = useMemo(
    () => [...checklistEquipments, ...customEquipments],
    [checklistEquipments, customEquipments]
  );

  const formatDate = (dateStr) => {
    if (!dateStr) return '01/09/2026';
    const parts = dateStr.split('-');
    if (parts.length === 3) return `${parts[2]}/${parts[1]}/${parts[0]}`;
    return dateStr;
  };

  const showToast = (msg) => {
    setNotification(msg);
    setTimeout(() => setNotification(null), 3000);
  };

  const handlePdfUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setPdfParsing(true);
    setPdfMessage(null);
    try {
      const formPayload = new FormData();
      formPayload.append('file', file);
      const res = await api.post('/equipments/parse-pdf', formPayload, {
        headers: { 'Content-Type': 'multipart/form-data' }
      });
      const parsed = res.data || {};
      const parsedCheckpoints = Array.isArray(parsed.checkpointList) ? parsed.checkpointList : [];
      setAddFormData((prev) => ({
        ...prev,
        name: parsed.name || prev.name,
        code: parsed.code || prev.code,
        category: parsed.category || (prev.category === 'Select' ? 'Lifting Equipment' : prev.category),
        checkpoints: parsedCheckpoints.length ? String(parsedCheckpoints.length) : prev.checkpoints,
        checkpointList: parsedCheckpoints,
        fields: Array.isArray(parsed.fields) ? parsed.fields : prev.fields,
        status: parsed.status || (prev.status === 'Select' ? 'Active' : prev.status),
        date: parsed.date || prev.date
      }));
      setPdfMessage({
        type: 'success',
        text: `PDF parsed: extracted ${parsedCheckpoints.length} checklist point(s) and ${Array.isArray(parsed.fields) ? parsed.fields.length : 0} particular field(s). Review and click Add.`
      });
    } catch (err) {
      setPdfMessage({
        type: 'error',
        text: err.response?.data?.error || 'Could not parse PDF. Please check the file and try again.'
      });
    } finally {
      setPdfParsing(false);
      e.target.value = '';
    }
  };

  const handleAddSubmit = async (e) => {
    e.preventDefault();
    if (addFormData.status === 'Select') {
      alert('Please select a valid Status');
      return;
    }

    const cleanedCheckpoints = (addFormData.checkpointList || [])
      .map((cp, idx) => ({ sNo: idx + 1, checkpoint: String(cp.checkpoint || '').trim() }))
      .filter((cp) => cp.checkpoint);
    const pointCount = cleanedCheckpoints.length > 0
      ? cleanedCheckpoints.length
      : (Number(addFormData.checkpoints) || 0);

    const newRecord = {
      id: `custom-${Date.now()}`,
      masId: allEquipments.length + 1,
      name: addFormData.name.toUpperCase(),
      code: addFormData.code.toUpperCase(),
      category: addFormData.category === 'Select' ? 'General Equipment' : addFormData.category,
      checkpoints: pointCount,
      checkpointList: cleanedCheckpoints,
      fields: addFormData.fields || [],
      status: addFormData.status,
      date: formatDate(addFormData.date),
      source: 'custom'
    };

    try {
      const response = await api.post('/equipments', newRecord);
      setCustomEquipments((prev) => [{
        ...response.data,
        source: 'custom',
        checkpointList: Array.isArray(response.data?.checkpointList) ? response.data.checkpointList : cleanedCheckpoints,
        fields: Array.isArray(response.data?.fields) ? response.data.fields : (addFormData.fields || [])
      }, ...prev]);
    } catch (err) {
      console.warn('API add fallback:', err);
      setCustomEquipments((prev) => [newRecord, ...prev]);
    }

    setIsAddModalOpen(false);
    setPdfMessage(null);
    showToast('Equipment added successfully!');
    setAddFormData({
      name: '',
      code: '',
      category: 'Select',
      checkpoints: '',
      checkpointList: [],
      fields: [],
      status: 'Select',
      date: ''
    });
  };

  const handleConfirmEditPrompt = () => {
    if (!promptTarget) return;
    const existingList = Array.isArray(promptTarget.checkpointList) && promptTarget.checkpointList.length > 0
      ? promptTarget.checkpointList
      : resizeCheckpointList([], promptTarget.checkpoints);
    setEditFormData({
      id: promptTarget.id,
      name: promptTarget.name,
      code: promptTarget.code,
      category: promptTarget.category,
      checkpoints: promptTarget.checkpoints,
      checkpointList: existingList,
      fields: Array.isArray(promptTarget.fields) ? promptTarget.fields : [],
      status: promptTarget.status,
      date: promptTarget.date
    });
    setEditingRecord(promptTarget);
    setPromptTarget(null);
  };

  const handleEditSubmit = async (e) => {
    e.preventDefault();
    const cleanedCheckpoints = (editFormData.checkpointList || [])
      .map((cp, idx) => ({ sNo: idx + 1, checkpoint: String(cp.checkpoint || '').trim() }))
      .filter((cp) => cp.checkpoint);
    const pointCount = cleanedCheckpoints.length > 0
      ? cleanedCheckpoints.length
      : (Number(editFormData.checkpoints) || 0);
    const payload = {
      ...editFormData,
      checkpoints: pointCount,
      checkpointList: cleanedCheckpoints
    };

    try {
      await api.put(`/equipments/${editFormData.id}`, payload);
    } catch (err) {
      console.warn('API edit fallback:', err);
    }

    setCustomEquipments((prev) =>
      prev.map((item) => {
        if (item.id === editFormData.id) {
          return {
            ...item,
            name: editFormData.name.toUpperCase(),
            code: editFormData.code.toUpperCase(),
            category: editFormData.category,
            checkpoints: pointCount,
            checkpointList: cleanedCheckpoints,
            fields: editFormData.fields || [],
            status: editFormData.status,
            date: editFormData.date
          };
        }
        return item;
      })
    );

    setEditingRecord(null);
    showToast('Equipment updated successfully!');
  };

  const handleDelete = async (item) => {
    if (item.source === 'checklist') {
      alert('Standard Checklist equipment templates cannot be deleted from Equipments.');
      return;
    }
    if (window.confirm(`Are you sure you want to delete "${item.name}"?`)) {
      try {
        await api.delete(`/equipments/${item.id}`);
      } catch (err) {
        console.warn('API delete fallback:', err);
      }
      setCustomEquipments((prev) => prev.filter((c) => c.id !== item.id));
      showToast('Equipment deleted.');
    }
  };

  const filteredEquipments = useMemo(() => {
    const term = searchTerm.toLowerCase().trim();
    if (!term) return allEquipments;
    return allEquipments.filter((item) => {
      const inFields =
        (item.name && item.name.toLowerCase().includes(term)) ||
        (item.code && item.code.toLowerCase().includes(term)) ||
        (item.category && item.category.toLowerCase().includes(term)) ||
        String(item.masId).includes(term) ||
        (item.status && item.status.toLowerCase().includes(term));
      if (inFields) return true;
      return (item.checkpointList || []).some(
        (cp) => cp.checkpoint && cp.checkpoint.toLowerCase().includes(term)
      );
    });
  }, [allEquipments, searchTerm]);

  useEffect(() => {
    setCurrentPage(1);
  }, [searchTerm, rowsPerPage]);

  const totalItems = filteredEquipments.length;
  const effectiveRows = rowsPerPage === 'ALL' ? Math.max(totalItems, 1) : rowsPerPage;
  const totalPages = Math.max(1, Math.ceil(totalItems / effectiveRows));
  const safePage = Math.min(currentPage, totalPages);
  const startIdx = (safePage - 1) * effectiveRows;
  const paginatedEquipments =
    rowsPerPage === 'ALL'
      ? filteredEquipments
      : filteredEquipments.slice(startIdx, startIdx + effectiveRows);

  return (
    <div className="user-management-container">
      {/* Header Row */}
      <div className="um-header-row">
        <h1 className="um-title">Equipments</h1>
        <div className="um-header-right">
          <div className="um-breadcrumb">
            Home / Registration / <span>Equipments</span>
          </div>
          <button
            className="btn-add-new"
            onClick={() => { setPdfMessage(null); setIsAddModalOpen(true); }}
          >
            <Plus size={18} />
            <span>Add New</span>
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

      {/* Main Table Card */}
      <div className="um-card">
        {/* Search Bar */}
        <div className="um-search-container">
          <div className="search-input-wrapper">
            <input
              type="text"
              className="search-input"
              placeholder="Search equipment name, code (EW/TPI/CHK/..), or checkpoint..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>
        </div>

        {/* Table */}
        <div className="table-responsive">
          <table className="um-table">
            <thead>
              <tr>
                <th>NO</th>
                <th>MAS ID</th>
                <th>EQUIPMENT NAME</th>
                <th>DOCUMENT CODE</th>
                <th>CHECKLIST TITLE / CATEGORY</th>
                <th>CHECKPOINTS</th>
                <th>STATUS</th>
                <th>EFFECTIVE DATE</th>
                <th>ACTIONS</th>
              </tr>
            </thead>
            <tbody>
              {paginatedEquipments.length > 0 ? (
                paginatedEquipments.map((item, index) => (
                  <tr key={item.id}>
                    <td style={{ fontWeight: 600, color: '#374151' }}>{startIdx + index + 1}</td>
                    <td style={{ fontWeight: 600, color: '#1f2937' }}>{item.masId}</td>
                    <td style={{ fontWeight: 600, color: '#1f2937' }}>{item.name}</td>
                    <td>
                      <span className="badge-role" style={{ backgroundColor: '#4f46e5', fontSize: '0.75rem' }}>
                        {item.code}
                      </span>
                    </td>
                    <td style={{ color: '#374151' }}>{item.category}</td>
                    <td>
                      <button
                        type="button"
                        onClick={() => setViewingEquipment(item)}
                        style={{
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: '0.35rem',
                          padding: '0.3rem 0.65rem',
                          borderRadius: '999px',
                          border: '1px solid #c7d2fe',
                          backgroundColor: '#eef2ff',
                          color: '#3730a3',
                          fontWeight: 600,
                          fontSize: '0.8rem',
                          cursor: 'pointer'
                        }}
                        title="View Equipment Checkpoints"
                      >
                        <CheckSquare size={13} />
                        <span>{item.checkpoints} Points</span>
                      </button>
                    </td>
                    <td>
                      <span className={`badge-status ${item.status.toLowerCase() === 'active' ? 'active' : 'inactive'}`}>
                        {item.status}
                      </span>
                    </td>
                    <td style={{ color: '#4b5563' }}>{item.date}</td>
                    <td>
                      <div className="action-buttons">
                        <button
                          type="button"
                          className="btn-action edit"
                          onClick={() => setViewingEquipment(item)}
                          title="View Checkpoints"
                        >
                          <Eye size={15} />
                        </button>
                        {item.source === 'custom' && (
                          <>
                            <button
                              type="button"
                              className="btn-action edit"
                              onClick={() => setPromptTarget(item)}
                              title="Edit Equipment"
                            >
                              <Edit3 size={15} />
                            </button>
                            <button
                              type="button"
                              className="btn-action delete"
                              onClick={() => handleDelete(item)}
                              title="Delete Equipment"
                            >
                              <X size={16} />
                            </button>
                          </>
                        )}
                      </div>
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan="9" style={{ textAlign: 'center', padding: '2rem', color: '#9ca3af' }}>
                    No records found matching "{searchTerm}"
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination Footer */}
        <div className="table-pagination">
          <div className="rows-per-page">
            <span>Rows per page:</span>
            <select
              className="rows-select"
              value={rowsPerPage}
              onChange={(e) =>
                setRowsPerPage(e.target.value === 'ALL' ? 'ALL' : Number(e.target.value))
              }
            >
              <option value={10}>10</option>
              <option value={25}>25</option>
              <option value={50}>50</option>
              <option value="ALL">All ({totalItems})</option>
            </select>
          </div>

          <div>
            {totalItems === 0
              ? '0 of 0'
              : `${startIdx + 1}-${Math.min(startIdx + effectiveRows, totalItems)} of ${totalItems}`}
          </div>

          <div className="pagination-controls">
            <button
              type="button"
              className="page-btn"
              disabled={safePage <= 1}
              onClick={() => setCurrentPage(1)}
            >
              <ChevronsLeft size={16} />
            </button>
            <button
              type="button"
              className="page-btn"
              disabled={safePage <= 1}
              onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
            >
              <ChevronLeft size={16} />
            </button>
            <button
              type="button"
              className="page-btn"
              disabled={safePage >= totalPages}
              onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
            >
              <ChevronRight size={16} />
            </button>
            <button
              type="button"
              className="page-btn"
              disabled={safePage >= totalPages}
              onClick={() => setCurrentPage(totalPages)}
            >
              <ChevronsRight size={16} />
            </button>
          </div>
        </div>
      </div>

      {/* View Equipment Checkpoints Modal */}
      {viewingEquipment && (
        <div className="modal-overlay">
          <div className="modal-container" style={{ maxWidth: '780px', width: '95%' }}>
            <div className="modal-header purple">
              <h3 className="modal-title">
                [{viewingEquipment.code}] {viewingEquipment.name} — Checkpoints ({viewingEquipment.checkpoints})
              </h3>
              <button
                type="button"
                className="modal-close-btn"
                onClick={() => setViewingEquipment(null)}
              >
                <X size={20} />
              </button>
            </div>

            <div className="modal-body" style={{ maxHeight: '70vh', overflowY: 'auto' }}>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '1rem', marginBottom: '1rem', fontSize: '0.85rem', color: '#4b5563' }}>
                <div><strong>Document Title:</strong> {viewingEquipment.category}</div>
                <div><strong>Revision:</strong> {viewingEquipment.revision || '00'}</div>
                <div><strong>Effective Date:</strong> {viewingEquipment.date}</div>
              </div>

              {viewingEquipment.fields && viewingEquipment.fields.length > 0 && (
                <div style={{ marginBottom: '1.25rem' }}>
                  <div style={{ fontSize: '0.85rem', fontWeight: 700, color: '#1f2937', marginBottom: '0.5rem' }}>
                    Equipment Particular Fields ({viewingEquipment.fields.length})
                  </div>
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.45rem' }}>
                    {viewingEquipment.fields.map((f, idx) => (
                      <span
                        key={f.key || idx}
                        style={{
                          padding: '0.25rem 0.6rem',
                          backgroundColor: '#f3f4f6',
                          borderRadius: '6px',
                          fontSize: '0.78rem',
                          color: '#374151',
                          fontWeight: 500
                        }}
                      >
                        {f.label}
                      </span>
                    ))}
                  </div>
                </div>
              )}

              <div className="table-responsive">
                <table className="um-table">
                  <thead>
                    <tr>
                      <th style={{ width: '70px' }}>S.NO</th>
                      <th>INSPECTION CHECKPOINT</th>
                    </tr>
                  </thead>
                  <tbody>
                    {viewingEquipment.checkpointList && viewingEquipment.checkpointList.length > 0 ? (
                      viewingEquipment.checkpointList.map((cp, idx) => (
                        <tr key={cp.sNo || idx}>
                          <td style={{ fontWeight: 600, color: '#374151' }}>{cp.sNo || idx + 1}</td>
                          <td style={{ color: '#1f2937' }}>{cp.checkpoint}</td>
                        </tr>
                      ))
                    ) : (
                      <tr>
                        <td colSpan="2" style={{ textAlign: 'center', padding: '1.5rem', color: '#6b7280' }}>
                          Custom equipment entry ({viewingEquipment.checkpoints} configured checkpoint(s)).
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>

            <div className="modal-footer">
              <button
                type="button"
                className="btn-modal-close"
                onClick={() => setViewingEquipment(null)}
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Add Equipment Modal (Green Header) */}
      {isAddModalOpen && (
        <div className="modal-overlay">
          <div className="modal-container" style={{ maxWidth: '720px', width: '95%' }}>
            <div className="modal-header green">
              <h3 className="modal-title">Add Equipment</h3>
              <button
                className="modal-close-btn"
                onClick={() => { setIsAddModalOpen(false); setPdfMessage(null); }}
              >
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleAddSubmit}>
              <div className="modal-body" style={{ maxHeight: '72vh', overflowY: 'auto' }}>
                {/* PDF Auto-Import Option */}
                <div style={{
                  border: '1.5px dashed #93c5fd',
                  borderRadius: '8px',
                  padding: '0.85rem 1rem',
                  backgroundColor: '#eff6ff',
                  marginBottom: '1rem',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: '0.75rem',
                  flexWrap: 'wrap'
                }}>
                  <div>
                    <div style={{ fontSize: '0.85rem', fontWeight: 700, color: '#1e3a8a' }}>
                      Import Equipment &amp; Checklist from PDF
                    </div>
                    <div style={{ fontSize: '0.76rem', color: '#475569' }}>
                      Upload a checklist PDF to automatically extract equipment details and checklist points.
                    </div>
                  </div>
                  <label style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '6px',
                    padding: '0.45rem 0.9rem',
                    borderRadius: '6px',
                    backgroundColor: '#2563eb',
                    color: '#ffffff',
                    fontSize: '0.8rem',
                    fontWeight: 600,
                    cursor: pdfParsing ? 'wait' : 'pointer'
                  }}>
                    <FileUp size={15} />
                    <span>{pdfParsing ? 'Reading PDF...' : 'Insert PDF'}</span>
                    <input
                      type="file"
                      accept=".pdf,application/pdf"
                      disabled={pdfParsing}
                      onChange={handlePdfUpload}
                      style={{ display: 'none' }}
                    />
                  </label>
                </div>

                {pdfMessage && (
                  <div style={{
                    padding: '0.6rem 0.9rem',
                    borderRadius: '6px',
                    fontSize: '0.82rem',
                    fontWeight: 600,
                    marginBottom: '0.9rem',
                    backgroundColor: pdfMessage.type === 'success' ? '#f0fdf4' : '#fef2f2',
                    color: pdfMessage.type === 'success' ? '#166534' : '#b91c1c',
                    border: `1px solid ${pdfMessage.type === 'success' ? '#bbf7d0' : '#fecaca'}`
                  }}>
                    {pdfMessage.text}
                  </div>
                )}

                <div className="modal-form-grid">
                  <div className="form-field">
                    <label className="field-label">Equipment Name</label>
                    <input
                      type="text"
                      className="field-input"
                      required
                      placeholder="e.g. SAFE OPERATION OF FORKLIFT"
                      value={addFormData.name}
                      onChange={(e) => setAddFormData({ ...addFormData, name: e.target.value })}
                    />
                  </div>

                  <div className="form-field">
                    <label className="field-label">Equipment Code / Tag</label>
                    <input
                      type="text"
                      className="field-input"
                      required
                      placeholder="e.g. EQ-FL-01"
                      value={addFormData.code}
                      onChange={(e) => setAddFormData({ ...addFormData, code: e.target.value })}
                    />
                  </div>

                  <div className="form-field">
                    <label className="field-label">Equipment Category</label>
                    <select
                      className="field-select"
                      value={addFormData.category}
                      onChange={(e) => setAddFormData({ ...addFormData, category: e.target.value })}
                    >
                      <option value="Select">Select</option>
                      <option value="Lifting Equipment">Lifting Equipment</option>
                      <option value="Material Handling">Material Handling</option>
                      <option value="Heavy Machinery">Heavy Machinery</option>
                      <option value="Safety & Lifting">Safety &amp; Lifting</option>
                    </select>
                  </div>

                  <div className="form-field">
                    <label className="field-label">Checklist Inspection Points</label>
                    <input
                      type="number"
                      className="field-input"
                      min="0"
                      max="100"
                      placeholder="Select number of points (e.g. 8)"
                      value={addFormData.checkpoints}
                      onChange={(e) => {
                        const val = e.target.value;
                        setAddFormData((prev) => ({
                          ...prev,
                          checkpoints: val,
                          checkpointList: resizeCheckpointList(prev.checkpointList, val)
                        }));
                      }}
                    />
                  </div>

                  <div className="form-field">
                    <label className="field-label">Status</label>
                    <select
                      className="field-select"
                      value={addFormData.status}
                      onChange={(e) => setAddFormData({ ...addFormData, status: e.target.value })}
                    >
                      <option value="Select">Select</option>
                      <option value="Active">Active</option>
                      <option value="Inactive">Inactive</option>
                    </select>
                  </div>

                  <div className="form-field">
                    <label className="field-label">Post On Date</label>
                    <input
                      type="date"
                      className="field-input"
                      value={addFormData.date}
                      onChange={(e) => setAddFormData({ ...addFormData, date: e.target.value })}
                    />
                  </div>
                </div>

                <ChecklistPointsEditor
                  checkpointList={addFormData.checkpointList}
                  onChangeList={(updated) => setAddFormData((prev) => ({
                    ...prev,
                    checkpoints: updated.length ? String(updated.length) : '',
                    checkpointList: updated
                  }))}
                />
              </div>

              <div className="modal-footer">
                <button
                  type="button"
                  className="btn-modal-close"
                  onClick={() => { setIsAddModalOpen(false); setPdfMessage(null); }}
                >
                  Close
                </button>
                <button
                  type="submit"
                  className="btn-modal-submit green"
                >
                  Add
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Edit Confirmation Alert Modal ("Are you sure?") */}
      {promptTarget && (
        <div className="modal-overlay">
          <div className="reset-modal-container">
            <div className="reset-warning-icon">!</div>
            <h3 className="reset-title">Are you sure?</h3>
            <p className="reset-desc">
              Do you want to edit this record?
            </p>
            <div className="reset-actions">
              <button
                type="button"
                className="btn-reset-confirm"
                onClick={handleConfirmEditPrompt}
              >
                Yes, edit it!
              </button>
              <button
                type="button"
                className="btn-reset-cancel"
                onClick={() => setPromptTarget(null)}
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Edit Equipment Modal (Violet Header) */}
      {editingRecord && (
        <div className="modal-overlay">
          <div className="modal-container" style={{ maxWidth: '720px', width: '95%' }}>
            <div className="modal-header purple">
              <h3 className="modal-title">Edit Equipment</h3>
              <button
                className="modal-close-btn"
                onClick={() => setEditingRecord(null)}
              >
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleEditSubmit}>
              <div className="modal-body" style={{ maxHeight: '72vh', overflowY: 'auto' }}>
                <div className="modal-form-grid">
                  <div className="form-field">
                    <label className="field-label">Equipment Name</label>
                    <input
                      type="text"
                      className="field-input"
                      required
                      value={editFormData.name}
                      onChange={(e) => setEditFormData({ ...editFormData, name: e.target.value })}
                    />
                  </div>

                  <div className="form-field">
                    <label className="field-label">Equipment Code / Tag</label>
                    <input
                      type="text"
                      className="field-input"
                      required
                      value={editFormData.code}
                      onChange={(e) => setEditFormData({ ...editFormData, code: e.target.value })}
                    />
                  </div>

                  <div className="form-field">
                    <label className="field-label">Equipment Category</label>
                    <select
                      className="field-select"
                      value={editFormData.category}
                      onChange={(e) => setEditFormData({ ...editFormData, category: e.target.value })}
                    >
                      <option value="Lifting Equipment">Lifting Equipment</option>
                      <option value="Material Handling">Material Handling</option>
                      <option value="Heavy Machinery">Heavy Machinery</option>
                      <option value="Safety & Lifting">Safety &amp; Lifting</option>
                    </select>
                  </div>

                  <div className="form-field">
                    <label className="field-label">Checklist Inspection Points</label>
                    <input
                      type="number"
                      className="field-input"
                      min="0"
                      max="100"
                      value={editFormData.checkpoints}
                      onChange={(e) => {
                        const val = e.target.value;
                        setEditFormData((prev) => ({
                          ...prev,
                          checkpoints: val,
                          checkpointList: resizeCheckpointList(prev.checkpointList, val)
                        }));
                      }}
                    />
                  </div>

                  <div className="form-field">
                    <label className="field-label">Status</label>
                    <select
                      className="field-select"
                      value={editFormData.status}
                      onChange={(e) => setEditFormData({ ...editFormData, status: e.target.value })}
                    >
                      <option value="Active">Active</option>
                      <option value="Inactive">Inactive</option>
                    </select>
                  </div>

                  <div className="form-field">
                    <label className="field-label">Post On Date</label>
                    <input
                      type="text"
                      className="field-input"
                      value={editFormData.date}
                      onChange={(e) => setEditFormData({ ...editFormData, date: e.target.value })}
                    />
                  </div>
                </div>

                <ChecklistPointsEditor
                  checkpointList={editFormData.checkpointList}
                  onChangeList={(updated) => setEditFormData((prev) => ({
                    ...prev,
                    checkpoints: updated.length ? String(updated.length) : '',
                    checkpointList: updated
                  }))}
                />
              </div>

              <div className="modal-footer">
                <button
                  type="button"
                  className="btn-modal-close"
                  onClick={() => setEditingRecord(null)}
                >
                  Close
                </button>
                <button
                  type="submit"
                  className="btn-modal-submit purple"
                >
                  Save Changes
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default Equipments;
