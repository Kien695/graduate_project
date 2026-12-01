# Kịch bản thuyết trình bảo vệ khoá luận

**Đề tài:** Triển khai tính năng bảo mật trong xây dựng ứng dụng mua bán ô tô
**Thời lượng:** ~15 phút · 26 slide
**Vai trò:** Sinh viên năm 4 báo cáo trước hội đồng

> Lời văn dưới đây viết để NÓI, không phải để đọc nguyên văn từng chữ trên slide — khi trình bày, em nhìn slide để nhắc ý, còn miệng nói theo mạch văn tự nhiên này.

---

## Mở đầu (trước slide 1, ~20 giây)

Kính chào quý thầy cô trong hội đồng. Em tên là [tên em], mã số sinh viên [MSSV], đại diện cho nhóm thực hiện đề tài "Triển khai tính năng bảo mật trong xây dựng ứng dụng mua bán ô tô", dưới sự hướng dẫn của thầy Nguyễn Phương Hạc. Sau đây em xin trình bày báo cáo của nhóm.

*(Chuyển slide 1 → 2)*

---

## Slide 1-2 — Trang bìa (~15 giây)

Đây là thông tin chung về khoá luận: tên đề tài, giảng viên hướng dẫn và các thành viên thực hiện gồm em và hai bạn Hồ Du Kỵ, Nguyễn Lê Duy Cương. Em xin đi thẳng vào nội dung báo cáo.

---

## Slide 3 — Nội dung (~20 giây)

Báo cáo của nhóm gồm 6 phần: thứ nhất là giới thiệu đề tài, thứ hai là phân tích và thiết kế hệ thống, thứ ba — cũng là phần trọng tâm — các tính năng bảo mật đã triển khai, tiếp theo là kiểm thử hệ thống, sau đó là demo trực tiếp, và cuối cùng là kết luận. Em xin bắt đầu với phần 1.

---

## Slide 4 — Tiêu đề chương 1 (~5 giây)

*(Chỉ đọc tiêu đề, chuyển nhanh)* Phần 1: Giới thiệu đề tài.

---

## Slide 5 — 1.1. Bối cảnh & lý do chọn đề tài (~45 giây)

Hiện nay, tại nhiều trung tâm mua bán ô tô, công việc quản lý vẫn chủ yếu làm bằng giấy tờ thủ công: ghi sổ tay, lập phiếu viết tay, hợp đồng in sẵn rồi lưu trong tủ hồ sơ. Trong khi đó, mỗi hợp đồng mua bán ô tô lại có giá trị rất lớn — nếu thông tin bị lộ ra ngoài hoặc bị chỉnh sửa trái phép thì thiệt hại sẽ rất nghiêm trọng, nghiêm trọng hơn nhiều so với các loại hình kinh doanh thông thường khác. Bên cạnh đó, hồ sơ khách hàng như căn cước công dân, số điện thoại, địa chỉ cũng là dữ liệu cá nhân nhạy cảm, cần được bảo vệ khỏi rò rỉ. Chính vì vậy, nhóm em chọn đề tài này với mục tiêu vừa số hoá nghiệp vụ mua bán ô tô, vừa đưa các cơ chế bảo mật thực sự vào trong hệ thống, không chỉ làm cho có.

---

## Slide 6 — 1.2. Mục tiêu đề tài (~40 giây)

Về mục tiêu, nhóm em hướng tới hai việc chính. Một là xây dựng một hệ thống quản lý mua bán ô tô tập trung, bao gồm quản lý kho xe, phụ kiện, đơn đặt hàng, hợp đồng và kiểm định xe. Hai là, và đây là phần nhóm em đầu tư nhiều nhất, bảo đảm an toàn thông tin cho toàn hệ thống thông qua năm cơ chế: ghi nhật ký kiểm toán mọi thao tác trên hợp đồng, quản lý phiên và thiết bị đăng nhập, tự động khoá tài khoản khi nhập sai mật khẩu nhiều lần, mã hoá hồ sơ khách hàng, và áp dụng mô hình kiểm soát truy cập bắt buộc MAC. Ngoài ra nhóm cũng xây dựng kế hoạch sao lưu - phục hồi dữ liệu, thiết kế mô hình mạng thử nghiệm, và kiểm tra khả năng chịu tải của hệ thống.

---

## Slide 7 — 1.3. Phạm vi đề tài (~40 giây)

Về phạm vi, đề tài mô phỏng nghiệp vụ của một trung tâm bán ô tô, với sáu nhóm người dùng: quản trị viên, giám đốc, trưởng phòng, nhân viên sale, nhân viên kho, nhân viên kỹ thuật, và khách hàng. Còn phạm vi bảo mật — cũng là trọng tâm của khoá luận — tập trung vào sáu nội dung: ghi nhật ký kiểm toán cho thao tác hợp đồng; giới hạn số thiết bị đăng nhập, cụ thể nhân viên chỉ được một thiết bị, khách hàng được một máy tính cộng một điện thoại; quản lý thời gian nhàn rỗi, dung lượng lưu trữ và số lần đăng nhập sai; mô hình kiểm soát truy cập bắt buộc theo nhãn bảo mật; mã hoá hồ sơ khách hàng kèm sao lưu - phục hồi dữ liệu; và cuối cùng là phân đoạn mạng bằng VLAN, quản trị thiết bị từ xa an toàn bằng SSH.

---

## Slide 8 — 1.4. Công nghệ & công cụ sử dụng (~30 giây)

Về công nghệ, phía quản trị nhóm em dùng ReactJS 19 kết hợp TailwindCSS và Redux Toolkit; phía khách hàng dùng React Native với Expo. Backend viết bằng Node.js, Express 5, xác thực bằng JWT gồm access token và refresh token, phân quyền theo vai trò và theo nhãn bảo mật MAC. Dữ liệu lưu trên PostgreSQL 16, chạy trong Docker container, triển khai trên VPS Ubuntu 24.04. Nhóm cũng dùng k6 để kiểm thử tải và Cisco Packet Tracer để mô phỏng hạ tầng mạng.

*(Chuyển slide 9)*

---

## Slide 9 — Tiêu đề chương 2 (~5 giây)

Phần 2: Phân tích và thiết kế hệ thống.

---

## Slide 10 — 2.1. Yêu cầu chức năng bảo mật (~40 giây)

Dựa trên bối cảnh đã trình bày, nhóm xác định sáu nhóm yêu cầu chức năng chính. Về tài khoản và phiên đăng nhập: cần theo dõi phiên, thời gian nhàn rỗi, số lần sai mật khẩu, và cho phép mở khoá thủ công. Về kiểm soát truy cập: gán nhãn bảo mật cho cả tài khoản và hợp đồng, so sánh cấp độ trước khi cho truy cập. Về quản lý hợp đồng: mọi thao tác tạo, sửa, huỷ, đổi nhãn đều phải ghi vào nhật ký kiểm toán. Về khách hàng: hồ sơ phải được mã hoá. Và cuối cùng là sao lưu - phục hồi dữ liệu, cùng với giám sát tài nguyên hệ thống để phát cảnh báo khi cần.

---

## Slide 11 — 2.2. Sơ đồ Use-case hệ thống (~25 giây)

*(Chỉ vào sơ đồ)* Đây là sơ đồ use-case tổng thể của hệ thống, thể hiện các tác vụ chính mà từng nhóm người dùng — quản trị viên, nhân viên, khách hàng — có thể thực hiện, từ quản lý xe, đơn hàng, hợp đồng cho tới các tác vụ liên quan bảo mật như quản lý phiên đăng nhập hay xem nhật ký kiểm toán.

---

## Slide 12 — 2.3. Sơ đồ lớp mức phân tích (~25 giây)

Ở mức phân tích, hệ thống được chia thành bốn nhóm lớp chính: người dùng và xác thực; nghiệp vụ mua bán ô tô; bảo mật và kiểm toán; và sao lưu - giám sát. Riêng nhóm bảo mật và kiểm toán gồm các lớp như MucDoMat để quản lý nhãn bảo mật, NhomQuyen và QuyenNhanVien để phân quyền, NhatKyKiemToan để ghi nhật ký, và DungLuongLuuTru để quản lý hạn mức lưu trữ.

---

## Slide 13 — 2.4. Mô hình dữ liệu ERD (~25 giây)

Về cơ sở dữ liệu, hệ thống thiết kế 26 bảng trên PostgreSQL, bao quát từ tài khoản, khách hàng, nhân viên, xe, đơn hàng, hợp đồng, kiểm định, thanh toán, cho đến các bảng phục vụ riêng cho bảo mật, sao lưu và giám sát hệ thống.

*(Chuyển slide 14 — vào phần trọng tâm)*

---

## Slide 14 — Tiêu đề chương 3 (~10 giây)

Và đây là phần trọng tâm của khoá luận — phần 3: các tính năng bảo mật đã triển khai. Em xin trình bày lần lượt tám tính năng.

---

## Slide 15 — 3.1. Quản lý phiên & thiết bị đăng nhập (~40 giây)

Trước tiên là quản lý phiên và thiết bị đăng nhập. Hệ thống xác thực bằng JWT, gồm access token thời hạn ngắn và refresh token thời hạn dài được lưu trong cookie httpOnly để tránh bị đánh cắp qua JavaScript. Về giới hạn thiết bị: mỗi tài khoản nhân viên chỉ được hoạt động trên một thiết bị tại một thời điểm — nếu đăng nhập ở nơi khác, phiên cũ sẽ bị thu hồi ngay lập tức; còn khách hàng được phép tối đa hai phiên đồng thời, một máy tính và một điện thoại. Nếu người dùng không hoạt động quá thời gian quy định, mặc định 30 phút, phiên sẽ tự động kết thúc. Và quản trị viên có thể xem danh sách thiết bị đang đăng nhập, chủ động đăng xuất từ xa khi cần.

---

## Slide 16 — 3.2. Bảo vệ tài khoản & hạn mức tài nguyên (~40 giây)

Tiếp theo là bảo vệ tài khoản khỏi tấn công dò mật khẩu. Nếu nhập sai mật khẩu 5 lần liên tiếp, tài khoản sẽ bị khoá tạm thời, tự mở lại sau thời gian quy định, hoặc quản trị viên có thể mở khoá sớm. Về hạn mức lưu trữ, mỗi khách hàng được cấp 500 MB, tối đa 5 MB mỗi tệp và 10 tệp mỗi lần tải lên. Điểm nhóm em chú ý xử lý kỹ ở đây là: việc kiểm tra và cộng dung lượng được gói trong một câu lệnh UPDATE duy nhất, nên dù có nhiều yêu cầu tải lên cùng lúc, hạn mức vẫn không bị vượt. Hơn nữa, hệ thống giữ chỗ dung lượng trước khi cho tải tệp — nếu vượt hạn mức sẽ từ chối ngay, không tốn băng thông tải file lên rồi mới xoá.

---

## Slide 17 — 3.3. Mô hình kiểm soát truy cập bắt buộc MAC (~45 giây)

Đây là phần nhóm em đầu tư nhiều công sức nhất: mô hình kiểm soát truy cập bắt buộc, gọi tắt là MAC. Hệ thống định nghĩa bốn mức nhãn bảo mật tăng dần: PUBLIC, INTERNAL, CONFIDENTIAL, và RESTRICTED, gán cho cả người dùng và hợp đồng. Quy tắc cốt lõi là: mức của người dùng phải lớn hơn hoặc bằng mức của hợp đồng mới được truy cập, và quan trọng là người dùng không thể tự ý thay đổi nhãn của mình để vượt qua chính sách này. Hệ thống còn kết hợp thêm phân quyền theo vai trò, quyền sở hữu, và trạng thái nghiệp vụ — ví dụ khách hàng chỉ xem được hợp đồng của chính mình khi hợp đồng đã ở trạng thái đã duyệt, đã ký, hoặc hoàn tất. Và khi tạo hay đổi nhãn hợp đồng, nhãn đích không được vượt quá cấp độ bảo mật của người thực hiện, mọi thay đổi đều được ghi vào nhật ký kiểm toán.

---

## Slide 18 — 3.4. Mã hoá hồ sơ khách hàng (~40 giây)

Về bảo vệ dữ liệu cá nhân, các trường nhạy cảm như căn cước công dân, email, số điện thoại, địa chỉ đều được mã hoá ngay ở backend trước khi ghi vào cơ sở dữ liệu, cột gốc luôn là NULL. Nhóm sử dụng thuật toán AES-256-GCM — vừa mã hoá nội dung, vừa phát hiện được nếu dữ liệu bị sửa, vì đây là chế độ mã hoá có xác thực. Khoá mã hoá được lấy từ biến môi trường, băm SHA-256 ra đủ 32 byte, không hề lưu trong cơ sở dữ liệu, và mỗi lần mã hoá sẽ sinh ra một vector khởi tạo ngẫu nhiên riêng. Vấn đề đặt ra là: dữ liệu đã mã hoá rồi thì làm sao đăng nhập bằng email được? Nhóm giải quyết bằng một cột băm tra cứu riêng — như bảng trên màn hình — nên hệ thống so khớp được mà không cần giải mã.

---

## Slide 19 — 3.5. Kiểm toán thao tác hợp đồng (~35 giây)

Về kiểm toán, mọi thao tác trên hợp đồng — tạo, sửa, duyệt, thanh toán, huỷ, đổi nhãn — đều được ghi vào bảng audit_logs. Mỗi bản ghi lưu đầy đủ: loại thao tác, người thực hiện, mã hợp đồng, thời gian, địa chỉ IP, và cả dữ liệu trước - sau thay đổi dưới dạng JSON. Hợp đồng khi tạo sẽ ở trạng thái "draft", và chỉ đúng nhân viên tạo mới được sửa khi hợp đồng còn ở trạng thái nháp hoặc đang yêu cầu chỉnh sửa. Màn hình quản trị cho phép tra cứu lại toàn bộ nhật ký này để phục vụ truy vết khi cần.

---

## Slide 20 — 3.6. Sao lưu tự động & phục hồi dữ liệu (~35 giây)

Về sao lưu, hệ thống cho phép cấu hình lịch sao lưu tự động hằng ngày — bật tắt, giờ chạy, số ngày lưu giữ. Ngoài ra vẫn có thể sao lưu thủ công ngay lập tức bằng pg_dump, và phục hồi bằng pg_restore khi có sự cố. Chỉ quản trị viên mới được thao tác, hệ thống yêu cầu xác nhận trước khi phục hồi, và không cho chạy đồng thời nhiều tác vụ sao lưu - phục hồi để tránh xung đột. Lịch sử từng lần sao lưu cũng được lưu lại đầy đủ để theo dõi.

---

## Slide 21 — 3.7. Hạ tầng mạng thử nghiệm (~35 giây)

Về hạ tầng mạng, nhóm mô phỏng bằng Cisco Packet Tracer, gồm mạng LAN của trung tâm và các dịch vụ như API, PostgreSQL, Cloudinary kết nối qua WAN. Mạng được chia thành 4 VLAN: quản trị, nhân viên và kho, khách có dây hoặc Wi-Fi, và dịch vụ. Danh sách kiểm soát truy cập ACL sẽ chặn VLAN khách truy cập thẳng vào VLAN quản trị hay cơ sở dữ liệu. Việc quản trị thiết bị mạng từ xa cũng được thực hiện an toàn qua SSH, chỉ giới hạn từ VLAN quản trị. Trong triển khai thực tế, Docker Compose chỉ công bố cổng API ra ngoài VPS, còn PostgreSQL chỉ lắng nghe nội bộ trong mạng Docker, không mở ra Internet.

---

## Slide 22 — 3.8. Giám sát hệ thống & kiểm thử chịu tải (~45 giây)

Cuối cùng trong phần tính năng bảo mật là giám sát hệ thống và kiểm thử chịu tải. Ý tưởng đơn giản thôi ạ: hệ thống tự theo dõi "sức khoẻ" của chính nó mỗi 5 giây — CPU, RAM, tải hệ thống, số kết nối cơ sở dữ liệu, và một chỉ số quan trọng là độ trễ p95, nghĩa là trong 100 yêu cầu gửi tới server thì phải có ít nhất 95 yêu cầu phản hồi đủ nhanh — nói cách khác, p95 dưới 2000 mili giây tức là 95% người dùng sẽ thấy hệ thống phản hồi nhanh, chỉ tối đa 5% là chậm hơn. Vấn đề là nếu cứ vượt ngưỡng một lần là báo động ngay thì rất dễ báo động giả, ví dụ CPU tăng đột ngột đúng 1 giây rồi hạ liền. Nên nhóm thiết kế: chỉ cảnh báo khi vượt ngưỡng 2 lần đánh giá liên tiếp, và các lần cảnh báo phải cách nhau ít nhất 5 phút, để quản trị viên không bị làm phiền bởi những cảnh báo không cần thiết. Còn để biết hệ thống chịu tải được bao nhiêu người dùng thật, nhóm dùng công cụ k6 để mô phỏng — tức là giả lập hàng chục người dùng ảo cùng lúc đăng nhập, duyệt xe, đặt xe, tải ảnh lên y như người dùng thật, rồi đo xem server phản hồi nhanh hay chậm, có lỗi hay không. Kết quả nhóm đạt được là p95 dưới 2000 mili giây và tỷ lệ lỗi dưới 5%, dù chạy trên một server cấu hình khá nhỏ.

*(Chuyển slide 23)*

---

## Slide 23 — 4. Kiểm thử hệ thống (~45 giây)

Về phương pháp kiểm thử, nhóm không chỉ dừng lại ở kiểm thử chức năng thông thường, mà còn làm thêm một bước nhóm tâm đắc nhất: tự đóng vai kẻ tấn công để tìm cách phá chính hệ thống của mình, trước khi có ai khác làm điều đó. Cụ thể, nhóm viết kịch bản mô phỏng 3 tình huống tấn công thật. Một, cố tình hạ quyền một tài khoản xuống mức thấp nhất rồi thử truy cập một hợp đồng có nhãn bảo mật cao hơn — nhóm kiểm chứng được hệ thống phải từ chối ngay. Hai, đăng nhập liên tiếp 2 lần cùng một tài khoản nhân viên khiến phiên đăng nhập đầu bị thu hồi, rồi thử dùng lại chính phiên đã bị thu hồi đó — hệ thống cũng phải từ chối. Ba, giả lập dò mật khẩu bằng cách nhập sai liên tục tới khi tài khoản bị khoá, rồi thử nhập đúng mật khẩu ngay sau đó xem có "may mắn" vượt qua được không — và tài khoản vẫn phải tiếp tục bị khoá. Cả ba tình huống này nhóm đã viết thành kịch bản tự động, chạy lại được bất cứ lúc nào để xác nhận các cơ chế bảo mật vẫn đang hoạt động đúng, chứ không phải chỉ kiểm thử một lần rồi thôi — đây chính là ý nghĩa của kiểm thử hồi quy mà nhóm áp dụng: sau mỗi lần sửa code, chạy lại toàn bộ các kịch bản kiểm thử cũ để đảm bảo tính năng cũ không bị hỏng theo tính năng mới. Ngoài ra nhóm còn thực hiện kiểm thử giao diện, tích hợp và hiệu năng trên môi trường thật gồm VPS Ubuntu, Docker, PostgreSQL. Như bảng kết quả trên màn hình, tất cả các nhóm chức năng bảo mật đều đạt yêu cầu.

---

## Slide 24 — 5. Demo (~15 giây)

Để hội đồng thấy rõ hơn những gì nhóm vừa trình bày, em xin phép demo trực tiếp sáu nội dung: quản lý phiên đăng nhập trên nhiều thiết bị, khoá tài khoản sau 5 lần đăng nhập sai, kiểm soát truy cập MAC, mã hoá hồ sơ khách hàng kiểm tra trực tiếp trong cơ sở dữ liệu, nhật ký kiểm toán hợp đồng, và giám sát hệ thống khi chạy kiểm thử tải. Em xin chuyển qua màn hình demo.

*(Thực hiện demo trực tiếp ngoài slide — khoảng 3-4 phút, tuỳ thời gian còn lại. Demo xong quay lại slide 25.)*

---

## Slide 25 — 6. Kết luận (~35 giây)

Tổng kết lại, nhóm đã xây dựng được một hệ thống quản lý mua bán ô tô hoàn chỉnh, đồng thời triển khai đầy đủ các tính năng bảo mật đã trình bày: kiểm toán, quản lý phiên - thiết bị, khoá tài khoản, mô hình MAC, mã hoá hồ sơ, sao lưu - phục hồi, cùng với mô hình mạng VLAN và module giám sát - kiểm thử tải bằng k6. Đáng chú ý, với một server cấu hình khá nhỏ, hệ thống vẫn phục vụ ổn định khoảng 30 người dùng đồng thời và đạt ngưỡng thời gian phản hồi đề ra.

Bên cạnh đó, nhóm cũng nhìn nhận một số hạn chế: hệ thống chưa tích hợp thanh toán trực tuyến hay hỗ trợ đa chi nhánh; cơ chế đếm dung lượng lưu trữ hiện là bộ đếm cộng dồn nên cần đối soát định kỳ; và khoá dùng để mã hoá hồ sơ khách hàng nên được tách riêng khỏi khoá dùng để tra cứu thay vì dùng chung. Đây cũng là hướng phát triển tiếp theo của nhóm: xây dựng hệ thống quản lý khoá chuyên dụng, mở rộng phạm vi giám sát, và kiểm thử tải ở quy mô lớn hơn.

---

## Slide 26 — Lời cảm ơn (~10 giây)

Trên đây là toàn bộ nội dung báo cáo của nhóm em. Em xin chân thành cảm ơn thầy Nguyễn Phương Hạc đã tận tình hướng dẫn trong suốt quá trình thực hiện khoá luận, và cảm ơn quý thầy cô trong hội đồng đã lắng nghe. Em rất mong nhận được những góp ý từ quý thầy cô để nhóm hoàn thiện đề tài hơn nữa. Em xin hết phần trình bày.

---

## Lưu ý khi luyện tập

- Tổng thời gian nói ước tính ~12-13 phút, còn dư 2-3 phút cho phần demo kéo dài hơn dự kiến hoặc trả lời câu hỏi mở đầu — nên ưu tiên nói chậm, rõ ở slide 15-19 (phần MAC, mã hoá) vì đây là phần hội đồng hay hỏi lại.
- Các slide chia chương (4, 9, 14) chỉ cần đọc tiêu đề rồi chuyển ngay, không dừng lại giải thích.
- Khi tới slide có bảng hoặc hình (11, 12, 13, 18, 23), nên đưa tay/con trỏ chỉ vào đúng vị trí đang nói tới, tránh đọc liền một mạch không tương tác với slide.
- Nếu hội đồng ra hiệu cắt ngắn thời gian, có thể bỏ slide 11-13 (chỉ nói 1 câu tổng quát "phần phân tích thiết kế chi tiết có trong báo cáo") để dồn thời gian cho phần 3 và phần demo.
