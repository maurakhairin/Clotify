// --- VARIABEL GLOBAL ---
let currentUser = null;
let historyData = [];
let currentResult = {};
let isViewingHistory = false; // Flag bedakan mode "Simpan Baru" atau "Lihat Riwayat"

// --- INISIALISASI SAAT HALAMAN DIMUAT ---
document.addEventListener("DOMContentLoaded", () => {
    initTheme();
    checkLogin();
});

// --- SISTEM LOGIN & LOGOUT ---
function checkLogin() {
    const savedUser = localStorage.getItem('clothify_user');
    if (savedUser) {
        currentUser = savedUser;
        document.getElementById('user-greeting').innerText = `Selamat datang kembali, ${currentUser}!`;
        
        // Load data riwayat
        const savedHistory = localStorage.getItem('clothify_history_' + currentUser);
        if (savedHistory) historyData = JSON.parse(savedHistory);
        
        showApp();

        // Cek Panduan Pertama Kali
        if (!localStorage.getItem('clothify_guide_seen_' + currentUser)) {
            openGuide();
            localStorage.setItem('clothify_guide_seen_' + currentUser, 'true');
        }
    } else {
        document.getElementById('login-screen').classList.add('active');
        document.getElementById('main-app').style.display = 'none';
    }
}

function handleLogin() {
    const username = document.getElementById('username-input').value.trim();
    if (username === "") {
        alert("Mohon masukkan nama Anda!");
        return;
    }
    localStorage.setItem('clothify_user', username);
    checkLogin(); // Reload status
}

function handleLogout() {
    localStorage.removeItem('clothify_user');
    currentUser = null;
    historyData = [];
    document.getElementById('login-screen').classList.add('active');
    document.getElementById('main-app').style.display = 'none';
    document.getElementById('username-input').value = '';
}

function showApp() {
    document.getElementById('login-screen').classList.remove('active');
    document.getElementById('main-app').style.display = 'flex';
    document.getElementById('nav-dashboard').click(); // Langsung buka dashboard
}

// --- DARK MODE THEME ---
function initTheme() {
    const savedTheme = localStorage.getItem('clothify_theme');
    if (savedTheme === 'dark') {
        document.documentElement.setAttribute('data-theme', 'dark');
        document.getElementById('theme-icon').className = 'fa-solid fa-sun';
    }
}

function toggleTheme() {
    const html = document.documentElement;
    const icon = document.getElementById('theme-icon');
    if (html.getAttribute('data-theme') === 'dark') {
        html.removeAttribute('data-theme');
        icon.className = 'fa-solid fa-moon';
        localStorage.setItem('clothify_theme', 'light');
    } else {
        html.setAttribute('data-theme', 'dark');
        icon.className = 'fa-solid fa-sun';
        localStorage.setItem('clothify_theme', 'dark');
    }
    // Redraw canvas jika sedang di halaman result
    if (document.getElementById('result').classList.contains('active') && currentResult.jenisKode) {
        drawRealisticCloth(currentResult.jenisKode, currentResult.bahu, currentResult.dada, currentResult.lengan, currentResult.panjang);
    }
}

// --- FUNGSI UI & NAVIGASI ---
function toggleSidebar() {
    document.getElementById('main-sidebar').classList.toggle('collapsed');
}

function openGuide() { document.getElementById('guideModal').classList.add('show'); }
function closeGuide() { document.getElementById('guideModal').classList.remove('show'); }

window.addEventListener('click', function(e) {
    const modal = document.getElementById('guideModal');
    if (e.target === modal) closeGuide();
});

function showView(viewId, el) {
    document.querySelectorAll('.view').forEach(view => view.classList.remove('active'));
    document.getElementById(viewId).classList.add('active');
    
    // Update Menu Active (hanya jika elemen dipassing)
    if(el) {
        document.querySelectorAll('.menu-item').forEach(item => item.classList.remove('active'));
        el.classList.add('active');
    }

    const titles = { 
        'dashboard': 'Dashboard', 
        'input-form': 'Desain Geometri', 
        'history-view': 'Riwayat Penggunaan',
        'result': 'Hasil Analisis', 
        'about-info': 'Informasi Project' 
    };
    document.getElementById('page-title').innerText = titles[viewId] || 'Clothify';

    if (viewId === 'dashboard') renderDashboardHistory();
    if (viewId === 'history-view') renderFullHistory();
}

function openInputForm() {
    // Kosongkan form sebelumnya
    document.getElementById('val-bahu').value = '';
    document.getElementById('val-dada').value = '';
    document.getElementById('val-lengan').value = '';
    document.getElementById('val-panjang').value = '';
    
    // Paksa aktifkan menu Dashboard, tapi pindah view ke Form agar UI nyambung
    document.querySelectorAll('.menu-item').forEach(item => item.classList.remove('active'));
    document.getElementById('nav-dashboard').classList.add('active');
    showView('input-form');
}

// --- LOGIKA KALKULUS ---
function generateDesign() {
    const bahu = parseFloat(document.getElementById('val-bahu').value);
    const dada = parseFloat(document.getElementById('val-dada').value);
    const lengan = parseFloat(document.getElementById('val-lengan').value);
    const panjang = parseFloat(document.getElementById('val-panjang').value);
    const jenis = document.getElementById('val-jenis').value;

    if (!bahu || !dada || !lengan || !panjang) {
        alert("Mohon isi semua data dimensi pakaian!");
        return;
    }

    const luasBadan = 2 * ((dada / 2) * panjang);
    const tebalLengan = bahu * 0.45; 
    const luasLengan = 2 * (tebalLengan * lengan) * 2; 

    const totalLuas = luasBadan + luasLengan;
    const efisiensi = 85; 
    const kainMentah = (totalLuas / (efisiensi/100));
    const panjangKainM = kainMentah / 150; 
    const sisaKain = kainMentah - totalLuas;

    currentResult = {
        id: Date.now(),
        jenis: document.getElementById('val-jenis').options[document.getElementById('val-jenis').selectedIndex].text,
        jenisKode: jenis,
        bahu: bahu, dada: dada, lengan: lengan, panjang: panjang,
        luasBadan: luasBadan, luasLengan: luasLengan, total: totalLuas,
        panjangKain: panjangKainM, sisa: sisaKain, efisiensi: efisiensi
    };

    isViewingHistory = false;
    displayResultUI();
}

function displayResultUI() {
    document.getElementById('res-jenis').innerText = currentResult.jenis;
    document.getElementById('res-badan').innerText = currentResult.luasBadan.toLocaleString('id-ID') + " cm²";
    document.getElementById('res-lengan').innerText = currentResult.luasLengan.toLocaleString('id-ID') + " cm²";
    document.getElementById('res-total').innerText = currentResult.total.toLocaleString('id-ID') + " cm²";
    document.getElementById('res-panjangkain').innerText = (currentResult.panjangKain / 100).toFixed(2) + " meter";
    document.getElementById('res-sisa').innerText = currentResult.sisa.toLocaleString('id-ID') + " cm²";
    document.getElementById('res-efisiensi').innerText = currentResult.efisiensi + "%";

    // Modifikasi Tombol di halaman Result berdasarkan konteks (Baru vs Lihat Riwayat)
    const actionBox = document.getElementById('result-action-buttons');
    if (isViewingHistory) {
        actionBox.innerHTML = `<button class="btn btn-outline" onclick="showView('history-view')"><i class="fa-solid fa-arrow-left"></i> Kembali ke Riwayat</button>`;
    } else {
        actionBox.innerHTML = `
            <button class="btn btn-outline" onclick="showView('input-form')"><i class="fa-solid fa-arrow-rotate-left"></i> Edit Ulang</button>
            <button class="btn btn-primary" onclick="saveDesign()"><i class="fa-solid fa-floppy-disk"></i> Simpan Hasil</button>
        `;
    }

    showView('result');
    drawRealisticCloth(currentResult.jenisKode, currentResult.bahu, currentResult.dada, currentResult.lengan, currentResult.panjang);
}

// --- CANVAS 2D REALISTIS ---
function drawRealisticCloth(jenis, bahu, dada, lengan, panjang) {
    const canvas = document.getElementById('clothCanvas');
    const ctx = canvas.getContext('2d');
    const cw = canvas.width;
    const ch = canvas.height;
    ctx.clearRect(0, 0, cw, ch);

    const maxDim = Math.max(panjang, dada, bahu + lengan*2);
    const scale = (ch * 0.75) / maxDim;

    const cx = cw / 2;
    const cy = ch * 0.15; 

    const sBahu = (bahu / 2) * scale;
    const sDada = (dada / 4) * scale; 
    const sPanjang = panjang * scale;
    const sLengan = lengan * scale;
    const kerung = sPanjang * 0.3; 

    ctx.beginPath();
    ctx.moveTo(cx - sBahu * 0.4, cy); 
    ctx.quadraticCurveTo(cx - sBahu*0.8, cy + 5, cx - sBahu, cy + 15); 
    ctx.lineTo(cx - sBahu - sLengan, cy + 30); 
    ctx.lineTo(cx - sBahu - sLengan + 10, cy + 30 + kerung*0.8); 
    ctx.quadraticCurveTo(cx - sDada, cy + kerung, cx - sDada, cy + kerung + 15); 
    ctx.lineTo(cx - sDada, cy + sPanjang); 
    ctx.quadraticCurveTo(cx, cy + sPanjang + 10, cx + sDada, cy + sPanjang); 
    ctx.lineTo(cx + sDada, cy + kerung + 15); 
    ctx.quadraticCurveTo(cx + sDada, cy + kerung, cx + sBahu + sLengan - 10, cy + 30 + kerung*0.8); 
    ctx.lineTo(cx + sBahu + sLengan, cy + 30); 
    ctx.lineTo(cx + sBahu, cy + 15); 
    ctx.quadraticCurveTo(cx + sBahu*0.8, cy + 5, cx + sBahu * 0.4, cy); 
    
    if (jenis === 'kemeja' || jenis === 'jas') {
        ctx.lineTo(cx, cy + (jenis === 'jas' ? sPanjang*0.5 : sPanjang*0.15)); 
    } else {
        ctx.quadraticCurveTo(cx, cy + 30, cx - sBahu * 0.4, cy); 
    }
    ctx.closePath();
    ctx.save();
    ctx.clip(); 

    if (jenis === 'kemeja') {
        ctx.fillStyle = '#1e293b'; 
        ctx.fillRect(0, 0, cw, ch);
        ctx.fillStyle = 'rgba(255,255,255,0.9)';
        for (let i = 0; i < cw; i += 15) { ctx.fillRect(i, 0, 3, ch); }
    } else if (jenis === 'kaos') {
        ctx.fillStyle = '#7f1d1d'; 
        ctx.fillRect(0, 0, cw, ch);
        ctx.fillStyle = 'rgba(255,255,255,0.7)';
        for (let i = 0; i < 200; i++) {
            ctx.beginPath();
            ctx.arc(Math.random() * cw, Math.random() * ch, Math.random() * 2, 0, Math.PI * 2);
            ctx.fill();
        }
    } else if (jenis === 'jas') {
        ctx.fillStyle = '#78350f'; 
        ctx.fillRect(0, 0, cw, ch);
        ctx.fillStyle = '#f8fafc';
        ctx.beginPath();
        ctx.moveTo(cx - sBahu*0.3, cy);
        ctx.lineTo(cx + sBahu*0.3, cy);
        ctx.lineTo(cx, cy + sPanjang*0.48);
        ctx.fill();
    }

    const shadowGrad = ctx.createLinearGradient(cx - sDada, 0, cx + sDada, 0);
    shadowGrad.addColorStop(0, "rgba(0,0,0,0.4)");
    shadowGrad.addColorStop(0.15, "rgba(0,0,0,0)");
    shadowGrad.addColorStop(0.5, "rgba(255,255,255,0.1)"); 
    shadowGrad.addColorStop(0.85, "rgba(0,0,0,0)");
    shadowGrad.addColorStop(1, "rgba(0,0,0,0.4)");
    ctx.fillStyle = shadowGrad;
    ctx.fillRect(0, 0, cw, ch);

    const armpitGradL = ctx.createRadialGradient(cx - sDada, cy + kerung, 0, cx - sDada, cy + kerung, sDada*0.5);
    armpitGradL.addColorStop(0, "rgba(0,0,0,0.5)");
    armpitGradL.addColorStop(1, "transparent");
    ctx.fillStyle = armpitGradL;
    ctx.fillRect(0, 0, cw, ch);

    const armpitGradR = ctx.createRadialGradient(cx + sDada, cy + kerung, 0, cx + sDada, cy + kerung, sDada*0.5);
    armpitGradR.addColorStop(0, "rgba(0,0,0,0.5)");
    armpitGradR.addColorStop(1, "transparent");
    ctx.fillStyle = armpitGradR;
    ctx.fillRect(0, 0, cw, ch);

    ctx.restore(); 

    // Stroke Color (Berdasarkan tema gelap/terang)
    const isDark = document.documentElement.getAttribute('data-theme') === 'dark';
    ctx.lineWidth = 1.5;
    ctx.strokeStyle = isDark ? 'rgba(255,255,255,0.6)' : 'rgba(0,0,0,0.6)';
    ctx.stroke();

    if (jenis === 'kemeja') {
        ctx.beginPath();
        ctx.moveTo(cx, cy + sPanjang*0.15);
        ctx.lineTo(cx, cy + sPanjang);
        ctx.strokeStyle = isDark ? 'rgba(255,255,255,0.4)' : 'rgba(0,0,0,0.4)';
        ctx.stroke();
        
        ctx.fillStyle = '#f1f5f9';
        for (let i = 1; i < 6; i++) {
            ctx.beginPath();
            ctx.arc(cx, cy + sPanjang*0.15 + (i * sPanjang*0.14), 4, 0, Math.PI*2);
            ctx.fill(); 
            ctx.strokeStyle = '#94a3b8';
            ctx.stroke();
        }
    } else if (jenis === 'jas') {
        ctx.strokeStyle = isDark ? 'rgba(255,255,255,0.5)' : 'rgba(0,0,0,0.5)';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(cx - sBahu*0.4, cy);
        ctx.lineTo(cx - sBahu*0.65, cy + sPanjang*0.2);
        ctx.lineTo(cx, cy + sPanjang*0.5);
        ctx.moveTo(cx + sBahu*0.4, cy);
        ctx.lineTo(cx + sBahu*0.65, cy + sPanjang*0.2);
        ctx.lineTo(cx, cy + sPanjang*0.5);
        ctx.moveTo(cx, cy + sPanjang*0.5);
        ctx.lineTo(cx, cy + sPanjang);
        ctx.stroke();

        ctx.fillStyle = '#0f172a';
        ctx.beginPath();
        ctx.arc(cx, cy + sPanjang*0.55, 5, 0, Math.PI*2);
        ctx.fill();
        ctx.beginPath();
        ctx.arc(cx, cy + sPanjang*0.68, 5, 0, Math.PI*2);
        ctx.fill();
    }
}

// --- HISTORY & LOCAL STORAGE LOGIC ---
function saveDesign() {
    historyData.push(currentResult);
    localStorage.setItem('clothify_history_' + currentUser, JSON.stringify(historyData));
    alert("Desain berhasil disimpan ke Riwayat Penggunaan!");
    document.getElementById('nav-dashboard').click(); // Kembali ke dashboard
}

function deleteHistory(id) {
    if(confirm("Yakin ingin menghapus riwayat ini?")) {
        historyData = historyData.filter(item => item.id !== id);
        localStorage.setItem('clothify_history_' + currentUser, JSON.stringify(historyData));
        renderDashboardHistory();
        renderFullHistory();
    }
}

function viewHistoryDetail(id) {
    const item = historyData.find(d => d.id === id);
    if(item) {
        currentResult = item;
        isViewingHistory = true;
        // Pindah view, menu sidebar dihilangkan active-nya untuk fokus di history
        document.querySelectorAll('.menu-item').forEach(m => m.classList.remove('active'));
        document.querySelectorAll('.menu-item')[1].classList.add('active'); // Aktifkan menu Riwayat
        displayResultUI();
    }
}

// Render summary di Dashboard (Tidak bisa diklik untuk buka visualisasi)
function renderDashboardHistory() {
    const list = document.getElementById('dashboard-history-list');
    if (historyData.length === 0) {
        list.innerHTML = `<div class="empty-state"><i class="fa-regular fa-folder-open"></i><p>Belum ada riwayat desain.</p></div>`;
        return;
    }

    list.innerHTML = '';
    // Tampilkan 3 terakhir saja di dashboard
    const recentData = historyData.slice(-3).reverse(); 
    recentData.forEach(item => {
        list.innerHTML += `
            <div class="history-item">
                <div>
                    <strong style="color: var(--primary); font-size: 1.1rem;">${item.jenis.split(' ')[0]}</strong><br>
                    <span style="font-size: 0.85rem; color: var(--text-muted);">
                        Total Kain: ${(item.panjangKain / 100).toFixed(2)}m | Luas: ${item.total.toLocaleString()} cm²
                    </span>
                </div>
                <button class="btn btn-danger" onclick="deleteHistory(${item.id})"><i class="fa-solid fa-trash"></i></button>
            </div>
        `;
    });
}

// Render full di menu Riwayat Penggunaan (Bisa diklik untuk buka visualisasi)
function renderFullHistory() {
    const list = document.getElementById('full-history-list');
    if (historyData.length === 0) {
        list.innerHTML = `<div class="empty-state"><i class="fa-regular fa-folder-open"></i><p>Riwayat kosong.</p></div>`;
        return;
    }

    list.innerHTML = '';
    [...historyData].reverse().forEach(item => {
        list.innerHTML += `
            <div class="history-item">
                <div>
                    <strong style="color: var(--primary); font-size: 1.1rem;">${item.jenis}</strong><br>
                    <span style="font-size: 0.85rem; color: var(--text-muted);">
                        Bahu: ${item.bahu}cm | Dada: ${item.dada}cm | Lengan: ${item.lengan}cm | P. Baju: ${item.panjang}cm
                    </span>
                </div>
                <div class="history-actions">
                    <button class="btn btn-info" onclick="viewHistoryDetail(${item.id})"><i class="fa-solid fa-eye"></i> Lihat Detail</button>
                    <button class="btn btn-danger" onclick="deleteHistory(${item.id})"><i class="fa-solid fa-trash"></i></button>
                </div>
            </div>
        `;
    });
}