// 1. CONFIG (PASTE YOUR FIREBASE DATA HERE)
const firebaseConfig = {
    apiKey: "YOUR_API_KEY",
    authDomain: "your-app.firebaseapp.com",
    projectId: "your-app-id",
    storageBucket: "your-app.appspot.com",
    messagingSenderId: "...",
    appId: "..."
};

// 2. INIT
let db = null;
let storage = null;
let useFirebase = false;

try {
    if (typeof firebase !== "undefined" && firebaseConfig.apiKey && firebaseConfig.apiKey !== "YOUR_API_KEY" && firebaseConfig.projectId !== "your-app-id") {
        firebase.initializeApp(firebaseConfig);
        db = firebase.firestore();
        storage = firebase.storage();
        useFirebase = true;
    }
} catch (err) {
    console.warn("Firebase initialization skipped or failed:", err.message);
    useFirebase = false;
}

const sidra = window.sidra || window.Sidra || {
    init: () => {},
    authenticate: async () => ({ user: { username: "Guest" } }),
    createPayment: async () => {}
};

try {
    if (sidra && typeof sidra.init === "function") {
        sidra.init({ version: "2.0", sandbox: true });
    }
} catch (e) {
    console.warn("Sidra init error:", e);
}

let user = "Guest";
let items = [];

const DEFAULT_ITEMS = [
    {
        id: "item-1",
        title: "Handmade Kaftan & Traditional Suit",
        price: 45.00,
        type: "goods",
        seller: "AliaTailor",
        img: "https://images.unsplash.com/photo-1594938298603-c8148c4dae35?w=600&auto=format&fit=crop&q=80",
        desc: "Custom bespoke tailoring with premium cotton fabric."
    },
    {
        id: "item-2",
        title: "Modern Designer Abaya",
        price: 60.00,
        type: "goods",
        seller: "FatimaDesigns",
        img: "https://images.unsplash.com/photo-1585487000160-6ebcfceb0d03?w=600&auto=format&fit=crop&q=80",
        desc: "Elegant hand-embroidered abaya with silk accents."
    },
    {
        id: "item-3",
        title: "Commercial Tailoring Shop Unit",
        price: 12500.00,
        type: "property",
        seller: "KanoRealty",
        img: "https://images.unsplash.com/photo-1513694203232-719a280e022f?w=600&auto=format&fit=crop&q=80",
        desc: "Prime retail space ready for boutique or tailoring studio."
    },
    {
        id: "item-4",
        title: "Bespoke 3-Piece Tuxedo",
        price: 85.00,
        type: "goods",
        seller: "AliaTailor",
        img: "https://images.unsplash.com/photo-1507679799987-c73779587ccf?w=600&auto=format&fit=crop&q=80",
        desc: "Italian wool tailored to your exact measurements."
    },
    {
        id: "item-5",
        title: "Fashion Studio & Atelier Space",
        price: 8200.00,
        type: "property",
        seller: "UrbanSpaces",
        img: "https://images.unsplash.com/photo-1497366216548-37526070297c?w=600&auto=format&fit=crop&q=80",
        desc: "Spacious studio with cutting tables, fitting rooms, and storage."
    }
];

function loadLocalItems() {
    try {
        const saved = localStorage.getItem("tailor_listings");
        if (saved) {
            items = JSON.parse(saved);
        } else {
            items = [...DEFAULT_ITEMS];
            localStorage.setItem("tailor_listings", JSON.stringify(items));
        }
    } catch (e) {
        items = [...DEFAULT_ITEMS];
    }
    render(items);
    renderDash();
}

function saveLocalItems() {
    try {
        localStorage.setItem("tailor_listings", JSON.stringify(items));
    } catch (e) {
        console.warn("Could not save to localStorage:", e);
    }
}

// 3. AUTH & LOAD
async function start() {
    try {
        if (sidra && typeof sidra.authenticate === "function") {
            const res = await sidra.authenticate(['username'], (p) => console.log(p));
            if (res && res.user && res.user.username) {
                user = res.user.username;
            }
        }
    } catch (e) {
        console.log("Standard Browser Mode");
    }

    const userDisplay = document.getElementById('user-display');
    if (userDisplay) {
        userDisplay.innerText = `👤 ${user}`;
    }

    if (useFirebase && db) {
        try {
            db.collection("listings").orderBy("createdAt", "desc").onSnapshot(
                snap => {
                    items = snap.docs.map(doc => ({ id: doc.id, ...doc.data() }));
                    render(items);
                    renderDash();
                },
                err => {
                    console.warn("Firestore snapshot error, falling back to local data:", err);
                    loadLocalItems();
                }
            );
        } catch (e) {
            loadLocalItems();
        }
    } else {
        loadLocalItems();
    }
}

// 4. MARKET LOGIC
function render(data) {
    const grid = document.getElementById('app-grid');
    if (!grid) return;
    if (!data || data.length === 0) {
        grid.innerHTML = '<p style="grid-column: 1/-1; text-align: center; color: #777; padding: 40px 0;">No items found matching your criteria.</p>';
        return;
    }
    grid.innerHTML = data.map(i => `
        <div class="card">
            <img src="${i.img}" class="card-img" onerror="this.src='https://images.unsplash.com/photo-1594938298603-c8148c4dae35?w=500'">
            <div class="card-content">
                <small>${(i.type || 'goods').toUpperCase()}</small>
                <h3 style="margin:5px 0">${i.title}</h3>
                <div class="price">${i.price} sidra</div>
                ${i.desc ? `<p style="font-size:0.85rem; color:#666; margin:8px 0;">${i.desc}</p>` : ''}
                <button class="btn-buy" onclick="buy('${i.price}', '${escapeHtml(i.title)}')">Pay with sidra</button>
                <button class="btn-chat" onclick="contact('${escapeHtml(i.seller || 'Seller')}')">Contact Seller (@${i.seller || 'Seller'})</button>
            </div>
        </div>
    `).join('');
}

function renderDash() {
    const el = document.getElementById('user-listings');
    if (!el) return;
    const userItems = items.filter(i => i.seller === user || user === "Guest");
    if (userItems.length === 0) {
        el.innerHTML = '<p style="text-align:center; color:#777; padding:20px;">No listings yet. Post your first item!</p>';
        return;
    }
    el.innerHTML = userItems.map(i => `
        <div style="display:flex; justify-content:space-between; align-items:center; padding:12px 0; border-bottom:1px solid #eee;">
            <div style="display:flex; align-items:center; gap:12px;">
                <img src="${i.img}" style="width:50px; height:50px; object-fit:cover; border-radius:6px;" onerror="this.src='https://images.unsplash.com/photo-1594938298603-c8148c4dae35?w=100'">
                <div>
                    <strong style="display:block; font-size:0.95rem;">${i.title}</strong>
                    <span style="font-size:0.85rem; color:var(--sidra); font-weight:bold;">${i.price} sidra</span>
                </div>
            </div>
            <span style="font-size:0.75rem; background:#eee; padding:4px 8px; border-radius:10px; text-transform:uppercase;">${i.type}</span>
        </div>
    `).join('');
}

function escapeHtml(str) {
    if (!str) return '';
    return String(str).replace(/'/g, "\\'").replace(/"/g, '&quot;');
}

// 5. SELLING (GALLERY UPLOAD)
function preview(e) {
    const file = e.target.files && e.target.files[0];
    if (!file) return;
    const r = new FileReader();
    r.onload = () => {
        const o = document.getElementById('pPreview');
        o.src = r.result;
        o.style.display = 'block';
    };
    r.readAsDataURL(file);
}

document.getElementById('postForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    const btn = document.getElementById('submitBtn');
    const fileInput = document.getElementById('pFile');
    const file = fileInput.files && fileInput.files[0];
    btn.disabled = true;
    btn.innerText = "Uploading...";

    const title = document.getElementById('pTitle').value;
    const price = parseFloat(document.getElementById('pPrice').value);
    const type = document.getElementById('pType').value;
    const desc = document.getElementById('pDesc').value;

    try {
        let url = "";

        if (useFirebase && storage && db) {
            const ref = storage.ref(`items/${Date.now()}_${file.name}`);
            const snap = await ref.put(file);
            url = await snap.ref.getDownloadURL();

            await db.collection("listings").add({
                title,
                price,
                type,
                desc,
                img: url,
                seller: user,
                createdAt: firebase.firestore.FieldValue.serverTimestamp()
            });
        } else {
            // Read local file as Data URL
            if (file) {
                url = await new Promise((resolve) => {
                    const reader = new FileReader();
                    reader.onload = () => resolve(reader.result);
                    reader.onerror = () => resolve("https://images.unsplash.com/photo-1594938298603-c8148c4dae35?w=500");
                    reader.readAsDataURL(file);
                });
            } else {
                url = "https://images.unsplash.com/photo-1594938298603-c8148c4dae35?w=500";
            }

            const newItem = {
                id: "item-" + Date.now(),
                title,
                price,
                type,
                desc,
                img: url,
                seller: user,
                createdAt: new Date().toISOString()
            };

            items.unshift(newItem);
            saveLocalItems();
            render(items);
            renderDash();
        }

        alert("Item Listed Successfully!");
        toggleModal('postModal');
        e.target.reset();
        document.getElementById('pPreview').style.display = 'none';
    } catch (err) {
        console.error("Listing error:", err);
        alert(err.message || "Failed to publish item");
    } finally {
        btn.disabled = false;
        btn.innerText = "Publish to Market";
    }
});

// 6. BUYING & CHAT
async function buy(amt, name) {
    const client = window.sidra || window.Sidra;
    try {
        if (client && typeof client.createPayment === "function") {
            await client.createPayment(
                { amount: parseFloat(amt), memo: `Buy ${name}`, metadata: { item: name } },
                {
                    onReadyForServerApproval: (id) => console.log("Approval ready:", id),
                    onReadyForServerCompletion: (id, tx) => alert("Payment Confirmed!"),
                    onCancel: (id) => console.log("Cancelled:", id),
                    onError: (e) => alert("Payment Error: " + (e.message || e))
                }
            );
            return;
        }
        alert(`Payment of ${amt} sidra for "${name}" initiated.\n(Please open in Sidra Browser for on-chain signing).`);
    } catch (e) {
        alert("Please use the Sidra Browser for payments.");
    }
}

function contact(seller) {
    const url = `https://sidrachat.com/chat/${encodeURIComponent(seller)}`;
    window.open(url, '_blank', 'noopener,noreferrer');
}

// UI Helpers
function toggleModal(id) {
    const m = document.getElementById(id);
    if (!m) return;
    m.style.display = m.style.display === "block" ? "none" : "block";
}

function handleSearch() {
    const q = document.getElementById('searchInput').value.toLowerCase().trim();
    if (!q) {
        render(items);
        return;
    }
    render(items.filter(i => (i.title && i.title.toLowerCase().includes(q)) || (i.desc && i.desc.toLowerCase().includes(q))));
}

function filterItems(t) {
    // Update active tab styling
    document.querySelectorAll('.tab').forEach(tab => tab.classList.remove('active'));
    if (event && event.target && event.target.classList) {
        event.target.classList.add('active');
    }
    render(t === 'all' ? items : items.filter(i => i.type === t));
}

// Start application
start();