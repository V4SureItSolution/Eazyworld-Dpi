import React, { useEffect } from 'react';
import { FileText, Printer, X } from 'lucide-react';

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

  return (
    <div className="tpi-modal-overlay" style={{ alignItems: 'flex-start', overflowY: 'auto' }}>
      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', width: '100%', margin: '2rem 0' }}>
        {/* Toolbar */}
        <div className="tpi-print-toolbar">
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <FileText size={20} color="#584bf7" />
            <span style={{ fontWeight: 700, fontSize: '0.95rem', color: '#1e293b' }}>
              1:1 Controlled ISO Inspection Report Preview ({inspection.documentNo || inspection.inspectionCode})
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

        {/* A4 Sheet Replica */}
        <div className="tpi-page-sheet tpi-print-viewport">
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
              Controlled Document | EAZYWORLD EHS ENGINEERING PRIVATE LIMITED | {inspection.documentTitle} | Rev. {inspection.revision || '00'}
            </div>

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
                  <td className="val-cell">{inspection.effectiveDate || '01/01/2026'}</td>
                </tr>
                <tr>
                  <td className="label-cell">Site Location</td>
                  <td className="val-cell">{inspection.siteLocation || '—'}</td>
                  <td className="label-cell">Inspection Date</td>
                  <td className="val-cell">{inspection.inspectionDate || '—'}</td>
                </tr>
              </tbody>
            </table>

            {/* Particulars Heading */}
            <div className="doc-section-heading">EQUIPMENT / INSPECTION PARTICULARS</div>
            <table className="doc-particulars-table">
              <tbody>
                <tr>
                  <td className="p-label">Name & address of Customer</td>
                  <td className="p-val">{inspection.customerName} {inspection.customerAddress ? `— ${inspection.customerAddress}` : ''}</td>
                </tr>
                <tr>
                  <td className="p-label">Make & Model</td>
                  <td className="p-val">{inspection.makeAndModel || 'N/A'}</td>
                </tr>
                <tr>
                  <td className="p-label">ID No. / Serial No / Asset Code</td>
                  <td className="p-val"><strong>{inspection.assetCode || '—'}</strong></td>
                </tr>
                {inspection.particulars &&
                  Object.entries(inspection.particulars).map(([k, val]) => (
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
              CONDITION OF THE EQUIPMENT &amp; SAFETY CHECKPOINTS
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
                {(inspection.checkpoints || []).map((cp, idx) => (
                  <tr key={cp.sNo || idx}>
                    <td className="sno-col">{cp.sNo || idx + 1}</td>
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
                      {cp.result || 'OK'}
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
                    [{inspection.overallStatus === 'ACCEPTABLE' ? '✔' : ' '}] ACCEPTABLE &nbsp;&nbsp;
                    [{inspection.overallStatus === 'NOT ACCEPTABLE' ? '✔' : ' '}] NOT ACCEPTABLE &nbsp;&nbsp;
                    [{inspection.overallStatus === 'CONDITIONAL' ? '✔' : ' '}] CONDITIONAL
                  </span>
                </div>
                <div>
                  <strong>Next Inspection Due: </strong>
                  <span>{inspection.nextInspectionDue || 'Within 12 Months'}</span>
                </div>
              </div>
              {inspection.additionalRemarks && (
                <div style={{ padding: '4px 8px', fontSize: '7.5pt' }}>
                  <strong>Additional Remarks: </strong> {inspection.additionalRemarks}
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
                      <div><strong>Name / Designation:</strong> {inspection.siteAuthorizedPerson?.name || '—'} / {inspection.siteAuthorizedPerson?.designation || 'Site Incharge'}</div>
                      <div style={{ marginTop: '24px' }}><strong>Signature & Date:</strong> _______________________</div>
                    </div>
                  </td>
                  <td>
                    <div style={{ fontSize: '7.5pt', lineHeight: 1.4 }}>
                      <div><strong>Inspector:</strong> {inspection.inspector?.name || 'EazyWorld Inspector'} ({inspection.inspector?.designation || 'Senior TPI Engineer'})</div>
                      <div style={{ marginTop: '24px' }}><strong>Signature & Date:</strong> _______________________</div>
                    </div>
                  </td>
                </tr>
              </tbody>
            </table>
          </div>

          {/* Footer */}
          <div className="doc-controlled-footer">
            EazyWorld EHS Engineering Private Limited &bull; ISO 9001:2015 &amp; OHSAS Certified Inspection Agency &bull; Page 1 of 1
          </div>
        </div>
      </div>
    </div>
  );
};

export default InspectionCertificateModal;

