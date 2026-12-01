import React from 'react';
import { ShieldCheck, Printer, Download, ExternalLink } from 'lucide-react';
import { downloadCSV } from '../utils/exportCsv';

const SEARCH_FIELDS = [
  'batch_no',
  'package',
  'site',
  'description',
  'equipment_serial_number',
  'certificate_number',
  'remarks',
  'inspection_date',
  'due_date'
];

/** Filter flat TPI inspection records by keyword across key fields. */
export function filterTpiRecords(records, searchTerm) {
  const q = (searchTerm || '').toLowerCase().trim();
  if (!q) return records;
  return records.filter((rec) =>
    SEARCH_FIELDS.some((field) => rec[field] && String(rec[field]).toLowerCase().includes(q))
  );
}

/** Export filtered TPI inspection records to a CSV file. */
export function exportTpiRecordsCSV(records, filenamePrefix) {
  const rows = records.map((r, idx) => ({
    '#': idx + 1,
    'Inspection Date': r.inspection_date || '—',
    'Due Date': r.due_date || '—',
    'Batch No.': r.batch_no || '—',
    'Package': r.package || '—',
    'Site': r.site || '—',
    'Description': r.description || '—',
    'Equipment Serial No.': r.equipment_serial_number || '—',
    'Quantity': r.quantity || '—',
    'Certificate No.': r.certificate_number || '—',
    'Certification Link': r.certification_link || '—',
    'Remarks': r.remarks || '—'
  }));
  downloadCSV(rows, filenamePrefix);
}

/** Shared table view for TPI Inspection module records inside Overall and Consolidated reports. */
const TpiRecordsReportTable = ({ records, loading, onExportCSV, cardClassName = 'tpi-card', cardStyle }) => (
  <div className={cardClassName} style={cardStyle}>
    <div className="tpi-card-header">
      <h2 className="tpi-card-title">
        <ShieldCheck size={20} color="#584bf7" />
        <span>TPI Inspection ({records.length})</span>
      </h2>
      <span className="tpi-badge-doc">TPI Inspection</span>
    </div>

    <div className="tpi-table-container" style={{ paddingBottom: '14px', overflowX: 'auto' }}>
      <table className="tpi-check-table">
        <thead>
          <tr>
            <th style={{ width: '45px', textAlign: 'center' }}>#</th>
            <th>INSPECTION DATE</th>
            <th>DUE DATE</th>
            <th>BATCH NO.</th>
            <th>PACKAGE</th>
            <th>SITE</th>
            <th>DESCRIPTION</th>
            <th style={{ textAlign: 'center' }}>EQUIPMENT SERIAL NO.</th>
            <th style={{ textAlign: 'center' }}>QTY</th>
            <th>CERT. NO.</th>
            <th>REMARKS</th>
            <th style={{ textAlign: 'center' }}>ACTIONS</th>
          </tr>
        </thead>
        <tbody>
          {loading ? (
            <tr>
              <td colSpan="12" style={{ textAlign: 'center', padding: '2.5rem', color: '#6b7280' }}>
                Loading TPI inspection reports...
              </td>
            </tr>
          ) : records.length === 0 ? (
            <tr>
              <td colSpan="12" style={{ textAlign: 'center', padding: '2.5rem', color: '#6b7280' }}>
                No TPI inspection records found.
              </td>
            </tr>
          ) : (
            records.map((rec, idx) => (
              <tr key={rec.id || idx}>
                <td style={{ textAlign: 'center', fontWeight: 600, color: '#6b7280', width: '45px' }}>
                  {idx + 1}
                </td>
                <td style={{ color: '#374151', fontSize: '0.825rem', whiteSpace: 'nowrap' }}>
                  {rec.inspection_date || '—'}
                </td>
                <td style={{ color: '#374151', fontSize: '0.825rem', whiteSpace: 'nowrap' }}>
                  {rec.due_date || '—'}
                </td>
                <td>
                  <span style={{ fontWeight: 700, color: '#1e3a8a' }}>{rec.batch_no || '—'}</span>
                </td>
                <td style={{ fontWeight: 600, color: '#374151' }}>{rec.package || '—'}</td>
                <td style={{ color: '#6b7280' }}>{rec.site || '—'}</td>
                <td style={{ maxWidth: '220px', wordBreak: 'break-word' }}>{rec.description || '—'}</td>
                <td style={{ textAlign: 'center' }}>
                  <code style={{ background: '#f1f5f9', padding: '2px 6px', borderRadius: '4px', fontSize: '0.8rem', color: '#334155' }}>
                    {rec.equipment_serial_number || '—'}
                  </code>
                </td>
                <td style={{ textAlign: 'center' }}>{rec.quantity || '—'}</td>
                <td style={{ fontSize: '0.82rem' }}>{rec.certificate_number || '—'}</td>
                <td style={{ color: '#6b7280', fontSize: '0.82rem', maxWidth: '160px', wordBreak: 'break-word' }}>
                  {rec.remarks || '—'}
                </td>
                <td style={{ textAlign: 'center', whiteSpace: 'nowrap' }}>
                  <div style={{ display: 'flex', gap: '6px', justifyContent: 'center' }}>
                    {rec.certification_link && (
                      <a
                        href={rec.certification_link}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="tpi-btn tpi-btn-secondary"
                        style={{ padding: '5px 8px' }}
                        title="Open Certificate"
                      >
                        <ExternalLink size={15} color="#16a34a" />
                      </a>
                    )}
                    <button
                      type="button"
                      className="tpi-btn tpi-btn-secondary"
                      style={{ padding: '5px 8px' }}
                      title="Print Report"
                      onClick={() => window.print()}
                    >
                      <Printer size={15} color="#2563eb" />
                    </button>
                    <button
                      type="button"
                      className="tpi-btn tpi-btn-secondary"
                      style={{ padding: '5px 8px' }}
                      title="Download CSV"
                      onClick={onExportCSV}
                    >
                      <Download size={15} color="#4b5563" />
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
);

export default TpiRecordsReportTable;
