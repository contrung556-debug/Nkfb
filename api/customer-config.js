// API cho trang khách (customer.html). Khách dùng CHÍNH CÁI KEY của mình làm thông tin xác
// thực (không cần mật khẩu riêng) để xem và sửa CẤU HÌNH chạy của chính key đó.
// Khách không revoke/đổi hạn/đổi máy được — mấy việc đó chỉ admin làm.
const { supa } = require('./_supabase');

const ALLOWED_FIELDS = ['min','max','chance','limit','friendLimit','groupLimit','speed',
                        'hideSponsored','reelsWait','friendBtn','groupBtn'];

function clampConfig(input) {
  const c = {};
  const n = (v, lo, hi, d) => { const x = Number(v); return Number.isFinite(x) ? Math.min(hi, Math.max(lo, x)) : d; };
  c.min = n(input.min, 1, 120, 4);
  c.max = Math.max(c.min + 0.5, n(input.max, 1, 180, 9));
  c.chance = n(input.chance, 0, 100, 35);
  c.limit = Math.round(n(input.limit, 0, 500, 40));
  c.friendLimit = Math.round(n(input.friendLimit, 0, 200, 15));
  c.groupLimit = Math.round(n(input.groupLimit, 0, 200, 10));
  c.speed = n(input.speed, 0.5, 2, 1);
  c.hideSponsored = !!input.hideSponsored;
  c.reelsWait = input.reelsWait !== false;
  c.friendBtn = !!input.friendBtn;
  c.groupBtn = !!input.groupBtn;
  return c;
}

module.exports = async (req, res) => {
  const db = supa();

  if (req.method === 'GET') {
    const key = req.query.key;
    if (!key) return res.status(400).json({ ok: false, reason: 'Thiếu key' });
    const { data: rows } = await db.from('licenses').select('key,label,revoked,expires_at,config,device').eq('key', key).limit(1);
    const row = rows && rows[0];
    if (!row) return res.status(404).json({ ok: false, reason: 'Key không tồn tại' });
    return res.status(200).json({ ok: true, label: row.label, revoked: row.revoked,
      expiresAt: row.expires_at, device: row.device, config: row.config });
  }

  if (req.method === 'POST') {
    const { key, config } = req.body || {};
    if (!key || !config) return res.status(400).json({ ok: false, reason: 'Thiếu dữ liệu' });
    const { data: rows } = await db.from('licenses').select('id,revoked').eq('key', key).limit(1);
    const row = rows && rows[0];
    if (!row) return res.status(404).json({ ok: false, reason: 'Key không tồn tại' });
    if (row.revoked) return res.status(403).json({ ok: false, reason: 'Key đã bị khoá, không sửa được' });
    const clean = clampConfig(config);
    const { error } = await db.from('licenses')
      .update({ config: clean, updated_at: new Date().toISOString() }).eq('id', row.id);
    if (error) return res.status(500).json({ ok: false, reason: 'Lỗi máy chủ' });
    return res.status(200).json({ ok: true, config: clean });
  }

  return res.status(405).json({ ok: false, reason: 'Method not allowed' });
};
