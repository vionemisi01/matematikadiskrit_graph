/**
 * Utilitas perhitungan waktu dan tanggal untuk penjadwalan shift rumah sakit.
 * Menggunakan UTC agar bebas dari pergeseran zona waktu atau DST.
 */

const MS_PER_MINUTE = 60 * 1000;
const MS_PER_HOUR = 60 * MS_PER_MINUTE;
const MS_PER_DAY = 24 * MS_PER_HOUR;

/**
 * Mengubah string tanggal "YYYY-MM-DD" menjadi epoch day integer (UTC).
 */
export function dateToDayIndex(dateStr) {
  const [year, month, day] = dateStr.split('-').map(Number);
  return Math.floor(Date.UTC(year, month - 1, day) / MS_PER_DAY);
}

/**
 * Mengubah string tanggal "YYYY-MM-DD" + waktu "HH:MM" menjadi timestamp ms (UTC).
 */
export function dateTimeToMs(dateStr, timeStr) {
  const [year, month, day] = dateStr.split('-').map(Number);
  const [hour, minute] = timeStr.split(':').map(Number);
  return Date.UTC(year, month - 1, day, hour, minute, 0, 0);
}

/**
 * Membentuk rentang waktu shift { startMs, endMs, crossesMidnight }.
 * Jika end_time <= start_time (misalnya shift Malam 23:00–07:00),
 * maka endMs otomatis ditambah 1 hari (24 jam).
 */
export function parseShiftWindow(dateStr, startTimeStr, endTimeStr) {
  const startMs = dateTimeToMs(dateStr, startTimeStr);
  let endMs = dateTimeToMs(dateStr, endTimeStr);
  const crossesMidnight = endMs <= startMs;
  if (crossesMidnight) {
    endMs += MS_PER_DAY;
  }
  return { startMs, endMs, crossesMidnight };
}

/**
 * Menghitung jeda istirahat dalam jam antara dua rentang waktu shift.
 * Mengembalikan nilai negatif jika kedua shift saling bertumpang tindih (overlap).
 */
export function getRestGapHours(windowA, windowB) {
  if (windowA.startMs < windowB.endMs && windowB.startMs < windowA.endMs) {
    const overlapMs =
      Math.min(windowA.endMs, windowB.endMs) - Math.max(windowA.startMs, windowB.startMs);
    return -(overlapMs / MS_PER_HOUR);
  }
  if (windowA.endMs <= windowB.startMs) {
    return (windowB.startMs - windowA.endMs) / MS_PER_HOUR;
  }
  return (windowA.startMs - windowB.endMs) / MS_PER_HOUR;
}

/**
 * Menentukan apakah dua posisi shift berkonflik (overlap atau jeda < minRestHours).
 */
export function shiftsConflict(windowA, windowB, minRestHours = 11) {
  return getRestGapHours(windowA, windowB) < minRestHours;
}

/**
 * Menghitung jumlah hari kerja berturut-turut maksimum dari daftar tanggal "YYYY-MM-DD".
 */
export function getMaxConsecutiveDays(dates) {
  if (!dates || dates.length === 0) return 0;
  const uniqueDays = Array.from(new Set(dates.map(dateToDayIndex))).sort((a, b) => a - b);
  let maxStreak = 1;
  let currentStreak = 1;
  for (let i = 1; i < uniqueDays.length; i += 1) {
    if (uniqueDays[i] === uniqueDays[i - 1] + 1) {
      currentStreak += 1;
      if (currentStreak > maxStreak) {
        maxStreak = currentStreak;
      }
    } else {
      currentStreak = 1;
    }
  }
  return maxStreak;
}

const MONTH_NAMES_ID = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'Mei',
  'Jun',
  'Jul',
  'Agu',
  'Sep',
  'Okt',
  'Nov',
  'Des',
];

const DAY_NAMES_ID = ['Min', 'Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab'];

/**
 * Memformat "2027-01-04" menjadi "Sen, 4 Jan 2027".
 */
export function formatDateIndo(dateStr) {
  const [year, month, day] = dateStr.split('-').map(Number);
  const dt = new Date(Date.UTC(year, month - 1, day));
  const dayName = DAY_NAMES_ID[dt.getUTCDay()];
  return `${dayName}, ${day} ${MONTH_NAMES_ID[month - 1]} ${year}`;
}

/**
 * Memformat "2027-01-04" menjadi "4 Jan".
 */
export function formatDateShort(dateStr) {
  const [, month, day] = dateStr.split('-').map(Number);
  return `${day} ${MONTH_NAMES_ID[month - 1]}`;
}
