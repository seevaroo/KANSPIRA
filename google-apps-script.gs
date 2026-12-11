/**
 * KANSPIRA — Backend Google Sheets (Google Apps Script)
 * SMK Negeri 20 Jakarta
 *
 * Fitur:
 * - Tab "Aspirasi" untuk data aktif (<= 30 hari)
 * - Tab "Arsip" otomatis memindahkan data > 30 hari agar sheet utama tetap ringan
 * - Status Verifikasi ("Terverifikasi / Sudah Dievaluasi" vs "Belum Dievaluasi") + Waktu Verifikasi
 *
 * CARA PASANG / UPDATE:
 * 1. Buka Google Spreadsheet -> Ekstensi -> Apps Script.
 * 2. Tempel seluruh isi file ini dan Simpan (Ctrl+S).
 * 3. Klik "Deploy" -> "Manage deployments" -> ikon Pensil (Edit)
 *    -> Version: "New version" -> Execute as: "Me" -> Who has access: "Anyone" -> Deploy.
 */

const SHEET_NAME = 'Aspirasi';
const ARCHIVE_SHEET_NAME = 'Arsip';
const ARCHIVE_DAYS = 30;
const HEADERS = [
  'ID',
  'Waktu Kirim',
  'Jurusan',
  'Pengirim',
  'Anonim',
  'Waktu Kejadian',
  'Kategori Favorit',
  'Kebersihan (1-5)',
  'Harga (1-5)',
  'Cita Rasa (1-5)',
  'Layanan (1-5)',
  'Keluhan',
  'Usulan Menu',
  'Catatan',
  'Status Verifikasi',
  'Waktu Verifikasi'
];

function getOrCreateSheet(name) {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  let sheet = ss.getSheetByName(name);
  if (!sheet) {
    sheet = ss.insertSheet(name);
  }
  if (sheet.getLastRow() === 0) {
    sheet.appendRow(HEADERS);
    const headerRange = sheet.getRange(1, 1, 1, HEADERS.length);
    headerRange
      .setFontWeight('bold')
      .setBackground('#fde047')
      .setFontColor('#111111')
      .setHorizontalAlignment('center');
    sheet.setFrozenRows(1);
    sheet.autoResizeColumns(1, HEADERS.length);
  }
  return sheet;
}

function jsonResponse(payload) {
  return ContentService
    .createTextOutput(JSON.stringify(payload))
    .setMimeType(ContentService.MimeType.JSON);
}

function parseTimestamp(val) {
  if (val instanceof Date) return val.getTime();
  if (typeof val === 'number') return val;
  const parsed = Date.parse(String(val || ''));
  return Number.isNaN(parsed) ? null : parsed;
}

function isEvaluatedValue(val) {
  const s = String(val || '').toLowerCase();
  return val === true || s === 'true' || s === 'sudah' || s.indexOf('terverifikasi') !== -1 || s.indexOf('sudah dievaluasi') !== -1;
}

function styleStatusCell(cell, isVerified) {
  cell
    .setFontWeight('bold')
    .setHorizontalAlignment('center')
    .setBackground(isVerified ? '#bbf7d0' : '#fef08a')
    .setFontColor('#111111');
}

function archiveOldRows() {
  const activeSheet = getOrCreateSheet(SHEET_NAME);
  const values = activeSheet.getDataRange().getValues();
  if (values.length <= 1) return;

  const cutoff = Date.now() - ARCHIVE_DAYS * 24 * 60 * 60 * 1000;
  const rowsToArchive = [];
  const rowIndicesToDelete = [];

  for (let i = 1; i < values.length; i++) {
    const ts = parseTimestamp(values[i][1]);
    if (ts && ts < cutoff) {
      rowsToArchive.push(values[i]);
      rowIndicesToDelete.push(i + 1);
    }
  }

  if (rowsToArchive.length === 0) return;

  const archiveSheet = getOrCreateSheet(ARCHIVE_SHEET_NAME);
  rowsToArchive.forEach((row) => {
    archiveSheet.appendRow(row);
    const lastRow = archiveSheet.getLastRow();
    archiveSheet.getRange(lastRow, 2).setNumberFormat('dd/mm/yyyy hh:mm');
    styleStatusCell(archiveSheet.getRange(lastRow, 15), isEvaluatedValue(row[14]));
  });

  // Delete from bottom to top so row indices stay accurate
  for (let i = rowIndicesToDelete.length - 1; i >= 0; i--) {
    activeSheet.deleteRow(rowIndicesToDelete[i]);
  }
}

function mapRowsFromSheet(sheet) {
  const values = sheet.getDataRange().getValues();
  if (values.length <= 1) return [];

  const parseList = (val) =>
    String(val || '')
      .split('|')
      .map((s) => s.trim())
      .filter(Boolean);

  return values.slice(1).map((row) => ({
    id: String(row[0] || ''),
    createdAt: parseTimestamp(row[1]) || Date.now(),
    major: String(row[2] || ''),
    authorName: String(row[3] || 'Anonim'),
    anonymous: row[4] === true || String(row[4]).toLowerCase() === 'true' || String(row[4]).toLowerCase() === 'ya',
    time: String(row[5] || ''),
    categories: parseList(row[6]),
    ratings: {
      cleanliness: Number(row[7] || 0),
      price: Number(row[8] || 0),
      taste: Number(row[9] || 0),
      service: Number(row[10] || 0)
    },
    complaints: parseList(row[11]),
    menuSuggestion: String(row[12] || ''),
    notes: String(row[13] || ''),
    evaluated: isEvaluatedValue(row[14]),
    evaluatedAt: parseTimestamp(row[15])
  }));
}

function doGet() {
  try {
    archiveOldRows();
    const activeSheet = getOrCreateSheet(SHEET_NAME);
    const archiveSheet = getOrCreateSheet(ARCHIVE_SHEET_NAME);
    const rows = [...mapRowsFromSheet(activeSheet), ...mapRowsFromSheet(archiveSheet)];
    rows.sort((a, b) => b.createdAt - a.createdAt);
    return jsonResponse({ ok: true, data: rows });
  } catch (err) {
    return jsonResponse({ ok: false, error: err.message });
  }
}

function doPost(e) {
  try {
    const body = JSON.parse(e.postData.contents || '{}');
    const action = body.action || 'create';
    const sheet = getOrCreateSheet(SHEET_NAME);

    if (action === 'create' && body.entry) {
      const item = body.entry;
      const dateObj = new Date(Number(item.createdAt || Date.now()));
      const isVerified = Boolean(item.evaluated);
      sheet.appendRow([
        item.id,
        dateObj,
        item.major,
        item.authorName || 'Anonim',
        item.anonymous ? 'Ya' : 'Tidak',
        item.time,
        (item.categories || []).join(' | '),
        Number(item.ratings?.cleanliness || 0),
        Number(item.ratings?.price || 0),
        Number(item.ratings?.taste || 0),
        Number(item.ratings?.service || 0),
        (item.complaints || []).join(' | '),
        item.menuSuggestion || '',
        item.notes || '',
        isVerified ? 'Terverifikasi / Sudah Dievaluasi' : 'Belum Dievaluasi',
        isVerified ? new Date() : '-'
      ]);
      const lastRow = sheet.getLastRow();
      sheet.getRange(lastRow, 2).setNumberFormat('dd/mm/yyyy hh:mm');
      styleStatusCell(sheet.getRange(lastRow, 15), isVerified);
      return jsonResponse({ ok: true, action: 'create', id: item.id });
    }

    if (action === 'toggleEvaluated' && body.id) {
      const sheets = [getOrCreateSheet(SHEET_NAME), getOrCreateSheet(ARCHIVE_SHEET_NAME)];
      for (let s = 0; s < sheets.length; s++) {
        const targetSheet = sheets[s];
        const values = targetSheet.getDataRange().getValues();
        for (let i = 1; i < values.length; i++) {
          if (String(values[i][0]) === String(body.id)) {
            const nextVal = Boolean(body.evaluated);
            const rowNum = i + 1;
            const statusCell = targetSheet.getRange(rowNum, 15);
            statusCell.setValue(nextVal ? 'Terverifikasi / Sudah Dievaluasi' : 'Belum Dievaluasi');
            styleStatusCell(statusCell, nextVal);

            const timeCell = targetSheet.getRange(rowNum, 16);
            if (nextVal) {
              timeCell.setValue(new Date(Number(body.evaluatedAt || Date.now())));
              timeCell.setNumberFormat('dd/mm/yyyy hh:mm');
            } else {
              timeCell.setValue('-');
            }
            return jsonResponse({ ok: true, action: 'toggleEvaluated', evaluated: nextVal });
          }
        }
      }
      return jsonResponse({ ok: false, error: 'Entry not found' });
    }

    if (action === 'clearAll') {
      [getOrCreateSheet(SHEET_NAME), getOrCreateSheet(ARCHIVE_SHEET_NAME)].forEach((targetSheet) => {
        const lastRow = targetSheet.getLastRow();
        if (lastRow > 1) {
          targetSheet.deleteRows(2, lastRow - 1);
        }
      });
      return jsonResponse({ ok: true, action: 'clearAll' });
    }

    return jsonResponse({ ok: false, error: 'Unknown action' });
  } catch (err) {
    return jsonResponse({ ok: false, error: err.message });
  }
}
