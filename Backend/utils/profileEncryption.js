const crypto = require("crypto");

// Lấy "khoá gốc" dùng để mã hoá/giải mã và băm tra cứu.
// Khoá thật (PROFILE_ENCRYPTION_KEY) được cấu hình ở biến môi trường của server,
// KHÔNG lưu trong code, KHÔNG lưu trong CSDL -> nếu ai đó lấy được file CSDL
// (ví dụ bản backup) mà không có biến môi trường này thì không giải mã được gì cả.
// Hàm băm sha256 ở đây chỉ để chuẩn hoá chuỗi bí mật đó thành đúng 32 byte
// (độ dài khoá bắt buộc của AES-256), không phải bước mã hoá dữ liệu khách hàng.
const getKey = () => {
  const secret = process.env.PROFILE_ENCRYPTION_KEY;
  if (!secret) throw new Error("Missing PROFILE_ENCRYPTION_KEY");
  return crypto.createHash("sha256").update(secret).digest();
};

// Mã hoá MỘT giá trị (ví dụ: 1 số điện thoại, 1 địa chỉ...) bằng AES-256-GCM.
// Đây là thuật toán mã hoá 2 chiều: mã hoá xong có thể giải mã lại được nguyên văn,
// khác với băm mật khẩu (bcrypt) vốn không giải ngược được -> vì hồ sơ khách hàng
// cần hiển thị lại cho khách xem, còn mật khẩu thì không bao giờ cần hiển thị lại.
const encryptProfileValue = (value) => {
  // Giá trị rỗng thì không mã hoá, trả về null luôn cho gọn dữ liệu.
  if (value === undefined || value === null || value === "") return null;

  // IV (initialization vector) là một chuỗi ngẫu nhiên 12 byte, SINH MỚI MỖI LẦN
  // mã hoá. Đây là lý do dù 2 khách hàng trùng số điện thoại, chuỗi mã hoá lưu
  // trong CSDL của họ vẫn khác nhau hoàn toàn -> không thể so sánh 2 dòng dữ liệu
  // đã mã hoá để đoán xem chúng có giống nhau hay không.
  const iv = crypto.randomBytes(12);

  // Tạo bộ mã hoá AES-256-GCM với khoá gốc + IV vừa sinh.
  const cipher = crypto.createCipheriv("aes-256-gcm", getKey(), iv);

  // Thực hiện mã hoá nội dung (ép về chuỗi UTF-8 trước khi mã hoá).
  const encrypted = Buffer.concat([
    cipher.update(String(value), "utf8"),
    cipher.final(),
  ]);

  // "GCM" là chế độ mã hoá CÓ XÁC THỰC: sau khi mã hoá xong, thuật toán tự sinh
  // thêm một "tag" (giống như một con dấu niêm phong). Lúc giải mã, nếu dữ liệu
  // đã mã hoá bị ai đó chỉnh sửa dù chỉ 1 byte, việc kiểm tra tag sẽ thất bại và
  // hệ thống từ chối giải mã -> chống giả mạo dữ liệu, không chỉ đơn thuần giấu đi.
  const tag = cipher.getAuthTag();

  // Đóng gói 3 phần (iv, tag, dữ liệu đã mã hoá) thành 1 chuỗi để lưu vào 1 cột
  // CSDL duy nhất, mỗi phần chuyển sang base64 rồi nối bằng dấu ".".
  // Ví dụ kết quả: "iv_base64.tag_base64.encrypted_base64"
  return [iv, tag, encrypted].map((part) => part.toString("base64")).join(".");
};

// Giải mã lại giá trị đã được encryptProfileValue() mã hoá ở trên.
// Hàm này "nghiêm ngặt": nếu sai khoá / dữ liệu bị hỏng / bị giả mạo thì sẽ NÉM LỖI
// (throw) ngay, không âm thầm trả về rác -> dùng cho các chỗ bắt buộc phải đúng
// tuyệt đối, ví dụ xác thực đăng nhập hay script di trú dữ liệu.
const decryptProfileValue = (value) => {
  if (!value) return null;

  // Tách lại 3 phần đã đóng gói lúc mã hoá, đổi từ base64 về dạng byte gốc.
  const parts = String(value)
    .split(".")
    .map((part) => Buffer.from(part, "base64"));
  if (parts.length !== 3) throw new Error("Invalid encrypted profile value");
  const [iv, tag, encrypted] = parts;

  // Tạo bộ giải mã với đúng khoá gốc + đúng IV đã dùng lúc mã hoá giá trị này.
  const decipher = crypto.createDecipheriv("aes-256-gcm", getKey(), iv);

  // Gắn "tag" xác thực vào trước khi giải mã -> đây chính là bước kiểm tra
  // "con dấu niêm phong" nói ở trên; nếu tag không khớp, dòng cipher.final()
  // bên dưới sẽ ném lỗi ngay, không trả ra dữ liệu sai.
  decipher.setAuthTag(tag);
  return Buffer.concat([decipher.update(encrypted), decipher.final()]).toString(
    "utf8",
  );
};

// Presentation endpoints must not fail an entire customer list because one
// legacy value was encrypted with a lost key. Callers can ask the customer to
// enter that field again; authentication/migration code still uses the strict
// decryptProfileValue above.
//
// Diễn giải: bản "an toàn" của decryptProfileValue ở trên. Nếu giải mã 1 trường
// của 1 khách hàng bị lỗi (ví dụ dữ liệu cũ, key từng bị đổi...), hàm này sẽ
// KHÔNG làm sập cả trang danh sách khách hàng -> chỉ trả về value:null và báo
// failed:true cho đúng khách hàng đó, các khách hàng khác vẫn hiển thị bình thường.
const tryDecryptProfileValue = (value) => {
  try {
    return { value: decryptProfileValue(value), failed: false };
  } catch (_) {
    return { value: null, failed: Boolean(value) };
  }
};

// "Mã băm tra cứu" cho email - dùng HMAC-SHA256, KHÁC với encryptProfileValue ở trên.
// Đây là hàm băm MỘT CHIỀU (không thể giải ngược ra email gốc), nhưng CÙNG MỘT
// email luôn luôn cho ra đúng MỘT mã băm giống nhau mỗi lần gọi.
// Nhờ đặc tính này, hệ thống có thể SO SÁNH TRỰC TIẾP mã băm trong CSDL để tìm
// đúng user theo email (ví dụ lúc đăng nhập) MÀ KHÔNG CẦN giải mã từng dòng để so,
// đồng thời cột lookup hash này cũng không làm lộ lại email thật nếu bị lộ CSDL.
// .trim().toLowerCase() để chuẩn hoá chữ hoa/thường và khoảng trắng thừa, tránh
// trường hợp "A@gmail.com " và "a@gmail.com" bị tính thành 2 người khác nhau.
const emailLookupHash = (email) =>
  crypto
    .createHmac("sha256", getKey())
    .update(
      String(email || "")
        .trim()
        .toLowerCase(),
    )
    .digest("hex");

// Tương tự emailLookupHash, nhưng cho số điện thoại.
// .replace(/\D/g, "") xoá hết ký tự không phải chữ số, để "090-123-4567" và
// "0901234567" vẫn cho ra cùng một mã băm, tránh sai lệch do định dạng nhập liệu.
const phoneLookupHash = (phone) =>
  crypto
    .createHmac("sha256", getKey())
    .update(String(phone || "").replace(/\D/g, ""))
    .digest("hex");

// Hàm tiện ích: nhận vào object dữ liệu thô người dùng nhập (input.cccd,
// input.email, input.phone, input.address) và trả về object CHỈ chứa các cột
// *_encrypted tương ứng, sẵn sàng để lưu vào CSDL.
// Dùng spread (...) có điều kiện: field nào KHÔNG được truyền vào (undefined)
// thì KHÔNG đưa vào object kết quả -> để lúc UPDATE một phần hồ sơ (ví dụ chỉ
// sửa địa chỉ) không vô tình ghi đè các field khác thành null.
const encryptCustomerProfile = (input = {}) => ({
  ...(input.cccd !== undefined
    ? { cccd_encrypted: encryptProfileValue(input.cccd) }
    : {}),
  ...(input.email !== undefined
    ? { email_encrypted: encryptProfileValue(input.email) }
    : {}),
  ...(input.phone !== undefined
    ? { phone_encrypted: encryptProfileValue(input.phone) }
    : {}),
  ...(input.address !== undefined
    ? { address_encrypted: encryptProfileValue(input.address) }
    : {}),
});

// Chiều ngược lại: nhận 1 dòng dữ liệu khách hàng lấy từ CSDL (đang ở dạng mã
// hoá), trả về object đã giải mã để hiển thị cho người dùng/API.
const decryptCustomerProfile = (row) => {
  if (!row) return row;
  const result = { ...row };

  // Dùng bản "an toàn" tryDecryptProfileValue cho cả 4 trường, để 1 trường lỗi
  // không kéo sập cả bản ghi.
  const cccd = tryDecryptProfileValue(result.cccd_encrypted);
  const email = tryDecryptProfileValue(result.email_encrypted);
  const phone = tryDecryptProfileValue(result.phone_encrypted);
  const address = tryDecryptProfileValue(result.address_encrypted);

  result.cccd = cccd.value;
  // "|| result.email" để tương thích dữ liệu CŨ: nếu bản ghi nào đó vẫn còn lưu
  // email ở cột plaintext cũ (chưa kịp di trú), vẫn hiển thị được giá trị đó.
  result.email = email.value || result.email || null;
  result.phone = phone.value || result.phone || null;
  result.address = address.value || result.address || null;

  // Nếu BẤT KỲ trường nào trong 4 trường giải mã thất bại, đánh dấu cờ này để
  // phía giao diện biết và có thể yêu cầu khách hàng xác nhận/nhập lại thông tin.
  result.profile_reentry_required = [cccd, email, phone, address].some(
    (field) => field.failed,
  );

  // Xoá các cột *_encrypted thô khỏi kết quả trả ra ngoài -> API/giao diện chỉ
  // thấy dữ liệu đã giải mã (cccd, email, phone, address), không thấy chuỗi
  // mã hoá kỹ thuật bên trong.
  delete result.cccd_encrypted;
  delete result.email_encrypted;
  delete result.phone_encrypted;
  delete result.address_encrypted;
  return result;
};

module.exports = {
  encryptProfileValue,
  decryptProfileValue,
  tryDecryptProfileValue,
  emailLookupHash,
  phoneLookupHash,
  encryptCustomerProfile,
  decryptCustomerProfile,
};
