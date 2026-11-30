(function () {
    'use strict';

    var LAB_COUNT = 10;     // jumlah lab
    var PC_PER_LAB = 40;    // jumlah komputer per lab

    /* Opsional: isi dengan URL (mis. Google Apps Script) agar laporan dari
       form dikirim ke spreadsheet. Kosong = laporan hanya disimpan di
       browser pengirim (localStorage). */
    var FORM_ENDPOINT = '';

    /* Hanya tulis komputer yang BERMASALAH. Komputer yang tidak ditulis
       otomatis berstatus "baik".
       status: 'diperbaiki' (kuning) atau 'rusak' (merah)
       CONTOH DATA — ganti dengan kondisi sebenarnya.                    */
    var PC_ISSUES = {
        1:  { 7:  { status: 'rusak',      note: 'Monitor tidak menyala.' },
              23: { status: 'diperbaiki', note: 'Penggantian RAM oleh teknisi.' },
              38: { status: 'rusak',      note: 'Keyboard tidak terbaca.' } },
        2:  { 4:  { status: 'diperbaiki', note: 'Instal ulang sistem operasi.' } },
        3:  { },
        4:  { 12: { status: 'rusak',      note: 'Tidak bisa masuk ke sistem (booting).' },
              13: { status: 'rusak',      note: 'Layar berkedip dan mati sendiri.' },
              29: { status: 'diperbaiki', note: 'Pembersihan dan penggantian kipas.' } },
        5:  { 2:  { status: 'rusak',      note: 'Mouse tidak berfungsi.' },
              33: { status: 'diperbaiki', note: 'Pemasangan ulang kabel jaringan.' } },
        6:  { 18: { status: 'rusak',      note: 'Komputer mati mendadak saat dipakai.' } },
        7:  { 9:  { status: 'diperbaiki', note: 'Penggantian power supply.' },
              10: { status: 'diperbaiki', note: 'Penggantian power supply.' } },
        8:  { 40: { status: 'rusak',      note: 'Port USB tidak berfungsi.' } },
        9:  { 16: { status: 'diperbaiki', note: 'Pemeriksaan hard disk.' },
              24: { status: 'rusak',      note: 'Tidak ada tampilan di monitor.' },
              31: { status: 'rusak',      note: 'Sangat lambat dan sering hang.' } },
        10: { 5:  { status: 'diperbaiki', note: 'Pembaruan sistem dan driver.' } }
    };

    var STATUS = {
        baik: {
            label: 'Baik',
            note: function (n) { return 'Komputer ' + n + ' dalam keadaan baik dan siap untuk digunakan.'; }
        },
        diperbaiki: {
            label: 'Sedang diperbaiki',
            note: function (n) { return 'Komputer ' + n + ' sedang ditangani teknisi. Pakai komputer lain dulu.'; }
        },
        rusak: {
            label: 'Rusak',
            note: function (n) { return 'Komputer ' + n + ' sedang rusak dan belum bisa digunakan.'; }
        }
    };

    /* ---------- Penyimpanan (localStorage) ----------
       kik_pc_overrides : kondisi komputer yang diubah (admin / laporan diterima)
       kik_laporan      : semua laporan yang masuk                          */
    var KEY_OVERRIDES = 'kik_pc_overrides';
    var KEY_REPORTS = 'kik_laporan';

    function readJSON(key, fallback) {
        try {
            var v = JSON.parse(localStorage.getItem(key));
            return v == null ? fallback : v;
        } catch (e) { return fallback; }
    }
    function writeJSON(key, value) {
        try { localStorage.setItem(key, JSON.stringify(value)); return true; }
        catch (e) { return false; }
    }

    function readOverrides() { return readJSON(KEY_OVERRIDES, {}); }

    function getPc(lab, n) {
        var issue = (PC_ISSUES[lab] || {})[n];
        var overrides = readOverrides();
        var custom = overrides[lab + '-' + n];
        var status = custom ? custom.status : (issue ? issue.status : 'baik');
        var note = custom ? (custom.note || '') : (issue && issue.note ? issue.note : '');
        return {
            lab: lab,
            n: n,
            status: status,
            label: STATUS[status].label,
            note: STATUS[status].note(n) + (note ? ' ' + note : '')
        };
    }

    function setPc(lab, n, status, note) {
        var overrides = readOverrides();
        overrides[lab + '-' + n] = { status: status, note: note || '' };
        return writeJSON(KEY_OVERRIDES, overrides);
    }

    function getReports() { return readJSON(KEY_REPORTS, []); }

    function saveReports(reports) { return writeJSON(KEY_REPORTS, reports); }

    function addReport(report) {
        var all = getReports();
        all.push(report);
        return writeJSON(KEY_REPORTS, all);
    }

    /* ---------- Laporan -> kondisi komputer ----------
       Menunggu / Ditolak : tidak mengubah kondisi komputer
       Diterima           : Parah/Sedang -> rusak, Ringan -> sedang diperbaiki
       Diproses           : sedang diperbaiki
       Selesai            : baik
       Jika laporan dikembalikan ke Menunggu/Ditolak, kondisi komputer
       dikembalikan seperti sebelum laporan diterima.                     */
    var REPORT_STATUSES = ['Menunggu', 'Diterima', 'Diproses', 'Selesai', 'Ditolak'];
    var ACTIVE = { Diterima: 1, Diproses: 1, Selesai: 1 };

    function reportLocation(r) {
        var lab = parseInt(String(r.lab).replace(/\D/g, ''), 10);
        var n = parseInt(r.nomorKomputer, 10);
        if (!(lab >= 1 && lab <= LAB_COUNT) || !(n >= 1 && n <= PC_PER_LAB)) return null;
        return { lab: lab, n: n, key: lab + '-' + n };
    }

    function pcStatusFor(report, reportStatus) {
        if (reportStatus === 'Selesai') return 'baik';
        if (reportStatus === 'Diproses') return 'diperbaiki';
        return report.kondisi === 'Ringan' ? 'diperbaiki' : 'rusak';
    }

    function reportNote(report, reportStatus) {
        if (reportStatus === 'Selesai') return 'Perbaikan selesai (laporan ' + report.id + ').';
        var text = String(report.kerusakan || '').replace(/\s+/g, ' ').trim();
        if (text.length > 100) text = text.slice(0, 97) + '...';
        return 'Laporan ' + report.id + ': ' + text;
    }

    /* Mengembalikan { ok, pcChanged, lab, n, pcStatus } atau false jika laporan tidak ada */
    function updateReport(id, status) {
        var reports = getReports();
        var report = reports.find(function (r) { return r.id === id; });
        if (!report || REPORT_STATUSES.indexOf(status) < 0) return false;

        var old = report.statusLaporan || 'Menunggu';
        var loc = reportLocation(report);
        var result = { ok: true, pcChanged: false, lab: loc && loc.lab, n: loc && loc.n, pcStatus: null };

        if (loc) {
            var overrides = readOverrides();
            if (ACTIVE[status]) {
                if (!ACTIVE[old]) {                       // baru diterima: simpan kondisi sebelumnya
                    report.prevSaved = true;
                    report.prev = overrides[loc.key] || null;
                }
                var st = pcStatusFor(report, status);
                overrides[loc.key] = { status: st, note: reportNote(report, status), reportId: report.id };
                result.pcChanged = true; result.pcStatus = st;
            } else if (ACTIVE[old] && report.prevSaved) { // dibatalkan: pulihkan bila belum diubah pihak lain
                var cur = overrides[loc.key];
                if (cur && cur.reportId === report.id) {
                    if (report.prev) overrides[loc.key] = report.prev; else delete overrides[loc.key];
                    result.pcChanged = true;
                    result.pcStatus = getPcStatusFrom(loc.lab, loc.n, overrides);
                }
                report.prevSaved = false;
                delete report.prev;
            }
            if (!writeJSON(KEY_OVERRIDES, overrides)) return false;
        }

        report.statusLaporan = status;
        report.diperbaruiPada = new Date().toISOString();
        if (!saveReports(reports)) return false;
        return result;
    }

    function getPcStatusFrom(lab, n, overrides) {
        var custom = overrides[lab + '-' + n];
        if (custom) return custom.status;
        var issue = (PC_ISSUES[lab] || {})[n];
        return issue ? issue.status : 'baik';
    }

    function labSummary(lab) {
        var s = { baik: 0, diperbaiki: 0, rusak: 0, total: PC_PER_LAB };
        for (var n = 1; n <= PC_PER_LAB; n++) { s[getPc(lab, n).status]++; }
        return s;
    }

    function totalSummary() {
        var t = { baik: 0, diperbaiki: 0, rusak: 0, total: 0 };
        for (var l = 1; l <= LAB_COUNT; l++) {
            var s = labSummary(l);
            t.baik += s.baik; t.diperbaiki += s.diperbaiki; t.rusak += s.rusak; t.total += s.total;
        }
        return t;
    }

    window.KIK = {
        LAB_COUNT: LAB_COUNT,
        PC_PER_LAB: PC_PER_LAB,
        FORM_ENDPOINT: FORM_ENDPOINT,
        STATUS: STATUS,
        getPc: getPc,
        setPc: setPc,
        getReports: getReports,
        saveReports: saveReports,
        addReport: addReport,
        REPORT_STATUSES: REPORT_STATUSES,
        STORAGE_KEYS: [KEY_OVERRIDES, KEY_REPORTS],
        updateReport: updateReport,
        labSummary: labSummary,
        totalSummary: totalSummary
    };
})();
