import React, { useState, useEffect } from 'react';
import { Plus, Edit3, X } from 'lucide-react';
import api from '../Api';
import './UserManagement.css';

const CompanyInfo = () => {
  const [data, setData] = useState([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [editingRecord, setEditingRecord] = useState(null);
  const [notification, setNotification] = useState(null);

  const [formData, setFormData] = useState({ name: '', code: '', status: 'Active' });

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      const response = await api.get('/company-info');
      if (response.data && Array.isArray(response.data)) setData(response.data);
    } catch (err) {
      console.warn('API fallback:', err);
    }
  };

  const handleAddSubmit = async (e) => {
    e.preventDefault();
    try {
      const response = await api.post('/company-info', formData);
      setData([response.data, ...data]);
    } catch (err) {
      console.warn('API add fallback:', err);
      const newRecord = {
        id: data.length + 1,
        name: formData.name,
        code: formData.code,
        status: formData.status
      };
      setData([newRecord, ...data]);
    }
    setIsAddModalOpen(false);
    showToast('Company Info added!');
    setFormData({ name: '', code: '', status: 'Active' });
  };

  const handleEditSubmit = async (e) => {
    e.preventDefault();
    if (!editingRecord) return;
    try {
      const response = await api.put(`/company-info/${editingRecord.id}`, editingRecord);
      if (response.data) {
        setData(data.map(item => item.id === editingRecord.id ? response.data : item));
      } else {
        setData(data.map(item => item.id === editingRecord.id ? { ...editingRecord } : item));
      }
    } catch (err) {
      console.warn('API edit fallback:', err);
      setData(data.map(item => item.id === editingRecord.id ? { ...editingRecord } : item));
    }
    setEditingRecord(null);
    showToast('Company Info updated successfully!');
  };

  const handleDelete = async (id, name) => {
    if (window.confirm(`Are you sure you want to delete "${name || 'this company'}"?`)) {
      try {
        await api.delete(`/company-info/${id}`);
      } catch (err) {
        console.warn('API delete fallback:', err);
      }
      setData(data.filter(d => d.id !== id));
      showToast('Company Info deleted.');
    }
  };

  const showToast = (msg) => {
    setNotification(msg);
    setTimeout(() => setNotification(null), 3000);
  };

  const filtered = data.filter(item => 
    (item.name && item.name.toLowerCase().includes(searchTerm.toLowerCase())) ||
    (item.code && item.code.toLowerCase().includes(searchTerm.toLowerCase()))
  );

  return (
    <div className="user-management-container">
      <div className="um-header-row">
        <h1 className="um-title">Company Info</h1>
        <div className="um-header-right">
          <div className="um-breadcrumb">Home / <span>Company Info</span></div>
          <button className="btn-add-new" onClick={() => setIsAddModalOpen(true)}>
            <Plus size={18} /><span>Add New</span>
          </button>
        </div>
      </div>

      {notification && (
        <div style={{ padding: '0.75rem 1.25rem', backgroundColor: '#f0fdf4', color: '#16a34a', border: '1px solid #bbf7d0', borderRadius: '8px', fontSize: '0.9rem', fontWeight: 600 }}>
          {notification}
        </div>
      )}

      <div className="um-card">
        <div className="um-search-container">
          <input type="text" className="search-input" placeholder="Search by name or code..." value={searchTerm} onChange={(e) => setSearchTerm(e.target.value)} />
        </div>

        {filtered.length === 0 ? (
          <div style={{ padding: '3.5rem 2rem', textAlign: 'center', color: '#4b5563', fontWeight: 500, fontSize: '0.95rem' }}>
            There are no records to display
          </div>
        ) : (
          <div className="table-responsive">
            <table className="um-table">
              <thead>
                <tr>
                  <th>NO</th>
                  <th>COMPANY NAME</th>
                  <th>CODE</th>
                  <th>STATUS</th>
                  <th>ACTIONS</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((item, index) => (
                  <tr key={item.id}>
                    <td>{index + 1}</td>
                    <td style={{ fontWeight: 600 }}>{item.name}</td>
                    <td>{item.code}</td>
                    <td>{item.status}</td>
                    <td>
                      <div className="action-buttons">
                        <button
                          type="button"
                          className="btn-action edit"
                          onClick={() => setEditingRecord({ ...item })}
                          title="Edit Company Info"
                        >
                          <Edit3 size={16} />
                        </button>
                        <button
                          type="button"
                          className="btn-action delete"
                          onClick={() => handleDelete(item.id, item.name)}
                          title="Delete Company Info"
                        >
                          <X size={16} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Add Company Info Modal */}
      {isAddModalOpen && (
        <div className="modal-overlay">
          <div className="modal-container">
            <div className="modal-header green">
              <h3 className="modal-title">Add Company Info</h3>
              <button className="modal-close-btn" onClick={() => setIsAddModalOpen(false)}><X size={20} /></button>
            </div>
            <form onSubmit={handleAddSubmit}>
              <div className="modal-body">
                <div className="modal-form-grid">
                  <div className="form-field"><label className="field-label">Company Name *</label><input type="text" className="field-input" required value={formData.name} onChange={(e) => setFormData({...formData, name: e.target.value})} /></div>
                  <div className="form-field"><label className="field-label">Company Code</label><input type="text" className="field-input" value={formData.code} onChange={(e) => setFormData({...formData, code: e.target.value})} /></div>
                  <div className="form-field full-width"><label className="field-label">Status</label><select className="field-select" value={formData.status} onChange={(e) => setFormData({...formData, status: e.target.value})}><option value="Active">Active</option><option value="Inactive">Inactive</option></select></div>
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn-modal-close" onClick={() => setIsAddModalOpen(false)}>Close</button>
                <button type="submit" className="btn-modal-submit green">Add</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Edit Company Info Modal */}
      {editingRecord && (
        <div className="modal-overlay">
          <div className="modal-container">
            <div className="modal-header violet">
              <h3 className="modal-title">Edit Company Info</h3>
              <button className="modal-close-btn" onClick={() => setEditingRecord(null)}><X size={20} /></button>
            </div>
            <form onSubmit={handleEditSubmit}>
              <div className="modal-body">
                <div className="modal-form-grid">
                  <div className="form-field">
                    <label className="field-label">Company Name *</label>
                    <input
                      type="text"
                      className="field-input"
                      required
                      value={editingRecord.name || ''}
                      onChange={(e) => setEditingRecord({ ...editingRecord, name: e.target.value })}
                    />
                  </div>
                  <div className="form-field">
                    <label className="field-label">Company Code</label>
                    <input
                      type="text"
                      className="field-input"
                      value={editingRecord.code || ''}
                      onChange={(e) => setEditingRecord({ ...editingRecord, code: e.target.value })}
                    />
                  </div>
                  <div className="form-field full-width">
                    <label className="field-label">Status</label>
                    <select
                      className="field-select"
                      value={editingRecord.status || 'Active'}
                      onChange={(e) => setEditingRecord({ ...editingRecord, status: e.target.value })}
                    >
                      <option value="Active">Active</option>
                      <option value="Inactive">Inactive</option>
                    </select>
                  </div>
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn-modal-close" onClick={() => setEditingRecord(null)}>Close</button>
                <button type="submit" className="btn-modal-submit violet">Update</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default CompanyInfo;
