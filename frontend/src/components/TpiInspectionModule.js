import React, { useState, useEffect, useMemo, useRef } from 'react';
import {
  Plus, Search, Filter, Edit3, Trash2, X,
  ExternalLink, UploadCloud, FileSpreadsheet,
  ShieldCheck, AlertTriangle, Download
} from 'lucide-react';
import * as XLSX from 'xlsx';
import api from '../Api';
import './TpiInspection.css';

const EXCEL_COL_MAP = {
  'sl. no.': 'sl_no', 'sl.no.': 'sl_no', 'sl no': 'sl_no', 'sno': 'sl_no', '#': 'sl_no',
  'inspection date': 'inspection_date', 'inspectiondate': 'inspection_date',
  'due date': 'due_date', 'duedate': 'due_date',
  'batch no': 'batch_no', 'batch no.': 'batch_no', 'batchno': 'batch_no', 'batch number': 'batch_no',
  'package': 'package',
  'site': 'site', 'site location': 'site',
  'description': 'description', 'desc': 'description',
  'equipment serial number': 'equipment_serial_number',
  'equipment serial no': 'equipment_serial_number',
  'serial number': 'equipment_serial_number',
  'serial no': 'equipment_serial_number',
  'quantity': 'quantity', 'qty': 'quantity',
  'certification link': 'certification_link',
  'cert link': 'certification_link',
  'link': 'certification_link',
  'certificate number': 'certificate_number',
  'cert no': 'certificate_number',
  'cert number': 'certificate_number',
  'remarks': 'remarks', 'remark': 'remarks'
};

const EMPTY = {
  sl_no: '', inspection_date: '', due_date: '', batch_no: '',
  package: '', site: '', description: '', equipment_serial_number: '',
  quantity: '', certification_link: '', certificate_number: '', remarks: ''
};

const FormField = ({ k, label, type = 'text', req, form, errors, setForm, setErrors }) => (
  <div className="tpi-form-group">
    <label>{label}{req ? ' *' : ''}</label>
    <input
      type={type}
      className={`tpi-input${errors[k] ? ' tpi-input-error' : ''}`}
      value={form[k] || ''}
      onChange={ev => { setForm(p => ({ ...p, [k]: ev.target.value })); setErrors(p => ({ ...p, [k]: '' })); }}
    />
    {errors[k] && <span className="tpi-field-error">{errors[k]}</span>}
  </div>
);

export default function TpiInspectionModule() {
  const [records, setRecords] = useState([]);
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState(null);
  const [search, setSearch] = useState('');
  const [siteFilter, setSiteFilter] = useState('ALL');

  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(EMPTY);
  const [errors, setErrors] = useState({});

  const [excelOpen, setExcelOpen] = useState(false);
  const [preview, setPreview] = useState([]);
  const [excelErrors, setExcelErrors] = useState([]);
  const [importing, setImporting] = useState(false);
  const fileRef = useRef(null);

  const [deleteTarget, setDeleteTarget] = useState(null);

  const notify = (msg) => { setToast(msg); setTimeout(() => setToast(null), 3500); };

  useEffect(() => {
    api.get('/tpi/records')
      .then(r => setRecords(Array.isArray(r.data) ? r.data : []))
      .catch(() => setRecords([]))
      .finally(() => setLoading(false));
  }, []);

  const sites = useMemo(() => [...new Set(records.map(r => r.site).filter(Boolean))].sort(), [records]);

  const filtered = useMemo(() => {
    const q = search.toLowerCase().trim();
    return records.filter(r => {
      const matchSite = siteFilter === 'ALL' || r.site === siteFilter;
      const matchQ = !q || [r.batch_no, r.site, r.description, r.equipment_serial_number, r.certificate_number, r.package, r.remarks]
        .some(v => v && v.toLowerCase().includes(q));
      return matchSite && matchQ;
    });
  }, [records, search, siteFilter]);

  const validate = (d) => {
    const e = {};
    if (!d.inspection_date) e.inspection_date = 'Required';
    if (!String(d.description || '').trim()) e.description = 'Required';
    if (!String(d.equipment_serial_number || '').trim()) e.equipment_serial_number = 'Required';
    return e;
  };

  const openAdd = () => { setEditing(null); setForm(EMPTY); setErrors({}); setFormOpen(true); };
  const openEdit = (r) => { setEditing(r); setForm({ ...EMPTY, ...r }); setErrors({}); setFormOpen(true); };

  const handleSave = async (e) => {
    e.preventDefault();
    const errs = validate(form);
    if (Object.keys(errs).length) { setErrors(errs); return; }
    try {
      if (editing) {
        const res = await api.put(`/tpi/records/${editing.id}`, form);
        setRecords(p => p.map(r => r.id === editing.id ? res.data.record : r));
        notify('Record updated.');
      } else {
        const res = await api.post('/tpi/records', form);
        setRecords(p => [res.data.record, ...p]);
        notify('Record added.');
      }
      setFormOpen(false);
    } catch {
      notify('Error saving record.');
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    try {
      await api.delete(`/tpi/records/${deleteTarget.id}`);
      setRecords(p => p.filter(r => r.id !== deleteTarget.id));
      notify('Record deleted.');
    } catch {
      notify('Error deleting record.');
    } finally { setDeleteTarget(null); }
  };

  const handleFile = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setExcelErrors([]); setPreview([]);
    const reader = new FileReader();
    reader.onload = (ev) => {
      try {
        const wb = XLSX.read(ev.target.result, { type: 'binary', cellDates: true });
        const ws = wb.Sheets[wb.SheetNames[0]];
        const rows = XLSX.utils.sheet_to_json(ws, { header: 1, defval: '' });
        if (rows.length < 2) { setExcelErrors(['File is empty or has no data rows.']); return; }
        const headers = rows[0].map(h => String(h).toLowerCase().trim());
        const colMap = {};
        headers.forEach((h, i) => { if (EXCEL_COL_MAP[h]) colMap[i] = EXCEL_COL_MAP[h]; });
        if (!Object.keys(colMap).length) {
          setExcelErrors(['No matching columns found. Use the standard TPI Excel template.']); return;
        }
        const errs = [];
        const parsed = rows.slice(1).map((row, ri) => {
          const rec = { ...EMPTY };
          Object.entries(colMap).forEach(([ci, fk]) => {
            let v = row[ci];
            if (v instanceof Date) v = v.toISOString().split('T')[0];
            rec[fk] = v !== undefined && v !== null ? String(v).trim() : '';
          });
          if (!rec.description && !rec.equipment_serial_number)
            errs.push(`Row ${ri + 2}: Description or Equipment Serial Number required.`);
          return rec;
        }).filter(r => Object.values(r).some(v => v !== ''));
        setExcelErrors(errs);
        setPreview(parsed);
      } catch (err) { setExcelErrors([`Parse error: ${err.message}`]); }
    };
    reader.readAsBinaryString(file);
  };

  const handleImport = async () => {
    if (!preview.length) return;
    setImporting(true);
    try {
      const res = await api.post('/tpi/records/bulk', preview);
      setRecords(p => [...(res.data.records || []), ...p]);
      notify(`${res.data.records?.length || preview.length} records imported.`);
      setExcelOpen(false); setPreview([]);
      if (fileRef.current) fileRef.current.value = '';
    } catch { notify('Import failed.'); }
    finally { setImporting(false); }
  };

  const downloadTemplate = () => {
    const ws = XLSX.utils.aoa_to_sheet([[
      'Sl. No.', 'Inspection Date', 'Due Date', 'Batch No', 'Package',
      'Site', 'Description', 'Equipment Serial Number', 'Quantity',
      'Certification Link', 'Certificate Number', 'Remarks'
    ]]);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'TPI Inspection');
    XLSX.writeFile(wb, 'TPI_Inspection_Template.xlsx');
  };

  return (
    <div className="tpi-container" style={{ paddingBottom: '4.5rem' }}>
      {toast && <div className="tpi-notification">{toast}</div>}

      {/* ── Header ── */}
      <div className="tpi-header-row">
        <div>
          <h1 className="tpi-title">TPI Inspection</h1>
          <p className="tpi-subtitle">Manage Third Party Inspection records — manual entry or bulk Excel upload</p>
        </div>
        <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
          <button className="tpi-btn tpi-btn-secondary" onClick={downloadTemplate} title="Download Excel Template">
            <Download size={16} /><span>Template</span>
          </button>
          <button className="tpi-btn tpi-btn-secondary" onClick={() => { setPreview([]); setExcelErrors([]); setExcelOpen(true); }}>
            <FileSpreadsheet size={16} /><span>Upload Excel</span>
          </button>
          <button className="tpi-btn tpi-btn-primary" onClick={openAdd}>
            <Plus size={18} /><span>Add New</span>
          </button>
        </div>
      </div>

      {/* ── Stats ── */}
      <div className="tpi-stats-grid">
        {[
          { label: 'Total Records', val: records.length, cls: 'blue' },
          { label: 'Unique Sites', val: sites.length, cls: 'green' },
          { label: 'Batch Numbers', val: [...new Set(records.map(r => r.batch_no).filter(Boolean))].length, cls: 'orange' },
          { label: 'With Certificates', val: records.filter(r => r.certification_link).length, cls: 'purple' }
        ].map(s => (
          <div className="tpi-stat-card" key={s.label}>
            <div className={`tpi-stat-icon ${s.cls}`}><ShieldCheck size={24} /></div>
            <div><div className="tpi-stat-val">{s.val}</div><div className="tpi-stat-label">{s.label}</div></div>
          </div>
        ))}
      </div>

      {/* ── Search & Filter ── */}
      <div className="tpi-card" style={{ padding: '1rem 1.25rem' }}>
        <div style={{ display: 'flex', gap: '1rem', flexWrap: 'wrap', alignItems: 'center' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, flex: 1, minWidth: 240 }}>
            <Search size={18} color="#6b7280" />
            <input type="text" placeholder="Search batch, site, description, serial no, certificate..."
              value={search} onChange={e => setSearch(e.target.value)}
              className="tpi-input" style={{ width: '100%' }} />
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <Filter size={16} color="#6b7280" />
            <span style={{ fontSize: '0.85rem', fontWeight: 600, color: '#4b5563' }}>Site:</span>
            <select value={siteFilter} onChange={e => setSiteFilter(e.target.value)} className="tpi-select" style={{ width: 'auto' }}>
              <option value="ALL">All Sites</option>
              {sites.map(s => <option key={s} value={s}>{s}</option>)}
            </select>
          </div>
        </div>
      </div>

      {/* ── Table ── */}
      <div className="tpi-card">
        <div className="tpi-card-header">
          <h2 className="tpi-card-title">
            <ShieldCheck size={20} color="#584bf7" />
            <span>TPI Inspection Records ({filtered.length})</span>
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
              ) : filtered.length === 0 ? (
                <tr><td colSpan="12" style={{ textAlign: 'center', padding: '2.5rem', color: '#6b7280' }}>
                  No records found. Click <strong>"Add New"</strong> or <strong>"Upload Excel"</strong> to get started.
                </td></tr>
              ) : filtered.map((r, i) => (
                <tr key={r.id || i}>
                  <td style={{ textAlign: 'center', fontWeight: 600, color: '#6b7280' }}>{r.sl_no || i + 1}</td>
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
                          className="tpi-btn tpi-btn-secondary" style={{ padding: '5px 8px' }} title="Open Certificate">
                          <ExternalLink size={14} color="#16a34a" />
                        </a>
                      )}
                      <button className="tpi-btn tpi-btn-secondary" style={{ padding: '5px 8px' }} title="Edit" onClick={() => openEdit(r)}>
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

      {/* ── Add / Edit Modal ── */}
      {formOpen && (
        <div className="tpi-modal-overlay">
          <div className="tpi-modal-container" style={{ maxWidth: 860 }}>
            <div className="tpi-modal-header">
              <h3 style={{ margin: 0, fontSize: '1.1rem', fontWeight: 700 }}>
                {editing ? 'Edit TPI Inspection Record' : 'Add New TPI Inspection Record'}
              </h3>
              <button onClick={() => setFormOpen(false)} style={{ background: 'none', border: 'none', color: '#fff', cursor: 'pointer' }}>
                <X size={20} />
              </button>
            </div>
            <form onSubmit={handleSave} style={{ display: 'flex', flexDirection: 'column', flex: 1, overflow: 'hidden' }}>
              <div className="tpi-modal-body">
                <div className="tpi-form-grid-3">
                  <FormField k="sl_no" label="Sl. No." type="number" form={form} errors={errors} setForm={setForm} setErrors={setErrors} />
                  <FormField k="inspection_date" label="Inspection Date" type="date" req form={form} errors={errors} setForm={setForm} setErrors={setErrors} />
                  <FormField k="due_date" label="Due Date" type="date" form={form} errors={errors} setForm={setForm} setErrors={setErrors} />
                  <div className="tpi-form-group">
                    <label>Batch No.</label>
                    <select
                      className="tpi-select"
                      value={form.batch_no || ''}
                      onChange={e => setForm(p => ({ ...p, batch_no: e.target.value }))}
                    >
                      <option value="">— Select Batch No. —</option>
                      <option value="EW-2026-B01">EW-2026-B01</option>
                      <option value="EW-2026-B02">EW-2026-B02</option>
                      <option value="EW-2026-B03">EW-2026-B03</option>
                      <option value="EW-2026-B04">EW-2026-B04</option>
                      <option value="EW-2026-B05">EW-2026-B05</option>
                    </select>
                  </div>
                  <FormField k="package" label="Package" form={form} errors={errors} setForm={setForm} setErrors={setErrors} />
                  <FormField k="site" label="Site" form={form} errors={errors} setForm={setForm} setErrors={setErrors} />
                  <FormField k="equipment_serial_number" label="Equipment Serial Number" req form={form} errors={errors} setForm={setForm} setErrors={setErrors} />
                  <FormField k="quantity" label="Quantity" form={form} errors={errors} setForm={setForm} setErrors={setErrors} />
                  <FormField k="certificate_number" label="Certificate Number" form={form} errors={errors} setForm={setForm} setErrors={setErrors} />
                </div>
                <div className="tpi-form-grid-2" style={{ marginTop: '1rem' }}>
                  <div className="tpi-form-group">
                    <label>Description *</label>
                    <textarea
                      className={`tpi-textarea${errors.description ? ' tpi-input-error' : ''}`}
                      rows={3}
                      value={form.description || ''}
                      onChange={e => { setForm(p => ({ ...p, description: e.target.value })); setErrors(p => ({ ...p, description: '' })); }}
                    />
                    {errors.description && <span className="tpi-field-error">{errors.description}</span>}
                  </div>
                  <div className="tpi-form-group">
                    <label>Remarks</label>
                    <textarea className="tpi-textarea" rows={3} value={form.remarks || ''}
                      onChange={e => setForm(p => ({ ...p, remarks: e.target.value }))} />
                  </div>
                </div>
                <div className="tpi-form-group" style={{ marginTop: '1rem' }}>
                  <label>Certification Link (URL)</label>
                  <input type="url" className="tpi-input" placeholder="https://..."
                    value={form.certification_link || ''}
                    onChange={e => setForm(p => ({ ...p, certification_link: e.target.value }))} />
                </div>
              </div>
              <div className="tpi-modal-footer">
                <button type="button" className="tpi-btn tpi-btn-secondary" onClick={() => setFormOpen(false)}>Cancel</button>
                <button type="submit" className="tpi-btn tpi-btn-primary">
                  {editing ? 'Save Changes' : 'Add Record'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ── Excel Upload Modal ── */}
      {excelOpen && (
        <div className="tpi-modal-overlay">
          <div className="tpi-modal-container" style={{ maxWidth: 960 }}>
            <div className="tpi-modal-header">
              <h3 style={{ margin: 0, fontSize: '1.1rem', fontWeight: 700 }}>Bulk Upload via Excel</h3>
              <button onClick={() => setExcelOpen(false)} style={{ background: 'none', border: 'none', color: '#fff', cursor: 'pointer' }}>
                <X size={20} />
              </button>
            </div>
            <div className="tpi-modal-body">
              <div style={{ border: '2px dashed #cbd5e1', borderRadius: 8, padding: '1.5rem', textAlign: 'center', background: '#f8fafc', marginBottom: '1rem' }}>
                <UploadCloud size={32} color="#94a3b8" style={{ margin: '0 auto 8px' }} />
                <div style={{ fontWeight: 700, color: '#334155', marginBottom: 4 }}>Select Excel File (.xlsx / .xls)</div>
                <div style={{ fontSize: '0.78rem', color: '#94a3b8', marginBottom: 12 }}>
                  Expected columns: Sl. No. | Inspection Date | Due Date | Batch No | Package | Site | Description | Equipment Serial Number | Quantity | Certification Link | Certificate Number | Remarks
                </div>
                <div style={{ display: 'flex', gap: 8, justifyContent: 'center', flexWrap: 'wrap' }}>
                  <label className="tpi-btn tpi-btn-secondary" style={{ cursor: 'pointer', display: 'inline-flex' }}>
                    <FileSpreadsheet size={16} /><span>Choose File</span>
                    <input ref={fileRef} type="file" accept=".xlsx,.xls,.csv" style={{ display: 'none' }} onChange={handleFile} />
                  </label>
                  <button className="tpi-btn tpi-btn-secondary" onClick={downloadTemplate} title="Download blank template">
                    <Download size={16} /><span>Download Template</span>
                  </button>
                </div>
              </div>

              {excelErrors.length > 0 && (
                <div style={{ background: '#fef2f2', border: '1px solid #fecaca', borderRadius: 8, padding: '0.75rem 1rem', marginBottom: '1rem' }}>
                  <div style={{ fontWeight: 700, color: '#b91c1c', marginBottom: 4, display: 'flex', alignItems: 'center', gap: 6 }}>
                    <AlertTriangle size={16} /> Validation Issues ({excelErrors.length})
                  </div>
                  {excelErrors.map((err, i) => <div key={i} style={{ fontSize: '0.82rem', color: '#dc2626' }}>{err}</div>)}
                </div>
              )}

              {preview.length > 0 && (
                <div>
                  <div style={{ fontWeight: 700, color: '#1e293b', marginBottom: 8 }}>
                    Preview — {preview.length} record(s) ready to import
                  </div>
                  <div className="tpi-table-container" style={{ maxHeight: 280 }}>
                    <table className="tpi-check-table">
                      <thead>
                        <tr>
                          <th>#</th><th>Insp. Date</th><th>Due Date</th><th>Batch No.</th>
                          <th>Site</th><th>Description</th><th>Serial No.</th><th>Qty</th><th>Cert. No.</th>
                        </tr>
                      </thead>
                      <tbody>
                        {preview.map((r, i) => (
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
              <button className="tpi-btn tpi-btn-secondary" onClick={() => setExcelOpen(false)}>Cancel</button>
              <button className="tpi-btn tpi-btn-primary" onClick={handleImport}
                disabled={preview.length === 0 || importing}>
                {importing ? 'Importing...' : `Import ${preview.length} Record(s)`}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ── Delete Confirm ── */}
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
}
