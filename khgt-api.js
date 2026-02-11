"use strict";

const fs = require("fs");
const path = require("path");

const DEFAULT_CSV_PATH = path.join(__dirname, "300thnKHGTtgl.csv");

const MONTH_NAMES_HIJRI = [
  "Muharram",
  "Safar",
  "Rabiul Awal",
  "Rabiul Akhir",
  "Jumadil Awal",
  "Jumadil Akhir",
  "Rajab",
  "Syaban",
  "Ramadan",
  "Syawal",
  "Zulkaidah",
  "Zulhijah",
];

function pad2(value) {
  return String(value).padStart(2, "0");
}

function toIsoDate(year, month, day) {
  return `${year}-${pad2(month)}-${pad2(day)}`;
}

function parseGregorianInput(input) {
  if (input instanceof Date) {
    if (Number.isNaN(input.getTime())) {
      throw new Error("Tanggal Date tidak valid.");
    }
    return {
      year: input.getUTCFullYear(),
      month: input.getUTCMonth() + 1,
      day: input.getUTCDate(),
    };
  }

  if (typeof input === "string") {
    const raw = input.trim();
    const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(raw);
    if (!match) {
      throw new Error("Format tanggal harus YYYY-MM-DD.");
    }
    const year = Number(match[1]);
    const month = Number(match[2]);
    const day = Number(match[3]);
    validateGregorianDate(year, month, day);
    return { year, month, day };
  }

  if (input && typeof input === "object") {
    const year = Number(input.year);
    const month = Number(input.month);
    const day = Number(input.day);
    validateGregorianDate(year, month, day);
    return { year, month, day };
  }

  throw new Error("Input tanggal tidak dikenali. Gunakan Date atau string YYYY-MM-DD.");
}

function validateGregorianDate(year, month, day) {
  if (!Number.isInteger(year) || !Number.isInteger(month) || !Number.isInteger(day)) {
    throw new Error("Tanggal harus bilangan bulat.");
  }
  if (month < 1 || month > 12) {
    throw new Error("Bulan Gregorian harus 1..12.");
  }
  if (day < 1 || day > 31) {
    throw new Error("Hari Gregorian harus 1..31.");
  }

  const test = new Date(Date.UTC(year, month - 1, day));
  const ok =
    test.getUTCFullYear() === year &&
    test.getUTCMonth() + 1 === month &&
    test.getUTCDate() === day;
  if (!ok) {
    throw new Error("Tanggal Gregorian tidak valid.");
  }
}

function gregorianToJulianDay(year, month, day) {
  const a = Math.floor((14 - month) / 12);
  const y = year + 4800 - a;
  const m = month + 12 * a - 3;

  const jdn =
    day +
    Math.floor((153 * m + 2) / 5) +
    365 * y +
    Math.floor(y / 4) -
    Math.floor(y / 100) +
    Math.floor(y / 400) -
    32045;

  // Julian Day pada pukul 00:00 UTC.
  return jdn - 0.5;
}

function julianDayToGregorian(julianDay) {
  // Ambil JDN (hari integer) dari JD.
  let z = Math.floor(julianDay + 0.5);

  const alpha = Math.floor((z - 1867216.25) / 36524.25);
  z = z + 1 + alpha - Math.floor(alpha / 4);

  const b = z + 1524;
  const c = Math.floor((b - 122.1) / 365.25);
  const d = Math.floor(365.25 * c);
  const e = Math.floor((b - d) / 30.6001);

  const day = b - d - Math.floor(30.6001 * e);
  const month = e < 14 ? e - 1 : e - 13;
  const year = month > 2 ? c - 4716 : c - 4715;

  return { year, month, day };
}

function dayOfYear(input) {
  const { year, month, day } = parseGregorianInput(input);
  const current = Date.UTC(year, month - 1, day);
  const first = Date.UTC(year, 0, 1);
  return Math.floor((current - first) / 86400000) + 1;
}

function parseKhgtCsv(csvText) {
  const lines = csvText
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean);

  if (lines.length < 2) {
    throw new Error("CSV kosong atau tidak lengkap.");
  }

  const header = lines[0].split(",").map((h) => h.trim());
  const headerIndex = Object.fromEntries(header.map((h, idx) => [h, idx]));
  const required = ["Tahun", "Bulan", "JD_START_KHGT", "TotalDay"];
  for (const col of required) {
    if (!(col in headerIndex)) {
      throw new Error(`Kolom CSV wajib tidak ditemukan: ${col}`);
    }
  }

  const records = [];

  for (let i = 1; i < lines.length; i += 1) {
    const cols = lines[i].split(",");
    if (cols.length < header.length) {
      continue;
    }

    const hijriYear = Number(cols[headerIndex.Tahun]);
    const hijriMonth = Number(cols[headerIndex.Bulan]);
    const jdStart = Number(cols[headerIndex.JD_START_KHGT]);
    const totalDays = Number(cols[headerIndex.TotalDay]);

    if (
      !Number.isFinite(hijriYear) ||
      !Number.isFinite(hijriMonth) ||
      !Number.isFinite(jdStart) ||
      !Number.isFinite(totalDays)
    ) {
      continue;
    }

    records.push({
      hijriYear,
      hijriMonth,
      jdStart,
      totalDays,
    });
  }

  if (records.length === 0) {
    throw new Error("Tidak ada data kalender KHGT yang valid di CSV.");
  }

  records.sort((a, b) => a.jdStart - b.jdStart);

  let activeYear = null;
  let cumulativeDay = 0;
  for (const item of records) {
    if (item.hijriYear !== activeYear) {
      activeYear = item.hijriYear;
      cumulativeDay = 0;
    }
    item.dayOfYearStart = cumulativeDay + 1;
    cumulativeDay += item.totalDays;
    item.dayOfYearEnd = cumulativeDay;
  }

  return records;
}

function findKhgtRecordByJulianDay(records, julianDay) {
  let left = 0;
  let right = records.length - 1;

  while (left <= right) {
    const mid = left + Math.floor((right - left) / 2);
    const item = records[mid];
    const endExclusive = item.jdStart + item.totalDays;

    if (julianDay < item.jdStart) {
      right = mid - 1;
    } else if (julianDay >= endExclusive) {
      left = mid + 1;
    } else {
      return item;
    }
  }

  return null;
}

class KhgtCalendarApi {
  constructor(records) {
    this.records = records;
    this.minJulianDay = records[0].jdStart;
    const last = records[records.length - 1];
    this.maxJulianDay = last.jdStart + last.totalDays - 1;

    const minDate = julianDayToGregorian(this.minJulianDay);
    const maxDate = julianDayToGregorian(this.maxJulianDay);

    this.range = {
      hijriStartYear: records[0].hijriYear,
      hijriEndYear: last.hijriYear,
      gregorianStart: toIsoDate(minDate.year, minDate.month, minDate.day),
      gregorianEnd: toIsoDate(maxDate.year, maxDate.month, maxDate.day),
    };
  }

  static fromCsvText(csvText) {
    return new KhgtCalendarApi(parseKhgtCsv(csvText));
  }

  static fromCsvFile(csvFilePath = DEFAULT_CSV_PATH) {
    const csvText = fs.readFileSync(csvFilePath, "utf8");
    return new KhgtCalendarApi(parseKhgtCsv(csvText));
  }

  dayOfYear(input) {
    return dayOfYear(input);
  }

  getKhgtHijriByGregorian(input) {
    const { year, month, day } = parseGregorianInput(input);
    const julianDay = gregorianToJulianDay(year, month, day);

    if (julianDay < this.minJulianDay || julianDay > this.maxJulianDay) {
      throw new Error(
        `Tanggal di luar cakupan data KHGT (${this.range.gregorianStart} s/d ${this.range.gregorianEnd}).`
      );
    }

    const record = findKhgtRecordByJulianDay(this.records, julianDay);
    if (!record) {
      throw new Error("Tanggal tidak ditemukan pada data KHGT.");
    }

    const dayInMonth = Math.floor(julianDay - record.jdStart) + 1;
    const hijriDayOfYear = record.dayOfYearStart + dayInMonth - 1;

    return {
      gregorian: {
        year,
        month,
        day,
        date: toIsoDate(year, month, day),
        dayOfYear: dayOfYear({ year, month, day }),
        julianDay,
      },
      hijriKhgt: {
        year: record.hijriYear,
        month: record.hijriMonth,
        monthName: MONTH_NAMES_HIJRI[record.hijriMonth - 1] || `Bulan-${record.hijriMonth}`,
        day: dayInMonth,
        dayOfYear: hijriDayOfYear,
        totalDaysInMonth: record.totalDays,
      },
      source: {
        jdStartKhgt: record.jdStart,
      },
    };
  }
}

module.exports = {
  DEFAULT_CSV_PATH,
  KhgtCalendarApi,
  MONTH_NAMES_HIJRI,
  dayOfYear,
  gregorianToJulianDay,
  julianDayToGregorian,
  parseKhgtCsv,
};
