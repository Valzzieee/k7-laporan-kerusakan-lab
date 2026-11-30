(function () {
    'use strict';

    var K = window.KIK;
    var page = document.body.getAttribute('data-page');
    var params = new URLSearchParams(window.location.search);

    function $(sel, root) { return (root || document).querySelector(sel); }
    function el(tag, cls, html) {
        var e = document.createElement(tag);
        if (cls) e.className = cls;
        if (html != null) e.innerHTML = html;
        return e;
    }

    var ICON = {
        pc: '<svg viewBox="0 0 64 64" aria-hidden="true"><rect x="4" y="10" width="38" height="26" rx="3.5"/><path d="M23 36v9M13 46h20"/><rect x="42" y="18" width="16" height="34" rx="3.5"/><rect x="46.5" y="23" width="7" height="7" rx="1.5"/><path d="M50 43h.01"/></svg>',
        chevron: '<svg class="lab-chev" viewBox="0 0 24 24" aria-hidden="true"><path d="M9 6l6 6-6 6"/></svg>',
        wrench: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M14.5 6.5a4 4 0 0 0 4.9 4.9L9 21.8a2.4 2.4 0 0 1-3.4-3.4L16 8a4 4 0 0 1-1.5-1.5z"/></svg>',
        cross: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>'
    };



    /* ===== NAVIGASI MOBILE, SKIP LINK, TOAST ===== */
    function initChrome() {
        var main = $('main');
        if (main) {
            if (!main.id) main.id = 'konten';
            var skip = el('a', 'skip-link', 'Lewati ke konten');
            skip.href = '#' + main.id;
            document.body.insertBefore(skip, document.body.firstChild);
        }
        var header = $('.header-in'), nav = $('.nav');
        if (!header || !nav) return;
        nav.id = 'siteNav';
        var btn = el('button', 'nav-toggle', '<span class="bars" aria-hidden="true"></span><span class="sr-only">Menu</span>');
        btn.type = 'button';
        btn.setAttribute('aria-expanded', 'false');
        btn.setAttribute('aria-controls', 'siteNav');
        header.appendChild(btn);
        function set(open) {
            btn.setAttribute('aria-expanded', String(open));
            document.body.classList.toggle('nav-open', open);
        }
        btn.addEventListener('click', function () { set(btn.getAttribute('aria-expanded') !== 'true'); });
        document.addEventListener('keydown', function (e) { if (e.key === 'Escape') set(false); });
        document.addEventListener('click', function (e) { if (!e.target.closest('.header-in')) set(false); });
    }

    /* Jalankan fungsi saat data lab/laporan diubah dari tab lain (event 'storage') */
    function onDataChange(fn) {
        window.addEventListener('storage', function (e) {
            if (e.key === null || K.STORAGE_KEYS.indexOf(e.key) >= 0) fn();
        });
    }

    var toastTimer;
    function toast(msg) {
        var t = $('#toast');
        if (!t) return;
        t.textContent = msg;
        t.classList.add('show');
        clearTimeout(toastTimer);
        toastTimer = setTimeout(function () { t.classList.remove('show'); }, 2600);
    }

    /* ===== AUTENTIKASI SIMULASI =====
       Akun demo: adminlab/admin123 dan pelapor/pelapor123.
       Ini hanya simulasi front-end, bukan keamanan produksi. */
    function currentUser() {
        try { return JSON.parse(sessionStorage.getItem('kik_user') || 'null'); }
        catch (e) { return null; }
    }
    function requireLogin() {
        var user = currentUser();
        if (page === 'aboutus') return true;
        if (!user && page !== 'login') {
            window.location.replace('login.html?next=' + encodeURIComponent(location.pathname.split('/').pop() + location.search));
            return false;
        }
        if (page === 'admin' && user && user.role !== 'admin') {
            window.location.replace('index.html');
            return false;
        }
        if (page === 'form' && user && user.role !== 'pelapor' && user.role !== 'admin') {
            window.location.replace('index.html');
            return false;
        }
        return true;
    }
    function addAccountNav() {
        var user = currentUser();
        var nav = $('.nav');
        if (!nav || !user) return;
        var isAdmin = user.role === 'admin';
        document.body.classList.add(isAdmin ? 'role-admin' : 'role-user');

        if (isAdmin && !nav.querySelector('[href="admin.html"]')) {
            var a = el('a', '', 'Dashboard');
            a.href = 'admin.html';
            // Letakkan Dashboard sebelum menu Tentang agar urutan navbar konsisten.
            var aboutLink = nav.querySelector('[href="aboutus.html"]');
            if (aboutLink) nav.insertBefore(a, aboutLink);
            else nav.appendChild(a);
        }

        /* Menu akun: avatar + dropdown berisi identitas dan tombol Keluar */
        var nama = user.nama || user.username || 'Pengguna';
        var roleLabel = isAdmin ? 'Admin Lab' : 'Pelapor';
        var initials = nama.split(/\s+/).filter(Boolean).slice(0, 2).map(function (w) { return w.charAt(0); }).join('').toUpperCase();

        var box = el('div', 'nav-account');
        var btn = el('button', 'account-btn',
            '<span class="account-avatar" aria-hidden="true"></span><span class="account-name"></span>' +
            '<svg class="account-chev" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 9l6 6 6-6"/></svg>');
        btn.type = 'button';
        btn.setAttribute('aria-expanded', 'false');
        btn.setAttribute('aria-haspopup', 'true');
        btn.setAttribute('aria-controls', 'accountMenu');
        btn.setAttribute('aria-label', 'Menu akun ' + nama);
        btn.querySelector('.account-avatar').textContent = initials;
        btn.querySelector('.account-name').textContent = roleLabel;

        var menu = el('div', 'account-menu', '<div class="account-who"><small>Masuk sebagai</small><strong></strong><span></span></div>');
        menu.id = 'accountMenu';
        menu.querySelector('strong').textContent = nama;
        menu.querySelector('.account-who span').textContent = roleLabel;

        var logout = el('button', 'nav-logout',
            '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4M16 17l5-5-5-5M21 12H9"/></svg><span>Keluar</span>');
        logout.type = 'button';
        logout.addEventListener('click', function () {
            sessionStorage.removeItem('kik_user');
            window.location.href = 'login.html';
        });
        menu.appendChild(logout);
        box.appendChild(btn);
        box.appendChild(menu);
        nav.appendChild(box);

        function setMenu(open) {
            btn.setAttribute('aria-expanded', String(open));
            box.classList.toggle('open', open);
        }
        btn.addEventListener('click', function () { setMenu(btn.getAttribute('aria-expanded') !== 'true'); });
        document.addEventListener('click', function (e) { if (!box.contains(e.target)) setMenu(false); });
        document.addEventListener('keydown', function (e) {
            if (e.key === 'Escape' && box.classList.contains('open')) { setMenu(false); btn.focus(); }
        });
    }

    function initLogin() {
        var form = $('#loginForm');
        var usernameInput = $('#username');
        var passwordInput = $('#password');
        var error = $('#loginError');
        function showLoginError(message) {
            error.textContent = message;
            error.hidden = false;
            error.classList.add('show');
        }
        function clearLoginError() {
            error.textContent = '';
            error.hidden = true;
            error.classList.remove('show');
        }
        if (currentUser()) {
            var existing = currentUser();
            location.replace(existing.role === 'admin' ? 'admin.html' : 'index.html');
            return;
        }
        form.addEventListener('submit', function (e) {
            e.preventDefault();
            var username = usernameInput.value.trim().toLowerCase();
            var password = passwordInput.value;
            clearLoginError();
            usernameInput.removeAttribute('aria-invalid');
            passwordInput.removeAttribute('aria-invalid');

            if (!username) {
                usernameInput.setAttribute('aria-invalid', 'true');
                showLoginError('Nama pengguna wajib diisi.');
                usernameInput.focus();
                return;
            }
            if (!password) {
                passwordInput.setAttribute('aria-invalid', 'true');
                showLoginError('Kata sandi wajib diisi.');
                passwordInput.focus();
                return;
            }
            var accounts = {
                adminlab: { password: 'admin123', role: 'admin', nama: 'Administrator Lab' },
                pelapor: { password: 'pelapor123', role: 'pelapor', nama: 'Pengguna Lab' }
            };
            var account = accounts[username];
            if (!account || account.password !== password) {
                usernameInput.setAttribute('aria-invalid', 'true');
                passwordInput.setAttribute('aria-invalid', 'true');
                showLoginError('Nama pengguna atau kata sandi tidak sesuai.');
                return;
            }
            sessionStorage.setItem('kik_user', JSON.stringify({
                username: username, role: account.role, nama: account.nama
            }));
            var next = new URLSearchParams(location.search).get('next');
            if (account.role === 'admin') location.href = 'admin.html';
            else {
                var destination = null;
                if (next) {
                    try {
                        var target = new URL(next, location.href);
                        if (target.origin === location.origin &&
                            target.pathname !== location.pathname &&
                            !target.pathname.endsWith('/admin.html')) {
                            destination = target.pathname + target.search + target.hash;
                        }
                    } catch (e) {
                        destination = null;
                    }
                }
                location.href = destination || 'index.html';
            }
        });
        var pwBtn = $('#pwToggle');
        if (pwBtn) pwBtn.addEventListener('click', function () {
            var show = passwordInput.type === 'password';
            passwordInput.type = show ? 'text' : 'password';
            pwBtn.setAttribute('aria-pressed', String(show));
            pwBtn.setAttribute('aria-label', show ? 'Sembunyikan kata sandi' : 'Tampilkan kata sandi');
        });
        document.querySelectorAll('.demo-fill').forEach(function (b) {
            b.addEventListener('click', function () {
                usernameInput.value = b.getAttribute('data-u');
                passwordInput.value = b.getAttribute('data-p');
                clearLoginError();
                passwordInput.focus();
            });
        });
        usernameInput.addEventListener('input', clearLoginError);
        passwordInput.addEventListener('input', clearLoginError);
    }

    function initAdmin() {
        var user = currentUser();
        if (!user || user.role !== 'admin') return;
        var labSelect = $('#adminLab');
        var filter = 'all';
        for (var l = 1; l <= K.LAB_COUNT; l++) {
            var option = document.createElement('option');
            option.value = l; option.textContent = 'Lab ' + l; labSelect.appendChild(option);
        }
        var dlg = $('#editDialog');
        var editing = null;

        function renderStats() {
            var t = K.totalSummary();
            var reports = K.getReports();
            var waiting = reports.filter(function (r) { return (r.statusLaporan || 'Menunggu') === 'Menunggu'; }).length;
            var cards = [
                ['warn', waiting, 'Laporan menunggu', 'dari ' + reports.length + ' laporan'],
                ['bad', t.rusak, 'Komputer rusak', 'dari ' + t.total + ' komputer'],
                ['amber', t.diperbaiki, 'Sedang diperbaiki', 'ditangani teknisi'],
                ['ok', t.baik, 'Komputer baik', Math.round(t.baik / t.total * 100) + '% siap pakai']
            ];
            $('#adminStats').innerHTML = cards.map(function (c) {
                return '<div class="stat stat-' + c[0] + '"><span class="stat-num">' + c[1] + '</span><span class="stat-label">' + c[2] + '</span><span class="stat-sub">' + c[3] + '</span></div>';
            }).join('');
        }

        function renderComputers() {
            var lab = Number(labSelect.value);
            var grid = $('#adminComputers');
            grid.innerHTML = '';
            var shown = 0;
            for (var n = 1; n <= K.PC_PER_LAB; n++) {
                var pc = K.getPc(lab, n);
                if (filter === 'issue' && pc.status === 'baik') continue;
                shown++;
                var item = el('button', 'admin-pc');
                item.type = 'button';
                item.setAttribute('data-status', pc.status);
                item.setAttribute('aria-label', 'Komputer ' + n + ', ' + pc.label + '. Ubah kondisi');
                item.innerHTML = '<span class="admin-pc-top"><strong>' + n + '</strong><span class="admin-status status-' + pc.status + '">' + pc.label + '</span></span>';
                item.addEventListener('click', function (number) {
                    return function () { openEdit(lab, number); };
                }(n));
                grid.appendChild(item);
            }
            if (!shown) grid.innerHTML = '<p class="empty">Semua komputer di lab ini dalam kondisi baik.</p>';
            var sum = K.labSummary(lab);
            $('#adminLabSummary').textContent = sum.baik + ' baik · ' + sum.diperbaiki + ' diperbaiki · ' + sum.rusak + ' rusak';
        }

        function openEdit(lab, number) {
            var pc = K.getPc(lab, number);
            editing = { lab: lab, n: number };
            $('#editTitle').textContent = 'Komputer ' + number;
            $('#editSub').textContent = 'Lab ' + lab;
            document.querySelector('input[name="editStatus"][value="' + pc.status + '"]').checked = true;
            $('#editNote').value = '';
            if (typeof dlg.showModal === 'function') dlg.showModal(); else dlg.setAttribute('open', '');
        }
        function closeEdit() { dlg.close(); }
        $('#editClose').addEventListener('click', closeEdit);
        $('#editCancel').addEventListener('click', closeEdit);
        dlg.addEventListener('click', function (e) { if (e.target === dlg) closeEdit(); });
        $('#editForm').addEventListener('submit', function (e) {
            e.preventDefault();
            if (!editing) return;
            var status = document.querySelector('input[name="editStatus"]:checked').value;
            K.setPc(editing.lab, editing.n, status, $('#editNote').value.trim());
            closeEdit();
            renderComputers(); renderStats();
            toast('Komputer ' + editing.n + ' diperbarui: ' + K.STATUS[status].label.toLowerCase());
        });

        /* ----- penampil foto laporan ----- */
        var pdlg = $('#photoDialog'), pcur = { r: null, i: 0 };
        function showPhoto() {
            var f = pcur.r.foto;
            $('#photoImg').src = f[pcur.i];
            $('#photoImg').alt = 'Foto ' + (pcur.i + 1) + ' laporan ' + pcur.r.id;
            $('#photoTitle').textContent = 'Foto ' + (pcur.i + 1) + ' dari ' + f.length;
            $('#photoSub').textContent = pcur.r.id + ' · ' + pcur.r.lab + ' / Komputer ' + pcur.r.nomorKomputer;
            $('#photoPrev').disabled = pcur.i <= 0;
            $('#photoNext').disabled = pcur.i >= f.length - 1;
        }
        function openPhoto(r, i) {
            pcur = { r: r, i: i }; showPhoto();
            if (typeof pdlg.showModal === 'function') pdlg.showModal(); else pdlg.setAttribute('open', '');
        }
        $('#photoOpen').addEventListener('click', function (e) {
            e.preventDefault();   // data: URL diblokir browser di tab baru, jadi dibuka lewat blob
            fetch(pcur.r.foto[pcur.i]).then(function (x) { return x.blob(); }).then(function (bl) {
                window.open(URL.createObjectURL(bl), '_blank');
            });
        });
        $('#photoClose').addEventListener('click', function () { pdlg.close(); });
        pdlg.addEventListener('click', function (e) { if (e.target === pdlg) pdlg.close(); });
        $('#photoPrev').addEventListener('click', function () { if (pcur.i > 0) { pcur.i--; showPhoto(); } });
        $('#photoNext').addEventListener('click', function () { if (pcur.i < pcur.r.foto.length - 1) { pcur.i++; showPhoto(); } });
        pdlg.addEventListener('keydown', function (e) {
            if (e.key === 'ArrowLeft' && pcur.i > 0) { pcur.i--; showPhoto(); }
            if (e.key === 'ArrowRight' && pcur.i < pcur.r.foto.length - 1) { pcur.i++; showPhoto(); }
        });

        function renderReports() {
            var reports = K.getReports();
            var body = $('#adminReports');
            body.innerHTML = '';
            if (!reports.length) {
                body.innerHTML = '<tr class="empty-row"><td colspan="5"><p class="empty">Belum ada laporan yang masuk.</p></td></tr>';
                return;
            }
            reports.slice().reverse().forEach(function (r) {
                var tr = document.createElement('tr');
                var cells = [
                    ['Nomor', r.id],
                    ['Pelapor', r.nama + ' (' + r.kelas + ')'],
                    ['Lokasi', r.lab + ' / Komputer ' + r.nomorKomputer],
                    ['Keluhan', r.kerusakan + (r.kondisi ? ' — ' + r.kondisi : '')]
                ];
                cells.forEach(function (c) {
                    var td = document.createElement('td'); td.setAttribute('data-label', c[0]); td.textContent = c[1]; tr.appendChild(td);
                    if (c[0] === 'Keluhan' && r.foto && r.foto.length) {
                        var strip = el('div', 'thumb-strip');
                        r.foto.forEach(function (src, i) {
                            var tb = el('button', 'thumb');
                            tb.type = 'button';
                            tb.setAttribute('aria-label', 'Buka foto ' + (i + 1) + ' dari ' + r.foto.length + ' untuk laporan ' + r.id);
                            var im = document.createElement('img'); im.src = src; im.alt = '';
                            tb.appendChild(im);
                            tb.addEventListener('click', function () { openPhoto(r, i); });
                            strip.appendChild(tb);
                        });
                        td.appendChild(strip);
                    }
                });
                var td = document.createElement('td');
                td.setAttribute('data-label', 'Status');
                var select = document.createElement('select');
                select.setAttribute('aria-label', 'Status laporan ' + r.id);
                K.REPORT_STATUSES.forEach(function (v) {
                    var op = document.createElement('option'); op.value = v; op.textContent = v; select.appendChild(op);
                });
                select.value = r.statusLaporan || 'Menunggu';
                select.className = 'rep-status rs-' + select.value.toLowerCase();
                select.addEventListener('change', function () {
                    var res = K.updateReport(r.id, select.value);
                    if (!res) {
                        toast('Gagal menyimpan. Penyimpanan browser penuh atau dinonaktifkan.');
                        select.value = r.statusLaporan || 'Menunggu';
                        return;
                    }
                    r.statusLaporan = select.value;
                    select.className = 'rep-status rs-' + select.value.toLowerCase();
                    renderStats(); renderComputers();
                    var msg = 'Status laporan ' + r.id + ': ' + select.value.toLowerCase();
                    if (res.pcChanged) {
                        msg += ' · Lab ' + res.lab + ' komputer ' + res.n + ' kini ' + K.STATUS[res.pcStatus].label.toLowerCase();
                    }
                    toast(msg);
                });
                td.appendChild(select); tr.appendChild(td); body.appendChild(tr);
            });
        }
        document.querySelectorAll('#adminFilter button').forEach(function (b) {
            b.addEventListener('click', function () {
                filter = b.getAttribute('data-f');
                document.querySelectorAll('#adminFilter button').forEach(function (x) { x.setAttribute('aria-pressed', String(x === b)); });
                renderComputers();
            });
        });
        labSelect.addEventListener('change', renderComputers);
        renderStats();
        renderComputers();
        renderReports();
        /* data berubah dari tab lain (mis. laporan baru masuk) -> segarkan tanpa reload */
        onDataChange(function () {
            if (dlg.open || pdlg.open) return;
            renderStats(); renderComputers(); renderReports();
        });
    }

    function pct(n, total) { return (n / total * 100).toFixed(2) + '%'; }

    function bar(s) {
        return '<span class="baik" style="width:' + pct(s.baik, s.total) + '"></span>' +
               '<span class="diperbaiki" style="width:' + pct(s.diperbaiki, s.total) + '"></span>' +
               '<span class="rusak" style="width:' + pct(s.rusak, s.total) + '"></span>';
    }

    function summaryText(s) {
        return s.baik + ' komputer baik, ' + s.diperbaiki + ' sedang diperbaiki, ' + s.rusak + ' rusak';
    }

    /* ==================================================================
       BERANDA
       ================================================================== */
    function initHome() {
        var loader = $('#loading-screen');
        var seen = false;
        try { seen = sessionStorage.getItem('kik_seen') === '1'; } catch (e) {}

        function hideLoader(delay) {
            if (!loader) return;
            setTimeout(function () {
                loader.classList.add('hidden');
                setTimeout(function () { loader.style.display = 'none'; }, 520);
            }, delay);
        }
        if (seen) {
            if (loader) loader.style.display = 'none';
        } else {
            try { sessionStorage.setItem('kik_seen', '1'); } catch (e) {}
            if (document.readyState === 'complete') hideLoader(600);
            else window.addEventListener('load', function () { hideLoader(600); });
        }

        var att = [];
        for (var li = 1; li <= K.LAB_COUNT; li++) {
            var ls = K.labSummary(li);
            if (ls.rusak || ls.diperbaiki) att.push({ lab: li, s: ls, score: ls.rusak * 2 + ls.diperbaiki });
        }
        att.sort(function (x, y) { return y.score - x.score; });
        var attEl = $('#attList');
        if (attEl) {
            attEl.innerHTML = att.length ? att.slice(0, 3).map(function (a) {
                var parts = [];
                if (a.s.rusak) parts.push('<span class="flag rusak"><i></i>' + a.s.rusak + ' rusak</span>');
                if (a.s.diperbaiki) parts.push('<span class="flag diperbaiki"><i></i>' + a.s.diperbaiki + ' diperbaiki</span>');
                return '<li><a href="lab.html?lab=' + a.lab + '"><strong>Lab ' + a.lab + '</strong><span class="att-flags">' + parts.join('') + '</span>' + ICON.chevron + '</a></li>';
            }).join('') : '<li class="att-ok">Semua lab dalam kondisi baik.</li>';
        }

        var t = K.totalSummary();
        $('#summaryBar').innerHTML = bar(t);
        $('#summaryBar').setAttribute('aria-label', 'Dari ' + t.total + ' komputer: ' + summaryText(t));
        $('#summaryLegend').innerHTML =
            '<li><span class="swatch baik"></span><strong>' + t.baik + '</strong> baik</li>' +
            '<li><span class="swatch diperbaiki"></span><strong>' + t.diperbaiki + '</strong> sedang diperbaiki</li>' +
            '<li><span class="swatch rusak"></span><strong>' + t.rusak + '</strong> rusak</li>';
    }

    /* ==================================================================
       DAFTAR LAB
       ================================================================== */
    function initList() {
        var ul = $('#labList');
        ul.innerHTML = '';
        for (var l = 1; l <= K.LAB_COUNT; l++) {
            var s = K.labSummary(l);
            var flags = '';
            if (s.rusak) flags += '<span class="flag rusak"><i></i>' + s.rusak + ' rusak</span>';
            if (s.diperbaiki) flags += '<span class="flag diperbaiki"><i></i>' + s.diperbaiki + ' diperbaiki</span>';
            if (!flags) flags = '<span class="flag baik"><i></i>Semua baik</span>';

            var li = el('li');
            li.innerHTML =
                '<a class="lab-row" href="lab.html?lab=' + l + '" aria-label="Lab ' + l + ': ' + summaryText(s) + '">' +
                    '<span class="lab-ico">' + ICON.pc + '</span>' +
                    '<span class="lab-title"><span class="lab-name">Lab ' + l + '</span><span class="pill ' + (s.rusak >= 2 ? 'pill-bad' : s.rusak ? 'pill-warn' : s.diperbaiki ? 'pill-info' : 'pill-ok') + '">' + (s.rusak >= 2 ? 'Perlu perhatian' : s.rusak ? 'Ada kendala' : s.diperbaiki ? 'Dalam perbaikan' : 'Aman') + '</span></span>' +
                    '<span class="lab-meta"><span class="bar" aria-hidden="true">' + bar(s) + '</span>' +
                    '<span class="lab-flags" aria-hidden="true">' + flags + '</span></span>' +
                    ICON.chevron +
                '</a>';
            ul.appendChild(li);
        }
    }

    /* ==================================================================
       HALAMAN LAB (denah + pop up)
       ================================================================== */
    function initLab() {
        var lab = parseInt(params.get('lab'), 10);
        if (!(lab >= 1 && lab <= K.LAB_COUNT)) { window.location.replace('list.html'); return; }

        document.title = 'Lab ' + lab + ' | SMK Brantas Karangkates';
        $('#labTitle').textContent = 'Lab ' + lab;

        var s = K.labSummary(lab);
        $('#labCount').textContent = K.PC_PER_LAB + ' komputer';

        /* --- filter / legenda --- */
        var filters = $('#filters');
        filters.appendChild(el('div', 'filters-title', 'Arti warna (klik untuk menyorot)'));
        var active = null;
        var defs = [
            ['baik', 'Baik'],
            ['diperbaiki', 'Sedang diperbaiki'],
            ['rusak', 'Rusak']
        ];
        var filterBtns = {};
        defs.forEach(function (d) {
            var b = el('button', 'filter',
                '<span class="swatch ' + d[0] + '"></span>' +
                '<span class="f-label">' + d[1] + '</span>' +
                '<span class="f-num">' + s[d[0]] + '</span>');
            b.type = 'button';
            b.setAttribute('aria-pressed', 'false');
            b.addEventListener('click', function () {
                active = (active === d[0]) ? null : d[0];
                applyFilter();
            });
            filterBtns[d[0]] = b;
            filters.appendChild(b);
        });

        function applyFilter() {
            Object.keys(filterBtns).forEach(function (k) {
                filterBtns[k].setAttribute('aria-pressed', String(active === k));
            });
            var seats = document.querySelectorAll('.seat');
            for (var i = 0; i < seats.length; i++) {
                var dim = active && seats[i].getAttribute('data-status') !== active;
                seats[i].classList.toggle('dim', !!dim);
            }
        }

        /* --- pindah antar lab --- */
        var sw = $('#labSwitch');
        function labLink(target, text, prev) {
            var a = el('a', 'btn btn-ghost');
            if (target >= 1 && target <= K.LAB_COUNT) a.href = 'lab.html?lab=' + target;
            else a.setAttribute('aria-disabled', 'true');
            a.textContent = text;
            return a;
        }
        sw.appendChild(labLink(lab - 1, 'Lab ' + (lab - 1)));
        sw.appendChild(labLink(lab + 1, 'Lab ' + (lab + 1)));
        if (lab === 1) sw.firstChild.textContent = 'Lab sebelumnya';
        if (lab === K.LAB_COUNT) sw.lastChild.textContent = 'Lab berikutnya';
        sw.firstChild.insertAdjacentHTML('afterbegin', '←&nbsp;');
        sw.lastChild.insertAdjacentHTML('beforeend', '&nbsp;→');

        /* --- denah: 3 blok sesuai rancangan --- */
        var plan = $('#plan');
        function block(cols, numbers) {
            var b = el('div', 'block');
            b.style.setProperty('--cols', cols);
            numbers.forEach(function (n) { b.appendChild(seat(n)); });
            return b;
        }
        var A = [], B = [], C = [], i;
        for (i = 1; i <= 8; i++) { A.push(i, 17 - i); }          // 1|16, 2|15 ... 8|9
        for (i = 1; i <= 8; i++) { B.push(16 + i, 24 + i); }     // 17|25 ... 24|32
        for (i = 1; i <= 8; i++) { C.push(32 + i); }             // 33 ... 40
        plan.appendChild(block(2, A));
        plan.appendChild(block(2, B));
        plan.appendChild(block(1, C));

        var order = 0;
        function seat(n) {
            var pc = K.getPc(lab, n);
            var b = el('button', 'seat');
            b.type = 'button';
            b.setAttribute('data-n', n);
            b.setAttribute('data-status', pc.status);
            b.setAttribute('aria-haspopup', 'dialog');
            b.setAttribute('aria-label', 'Komputer ' + n + ', ' + pc.label.toLowerCase());
            b.style.setProperty('--i', order++);
            b.innerHTML = '<span>' + n + '</span>' +
                (pc.status === 'diperbaiki' ? '<span class="seat-mark">' + ICON.wrench + '</span>' : '') +
                (pc.status === 'rusak' ? '<span class="seat-mark">' + ICON.cross + '</span>' : '');
            return b;
        }

        /* --- pop up --- */
        var dlg = $('#pcDialog');
        var card = $('#pcCard');
        var current = 1;

        function fill(n) {
            current = n;
            var pc = K.getPc(lab, n);
            card.setAttribute('data-status', pc.status);
            $('#pcTitle').textContent = 'Komputer ' + n;
            $('#pcLab').textContent = 'Lab ' + lab;
            $('#pcStatus').textContent = pc.label;
            $('#pcNote').textContent = pc.note;
            $('#pcPrev').disabled = n <= 1;
            $('#pcNext').disabled = n >= K.PC_PER_LAB;
            $('#pcReport').href = 'form.html?lab=' + lab + '&pc=' + n;
        }

        plan.addEventListener('click', function (e) {
            var b = e.target.closest('.seat');
            if (!b) return;
            fill(parseInt(b.getAttribute('data-n'), 10));
            if (typeof dlg.showModal === 'function') dlg.showModal();
            else dlg.setAttribute('open', '');
        });

        $('#pcClose').addEventListener('click', function () { dlg.close(); });
        dlg.addEventListener('click', function (e) { if (e.target === dlg) dlg.close(); });
        $('#pcPrev').addEventListener('click', function () { if (current > 1) fill(current - 1); });
        $('#pcNext').addEventListener('click', function () { if (current < K.PC_PER_LAB) fill(current + 1); });
        dlg.addEventListener('keydown', function (e) {
            if (e.key === 'ArrowLeft' && current > 1) fill(current - 1);
            if (e.key === 'ArrowRight' && current < K.PC_PER_LAB) fill(current + 1);
        });
    }

    /* ==================================================================
       FORM LAPORAN
       ================================================================== */
    function initForm() {
        var form = $('#laporanForm');
        var main = $('#main-content');
        var success = $('#success-page');
        var selLab = $('#lab');
        var inPc = $('#nomorKomputer');
        var hint = $('#pcHint');
        var errBox = $('#formError');
        var btn = $('#btnSubmit');

        for (var l = 1; l <= K.LAB_COUNT; l++) {
            var o = document.createElement('option');
            o.value = 'Lab ' + l;
            o.textContent = 'Lab ' + l;
            selLab.appendChild(o);
        }

        /* isi otomatis dari pop up: form.html?lab=3&pc=12 */
        var pLab = parseInt(params.get('lab'), 10);
        var pPc = parseInt(params.get('pc'), 10);
        if (pLab >= 1 && pLab <= K.LAB_COUNT) selLab.value = 'Lab ' + pLab;
        if (pPc >= 1 && pPc <= K.PC_PER_LAB) inPc.value = pPc;

        function updateHint() {
            var labNo = parseInt(selLab.value.replace('Lab ', ''), 10);
            var pc = parseInt(inPc.value, 10);
            if (!(labNo >= 1) || !(pc >= 1 && pc <= K.PC_PER_LAB)) { hint.classList.remove('show'); return; }
            var info = K.getPc(labNo, pc);
            hint.setAttribute('data-status', info.status);
            hint.lastChild.textContent = 'Komputer ' + pc + ' di Lab ' + labNo + ' saat ini tercatat: ' + info.label.toLowerCase() + '.';
            hint.classList.add('show');
        }
        selLab.addEventListener('change', updateHint);
        inPc.addEventListener('input', updateHint);
        updateHint();
        onDataChange(updateHint);

        /* ----- foto opsional: dikecilkan lalu disimpan sebagai data URL ----- */
        var MAX_PHOTOS = 3;
        var photos = [];
        var fileIn = $('#foto'), photoList = $('#photoList'), photoErr = $('#photoErr'), photoDrop = $('#photoDrop');

        function photoError(msg) { photoErr.textContent = msg || ''; photoErr.hidden = !msg; }

        function shrink(file) {
            return new Promise(function (resolve, reject) {
                var url = URL.createObjectURL(file);
                var img = new Image();
                img.onload = function () {
                    var max = 960, w = img.naturalWidth, h = img.naturalHeight;
                    var scale = Math.min(1, max / Math.max(w, h));
                    var c = document.createElement('canvas');
                    c.width = Math.round(w * scale); c.height = Math.round(h * scale);
                    var ctx = c.getContext('2d');
                    ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, c.width, c.height);
                    ctx.drawImage(img, 0, 0, c.width, c.height);
                    URL.revokeObjectURL(url);
                    resolve(c.toDataURL('image/jpeg', 0.68));
                };
                img.onerror = function () { URL.revokeObjectURL(url); reject(new Error('bad image')); };
                img.src = url;
            });
        }

        function renderPhotos() {
            photoList.innerHTML = '';
            photos.forEach(function (src, i) {
                var li = el('li', 'photo-item');
                var im = document.createElement('img'); im.src = src; im.alt = 'Foto ' + (i + 1);
                var rm = el('button', 'photo-remove', ICON.cross);
                rm.type = 'button'; rm.setAttribute('aria-label', 'Hapus foto ' + (i + 1));
                rm.addEventListener('click', function () { photos.splice(i, 1); renderPhotos(); photoError(''); });
                li.appendChild(im); li.appendChild(rm); photoList.appendChild(li);
            });
            photoDrop.hidden = photos.length >= MAX_PHOTOS;
        }

        fileIn.addEventListener('change', function () {
            var files = Array.prototype.slice.call(fileIn.files);
            fileIn.value = '';
            photoError('');
            var room = MAX_PHOTOS - photos.length;
            var images = files.filter(function (f) { return /^image\//.test(f.type); });
            var msg = '';
            if (images.length < files.length) msg = 'Hanya file gambar yang bisa dilampirkan.';
            if (images.length > room) { images = images.slice(0, room); msg = 'Maksimal ' + MAX_PHOTOS + ' foto.'; }
            Promise.all(images.map(function (f) {
                return shrink(f).catch(function () { msg = 'Sebagian foto tidak bisa dibaca.'; return null; });
            })).then(function (out) {
                out.forEach(function (d) { if (d) photos.push(d); });
                renderPhotos();
                photoError(msg);
            });
        });

        form.addEventListener('submit', function (e) {
            e.preventDefault();
            errBox.classList.remove('show');

            var data = {};
            new FormData(form).forEach(function (v, k) { data[k] = String(v).trim(); });
            data.id = 'LK-' + Date.now().toString(36).toUpperCase().slice(-6);
            data.waktu = new Date().toISOString();
            data.statusLaporan = 'Menunggu';
            data.foto = photos.slice();

            btn.disabled = true;
            btn.textContent = 'Mengirim...';

            var send = Promise.resolve();
            if (K.FORM_ENDPOINT) {
                send = fetch(K.FORM_ENDPOINT, {
                    method: 'POST',
                    mode: 'no-cors',
                    headers: { 'Content-Type': 'text/plain;charset=utf-8' },
                    body: JSON.stringify(data)
                });
            }

            send.then(function () {
                if (!K.addReport(data)) throw new Error('storage');
                photos = []; renderPhotos(); photoError('');
                showSuccess(data);
            }).catch(function (err) {
                errBox.textContent = (err && err.message === 'storage' && photos.length)
                    ? 'Laporan belum terkirim karena penyimpanan browser penuh. Coba kurangi atau hapus foto, lalu kirim lagi.'
                    : 'Laporan belum terkirim. Periksa koneksi internet dan pengaturan penyimpanan browser, lalu coba lagi.';
                errBox.classList.add('show');
            }).then(function () {
                btn.disabled = false;
                btn.textContent = 'Kirim laporan';
            });
        });

        function showSuccess(d) {
            var r = $('#receipt');
            r.innerHTML = '';
            [['Nomor laporan', d.id], ['Lokasi', d.lab + ', komputer ' + d.nomorKomputer], ['Kondisi', d.kondisi], ['Foto', d.foto && d.foto.length ? d.foto.length + ' foto terlampir' : 'Tanpa foto'], ['Pelapor', d.nama + ' (' + d.kelas + ')']]
                .forEach(function (row) {
                    var div = el('div');
                    div.appendChild(el('dt')).textContent = row[0];
                    div.appendChild(el('dd')).textContent = row[1];
                    r.appendChild(div);
                });
            main.hidden = true;
            success.hidden = false;
            form.reset();
            updateHint();
            window.scrollTo({ top: 0, behavior: 'smooth' });
            $('#successCard').focus({ preventScroll: true });
        }

        $('#btnKembali').addEventListener('click', function (e) {
            e.preventDefault();
            success.hidden = true;
            main.hidden = false;
            window.scrollTo({ top: 0, behavior: 'smooth' });
        });
    }

    /* Halaman beranda, daftar, dan denah lab dimuat ulang otomatis jika data berubah di tab lain */
    if (page === 'home' || page === 'list' || page === 'lab') {
        onDataChange(function () {
            var open = document.querySelector('dialog[open]');
            if (open) open.addEventListener('close', function () { location.reload(); }, { once: true });
            else location.reload();
        });
    }

    initChrome();
    if (page === 'login') initLogin();
    else if (requireLogin()) {
        addAccountNav();
        if (page === 'home') initHome();
        else if (page === 'list') initList();
        else if (page === 'lab') initLab();
        else if (page === 'form') initForm();
        else if (page === 'admin') initAdmin();
    }
})();
