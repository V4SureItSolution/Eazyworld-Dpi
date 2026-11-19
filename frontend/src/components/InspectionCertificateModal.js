import React, { useEffect } from 'react';
import { FileText, Printer, X, Camera } from 'lucide-react';
import { EW_LOGO_BASE64 } from '../constants/ewLogo';
import { SAMPLE_EXCAVATOR_PHOTO, SAMPLE_DEFECT_PHOTOS } from '../constants/sampleInspectionPhotos';

const formatParticularKey = (key) => {
  const map = {
    customerName: 'Name & address of the Customer',
    makeAndModel: 'Make & Model',
    bucketCapacity: 'Bucket Capacity',
    assetCode: 'ID No. or Sl.No or Asset Code / Reg.No.',
    maxDiggingDepthHeight: 'Maximum Digging Depth / Height',
    armDiggingForceBucketDiggingForce: 'Arm Digging Force / Bucket Digging Force',
    hourMeterReadings: 'Hour Meter Readings',
    dateOfMfg: 'Date of Mfg',
    mfgDate: 'Date of Mfg',
    wireRopeLengthDia: 'Wire Rope Length / Dia',
    tensileStrength: 'Tensile Strength',
    hookType: 'Hook Type',
    batchNo: 'Batch No.',
    shackleType: 'Shackle Type',
    shankPinDia: 'Shank & Pin Diameter',
    pinType: 'Pin Type',
    capacity: 'Rated Capacity / WLL'
  };
  if (map[key]) return map[key];
  return key.replace(/([A-Z])/g, ' $1').replace(/^./, (str) => str.toUpperCase());
};

const InspectionCertificateModal = ({ isOpen, inspection, onClose }) => {
  useEffect(() => {
    if (isOpen) {
      document.body.classList.add('tpi-print-mode');
    } else {
      document.body.classList.remove('tpi-print-mode');
    }
    return () => {
      document.body.classList.remove('tpi-print-mode');
    };
  }, [isOpen]);

  if (!isOpen || !inspection) return null;

  // Determine Equipment Photo (user uploaded or sample fallback for excavator)
  const isExcavator =
    (inspection.documentNo && inspection.documentNo.toUpperCase().includes('CHK/21')) ||
    (inspection.documentTitle && inspection.documentTitle.toLowerCase().includes('excavator')) ||
    (inspection.templateId && inspection.templateId.toLowerCase().includes('excavator'));

  const equipmentPhoto =
    inspection.equipmentPhoto ||
    inspection.equipment_photo ||
    inspection.photo ||
    inspection.equipmentImage ||
    (isExcavator ? SAMPLE_EXCAVATOR_PHOTO : '');

  // Determine Defect Photos (user uploaded or sample fallback if remarks exist)
  let rawDefectPhotos = [];
  let candidateDefects = inspection.defectPhotos || inspection.defect_photos;
  if (typeof candidateDefects === 'string' && candidateDefects.trim().startsWith('[')) {
    try {
      candidateDefects = JSON.parse(candidateDefects);
    } catch (e) {
      console.warn('Could not parse defect photos JSON:', e);
    }
  }
  if (Array.isArray(candidateDefects) && candidateDefects.length > 0) {
    rawDefectPhotos = candidateDefects;
  } else if (isExcavator) {
    rawDefectPhotos = SAMPLE_DEFECT_PHOTOS;
  }

  // Normalize defect photos into clean objects with valid image URLs
  const defectPhotos = rawDefectPhotos
    .filter((item) => {
      if (!item) return false;
      if (typeof item === 'string') return item.trim().length > 0;
      return Boolean(item.photo || item.url || item.src);
    })
    .map((item, idx) => {
      if (typeof item === 'string') {
        return { photo: item, caption: `Defect ${idx + 1}` };
      }
      return {
        photo: item.photo || item.url || item.src,
        caption: item.caption || item.remarks || item.title || `Defect ${idx + 1}`
      };
    });

  // Checkpoints pagination: split if checkpoints > 22
  const allCheckpoints = inspection.checkpoints || [];
  const isMultiPage = allCheckpoints.length > 22;
  const page1Checkpoints = isMultiPage ? allCheckpoints.slice(0, 24) : allCheckpoints;
  const page2Checkpoints = isMultiPage ? allCheckpoints.slice(24) : [];

  // Status checks
  const statusUpper = (inspection.overallStatus || 'ACCEPTABLE').toUpperCase();
  const isAcceptable = statusUpper === 'ACCEPTABLE';
  const isNotAcceptable = statusUpper === 'NOT ACCEPTABLE' || statusUpper === 'NOT-ACCEPTABLE';
  const isConditional = statusUpper === 'CONDITIONAL';

  // Check if any checkpoints are NOT OK
  const hasNotOk = allCheckpoints.some(
    (c) => c.result && (c.result.toLowerCase() === 'not ok' || c.result.toLowerCase() === 'not-ok')
  );

  return (
    <div className="tpi-modal-overlay" style={{ alignItems: 'flex-start', overflowY: 'auto' }}>
      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', width: '100%', margin: '1.5rem 0' }}>
        {/* Toolbar */}
        <div className="tpi-print-toolbar">
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <FileText size={20} color="#584bf7" />
            <span style={{ fontWeight: 700, fontSize: '0.95rem', color: '#1e293b' }}>
              Final Controlled Checklist Report ({inspection.documentNo || inspection.inspectionCode})
            </span>
          </div>
          <div style={{ display: 'flex', gap: '8px' }}>
            <button className="tpi-btn tpi-btn-primary" onClick={() => window.print()}>
              <Printer size={16} />
              <span>Print / Save PDF</span>
            </button>
            <button className="tpi-btn tpi-btn-secondary" onClick={onClose}>
              <X size={16} />
              <span>Close</span>
            </button>
          </div>
        </div>

        {/* ================= PAGE 1 ================= */}
        <div className="tpi-page-sheet tpi-print-viewport doc-page-1">
          <div>
            {/* Header with EW Logo */}
            <div className="doc-header">
              <div className="doc-logo-box">
                {EW_LOGO_BASE64 ? (
                  <img src={EW_LOGO_BASE64} alt="Eazyworld Logo" className="doc-logo-img" />
                ) : (
                  <div className="doc-logo-circle">EW</div>
                )}
              </div>
              <div className="doc-company-details">
                <h1 className="doc-company-name">EAZYWORLD EHS ENGINEERING PRIVATE LIMITED</h1>
                <div className="doc-inspection-subtitle">THIRD PARTY INSPECTION / EQUIPMENT SAFETY CHECKLIST</div>
                <div className="doc-address">
                  Sri Sakthi Sai Flats, No.27/2, B-4 Thiruvengadam Street, Perambur, Chennai, Tamil Nadu 600011
                </div>
                <div className="doc-contacts">
                  Mob &ndash; 9025321004, 9751131653 &ndash; Email &ndash; director@eazyworldehsengineering.com
                </div>
              </div>
            </div>

            {/* Controlled Document Top Bar */}
            <div className="doc-controlled-bar">
              Controlled Document | EAZYWORLD EHS ENGINEERING PRIVATE LIMITED | {inspection.documentTitle} | Rev. {inspection.revision || '00'}
            </div>

            {/* Metadata Table */}
            <table className="doc-meta-table">
              <tbody>
                <tr>
                  <td className="label-cell">Document Title</td>
                  <td className="val-cell">{inspection.documentTitle}</td>
                  <td className="label-cell">Document No.</td>
                  <td className="val-cell"><strong>{inspection.documentNo}</strong></td>
                </tr>
                <tr>
                  <td className="label-cell">Revision</td>
                  <td className="val-cell">{inspection.revision || '00'}</td>
                  <td className="label-cell">Effective Date</td>
                  <td className="val-cell">{inspection.effectiveDate || '10/11/2026'}</td>
                </tr>
                <tr>
                  <td className="label-cell">Site Location</td>
                  <td className="val-cell">{inspection.siteLocation || 'TPL-Phase-2-UG-06 – Srinivasan Nagar'}</td>
                  <td className="label-cell">Inspection Date</td>
                  <td className="val-cell">{inspection.inspectionDate || '10/11/2026'}</td>
                </tr>
              </tbody>
            </table>

            {/* Equipment / Inspection Particulars with Right-Side Inspection Photo */}
            <div className="doc-section-heading">EQUIPMENT / INSPECTION PARTICULARS</div>
            <div className="doc-particulars-container">
              <table className="doc-particulars-table">
                <tbody>
                  <tr>
                    <td className="p-label">Name &amp; address of the Customer</td>
                    <td className="p-val">
                      {inspection.customerName || 'M/s. PAV Infra Developers'}
                      {inspection.customerAddress ? ` — ${inspection.customerAddress}` : ''}
                    </td>
                  </tr>
                  <tr>
                    <td className="p-label">Make &amp; Model</td>
                    <td className="p-val">{inspection.makeAndModel || 'Sany & SY210C'}</td>
                  </tr>
                  {/* Particulars from template / record */}
                  {inspection.particulars && Object.keys(inspection.particulars).length > 0 ? (
                    Object.entries(inspection.particulars).map(([k, val]) => (
                      <tr key={k}>
                        <td className="p-label">{formatParticularKey(k)}</td>
                        <td className="p-val">{val || '—'}</td>
                      </tr>
                    ))
                  ) : (
                    <>
                      <tr>
                        <td className="p-label">Bucket Capacity</td>
                        <td className="p-val">1.0 Cubic Meter</td>
                      </tr>
                      <tr>
                        <td className="p-label">Maximum Digging Depth / Height</td>
                        <td className="p-val">6630 / 6475 mm</td>
                      </tr>
                      <tr>
                        <td className="p-label">Arm Digging Force / Bucket Digging Force</td>
                        <td className="p-val">100 / 138 KN</td>
                      </tr>
                      <tr>
                        <td className="p-label">Hour Meter Readings</td>
                        <td className="p-val">NA</td>
                      </tr>
                      <tr>
                        <td className="p-label">Date of Mfg</td>
                        <td className="p-val">2021</td>
                      </tr>
                    </>
                  )}
                  <tr>
                    <td className="p-label">ID No. or Sl.No or Asset Code / Reg.No.</td>
                    <td className="p-val"><strong>{inspection.assetCode || '21SE21B0105701'}</strong></td>
                  </tr>
                </tbody>
              </table>

              {/* Inspection Photo on Right Side */}
              <div className="doc-particulars-photo-box">
                {equipmentPhoto ? (
                  <img
                    src={equipmentPhoto}
                    alt="Equipment Inspection"
                    className="doc-particulars-photo-img"
                    style={{ width: '100%', height: '100%', objectFit: 'contain' }}
                  />
                ) : (
                  <div className="doc-particulars-photo-placeholder">
                    <Camera size={32} color="#94a3b8" />
                    <span style={{ fontWeight: 700, marginTop: '6px' }}>Inspection Photo</span>
                    <span style={{ fontSize: '6.5pt', color: '#cbd5e1' }}>(Equipment on Site)</span>
                  </div>
                )}
              </div>
            </div>

            {/* Checkpoints Heading & Table */}
            <div className="doc-section-heading">INSPECTION CHECKPOINTS</div>
            <table className="doc-checklist-table">
              <thead>
                <tr>
                  <th className="sno-col">S. No.</th>
                  <th className="check-col">Inspection Checkpoint</th>
                  <th className="result-col">Result (OK / NOT OK / N/A)</th>
                  <th className="remarks-col">Remarks</th>
                </tr>
              </thead>
              <tbody>
                {page1Checkpoints.map((cp, idx) => {
                  const resStr = (cp.result || 'OK').toLowerCase();
                  const isNotOk = resStr === 'not ok' || resStr === 'not-ok' || resStr === 'notok';
                  const isOk = resStr === 'ok';
                  const displayRes = isNotOk ? 'Not ok' : isOk ? 'ok' : (cp.result || 'ok');
                  const displayRem = cp.remarks ? cp.remarks : (isOk ? '---' : '---');

                  return (
                    <tr key={cp.sNo || idx}>
                      <td className="sno-col">{cp.sNo || idx + 1}</td>
                      <td className="check-col">{cp.checkpoint}</td>
                      <td className={`result-col ${isNotOk ? 'doc-res-not-ok' : isOk ? 'doc-res-ok' : ''}`}>
                        {displayRes}
                      </td>
                      <td className={`remarks-col ${isNotOk ? 'doc-remark-not-ok' : ''}`}>
                        {displayRem}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>

            {/* If Single Page: Assessment, Defect Photos, and Sign-off fit here */}
            {!isMultiPage && (
              <>
                {/* Overall Assessment */}
                <div className="doc-section-heading" style={{ marginTop: '8px' }}>
                  OVERALL INSPECTION ASSESSMENT
                </div>
                <div className="doc-assessment-box">
                  <div className="doc-assessment-row" style={{ padding: '6px 8px', borderBottom: '1px solid #000000', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
                      <strong>Overall Status</strong>
                      <span className="doc-checkbox-group">
                        <label className="doc-checkbox-label">
                          <span className="doc-checkbox-box">{isAcceptable ? '☑' : '☐'}</span> ACCEPTABLE
                        </label>
                        <label className="doc-checkbox-label">
                          <span className="doc-checkbox-box">{isNotAcceptable ? '☑' : '☐'}</span> NOT ACCEPTABLE
                        </label>
                        <label className="doc-checkbox-label">
                          <span className="doc-checkbox-box">{isConditional ? '☑' : '☐'}</span> CONDITIONAL
                        </label>
                      </span>
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                      <strong>Next Inspection Due</strong>
                      <span>{inspection.nextInspectionDue || 'NA'}</span>
                    </div>
                  </div>
                  <div className="doc-assessment-row" style={{ padding: '5px 8px', display: 'flex', alignItems: 'flex-start' }}>
                    <strong style={{ minWidth: '130px' }}>Additional Remarks</strong>
                    <span style={{ fontWeight: 700, color: (isConditional || hasNotOk) ? '#dc2626' : '#1e293b' }}>
                      {inspection.additionalRemarks || '---'}
                    </span>
                  </div>
                </div>

                {/* Defect / Remark Photos Gallery */}
                {defectPhotos && defectPhotos.length > 0 && (
                  <div className="doc-defects-section">
                    <div className="doc-defects-title">
                      Remarks: The following defects were observed during inspection. Refer to the image below
                    </div>
                    <div className="doc-defects-grid">
                      {defectPhotos.map((item, idx) => (
                        <div key={idx} className="doc-defect-card">
                          <div className="doc-defect-img-wrap">
                            <img src={item.photo} alt={item.caption || `Defect ${idx + 1}`} className="doc-defect-img" />
                          </div>
                          <div className="doc-defect-caption">{item.caption || `Defect ${idx + 1}`}</div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Sign-Off Dual Box */}
                <table className="doc-signoff-table" style={{ marginTop: '8px' }}>
                  <thead>
                    <tr>
                      <th style={{ width: '50%' }}>SITE AUTHORIZED PERSON</th>
                      <th style={{ width: '50%' }}>INSPECTED BY - EAZYWORLD EHS ENGINEERING PVT LTD</th>
                    </tr>
                  </thead>
                  <tbody>
                    <tr>
                      <td>
                        <div style={{ fontSize: '7.5pt', lineHeight: 1.45 }}>
                          <div><strong>Name / Designation:</strong> {inspection.siteAuthorizedPerson?.name || 'Mr. Sainedh - P&M / Mr.Siraj Khan - EHS'}</div>
                          <div style={{ marginTop: '12px' }}><strong>Signature &amp; Date:</strong> {inspection.inspectionDate || '10/11/2026'}</div>
                          <div style={{ marginTop: '8px', color: '#64748b', fontSize: '7pt' }}>Company Seal (if applicable):</div>
                        </div>
                      </td>
                      <td>
                        <div style={{ fontSize: '7.5pt', lineHeight: 1.45 }}>
                          <div><strong>Inspector Name / Designation:</strong> {inspection.inspector?.name || 'Mr. R.Vinoth'} / {inspection.inspector?.designation || 'Competent Person'}</div>
                          <div style={{ marginTop: '12px' }}><strong>Signature &amp; Date:</strong> {inspection.inspectionDate || '10/11/2026'}</div>
                          <div style={{ marginTop: '8px', color: '#64748b', fontSize: '7pt' }}>Eazyworld Seal / Authorization:</div>
                        </div>
                      </td>
                    </tr>
                  </tbody>
                </table>
              </>
            )}
          </div>

          {/* Page 1 Footer */}
          <div className="doc-controlled-footer">
            Controlled Document | EAZYWORLD EHS ENGINEERING PRIVATE LIMITED | {inspection.documentTitle} | Rev. {inspection.revision || '00'} {isMultiPage ? '• Page 1 of 2' : '• Page 1 of 1'}
          </div>
        </div>

        {/* ================= PAGE 2 (If multi-page) ================= */}
        {isMultiPage && (
          <div className="tpi-page-sheet tpi-print-viewport doc-page-2 doc-page-break" style={{ marginTop: '2rem' }}>
            <div>
              {/* Checkpoints Continued Table */}
              <table className="doc-checklist-table" style={{ marginTop: '4px' }}>
                <thead>
                  <tr>
                    <th className="sno-col">S. No.</th>
                    <th className="check-col">Inspection Checkpoint</th>
                    <th className="result-col">Result (OK / NOT OK / N/A)</th>
                    <th className="remarks-col">Remarks</th>
                  </tr>
                </thead>
                <tbody>
                  {page2Checkpoints.map((cp, idx) => {
                    const resStr = (cp.result || 'OK').toLowerCase();
                    const isNotOk = resStr === 'not ok' || resStr === 'not-ok' || resStr === 'notok';
                    const isOk = resStr === 'ok';
                    const displayRes = isNotOk ? 'Not ok' : isOk ? 'ok' : (cp.result || 'ok');
                    const displayRem = cp.remarks ? cp.remarks : (isOk ? '---' : '---');

                    return (
                      <tr key={cp.sNo || idx + 25}>
                        <td className="sno-col">{cp.sNo || idx + 25}</td>
                        <td className="check-col">{cp.checkpoint}</td>
                        <td className={`result-col ${isNotOk ? 'doc-res-not-ok' : isOk ? 'doc-res-ok' : ''}`}>
                          {displayRes}
                        </td>
                        <td className={`remarks-col ${isNotOk ? 'doc-remark-not-ok' : ''}`}>
                          {displayRem}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>

              {/* Overall Assessment */}
              <div className="doc-section-heading" style={{ marginTop: '10px' }}>
                OVERALL INSPECTION ASSESSMENT
              </div>
              <div className="doc-assessment-box">
                <div className="doc-assessment-row" style={{ padding: '6px 8px', borderBottom: '1px solid #000000', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
                    <strong>Overall Status</strong>
                    <span className="doc-checkbox-group">
                      <label className="doc-checkbox-label">
                        <span className="doc-checkbox-box">{isAcceptable ? '☑' : '☐'}</span> ACCEPTABLE
                      </label>
                      <label className="doc-checkbox-label">
                        <span className="doc-checkbox-box">{isNotAcceptable ? '☑' : '☐'}</span> NOT ACCEPTABLE
                      </label>
                      <label className="doc-checkbox-label">
                        <span className="doc-checkbox-box">{isConditional ? '☑' : '☐'}</span> CONDITIONAL
                      </label>
                    </span>
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <strong>Next Inspection Due</strong>
                    <span>{inspection.nextInspectionDue || 'NA'}</span>
                  </div>
                </div>
                <div className="doc-assessment-row" style={{ padding: '5px 8px', display: 'flex', alignItems: 'flex-start' }}>
                  <strong style={{ minWidth: '130px' }}>Additional Remarks</strong>
                  <span style={{ fontWeight: 700, color: (isConditional || hasNotOk) ? '#dc2626' : '#1e293b' }}>
                    {inspection.additionalRemarks || '(Engine, Cabin, Battery) Door Locking issues, Self Starting issue,'}
                  </span>
                </div>
              </div>

              {/* Defect / Remark Photos Gallery */}
              {defectPhotos && defectPhotos.length > 0 && (
                <div className="doc-defects-section" style={{ marginTop: '10px' }}>
                  <div className="doc-defects-title">
                    Remarks: The following defects were observed during inspection. Refer to the image below
                  </div>
                  <div className="doc-defects-grid">
                    {defectPhotos.map((item, idx) => (
                      <div key={idx} className="doc-defect-card">
                        <div className="doc-defect-img-wrap">
                          <img src={item.photo} alt={item.caption || `Defect ${idx + 1}`} className="doc-defect-img" />
                        </div>
                        <div className="doc-defect-caption">{item.caption || `Defect ${idx + 1}`}</div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Sign-Off Dual Box */}
              <table className="doc-signoff-table" style={{ marginTop: '12px' }}>
                <thead>
                  <tr>
                    <th style={{ width: '50%' }}>SITE AUTHORIZED PERSON</th>
                    <th style={{ width: '50%' }}>INSPECTED BY - EAZYWORLD EHS ENGINEERING PVT LTD</th>
                  </tr>
                </thead>
                <tbody>
                  <tr>
                    <td>
                      <div style={{ fontSize: '7.5pt', lineHeight: 1.45 }}>
                        <div><strong>Name / Designation:</strong> {inspection.siteAuthorizedPerson?.name || 'Mr. Sainedh - P&M / Mr.Siraj Khan - EHS'}</div>
                        <div style={{ marginTop: '12px' }}><strong>Signature &amp; Date:</strong> {inspection.inspectionDate || '10/11/2026'}</div>
                        <div style={{ marginTop: '8px', color: '#64748b', fontSize: '7pt' }}>Company Seal (if applicable):</div>
                      </div>
                    </td>
                    <td>
                      <div style={{ fontSize: '7.5pt', lineHeight: 1.45 }}>
                        <div><strong>Inspector Name / Designation:</strong> {inspection.inspector?.name || 'Mr. R.Vinoth'} / {inspection.inspector?.designation || 'Competent Person'}</div>
                        <div style={{ marginTop: '12px' }}><strong>Signature &amp; Date:</strong> {inspection.inspectionDate || '10/11/2026'}</div>
                        <div style={{ marginTop: '8px', color: '#64748b', fontSize: '7pt' }}>Eazyworld Seal / Authorization:</div>
                      </div>
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>

            {/* Page 2 Footer */}
            <div className="doc-controlled-footer">
              Controlled Document | EAZYWORLD EHS ENGINEERING PRIVATE LIMITED | {inspection.documentTitle} | Rev. {inspection.revision || '00'} • Page 2 of 2
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default InspectionCertificateModal;
