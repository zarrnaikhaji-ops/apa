// ============================================================
// KONFIGURASI FIREBASE
// ============================================================
const firebaseConfig = {
    apiKey: "AIzaSyA4fdJh0kCzSxamNXP-BVnmDNhuPBJ7qag",
    authDomain: "security-gen.firebaseapp.com",
    databaseURL: "https://security-gen-default-rtdb.firebaseio.com",
    projectId: "security-gen",
    storageBucket: "security-gen.firebasestorage.app",
    messagingSenderId: "328454290418",
    appId: "1:328454290418:web:c53685be6fff42180c096b",
    measurementId: "G-KFD2HD71DD"
};

firebase.initializeApp(firebaseConfig);
const database = firebase.database();
const keysRef = database.ref('keys');

// ============================================================
// DOM REFS
// ============================================================
const totalKeysEl = document.getElementById('totalKeys');
const activeKeysEl = document.getElementById('activeKeys');
const bannedKeysEl = document.getElementById('bannedKeys');
const usedKeysEl = document.getElementById('usedKeys');
const keyTableBody = document.getElementById('keyTableBody');

const keyType = document.getElementById('keyType');
const daysGroup = document.getElementById('daysGroup');
const daysValid = document.getElementById('daysValid');
const createKeyBtn = document.getElementById('createKeyBtn');
const newKeyDisplay = document.getElementById('newKeyDisplay');
const newKeyCode = document.getElementById('newKeyCode');
const copyKeyBtn = document.getElementById('copyKeyBtn');

// ============================================================
// SHOW/HIDE DAYS INPUT
// ============================================================
keyType.addEventListener('change', function() {
    if (this.value === 'expired') {
        daysGroup.style.display = 'block';
    } else {
        daysGroup.style.display = 'none';
    }
});

// ============================================================
// LOAD DATA DARI FIREBASE (REAL-TIME)
// ============================================================
function loadData() {
    keysRef.on('value', (snapshot) => {
        const data = snapshot.val();
        if (!data) {
            updateStats({});
            renderTable({});
            return;
        }
        updateStats(data);
        renderTable(data);
    });
}

// ============================================================
// UPDATE STATS
// ============================================================
function updateStats(data) {
    const keys = Object.values(data);
    const total = keys.length;
    const active = keys.filter(k => !k.banned && !k.used).length;
    const banned = keys.filter(k => k.banned).length;
    const used = keys.filter(k => k.used).length;

    totalKeysEl.textContent = total;
    activeKeysEl.textContent = active;
    bannedKeysEl.textContent = banned;
    usedKeysEl.textContent = used;
}

// ============================================================
// RENDER TABLE
// ============================================================
function renderTable(data) {
    const entries = Object.entries(data);
    if (entries.length === 0) {
        keyTableBody.innerHTML = `<tr><td colspan="5" class="text-center">Belum ada key</td></tr>`;
        return;
    }

    let html = '';
    for (const [key, info] of entries) {
        const isBanned = info.banned || false;
        const isUsed = info.used || false;
        const expired = info.expired || 'permanent';
        const isExpired = expired !== 'permanent' && new Date(expired) < new Date();

        let statusClass = 'status-active';
        let statusText = 'ACTIVE';
        if (isBanned) { statusClass = 'status-banned'; statusText = 'BANNED'; }
        else if (isUsed) { statusClass = 'status-used'; statusText = 'USED'; }
        else if (isExpired) { statusClass = 'status-expired'; statusText = 'EXPIRED'; }

        const tipe = info.tipe || 'Permanent';

        html += `
            <tr>
                <td><code class="key-code">${key}</code></td>
                <td>${tipe}</td>
                <td>${expired === 'permanent' ? 'Permanent' : new Date(expired).toLocaleDateString()}</td>
                <td><span class="status ${statusClass}">${statusText}</span></td>
                <td>
                    <button class="btn-ban ${isBanned ? 'unban' : ''}" data-key="${key}" data-action="${isBanned ? 'unban' : 'ban'}">
                        ${isBanned ? 'Unban' : 'Ban'}
                    </button>
                </td>
            </tr>
        `;
    }
    keyTableBody.innerHTML = html;

    document.querySelectorAll('.btn-ban').forEach(btn => {
        btn.addEventListener('click', function() {
            const key = this.dataset.key;
            const action = this.dataset.action;
            toggleBan(key, action);
        });
    });
}

// ============================================================
// BAN / UNBAN KEY
// ============================================================
function toggleBan(key, action) {
    const newStatus = action === 'ban' ? true : false;
    keysRef.child(key).update({ banned: newStatus })
        .then(() => {
            console.log(`✅ Key ${key} ${action}ned`);
        })
        .catch(err => {
            console.error('❌ Gagal update:', err);
            alert('Gagal update key!');
        });
}

// ============================================================
// CREATE KEY (FIXED)
// ============================================================
createKeyBtn.addEventListener('click', function() {
    this.disabled = true;
    this.textContent = 'Loading...';

    const tipe = keyType.value;
    let expired = 'permanent';
    let tipeText = 'Permanent';
    if (tipe === 'expired') {
        const days = parseInt(daysValid.value) || 7;
        const d = new Date();
        d.setDate(d.getDate() + days);
        expired = d.toISOString();
        tipeText = `${days} hari`;
    }

    // Generate random key (16 karakter)
    const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
    let key = '';
    for (let i = 0; i < 16; i++) {
        key += chars.charAt(Math.floor(Math.random() * chars.length));
    }

    const newKey = {
        created: new Date().toISOString(),
        expired: expired,
        tipe: tipeText,
        used: false,
        banned: false
    };

    keysRef.child(key).set(newKey)
        .then(() => {
            newKeyCode.textContent = key;
            newKeyDisplay.style.display = 'flex';
            this.disabled = false;
            this.textContent = 'Generate Key';
            
            // Auto copy ke clipboard
            navigator.clipboard.writeText(key).catch(() => {});
        })
        .catch(err => {
            console.error('❌ Gagal buat key:', err);
            alert('Gagal buat key! Cek koneksi internet dan rules Firebase.');
            this.disabled = false;
            this.textContent = 'Generate Key';
        });
});

// ============================================================
// COPY KEY
// ============================================================
copyKeyBtn.addEventListener('click', function() {
    const text = newKeyCode.textContent;
    navigator.clipboard.writeText(text).then(() => {
        this.textContent = 'Copied!';
        setTimeout(() => this.textContent = 'Copy', 1500);
    }).catch(() => {
        const ta = document.createElement('textarea');
        ta.value = text;
        document.body.appendChild(ta);
        ta.select();
        document.execCommand('copy');
        ta.remove();
        this.textContent = 'Copied!';
        setTimeout(() => this.textContent = 'Copy', 1500);
    });
});

// ============================================================
// INIT
// ============================================================
loadData();
console.log('✅ VOLZ KEYGEN LOADED');