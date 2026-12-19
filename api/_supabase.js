// Dùng chung cho mọi API route: tạo client Supabase bằng SERVICE ROLE KEY (bỏ qua RLS).
// File này KHÔNG được gọi trực tiếp từ trình duyệt, chỉ import từ các file khác trong /api.
const { createClient } = require('@supabase/supabase-js');

function supa() {
  return createClient(process.env.SUPABASE_URL, process.env.SUPABASE_SERVICE_ROLE_KEY, {
    auth: { persistSession: false },
  });
}
module.exports = { supa };
