// API CÔNG KHAI — app iOS gọi tới đây (POST). Đây là endpoint duy nhất tweak cần biết.
// Body: { "key": "ABCD-1234", "device": "identifierForVendor-của-máy" }
// Trả: { ok: true, config: {...} }  hoặc  { ok: false, reason: "..." }
const { supa } = require('./_supabase');

module.exports = async (req, res) => {
  if (req.method !== 'POST') return res.status(405).json({ ok: false, reason: 'Method not allowed' });
  const { key, device } = req.body || {};
  if (!key || !device) return res.status(400).json({ ok: false, reason: 'Thiếu key hoặc device' });

  const db = supa();
  const { data: rows, error } = await db.from('licenses').select('*').eq('key', key).limit(1);
  if (error) return res.status(500).json({ ok: false, reason: 'Lỗi máy chủ' });
  const row = rows && rows[0];
  if (!row) return res.status(200).json({ ok: false, reason: 'Key không tồn tại' });
  if (row.revoked) return res.status(200).json({ ok: false, reason: 'Key đã bị khoá' });
  if (row.expires_at && new Date(row.expires_at) < new Date())
    return res.status(200).json({ ok: false, reason: 'Key đã hết hạn' });

  // Lần đầu dùng: gán máy luôn cho key này (chỉ gán khi device đang trống).
  if (!row.device) {
    const { error: claimErr } = await db.from('licenses')
      .update({ device, updated_at: new Date().toISOString() })
      .eq('key', key)
      .is('device', null);          // tránh đụng độ nếu 2 request đến cùng lúc
    if (claimErr) return res.status(500).json({ ok: false, reason: 'Lỗi máy chủ' });
    row.device = device;
  }
  if (row.device !== device) return res.status(200).json({ ok: false, reason: 'Key này đã dùng cho máy khác' });

  return res.status(200).json({ ok: true, config: row.config, expiresAt: row.expires_at });
};
