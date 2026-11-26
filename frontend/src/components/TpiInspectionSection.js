import React, { useState, useEffect, useMemo, useRef } from 'react';
import {
  Plus, Search, Filter, Edit3, Trash2, X, ExternalLink,
  UploadCloud, FileSpreadsheet, ShieldCheck, AlertTriangle
} from 'lucide-react';
import * as XLSX from 'xlsx';
import api from '../Api';
import './TpiInspection.css';

// Column mapping from Excel headers to field keys
const EXCEL_COLUMN_MAP = {
  'sl. no.': 'sl_no', 'sl.no.': 'sl_no', 'sl no': 'sl_no', 'sno': 'sl_no', '#': 'sl_no',
  'inspection date': 'inspection_date', 'inspectiondate': 'inspection_date',
  'due date': 'due_date', 'duedate': 'due_date',
  'batch no': 'batch_no', 'batch no.': 'batch_no', 'batchno': 'batch_no', 'batch number': 'batch_no',
  'package': 'package',
  'site': 'site', 'site location': 'site',
  'description': 'description', 'desc': 'description',
  'equipment serial number': 'equipment_serial_number', 'serial number': 'equipment_serial_number',
  'serial no': 'equipment_serial_number', 'equipment serial no': 'equipment_serial_number',
  'quantity': 'quantity', 'qty': 'quantity',
  'certification link': 'certification_link', 'cert link': 'certification_link', 'link': 'certification_link',
  'certificate number': 'certificate_number', 'cert no': 'certificate_number', 'cert number': 'certificate_number',
  'remarks': 'remarks', 'remark': 'remarks'
};

const EMPTY_FORM = {
  sl_no: '',
  inspection_date: '',
  due_date: '',
  batch_no: '',
  package: '',
  site: '',
  description: '',
  equipment_serial_number: '',
  quantity: '',
  certification_link: '',
  certificate_number: '',
  remarks: ''
};

const FormField = ({ fieldKey, label, type = 'text', required = false, formData, formErrors, setFormData, setFormErrors }) => (
  <div className="tpi-form-group" key={fieldKey}>
    <label>{label}{required && ' *'}</label>
    <input
      type={type}
      className={`tpi-input${formErrors[fieldKey] ? ' input-error' : ''}`}
      value={formData[fieldKey] || ''}
      onChange={e => { setFormData(p => ({ ...p, [fieldKey]: e.target.value })); setFormErrors(p => ({ ...p, [fieldKey]: '' })); }}
    />
    {formErrors[fieldKey] && <span style={{ color: '#dc2626', fontSize: '0.75rem' }}>{formErrors[fieldKey]}</span>}
  </div>
);

const TpiInspectionSection = () => {
  const [records, setRecords] = useState([]);
  const [loading, setLoading] = useState(true);
  const [notification, setNotification] = useState(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [siteFilter, setSiteFilter] = useState('ALL');

  // Modal states
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [isExcelModalOpen, setIsExcelModalOpen] = useState(false);
  const [editingRecord, setEditingRecord] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);

  // Form state
  const [formData, setFormData] = useState(EMPTY_FORM);
  const [formErrors, setFormErrors] = useState({});

  // Excel upload state
  const [excelPreview, setExcelPreview] = useState([]);
  const [excelErrors, setExcelErrors] = useState([]);
  const [excelUploading, setExcelUploading] = useState(false);
  const fileInputRef = useRef(null);

  const showToast = (msg) => {
    setNotification(msg);
    setTimeout(() => setNotification(null), 3500);
  };

  // Fetch records
  const fetchRecords = async () => {
    setLoading(true);
    try {
      const res = await api.get('/tpi/records');
      setRecords(Array.isArray(res.data) ? res.data : []);
    } catch (err) {
      console.warn('Could not load TPI records:', err);
      setRecords([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchRecords(); }, []);

  // Unique sites for filter dropdown
  const uniqueSites = useMemo(() => {
    const sites = [...new Set(records.map(r => r.site).filter(Boolean))];
    return sites.sort();
  }, [records]);

  // Filtered records
  const filteredRecords = useMemo(() => {
    const q = searchTerm.toLowerCase().trim();
    return records.filter(r => {
      const matchSite = siteFilter === 'ALL' || r.site === siteFilter;
      const matchSearch = !q || [
        r.batch_no, r.site, r.description, r.equipment_serial_number,
        r.certificate_number, r.package, r.remarks
      ].some(v => v && v.toLowerCase().includes(q));
      return matchSite && matchSearch;
    });
  }, [records, searchTerm, siteFilter]);

  // Form validation
  const validate = (data) => {
    const errors = {};
    if (!data.inspection_date) errors.inspection_date = 'Required';
    if (!data.description?.trim()) errors.description = 'Required';
    if (!data.equipment_serial_number?.trim()) errors.equipment_serial_number = 'Required';
    return errors;
  };

  const handleOpenAdd = () => {
    setEditingRecord(null);
    setFormData(EMPTY_FORM);
    setFormErrors({});
    setIsFormOpen(true);
  };

  const handleOpenEdit = (record) => {
    setEditingRecord(record);
    setFormData({ ...EMPTY_FORM, ...record });
    setFormErrors({});
    setIsFormOpen(true);
  };

  const handleFormSubmit = async (e) => {
    e.preventDefault();
    const errors = validate(formData);
    if (Object.keys(errors).length > 0) { setFormErrors(errors); return; }

    try {
      if (editingRecord) {
        const res = await api.put(`/tpi/records/${editingRecord.id}`, formData);
        setRecords(prev => prev.map(r => r.id === editingRecord.id ? res.data.record : r));
        showToast('Record updated successfully.');
      } else {
        const res = await api.post('/tpi/records', formData);
        setRecords(prev => [res.data.record, ...prev]);
        showToast('Record added successfully.');
      }
      setIsFormOpen(false);
    } catch (err) {
      console.error('Save record error:', err);
      showToast('Error saving record. Please try again.');
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    try {
      await api.delete(`/tpi/records/${deleteTarget.id}`);
      setRecords(prev => prev.filter(r => r.id !== deleteTarget.id));
      showToast('Record deleted.');
    } catch (err) {
      console.error('Delete error:', err);
      showToast('Error deleting record.');
    } finally {
      setDeleteTarget(null);
    }
  };

  // Excel parsing
  const handleExcelFile = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setExcelErrors([]);
    setExcelPreview([]);

    const reader = new FileReader();
    reader.onload = (evt) => {
      try {
        const wb = XLSX.read(evt.target.result, { type: 'binary', cellDates: true });
        const ws = wb.Sheets[wb.SheetNames[0]];
        const rawRows = XLSX.utils.sheet_to_json(ws, { header: 1, defval: '' });

        if (rawRows.length < 2) {
          setExcelErrors(['Excel file appears to be empty or has no data rows.']);
          return;
        }

        // Map headers
        const headers = rawRows[0].map(h => String(h).toLowerCase().trim());
        const fieldMap = {};
        headers.forEach((h, i) => {
          const key = EXCEL_COLUMN_MAP[h];
          if (key) fieldMap[i] = key;
        });

        if (Object.keys(fieldMap).length === 0) {
          setExcelErrors(['No recognizable columns found. Please use the standard TPI Excel template.']);
          return;
        }

        const errors = [];
        const parsed = rawRows.slice(1).map((row, rowIdx) => {
          const record = { ...EMPTY_FORM };
          Object.entries(fieldMap).forEach(([colIdx, fieldKey]) => {
            let val = row[colIdx];
            if (val instanceof Date) {
              val = val.toISOString().split('T')[0];
            }
            record[fieldKey] = val !== undefined && val !== null ? String(val).trim() : '';
          });

          // Row-level validation
          if (!record.description && !record.equipment_serial_number) {
            errors.push(`Row ${rowIdx + 2}: Description or Equipment Serial Number is required.`);
          }
          return record;
        }).filter(r => Object.values(r).some(v => v !== ''));

        setExcelErrors(errors);
        setExcelPreview(parsed);
      } catch (err) {
        setExcelErrors([`Failed to parse Excel file: ${err.message}`]);
      }
    };
    reader.readAsBinaryString(file);
  };

  const handleExcelImport = async () => {
    if (excelPreview.length === 0) return;
    setExcelUploading(true);
    try {
      const res = await api.post('/tpi/records/bulk', excelPreview);
      setRecords(prev => [...(res.data.records || []), ...prev]);
      showToast(`${res.data.records?.length || excelPreview.length} records imported successfully.`);
      setIsExcelModalOpen(false);
      setExcelPreview([]);
      if (fileInputRef.current) fileInputRef.current.value = '';
    } catch (err) {
      console.error('Bulk import error:', err);
      showToast('Error importing records. Please try again.');
    } finally {
      setExcelUploading(false);
    }
  };

  return (
    <div className="tpi-container" style={{ paddingBottom: '4.5rem' }}>
      {notification && <div className="tpi-notification">{notification}</div>}

      {/* Header */}
      <div className="tpi-header-row">
        <div>
          <h1 className="tpi-title">TPI Inspection</h1>
          <p className="tpi-subtitle">Manage Third Party Inspection records — manual entry or bulk Excel upload</p>
        </div>
        <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
          <button className="tpi-btn tpi-btn-secondary" onClick={() => { setExcelPreview([]); setExcelErrors([]); setIsExcelModalOpen(true); }}>
            <FileSpreadsheet size={16} />
            <span>Upload Excel</span>
          </button>
          <button className="tpi-btn tpi-btn-primary" onClick={handleOpenAdd}>
            <Plus size={18} />
            <span>Add New</span>
          </button>
        </div>
      </div>

      {/* Stats */}
      <div className="tpi-stats-grid">
        <div className="tpi-stat-card">
          <div className="tpi-stat-icon blue"><ShieldCheck size={24} /></div>
          <div>
            <div className="tpi-stat-val">{records.length}</div>
            <div className="tpi-stat-label">Total Records</div>
          </div>
        </div>
        <div className="tpi-stat-card">
          <div className="tpi-stat-icon green"><ShieldCheck size={24} /></div>
          <div>
            <div className="tpi-stat-val">{uniqueSites.length}</div>
            <div className="tpi-stat-label">Unique Sites</div>
          </div>
        </div>
        <div className="tpi-stat-card">
          <div className="tpi-stat-icon orange"><ShieldCheck size={24} /></div>
          <div>
            <div className="tpi-stat-val">{[...new Set(records.map(r => r.batch_no).filter(Boolean))].length}</div>
            <div className="tpi-stat-label">Batch Numbers</div>
          </div>
        </div>
        <div className="tpi-stat-card">
          <div className="tpi-stat-icon purple"><ShieldCheck size={24} /></div>
          <div>
            <div className="tpi-stat-val">{records.filter(r => r.certification_link).length}</div>
            <div className="tpi-stat-label">With Certificates</div>
          </div>
        </div>
      </div>

      {/* Search & Filter */}
      <div className="tpi-card" style={{ padding: '1rem 1.25rem' }}>
        <div style={{ display: 'flex', gap: '1rem', flexWrap: 'wrap', alignItems: 'center' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flex: 1, minWidth: '240px' }}>
            <Search size={18} color="#6b7280" />
            <input
              type="text"
              placeholder="Search by batch, site, description, serial no, certificate..."
              value={searchTerm}
              onChange={e => setSearchTerm(e.target.value)}
              className="tpi-input"
              style={{ width: '100%' }}
            />
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <Filter size={16} color="#6b7280" />
            <span style={{ fontSize: '0.85rem', fontWeight: 600, color: '#4b5563' }}>Site:</span>
            <select value={siteFilter} onChange={e => setSiteFilter(e.target.value)} className="tpi-select" style={{ width: 'auto' }}>
              <option value="ALL">All Sites</option>
              {uniqueSites.map(s => <option key={s} value={s}>{s}</option>)}
            </select>
          </div>
        </div>
      </div>

      {/* Records Table */}
      <div className="tpi-card">
        <div className="tpi-card-header">
          <h2 className="tpi-card-title">
            <ShieldCheck size={20} color="#584bf7" />
            <span>TPI Inspection Records ({filteredRecords.length})</span>
          </h2>
        </div>
        <div className="tpi-table-container">
          <table className="tpi-check-table">
            <thead>
              <tr>
                <th style={{ width: 45, textAlign: 'center' }}>#</th>
                <th>Inspection Date</th>
                <th>Due Date</th>
                <th>Batch No.</th>
                <th>Package</th>
                <th>Site</th>
                <th>Description</th>
                <th>Equipment Serial No.</th>
                <th>Qty</th>
                <th>Cert. No.</th>
                <th>Remarks</th>
                <th style={{ textAlign: 'center' }}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr><td colSpan="12" style={{ textAlign: 'center', padding: '2.5rem', color: '#6b7280' }}>Loading records...</td></tr>
              ) : filteredRecords.length === 0 ? (
                <tr><td colSpan="12" style={{ textAlign: 'center', padding: '2.5rem', color: '#6b7280' }}>
                  No records found. Click <strong>"Add New"</strong> or <strong>"Upload Excel"</strong> to get started.
                </td></tr>
              ) : filteredRecords.map((r, idx) => (
                <tr key={r.id || idx}>
                  <td style={{ textAlign: 'center', fontWeight: 600, color: '#6b7280' }}>{r.sl_no || idx + 1}</td>
                  <td>{r.inspection_date || '—'}</td>
                  <td>{r.due_date || '—'}</td>
                  <td><span style={{ fontWeight: 700, color: '#1e3a8a' }}>{r.batch_no || '—'}</span></td>
                  <td>{r.package || '—'}</td>
                  <td style={{ color: '#6b7280' }}>{r.site || '—'}</td>
                  <td style={{ maxWidth: 200, wordBreak: 'break-word' }}>{r.description || '—'}</td>
                  <td><code style={{ background: '#f1f5f9', padding: '2px 6px', borderRadius: 4, fontSize: '0.8rem' }}>{r.equipment_serial_number || '—'}</code></td>
                  <td style={{ textAlign: 'center' }}>{r.quantity || '—'}</td>
                  <td style={{ fontSize: '0.82rem' }}>{r.certificate_number || '—'}</td>
                  <td style={{ color: '#6b7280', fontSize: '0.82rem', maxWidth: 150, wordBreak: 'break-word' }}>{r.remarks || '—'}</td>
                  <td>
                    <div style={{ display: 'flex', gap: 5, justifyContent: 'center' }}>
                      {r.certification_link && (
                        <a href={r.certification_link} target="_blank" rel="noopener noreferrer"
                          className="tpi-btn tpi-btn-secondary" style={{ padding: '5px 8px' }} title="Open Certificate Link">
                          <ExternalLink size={14} color="#16a34a" />
                        </a>
                      )}
                      <button className="tpi-btn tpi-btn-secondary" style={{ padding: '5px 8px' }} title="Edit" onClick={() => handleOpenEdit(r)}>
                        <Edit3 size={14} color="#4b5563" />
                      </button>
                      <button className="tpi-btn tpi-btn-secondary" style={{ padding: '5px 8px' }} title="Delete" onClick={() => setDeleteTarget(r)}>
                        <Trash2 size={14} color="#dc2626" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Add / Edit Modal */}
      {isFormOpen && (
        <div className="tpi-modal-overlay">
          <div className="tpi-modal-container" style={{ maxWidth: 860 }}>
            <div className="tpi-modal-header">
              <h3 style={{ margin: 0, fontSize: '1.1rem', fontWeight: 700 }}>
                {editingRecord ? 'Edit TPI Inspection Record' : 'Add New TPI Inspection Record'}
              </h3>
              <button onClick={() => setIsFormOpen(false)} style={{ background: 'none', border: 'none', color: '#fff', cursor: 'pointer' }}>
                <X size={20} />
              </button>
            </div>
            <form onSubmit={handleFormSubmit} style={{ display: 'flex', flexDirection: 'column', flex: 1, overflow: 'hidden' }}>
              <div className="tpi-modal-body">
                <div className="tpi-form-grid-3">
                  <FormField fieldKey="sl_no" label="Sl. No." type="number" formData={formData} formErrors={formErrors} setFormData={setFormData} setFormErrors={setFormErrors} />
                  <FormField fieldKey="inspection_date" label="Inspection Date" type="date" required formData={formData} formErrors={formErrors} setFormData={setFormData} setFormErrors={setFormErrors} />
                  <FormField fieldKey="due_date" label="Due Date" type="date" formData={formData} formErrors={formErrors} setFormData={setFormData} setFormErrors={setFormErrors} />
                  <div className="tpi-form-group">
                    <label>Batch No.</label>
                    <select
                      className="tpi-select"
                      value={formData.batch_no || ''}
                      onChange={e => setFormData(p => ({ ...p, batch_no: e.target.value }))}
                    >
                      <option value="">— Select Batch No. —</option>
                      <option value="EW-2026-B01">EW-2026-B01</option>
                      <option value="EW-2026-B02">EW-2026-B02</option>
                      <option value="EW-2026-B03">EW-2026-B03</option>
                      <option value="EW-2026-B04">EW-2026-B04</option>
                      <option value="EW-2026-B05">EW-2026-B05</option>
                    </select>
                  </div>
                  <FormField fieldKey="package" label="Package" formData={formData} formErrors={formErrors} setFormData={setFormData} setFormErrors={setFormErrors} />
                  <FormField fieldKey="site" label="Site" formData={formData} formErrors={formErrors} setFormData={setFormData} setFormErrors={setFormErrors} />
                  <FormField fieldKey="equipment_serial_number" label="Equipment Serial Number" required formData={formData} formErrors={formErrors} setFormData={setFormData} setFormErrors={setFormErrors} />
                  <FormField fieldKey="quantity" label="Quantity" formData={formData} formErrors={formErrors} setFormData={setFormData} setFormErrors={setFormErrors} />
                  <FormField fieldKey="certificate_number" label="Certificate Number" formData={formData} formErrors={formErrors} setFormData={setFormData} setFormErrors={setFormErrors} />
                </div>
                <div className="tpi-form-grid-2" style={{ marginTop: '1rem' }}>
                  <div className="tpi-form-group">
                    <label>Description *</label>
                    <textarea
                      className={`tpi-textarea${formErrors.description ? ' input-error' : ''}`}
                      value={formData.description || ''}
                      onChange={e => { setFormData(p => ({ ...p, description: e.target.value })); setFormErrors(p => ({ ...p, description: '' })); }}
                      rows={3}
                    />
                    {formErrors.description && <span style={{ color: '#dc2626', fontSize: '0.75rem' }}>{formErrors.description}</span>}
                  </div>
                  <div className="tpi-form-group">
                    <label>Remarks</label>
                    <textarea className="tpi-textarea" value={formData.remarks || ''} onChange={e => setFormData(p => ({ ...p, remarks: e.target.value }))} rows={3} />
                  </div>
                </div>
                <div className="tpi-form-group" style={{ marginTop: '1rem' }}>
                  <label>Certification Link (URL)</label>
                  <input type="url" className="tpi-input" placeholder="https://..." value={formData.certification_link || ''} onChange={e => setFormData(p => ({ ...p, certification_link: e.target.value }))} />
                </div>
              </div>
              <div className="tpi-modal-footer">
                <button type="button" className="tpi-btn tpi-btn-secondary" onClick={() => setIsFormOpen(false)}>Cancel</button>
                <button type="submit" className="tpi-btn tpi-btn-primary">
                  {editingRecord ? 'Save Changes' : 'Add Record'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Excel Upload Modal */}
      {isExcelModalOpen && (
        <div className="tpi-modal-overlay">
          <div className="tpi-modal-container" style={{ maxWidth: 900 }}>
            <div className="tpi-modal-header">
              <h3 style={{ margin: 0, fontSize: '1.1rem', fontWeight: 700 }}>Bulk Upload via Excel</h3>
              <button onClick={() => setIsExcelModalOpen(false)} style={{ background: 'none', border: 'none', color: '#fff', cursor: 'pointer' }}>
                <X size={20} />
              </button>
            </div>
            <div className="tpi-modal-body">
              {/* Upload zone */}
              <div style={{ border: '2px dashed #cbd5e1', borderRadius: 8, padding: '1.5rem', textAlign: 'center', background: '#f8fafc', marginBottom: '1rem' }}>
                <UploadCloud size={32} color="#94a3b8" style={{ margin: '0 auto 8px' }} />
                <div style={{ fontWeight: 700, color: '#334155', marginBottom: 4 }}>Select Excel File (.xlsx / .xls)</div>
                <div style={{ fontSize: '0.8rem', color: '#94a3b8', marginBottom: 12 }}>
                  Columns: Sl. No. | Inspection Date | Due Date | Batch No. | Package | Site | Description | Equipment Serial Number | Quantity | Certification Link | Certificate Number | Remarks
                </div>
                <label className="tpi-btn tpi-btn-secondary" style={{ cursor: 'pointer', display: 'inline-flex' }}>
                  <FileSpreadsheet size={16} />
                  <span>Choose File</span>
                  <input ref={fileInputRef} type="file" accept=".xlsx,.xls,.csv" style={{ display: 'none' }} onChange={handleExcelFile} />
                </label>
              </div>

              {/* Validation errors */}
              {excelErrors.length > 0 && (
                <div style={{ background: '#fef2f2', border: '1px solid #fecaca', borderRadius: 8, padding: '0.75rem 1rem', marginBottom: '1rem' }}>
                  <div style={{ fontWeight: 700, color: '#b91c1c', marginBottom: 4, display: 'flex', alignItems: 'center', gap: 6 }}>
                    <AlertTriangle size={16} /> Validation Issues ({excelErrors.length})
                  </div>
                  {excelErrors.map((err, i) => <div key={i} style={{ fontSize: '0.82rem', color: '#dc2626' }}>{err}</div>)}
                </div>
              )}

              {/* Preview table */}
              {excelPreview.length > 0 && (
                <div>
                  <div style={{ fontWeight: 700, color: '#1e293b', marginBottom: 8 }}>
                    Preview — {excelPreview.length} record(s) ready to import
                  </div>
                  <div className="tpi-table-container" style={{ maxHeight: 300 }}>
                    <table className="tpi-check-table">
                      <thead>
                        <tr>
                          <th>#</th><th>Insp. Date</th><th>Due Date</th><th>Batch No.</th>
                          <th>Site</th><th>Description</th><th>Serial No.</th><th>Qty</th><th>Cert. No.</th>
                        </tr>
                      </thead>
                      <tbody>
                        {excelPreview.map((r, i) => (
                          <tr key={i}>
                            <td>{r.sl_no || i + 1}</td>
                            <td>{r.inspection_date}</td>
                            <td>{r.due_date}</td>
                            <td>{r.batch_no}</td>
                            <td>{r.site}</td>
                            <td style={{ maxWidth: 180, wordBreak: 'break-word' }}>{r.description}</td>
                            <td>{r.equipment_serial_number}</td>
                            <td>{r.quantity}</td>
                            <td>{r.certificate_number}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}
            </div>
            <div className="tpi-modal-footer">
              <button className="tpi-btn tpi-btn-secondary" onClick={() => setIsExcelModalOpen(false)}>Cancel</button>
              <button
                className="tpi-btn tpi-btn-primary"
                onClick={handleExcelImport}
                disabled={excelPreview.length === 0 || excelUploading}
              >
                {excelUploading ? 'Importing...' : `Import ${excelPreview.length} Record(s)`}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Delete Confirmation */}
      {deleteTarget && (
        <div className="tpi-modal-overlay">
          <div className="tpi-card" style={{ maxWidth: 420, padding: '1.5rem', textAlign: 'center' }}>
            <AlertTriangle size={42} color="#dc2626" style={{ margin: '0 auto 1rem' }} />
            <h3 style={{ margin: '0 0 0.5rem', color: '#111827' }}>Delete Record?</h3>
            <p style={{ fontSize: '0.875rem', color: '#6b7280', margin: '0 0 1.5rem' }}>
              Delete record for <strong>{deleteTarget.description || deleteTarget.equipment_serial_number}</strong>? This cannot be undone.
            </p>
            <div style={{ display: 'flex', gap: 10, justifyContent: 'center' }}>
              <button className="tpi-btn tpi-btn-secondary" onClick={() => setDeleteTarget(null)}>Cancel</button>
              <button className="tpi-btn" style={{ backgroundColor: '#dc2626', color: '#fff' }} onClick={handleDelete}>Delete</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default TpiInspectionSection;
