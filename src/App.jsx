import { useState, useEffect } from "react";

const STATUS = {
  OVERDUE: "overdue",
  TODAY: "today",
  SOON: "soon",
  UPCOMING: "upcoming",
  PAID: "paid",
};

const today = new Date();
today.setHours(0, 0, 0, 0);

function getDaysDiff(dateStr) {
  const d = new Date(dateStr);
  d.setHours(0, 0, 0, 0);
  return Math.round((d - today) / (1000 * 60 * 60 * 24));
}

function getStatus(item) {
  if (item.paid) return STATUS.PAID;
  const diff = getDaysDiff(item.dueDate);
  if (diff < 0) return STATUS.OVERDUE;
  if (diff === 0) return STATUS.TODAY;
  if (diff <= 3) return STATUS.SOON;
  return STATUS.UPCOMING;
}

const STATUS_CONFIG = {
  [STATUS.OVERDUE]: { label: "Telat!", color: "#ff4444", bg: "#fff0f0", icon: "🚨", textColor: "#cc0000" },
  [STATUS.TODAY]: { label: "Hari Ini", color: "#ff8800", bg: "#fff8ee", icon: "⚡", textColor: "#cc6600" },
  [STATUS.SOON]: { label: "Segera", color: "#f0b429", bg: "#fffbea", icon: "⏰", textColor: "#997a00" },
  [STATUS.UPCOMING]: { label: "Mendatang", color: "#22c55e", bg: "#f0fdf4", icon: "📅", textColor: "#166534" },
  [STATUS.PAID]: { label: "Lunas", color: "#94a3b8", bg: "#f8fafc", icon: "✅", textColor: "#64748b" },
};

const INITIAL_DATA = [
  { id: 1, name: "Pelanggan A", amount: 1500000, dueDate: new Date(today.getTime() - 2 * 86400000).toISOString().split("T")[0], note: "Tagihan internet", paid: false },
  { id: 2, name: "Pelanggan B", amount: 2300000, dueDate: new Date(today.getTime()).toISOString().split("T")[0], note: "Tagihan listrik", paid: false },
  { id: 3, name: "Pelanggan C", amount: 850000, dueDate: new Date(today.getTime() + 2 * 86400000).toISOString().split("T")[0], note: "Tagihan air", paid: false },
  { id: 4, name: "Pelanggan D", amount: 3200000, dueDate: new Date(today.getTime() + 10 * 86400000).toISOString().split("T")[0], note: "Tagihan telepon", paid: false },
];

function formatRupiah(num) {
  return "Rp " + Number(num).toLocaleString("id-ID");
}

function formatDate(dateStr) {
  const d = new Date(dateStr + "T00:00:00");
  return d.toLocaleDateString("id-ID", { day: "numeric", month: "long", year: "numeric" });
}

function Modal({ onClose, children }) {
  return (
    <div style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.5)", zIndex: 100, display: "flex", alignItems: "center", justifyContent: "center", padding: "16px" }}
      onClick={onClose}>
      <div onClick={e => e.stopPropagation()} style={{ background: "#fff", borderRadius: "20px", padding: "28px", width: "100%", maxWidth: "440px", boxShadow: "0 25px 60px rgba(0,0,0,0.2)" }}>
        {children}
      </div>
    </div>
  );
}

export default function BillingReminder() {
  const [billings, setBillings] = useState(INITIAL_DATA);
  const [filter, setFilter] = useState("all");
  const [showForm, setShowForm] = useState(false);
  const [editItem, setEditItem] = useState(null);
  const [alertDismissed, setAlertDismissed] = useState(false);
  const [form, setForm] = useState({ name: "", amount: "", dueDate: "", note: "" });
  const [toast, setToast] = useState(null);

  const urgentCount = billings.filter(b => !b.paid && [STATUS.OVERDUE, STATUS.TODAY, STATUS.SOON].includes(getStatus(b))).length;
  const overdueCount = billings.filter(b => getStatus(b) === STATUS.OVERDUE).length;

  useEffect(() => {
    if (toast) {
      const t = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(t);
    }
  }, [toast]);

  const filtered = billings.filter(b => {
    if (filter === "all") return true;
    return getStatus(b) === filter;
  }).sort((a, b) => {
    const order = { [STATUS.OVERDUE]: 0, [STATUS.TODAY]: 1, [STATUS.SOON]: 2, [STATUS.UPCOMING]: 3, [STATUS.PAID]: 4 };
    return order[getStatus(a)] - order[getStatus(b)];
  });

  function openAdd() {
    setForm({ name: "", amount: "", dueDate: "", note: "" });
    setEditItem(null);
    setShowForm(true);
  }

  function openEdit(item) {
    setForm({ name: item.name, amount: item.amount, dueDate: item.dueDate, note: item.note });
    setEditItem(item);
    setShowForm(true);
  }

  function handleSave() {
    if (!form.name || !form.dueDate || !form.amount) return;
    if (editItem) {
      setBillings(prev => prev.map(b => b.id === editItem.id ? { ...b, ...form, amount: Number(form.amount) } : b));
      setToast("✏️ Data berhasil diperbarui!");
    } else {
      setBillings(prev => [...prev, { id: Date.now(), ...form, amount: Number(form.amount), paid: false }]);
      setToast("✅ Tagihan baru ditambahkan!");
    }
    setShowForm(false);
  }

  function togglePaid(id) {
    setBillings(prev => prev.map(b => b.id === id ? { ...b, paid: !b.paid } : b));
    const item = billings.find(b => b.id === id);
    setToast(item?.paid ? "🔄 Status dikembalikan ke belum bayar" : "💰 Tagihan ditandai lunas!");
  }

  function deleteBilling(id) {
    setBillings(prev => prev.filter(b => b.id !== id));
    setToast("🗑️ Tagihan dihapus");
  }

  const totalUnpaid = billings.filter(b => !b.paid).reduce((s, b) => s + b.amount, 0);
  const totalOverdue = billings.filter(b => getStatus(b) === STATUS.OVERDUE).reduce((s, b) => s + b.amount, 0);

  return (
    <div style={{ fontFamily: "'Segoe UI', system-ui, sans-serif", minHeight: "100vh", background: "linear-gradient(135deg, #0f172a 0%, #1e293b 50%, #0f172a 100%)", color: "#e2e8f0", padding: "20px 16px 80px" }}>

      {/* Toast */}
      {toast && (
        <div style={{ position: "fixed", top: "20px", left: "50%", transform: "translateX(-50%)", background: "#1e293b", border: "1px solid #334155", color: "#e2e8f0", padding: "12px 24px", borderRadius: "50px", zIndex: 200, fontSize: "14px", boxShadow: "0 8px 30px rgba(0,0,0,0.4)", whiteSpace: "nowrap" }}>
          {toast}
        </div>
      )}

      {/* Alert Banner */}
      {!alertDismissed && urgentCount > 0 && (
        <div style={{ background: "linear-gradient(90deg, #dc2626, #b91c1c)", borderRadius: "14px", padding: "14px 18px", marginBottom: "20px", display: "flex", alignItems: "center", justifyContent: "space-between", boxShadow: "0 4px 20px rgba(220,38,38,0.4)" }}>
          <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
            <span style={{ fontSize: "22px" }}>🔔</span>
            <div>
              <div style={{ fontWeight: "700", fontSize: "14px" }}>{urgentCount} Tagihan Butuh Perhatian!</div>
              <div style={{ fontSize: "12px", opacity: 0.85 }}>{overdueCount} tagihan sudah melewati tenggat waktu</div>
            </div>
          </div>
          <button onClick={() => setAlertDismissed(true)} style={{ background: "rgba(255,255,255,0.2)", border: "none", color: "#fff", borderRadius: "50%", width: "28px", height: "28px", cursor: "pointer", fontSize: "14px", display: "flex", alignItems: "center", justifyContent: "center" }}>✕</button>
        </div>
      )}

      {/* Header */}
      <div style={{ marginBottom: "24px" }}>
        <div style={{ fontSize: "11px", letterSpacing: "3px", color: "#64748b", textTransform: "uppercase", marginBottom: "4px" }}>Manajemen Tagihan</div>
        <h1 style={{ fontSize: "26px", fontWeight: "800", margin: 0, background: "linear-gradient(90deg, #60a5fa, #a78bfa)", WebkitBackgroundClip: "text", WebkitTextFillColor: "transparent" }}>
          Billing Reminder
        </h1>
        <div style={{ fontSize: "13px", color: "#94a3b8", marginTop: "4px" }}>
          {new Date().toLocaleDateString("id-ID", { weekday: "long", day: "numeric", month: "long", year: "numeric" })}
        </div>
      </div>

      {/* Stats */}
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "12px", marginBottom: "24px" }}>
        <div style={{ background: "linear-gradient(135deg, #1e3a5f, #1e40af)", borderRadius: "16px", padding: "16px", border: "1px solid #2d4a8a" }}>
          <div style={{ fontSize: "11px", color: "#93c5fd", letterSpacing: "1px", textTransform: "uppercase" }}>Total Belum Lunas</div>
          <div style={{ fontSize: "18px", fontWeight: "800", color: "#dbeafe", marginTop: "6px" }}>{formatRupiah(totalUnpaid)}</div>
          <div style={{ fontSize: "12px", color: "#60a5fa", marginTop: "2px" }}>{billings.filter(b => !b.paid).length} tagihan aktif</div>
        </div>
        <div style={{ background: totalOverdue > 0 ? "linear-gradient(135deg, #5f1e1e, #991b1b)" : "linear-gradient(135deg, #1e3a2f, #166534)", borderRadius: "16px", padding: "16px", border: `1px solid ${totalOverdue > 0 ? "#7f1d1d" : "#14532d"}` }}>
          <div style={{ fontSize: "11px", color: totalOverdue > 0 ? "#fca5a5" : "#86efac", letterSpacing: "1px", textTransform: "uppercase" }}>Tagihan Telat</div>
          <div style={{ fontSize: "18px", fontWeight: "800", color: totalOverdue > 0 ? "#fee2e2" : "#dcfce7", marginTop: "6px" }}>{formatRupiah(totalOverdue)}</div>
          <div style={{ fontSize: "12px", color: totalOverdue > 0 ? "#f87171" : "#4ade80", marginTop: "2px" }}>{overdueCount} pelanggan menunggak</div>
        </div>
      </div>

      {/* Filter Tabs */}
      <div style={{ display: "flex", gap: "8px", overflowX: "auto", marginBottom: "20px", paddingBottom: "4px" }}>
        {[["all", "Semua", "📋"], ["overdue", "Telat", "🚨"], ["today", "Hari Ini", "⚡"], ["soon", "Segera", "⏰"], ["upcoming", "Mendatang", "📅"], ["paid", "Lunas", "✅"]].map(([val, label, icon]) => {
          const count = val === "all" ? billings.length : billings.filter(b => getStatus(b) === val).length;
          return (
            <button key={val} onClick={() => setFilter(val)} style={{ flexShrink: 0, padding: "8px 14px", borderRadius: "50px", border: filter === val ? "none" : "1px solid #334155", background: filter === val ? "linear-gradient(90deg, #3b82f6, #6366f1)" : "rgba(30,41,59,0.8)", color: filter === val ? "#fff" : "#94a3b8", fontSize: "12px", fontWeight: "600", cursor: "pointer", display: "flex", alignItems: "center", gap: "5px", transition: "all 0.2s" }}>
              {icon} {label} <span style={{ background: filter === val ? "rgba(255,255,255,0.25)" : "#1e293b", padding: "1px 6px", borderRadius: "10px", fontSize: "11px" }}>{count}</span>
            </button>
          );
        })}
      </div>

      {/* List */}
      <div style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
        {filtered.length === 0 && (
          <div style={{ textAlign: "center", padding: "40px", color: "#475569", fontSize: "14px" }}>
            <div style={{ fontSize: "40px", marginBottom: "12px" }}>🎉</div>
            Tidak ada tagihan di kategori ini
          </div>
        )}
        {filtered.map(item => {
          const status = getStatus(item);
          const cfg = STATUS_CONFIG[status];
          const diff = getDaysDiff(item.dueDate);
          let dueLabel = "";
          if (status === STATUS.PAID) dueLabel = "Sudah lunas";
          else if (diff < 0) dueLabel = `${Math.abs(diff)} hari yang lalu`;
          else if (diff === 0) dueLabel = "Jatuh tempo hari ini!";
          else dueLabel = `${diff} hari lagi`;

          return (
            <div key={item.id} style={{ background: "rgba(30,41,59,0.9)", borderRadius: "16px", padding: "16px", border: `1px solid ${status === STATUS.OVERDUE ? "#7f1d1d" : status === STATUS.TODAY ? "#7c3a00" : "#1e293b"}`, boxShadow: status === STATUS.OVERDUE ? "0 0 20px rgba(220,38,38,0.15)" : status === STATUS.TODAY ? "0 0 20px rgba(251,146,60,0.15)" : "none", transition: "all 0.2s", opacity: item.paid ? 0.6 : 1 }}>
              <div style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between", gap: "12px" }}>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ display: "flex", alignItems: "center", gap: "8px", marginBottom: "6px" }}>
                    <span style={{ background: cfg.color, color: "#fff", fontSize: "10px", fontWeight: "700", padding: "3px 8px", borderRadius: "20px", letterSpacing: "0.5px", flexShrink: 0 }}>
                      {cfg.icon} {cfg.label}
                    </span>
                    {status === STATUS.OVERDUE && <span style={{ animation: "pulse 1.5s infinite", fontSize: "16px" }}>⚠️</span>}
                  </div>
                  <div style={{ fontWeight: "700", fontSize: "16px", color: "#f1f5f9", textDecoration: item.paid ? "line-through" : "none", marginBottom: "3px" }}>{item.name}</div>
                  <div style={{ fontSize: "18px", fontWeight: "800", color: "#60a5fa", marginBottom: "4px" }}>{formatRupiah(item.amount)}</div>
                  {item.note && <div style={{ fontSize: "12px", color: "#64748b", marginBottom: "4px" }}>📝 {item.note}</div>}
                  <div style={{ fontSize: "12px", display: "flex", gap: "12px", flexWrap: "wrap" }}>
                    <span style={{ color: "#94a3b8" }}>📆 {formatDate(item.dueDate)}</span>
                    <span style={{ color: cfg.color, fontWeight: "600" }}>{dueLabel}</span>
                  </div>
                </div>
                <div style={{ display: "flex", flexDirection: "column", gap: "6px", flexShrink: 0 }}>
                  <button onClick={() => togglePaid(item.id)} title={item.paid ? "Tandai belum bayar" : "Tandai lunas"} style={{ background: item.paid ? "#1e293b" : "linear-gradient(135deg, #059669, #10b981)", border: "none", color: "#fff", borderRadius: "10px", padding: "7px 10px", cursor: "pointer", fontSize: "14px" }}>
                    {item.paid ? "↩️" : "💰"}
                  </button>
                  <button onClick={() => openEdit(item)} style={{ background: "rgba(99,102,241,0.2)", border: "1px solid rgba(99,102,241,0.3)", color: "#818cf8", borderRadius: "10px", padding: "7px 10px", cursor: "pointer", fontSize: "14px" }}>✏️</button>
                  <button onClick={() => deleteBilling(item.id)} style={{ background: "rgba(220,38,38,0.1)", border: "1px solid rgba(220,38,38,0.2)", color: "#f87171", borderRadius: "10px", padding: "7px 10px", cursor: "pointer", fontSize: "14px" }}>🗑️</button>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* FAB */}
      <button onClick={openAdd} style={{ position: "fixed", bottom: "24px", right: "20px", background: "linear-gradient(135deg, #3b82f6, #6366f1)", border: "none", color: "#fff", borderRadius: "50%", width: "58px", height: "58px", fontSize: "28px", cursor: "pointer", boxShadow: "0 8px 25px rgba(99,102,241,0.5)", display: "flex", alignItems: "center", justifyContent: "center", zIndex: 50, transition: "transform 0.2s" }}
        onMouseEnter={e => e.target.style.transform = "scale(1.1)"}
        onMouseLeave={e => e.target.style.transform = "scale(1)"}>
        +
      </button>

      {/* Form Modal */}
      {showForm && (
        <Modal onClose={() => setShowForm(false)}>
          <h2 style={{ margin: "0 0 20px", fontSize: "18px", fontWeight: "800", color: "#1e293b" }}>
            {editItem ? "✏️ Edit Tagihan" : "➕ Tambah Tagihan Baru"}
          </h2>
          <div style={{ display: "flex", flexDirection: "column", gap: "14px" }}>
            {[
              { label: "Nama Pelanggan *", key: "name", type: "text", placeholder: "Contoh: Pelanggan A" },
              { label: "Jumlah Tagihan (Rp) *", key: "amount", type: "number", placeholder: "Contoh: 1500000" },
              { label: "Tanggal Jatuh Tempo *", key: "dueDate", type: "date", placeholder: "" },
              { label: "Catatan", key: "note", type: "text", placeholder: "Contoh: Tagihan internet bulan Mei" },
            ].map(({ label, key, type, placeholder }) => (
              <div key={key}>
                <label style={{ display: "block", fontSize: "12px", fontWeight: "600", color: "#64748b", marginBottom: "6px", letterSpacing: "0.5px" }}>{label}</label>
                <input type={type} placeholder={placeholder} value={form[key]} onChange={e => setForm(p => ({ ...p, [key]: e.target.value }))}
                  style={{ width: "100%", padding: "10px 14px", borderRadius: "10px", border: "1.5px solid #e2e8f0", fontSize: "14px", outline: "none", background: "#f8fafc", boxSizing: "border-box", color: "#1e293b" }} />
              </div>
            ))}
            <div style={{ display: "flex", gap: "10px", marginTop: "4px" }}>
              <button onClick={() => setShowForm(false)} style={{ flex: 1, padding: "12px", borderRadius: "12px", border: "1.5px solid #e2e8f0", background: "#fff", color: "#64748b", fontSize: "14px", fontWeight: "600", cursor: "pointer" }}>Batal</button>
              <button onClick={handleSave} disabled={!form.name || !form.dueDate || !form.amount} style={{ flex: 2, padding: "12px", borderRadius: "12px", border: "none", background: !form.name || !form.dueDate || !form.amount ? "#e2e8f0" : "linear-gradient(135deg, #3b82f6, #6366f1)", color: !form.name || !form.dueDate || !form.amount ? "#94a3b8" : "#fff", fontSize: "14px", fontWeight: "700", cursor: !form.name || !form.dueDate || !form.amount ? "not-allowed" : "pointer" }}>
                {editItem ? "Simpan Perubahan" : "Tambah Tagihan"}
              </button>
            </div>
          </div>
        </Modal>
      )}

      <style>{`@keyframes pulse { 0%,100%{opacity:1} 50%{opacity:.5} }`}</style>
    </div>
  );
                }
