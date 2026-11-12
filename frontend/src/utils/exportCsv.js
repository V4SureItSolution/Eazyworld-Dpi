/**
 * Utility to export an array of JavaScript objects to a clean downloadable CSV file.
 * Automatically formats headers, escapes commas, quotes, and newlines.
 */
export const downloadCSV = (data, filename = 'report') => {
  if (!Array.isArray(data) || data.length === 0) {
    alert('No data available to export.');
    return;
  }

  const keys = Object.keys(data[0]);
  const headerRow = keys.map((key) => `"${key}"`).join(',');

  const rows = data.map((item) => {
    return keys
      .map((key) => {
        let val = item[key];
        if (val === null || val === undefined) val = '';
        if (typeof val === 'object') val = JSON.stringify(val);
        const str = String(val).replace(/"/g, '""');
        return `"${str}"`;
      })
      .join(',');
  });

  const csvContent = [headerRow, ...rows].join('\r\n');
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.setAttribute('href', url);
  link.setAttribute('download', `${filename}.csv`);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
};

