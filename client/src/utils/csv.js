/** Spreadsheets run text that starts with = + - @ as formulas, and some of this text was typed by strangers. */
const cell = (value) => {
  const text = String(value ?? '');
  const unsafe = typeof value !== 'number' && /^[=+\-@\t\r]/.test(text);
  return `"${(unsafe ? `'${text}` : text).replace(/"/g, '""')}"`;
};

/** columns = ['key', ...]: downloads the rows as a CSV file that Excel opens correctly. */
export const downloadCsv = (name, columns, rows) => {
  const csv = [columns.join(','), ...rows.map((row) => columns.map((c) => cell(row[c])).join(','))].join('\r\n');
  const url = URL.createObjectURL(new Blob(['﻿', csv], { type: 'text/csv;charset=utf-8' }));
  const link = document.createElement('a');
  link.href = url;
  link.download = `${name}.csv`;
  link.click();
  URL.revokeObjectURL(url);
};

/** Text of a CSV file to objects with the column names as keys. Comma, semicolon or tab; quoted cells may hold line breaks. */
export const parseCsv = (text) => {
  const clean = text.replace(/^\uFEFF/, '');
  const firstLine = clean.slice(0, clean.search(/[\r\n]|$/));
  const separator = [',', ';', '\t'].sort((a, b) => firstLine.split(b).length - firstLine.split(a).length)[0];
  const rows = [[]];
  let cellText = '';
  let quoted = false;
  for (let i = 0; i < clean.length; i++) {
    const c = clean[i];
    if (quoted) {
      if (c !== '"') cellText += c;
      else if (clean[i + 1] === '"') { cellText += '"'; i++; } else quoted = false;
    } else if (c === '"') quoted = true;
    else if (c === separator) { rows.at(-1).push(cellText); cellText = ''; } else if (c === '\n') { rows.at(-1).push(cellText); cellText = ''; rows.push([]); } else if (c !== '\r') cellText += c;
  }
  rows.at(-1).push(cellText);
  const [head, ...body] = rows.filter((r) => r.some((v) => v.trim()));
  return (body || []).map((r) => Object.fromEntries(head.map((name, i) => [name.trim(), (r[i] || '').trim()])));
};
