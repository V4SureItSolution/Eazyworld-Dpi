import React, { useState, useEffect, useMemo } from 'react';
import {
  Plus,
  Search,
  Filter,
  Printer,
  Edit3,
  Trash2,
  X,
  Eye,
  CheckCircle2,
  AlertTriangle,
  XCircle,
  ShieldCheck,
  CheckSquare,
  Camera,
  Image as ImageIcon,
  UploadCloud
} from 'lucide-react';
import api from '../Api';
import DEFAULT_TPI_TEMPLATES from '../constants/tpiTemplates.json';
import InspectionCertificateModal from './InspectionCertificateModal';
import { SAMPLE_EXCAVATOR_PHOTO, SAMPLE_DEFECT_PHOTOS } from '../constants/sampleInspectionPhotos';
import './TpiInspection.css';

/**
 * Client-side image compression and resizing utility.
 * Resizes large smartphone/camera photos (e.g. 5-10MB) into sharp, lightweight base64 (<100KB)
 * so they save instantly, never exceed MySQL limits, and render smoothly in reports.
 */
const compressImage = (file, maxWidth = 1200, maxHeight = 900, quality = 0.85) => {
  return new Promise((resolve) => {
    const reader = new FileReader();
    reader.onerror = () => resolve('');
    reader.onload = (e) => {
      const rawDataUrl = e.target.result;
      const img = new Image();
      img.onerror = () => resolve(rawDataUrl);
      img.onload = () => {
        try {
          let width = img.width;
          let height = img.height;
          if (width > maxWidth || height > maxHeight) {
            const ratio = Math.min(maxWidth / width, maxHeight / height);
            width = Math.round(width * ratio);
            height = Math.round(height * ratio);
          }
          const canvas = document.createElement('canvas');
          canvas.width = width;
          canvas.height = height;
          const ctx = canvas.getContext('2d');
          ctx.drawImage(img, 0, 0, width, height);
          const mime = file.type === 'image/png' ? 'image/png' : 'image/jpeg';
          const compressed = canvas.toDataURL(mime, quality);
          resolve(compressed);
        } catch (err) {
          console.warn('Image canvas compression fallback:', err);
          resolve(rawDataUrl);
        }
      };
      img.src = rawDataUrl;
    };
    reader.readAsDataURL(file);
  });
};


const defaultExcavatorInspection = {
  id: 9999,
  inspectionCode: 'EW-INSP-2026-003',
  templateId: 'excavator',
  documentTitle: 'TPI Checklist for Excavator',
  documentNo: 'EW/TPI/CHK/21',
  revision: '00',
  effectiveDate: '10/11/2026',
  siteLocation: 'TPL-Phase-2-UG-06 – Srinivasan Nagar',
  inspectionDate: '10/11/2026',
  customerName: 'M/s. PAV Infra Developers',
  customerAddress: 'TPL-Phase-2-UG-06 – Srinivasan Nagar',
  makeAndModel: 'Sany & SY210C',
  assetCode: '21SE21B0105701',
  equipmentPhoto: SAMPLE_EXCAVATOR_PHOTO,
  particulars: {
    bucketCapacity: '1.0 Cubic Meter',
    maxDiggingDepthHeight: '6630 / 6475 mm',
    armDiggingForceBucketDiggingForce: '100 / 138 KN',
    hourMeterReadings: 'NA',
    dateOfMfg: '2021'
  },
  checkpoints: [
    { sNo: 1, checkpoint: 'Identification of Equipment', result: 'ok', remarks: '---' },
    { sNo: 2, checkpoint: 'Engine oil level and leakage checked', result: 'Not ok', remarks: 'Oil Leakage' },
    { sNo: 3, checkpoint: 'Hydraulic oil level and leakage checked', result: 'ok', remarks: '---' },
    { sNo: 4, checkpoint: 'Coolant level and radiator condition checked', result: 'ok', remarks: '---' },
    { sNo: 5, checkpoint: 'Fuel system and fuel leakage checked', result: 'ok', remarks: '---' },
    { sNo: 6, checkpoint: 'Hydraulic hoses, pipes and fittings free from damage/leakage', result: 'ok', remarks: '---' },
    { sNo: 7, checkpoint: 'Boom and arm condition checked for cracks/damage', result: 'ok', remarks: '---' },
    { sNo: 8, checkpoint: 'Bucket condition, teeth and pins checked', result: 'Not ok', remarks: 'Bucket Damaged' },
    { sNo: 9, checkpoint: 'Bucket locking/retaining mechanism secure', result: 'Not ok', remarks: 'Bucket Not Lock Properly' },
    { sNo: 10, checkpoint: 'Slewing mechanism operating properly', result: 'ok', remarks: '---' },
    { sNo: 11, checkpoint: 'Track/undercarriage condition checked', result: 'ok', remarks: '---' },
    { sNo: 12, checkpoint: 'Track tension and rollers/idlers checked', result: 'ok', remarks: '---' },
    { sNo: 13, checkpoint: 'Travel motor and final drive checked', result: 'ok', remarks: '---' },
    { sNo: 14, checkpoint: 'Brakes and parking brake functioning', result: 'ok', remarks: '---' },
    { sNo: 15, checkpoint: 'Steering/travel controls functioning properly', result: 'ok', remarks: '---' },
    { sNo: 16, checkpoint: 'Horn functioning', result: 'ok', remarks: '---' },
    { sNo: 17, checkpoint: 'Reverse alarm functioning', result: 'ok', remarks: '---' },
    { sNo: 18, checkpoint: 'Headlights, work lights and warning lights functioning', result: 'Not ok', remarks: 'Boom Light, Cabin light Not working' },
    { sNo: 19, checkpoint: 'Rotating beacon/warning lamp functioning', result: 'ok', remarks: '---' },
    { sNo: 20, checkpoint: 'Mirrors/camera and visibility checked', result: 'ok', remarks: '---' },
    { sNo: 21, checkpoint: 'Operator cabin/ROPS/FOPS condition satisfactory', result: 'ok', remarks: '---' },
    { sNo: 22, checkpoint: 'Seat and seat belt in good condition', result: 'Not ok', remarks: 'Seat Belt N/A' },
    { sNo: 23, checkpoint: 'Windshield, windows and wipers in good condition', result: 'Not ok', remarks: 'Wiper N/A' },
    { sNo: 24, checkpoint: 'Battery, terminals and cables secure', result: 'Not ok', remarks: 'Proper joint and Insulation' },
    { sNo: 25, checkpoint: 'Electrical wiring free from damage', result: 'ok', remarks: '---' },
    { sNo: 26, checkpoint: 'Emergency stop/shutdown system functioning', result: 'Not ok', remarks: 'Not Available' },
    { sNo: 27, checkpoint: 'Access steps, handrails and platforms secure', result: 'ok', remarks: '---' },
    { sNo: 28, checkpoint: 'Safety decals and warning labels clearly visible', result: 'ok', remarks: '---' },
    { sNo: 29, checkpoint: 'No abnormal noise/vibration during operation', result: 'ok', remarks: '---' },
    { sNo: 30, checkpoint: 'No excessive smoke/emission', result: 'ok', remarks: '---' },
    { sNo: 31, checkpoint: 'Machine free from loose tools/materials', result: 'Not ok', remarks: 'Accelerator cable loose' },
    { sNo: 32, checkpoint: 'Working area checked for underground/overhead hazards', result: 'ok', remarks: '---' },
    { sNo: 33, checkpoint: 'Safe operating radius/barricading provided', result: 'ok', remarks: '---' },
    { sNo: 34, checkpoint: 'Lifting capacity/load chart available where applicable', result: 'ok', remarks: '---' },
    { sNo: 35, checkpoint: 'Fire extinguisher available and valid', result: 'ok', remarks: '---' },
    { sNo: 36, checkpoint: 'First Aid Box available', result: 'ok', remarks: '---' },
    { sNo: 37, checkpoint: 'Insurance available and valid', result: 'ok', remarks: 'Valid Till 10/12/2026' },
    { sNo: 38, checkpoint: 'Operator is trained and authorized', result: 'ok', remarks: '---' },
    { sNo: 39, checkpoint: 'Daily inspection/maintenance record available', result: 'ok', remarks: '---' },
    { sNo: 40, checkpoint: 'Monitor / Display', result: 'Not ok', remarks: 'Display not functioning' }
  ],
  overallStatus: 'CONDITIONAL',
  nextInspectionDue: 'NA',
  additionalRemarks: '(Engine, Cabin, Battery) Door Locking issues, Self Starting issue,',
  defectPhotos: SAMPLE_DEFECT_PHOTOS,
  siteAuthorizedPerson: { name: 'Mr. Sainedh - P&M / Mr.Siraj Khan - EHS', designation: 'Site Authorized Person' },
  inspector: { name: 'Mr. R.Vinoth', designation: 'Competent Person' }
};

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
    inspector: { name: 'EazyWorld Inspector', designation: 'Senior TPI Engineer' },
    equipmentPhoto: '',
    defectPhotos: []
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
        api.get('/tpi/templates').catch(() => ({ data: {} })),
        api.get('/tpi/inspections').catch(() => ({ data: [] }))
      ]);
      if (tmplRes.data && Object.keys(tmplRes.data).length > 0) {
        setTemplates((prev) => ({ ...prev, ...tmplRes.data }));
      }

      // Check localStorage for local modifications / uploaded photos
      let localInspections = [];
      try {
        const localData = localStorage.getItem('eazyworld_tpi_inspections');
        if (localData) localInspections = JSON.parse(localData);
      } catch (e) {
        console.warn('Could not read local inspections:', e);
      }

      let combined = [];
      if (inspRes.data && Array.isArray(inspRes.data) && inspRes.data.length > 0) {
        // Merge server data with local data so local photos are never erased
        combined = inspRes.data.map((serverItem) => {
          const localMatch = localInspections.find(
            (l) => (l.id && l.id === serverItem.id) || (l.inspectionCode && l.inspectionCode === serverItem.inspectionCode)
          );
          if (localMatch) {
            return {
              ...serverItem,
              ...localMatch,
              equipmentPhoto: localMatch.equipmentPhoto || serverItem.equipmentPhoto || '',
              defectPhotos: (localMatch.defectPhotos && localMatch.defectPhotos.length > 0)
                ? localMatch.defectPhotos
                : (serverItem.defectPhotos || [])
            };
          }
          return serverItem;
        });

        // Prepend any new records that exist locally but not yet on server
        const serverCodes = new Set(inspRes.data.map((s) => s.inspectionCode || s.id));
        const extraLocal = localInspections.filter(
          (l) => !serverCodes.has(l.inspectionCode) && !serverCodes.has(l.id)
        );
        combined = [...extraLocal, ...combined];
      } else if (localInspections.length > 0) {
        combined = localInspections;
      }

      // Ensure Excavator sample is included if not present
      const hasExcavator = combined.some(
        (i) => (i.documentNo && i.documentNo.includes('CHK/21')) || (i.templateId === 'excavator')
      );
      if (!hasExcavator) {
        setInspections([...combined, defaultExcavatorInspection]);
      } else {
        setInspections(combined);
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
      inspector: inspection.inspector || { name: 'EazyWorld Inspector', designation: 'Senior TPI Engineer' },
      equipmentPhoto: inspection.equipmentPhoto || '',
      defectPhotos: Array.isArray(inspection.defectPhotos) ? inspection.defectPhotos : []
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

  // Equipment Inspection Photo Upload Handler with Automatic Compression
  const handleEquipmentPhotoUpload = async (e) => {
    const file = e.target.files && e.target.files[0];
    if (!file) return;
    try {
      const compressedDataUrl = await compressImage(file, 1200, 900, 0.85);
      setFormData((prev) => ({ ...prev, equipmentPhoto: compressedDataUrl }));
      showToast('Equipment inspection photo attached successfully.');
    } catch (err) {
      console.warn('Photo processing fallback:', err);
      const reader = new FileReader();
      reader.onload = () => {
        setFormData((prev) => ({ ...prev, equipmentPhoto: reader.result }));
        showToast('Equipment inspection photo attached.');
      };
      reader.readAsDataURL(file);
    }
  };

  // Defect / Remarks Photo Handlers with Automatic Compression
  const handleAddDefectPhoto = async (e) => {
    const file = e.target.files && e.target.files[0];
    if (!file) return;
    try {
      const compressedDataUrl = await compressImage(file, 900, 675, 0.82);
      setFormData((prev) => ({
        ...prev,
        defectPhotos: [
          ...(prev.defectPhotos || []),
          { photo: compressedDataUrl, caption: '' }
        ]
      }));
      showToast('Defect photo added.');
    } catch (err) {
      const reader = new FileReader();
      reader.onload = () => {
        setFormData((prev) => ({
          ...prev,
          defectPhotos: [
            ...(prev.defectPhotos || []),
            { photo: reader.result, caption: '' }
          ]
        }));
        showToast('Defect photo added.');
      };
      reader.readAsDataURL(file);
    }
  };

  const handleRemoveDefectPhoto = (idx) => {
    setFormData((prev) => ({
      ...prev,
      defectPhotos: (prev.defectPhotos || []).filter((_, i) => i !== idx)
    }));
  };

  const handleUpdateDefectCaption = (idx, caption) => {
    setFormData((prev) => {
      const updated = [...(prev.defectPhotos || [])];
      updated[idx] = { ...updated[idx], caption };
      return { ...prev, defectPhotos: updated };
    });
  };

  // Auto-populate defect slots from Not OK checkpoints
  const handleAutoPopulateDefects = () => {
    const notOkCheckpoints = (formData.checkpoints || []).filter(
      (cp) => cp.result && (cp.result.toLowerCase() === 'not ok' || cp.result.toLowerCase() === 'not-ok')
    );
    if (notOkCheckpoints.length === 0) {
      showToast('Notice: No NOT OK checkpoints found.');
      return;
    }
    const newSlots = notOkCheckpoints.map((cp) => ({
      photo: '',
      caption: cp.remarks && cp.remarks !== '---' ? cp.remarks : cp.checkpoint
    }));
    setFormData((prev) => ({
      ...prev,
      defectPhotos: [...(prev.defectPhotos || []), ...newSlots]
    }));
    showToast(`Added ${newSlots.length} defect slot(s) from NOT OK checkpoints.`);
  };

  // Submit Inspection (Save) with Robust Local + Remote Synchronization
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
      let savedRecord = null;
      if (isEditing && formData.id) {
        try {
          const res = await api.put(`/tpi/inspections/${formData.id}`, formData);
          savedRecord = {
            ...formData,
            ...(res.data?.inspection || {}),
            // Always preserve user uploaded photo if backend returned empty
            equipmentPhoto: formData.equipmentPhoto || res.data?.inspection?.equipmentPhoto || '',
            defectPhotos: (formData.defectPhotos && formData.defectPhotos.length > 0)
              ? formData.defectPhotos
              : (res.data?.inspection?.defectPhotos || [])
          };
        } catch (apiErr) {
          console.warn('API update failed, saving locally:', apiErr);
          savedRecord = { ...formData };
        }

        showToast('Inspection record updated successfully!');
        setInspections((prev) => {
          const updated = prev.map((item) => (item.id === formData.id ? savedRecord : item));
          try {
            localStorage.setItem('eazyworld_tpi_inspections', JSON.stringify(updated));
          } catch (e) {
            console.warn('localStorage save warning:', e);
          }
          return updated;
        });
      } else {
        try {
          const res = await api.post('/tpi/inspections', formData);
          savedRecord = {
            ...formData,
            ...(res.data?.inspection || {}),
            // Always preserve user uploaded photo if backend returned empty
            equipmentPhoto: formData.equipmentPhoto || res.data?.inspection?.equipmentPhoto || '',
            defectPhotos: (formData.defectPhotos && formData.defectPhotos.length > 0)
              ? formData.defectPhotos
              : (res.data?.inspection?.defectPhotos || [])
          };
        } catch (apiErr) {
          console.warn('API create failed, saving locally:', apiErr);
          savedRecord = {
            ...formData,
            id: Date.now(),
            inspectionCode: formData.inspectionCode || `EW-INSP-2026-${Date.now().toString().slice(-3)}`
          };
        }

        showToast('New Checklist created successfully!');
        setInspections((prev) => {
          const updated = [savedRecord, ...prev];
          try {
            localStorage.setItem('eazyworld_tpi_inspections', JSON.stringify(updated));
          } catch (e) {
            console.warn('localStorage save warning:', e);
          }
          return updated;
        });
      }
      setIsFormModalOpen(false);
    } catch (err) {
      console.error('Save inspection error:', err);
      alert('Failed to save inspection.');
    }
  };

  // Delete Inspection
  const handleDeleteInspection = async () => {
    if (!deleteTarget) return;
    try {
      await api.delete(`/tpi/inspections/${deleteTarget.id}`).catch(() => {});
      showToast('Inspection deleted successfully');
      setInspections((prev) => {
        const updated = prev.filter((i) => i.id !== deleteTarget.id);
        try {
          localStorage.setItem('eazyworld_tpi_inspections', JSON.stringify(updated));
        } catch (e) {}
        return updated;
      });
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
    <div className="tpi-container" style={{ paddingBottom: '4.5rem' }}>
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

                    {/* Equipment Inspection Photo (Displays on right side of particulars in report) */}
                    <div className="tpi-form-group" style={{ gridColumn: '1 / -1', background: '#f8fafc', padding: '1rem', borderRadius: '8px', border: '1px solid #e2e8f0' }}>
                      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '8px' }}>
                        <label style={{ margin: 0, fontWeight: 700, color: '#1e3a8a', display: 'flex', alignItems: 'center', gap: '6px' }}>
                          <Camera size={16} />
                          <span>Equipment Inspection Photo </span>
                        </label>
                        {formData.equipmentPhoto && (
                          <button
                            type="button"
                            onClick={() => setFormData({ ...formData, equipmentPhoto: '' })}
                            style={{ background: 'none', border: 'none', color: '#dc2626', cursor: 'pointer', fontSize: '0.8rem', fontWeight: 600 }}
                          >
                            Remove Photo
                          </button>
                        )}
                      </div>

                      {formData.equipmentPhoto ? (
                        <div style={{ display: 'flex', alignItems: 'center', gap: '1rem', background: '#ffffff', padding: '10px', borderRadius: '8px', border: '1px solid #cbd5e1' }}>
                          <img
                            src={formData.equipmentPhoto}
                            alt="Equipment Preview"
                            style={{ width: '130px', height: '95px', objectFit: 'cover', borderRadius: '6px', border: '1px solid #000000' }}
                          />
                          <div>
                            <div style={{ fontSize: '0.875rem', fontWeight: 700, color: '#111827' }}>Photo Attached Successfully</div>
                            <div style={{ fontSize: '0.75rem', color: '#64748b', marginTop: '2px' }}>
                            </div>
                            <label className="tpi-btn tpi-btn-secondary" style={{ marginTop: '8px', display: 'inline-flex', cursor: 'pointer', padding: '4px 10px', fontSize: '0.8rem' }}>
                              <span>Change Photo</span>
                              <input type="file" accept="image/*" style={{ display: 'none' }} onChange={handleEquipmentPhotoUpload} />
                            </label>
                          </div>
                        </div>
                      ) : (
                        <div style={{ border: '2px dashed #cbd5e1', borderRadius: '8px', padding: '1.25rem', textAlign: 'center', background: '#ffffff' }}>
                          <Camera size={28} color="#94a3b8" style={{ margin: '0 auto 6px' }} />
                          <div style={{ fontSize: '0.85rem', fontWeight: 600, color: '#334155' }}>
                            Upload Equipment Inspection Photo
                          </div>
                          <div style={{ fontSize: '0.75rem', color: '#94a3b8', marginBottom: '10px' }}>
                            PNG, JPG or JPEG 
                          </div>
                          <label className="tpi-btn tpi-btn-secondary" style={{ cursor: 'pointer', display: 'inline-flex', padding: '6px 14px', fontSize: '0.8rem' }}>
                            <span>Select Photo</span>
                            <input type="file" accept="image/*" style={{ display: 'none' }} onChange={handleEquipmentPhotoUpload} />
                          </label>
                        </div>
                      )}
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

                  {/* Defect / Remark Photos Section (Right at the end of overall assessment with remarks) */}
                  <div style={{ marginBottom: '1.5rem', background: '#f8fafc', padding: '1rem', borderRadius: '8px', border: '1px solid #e2e8f0' }}>
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '8px', flexWrap: 'wrap', gap: '8px' }}>
                      <div>
                        <label style={{ margin: 0, fontWeight: 700, color: '#1e3a8a', display: 'flex', alignItems: 'center', gap: '6px' }}>
                          <ImageIcon size={16} />
                          <span>Inspection Defect / Remark Photos (Appears at the end of assessment with remarks)</span>
                        </label>
                        <div style={{ fontSize: '0.75rem', color: '#64748b' }}>
                          Upload photos for any observed defects or remarks, formatted as 3-column cards with captions.
                        </div>
                      </div>
                      <div style={{ display: 'flex', gap: '8px' }}>
                        <button
                          type="button"
                          className="tpi-btn tpi-btn-secondary"
                          style={{ fontSize: '0.75rem', padding: '4px 8px' }}
                          onClick={handleAutoPopulateDefects}
                        >
                          Auto-Add Slots from Not OK
                        </button>
                        <label className="tpi-btn tpi-btn-primary" style={{ fontSize: '0.75rem', padding: '4px 10px', cursor: 'pointer', display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
                          <Plus size={14} />
                          <span>Add Defect Photo</span>
                          <input type="file" accept="image/*" style={{ display: 'none' }} onChange={handleAddDefectPhoto} />
                        </label>
                      </div>
                    </div>

                    {formData.defectPhotos && formData.defectPhotos.length > 0 ? (
                      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(200px, 1fr))', gap: '10px', marginTop: '10px' }}>
                        {formData.defectPhotos.map((item, idx) => (
                          <div key={idx} style={{ background: '#ffffff', border: '1px solid #cbd5e1', borderRadius: '6px', overflow: 'hidden', display: 'flex', flexDirection: 'column' }}>
                            <div style={{ height: '110px', background: '#f1f5f9', position: 'relative', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                              {item.photo ? (
                                <img src={item.photo} alt={item.caption || `Defect ${idx + 1}`} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                              ) : (
                                <label style={{ cursor: 'pointer', textAlign: 'center', padding: '8px', color: '#64748b', fontSize: '0.75rem' }}>
                                  <UploadCloud size={20} style={{ margin: '0 auto 4px' }} />
                                  <div>Click to upload photo</div>
                                  <input
                                    type="file"
                                    accept="image/*"
                                    style={{ display: 'none' }}
                                    onChange={async (e) => {
                                      const file = e.target.files && e.target.files[0];
                                      if (!file) return;
                                      try {
                                        const compressed = await compressImage(file, 900, 675, 0.82);
                                        setFormData((prev) => {
                                          const updated = [...(prev.defectPhotos || [])];
                                          updated[idx] = { ...updated[idx], photo: compressed };
                                          return { ...prev, defectPhotos: updated };
                                        });
                                      } catch (err) {
                                        const reader = new FileReader();
                                        reader.onload = () => {
                                          setFormData((prev) => {
                                            const updated = [...(prev.defectPhotos || [])];
                                            updated[idx] = { ...updated[idx], photo: reader.result };
                                            return { ...prev, defectPhotos: updated };
                                          });
                                        };
                                        reader.readAsDataURL(file);
                                      }
                                    }}
                                  />
                                </label>
                              )}
                              <button
                                type="button"
                                onClick={() => handleRemoveDefectPhoto(idx)}
                                style={{ position: 'absolute', top: '4px', right: '4px', background: 'rgba(0,0,0,0.6)', color: '#ffffff', border: 'none', borderRadius: '50%', width: '22px', height: '22px', display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer' }}
                                title="Remove photo"
                              >
                                <X size={12} />
                              </button>
                            </div>
                            <div style={{ padding: '6px' }}>
                              <input
                                type="text"
                                className="tpi-input"
                                placeholder="Caption (e.g. Engine Oil Leakage)"
                                value={item.caption || ''}
                                onChange={(e) => handleUpdateDefectCaption(idx, e.target.value)}
                                style={{ fontSize: '0.75rem', padding: '4px 6px' }}
                              />
                            </div>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <div style={{ border: '1px dashed #cbd5e1', borderRadius: '6px', padding: '0.75rem', textAlign: 'center', color: '#94a3b8', fontSize: '0.8rem', background: '#ffffff', marginTop: '6px' }}>
                        No defect photos added yet. Click &quot;Add Defect Photo&quot; to upload images of observed defects.
                      </div>
                    )}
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

              <div className="tpi-modal-footer" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <div>
                  <button
                    type="button"
                    className="tpi-btn tpi-btn-secondary"
                    onClick={() => {
                      setPrintInspection(formData);
                      setIsPrintModalOpen(true);
                    }}
                    title="Preview 1:1 Final Report with photos"
                    style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}
                  >
                    <Eye size={16} color="#4338ca" />
                    <span>Preview Final Report</span>
                  </button>
                </div>
                <div style={{ display: 'flex', gap: '8px' }}>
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
              </div>
            </form>
          </div>
        </div>
      )}

      {/* 1:1 Controlled ISO Final Inspection & Checklist Report Modal */}
      <InspectionCertificateModal
        isOpen={isPrintModalOpen}
        inspection={printInspection}
        onClose={() => {
          setIsPrintModalOpen(false);
          setPrintInspection(null);
        }}
      />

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

