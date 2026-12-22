// Dữ liệu mẫu cho buổi Solution Interview lần 2 (MVP Phase 2).
const STATUS = {
  todo: { label: "Chưa hiểu", hint: "Mới ghi lại, chưa tìm hiểu gì." },
  doing: { label: "Đang tìm hiểu", hint: "Đã ghi chú, hỏi hoặc thử giải thích nhưng chưa tự giải thích được." },
  done: { label: "Đã hiểu", hint: "Tự giải thích được bằng lời của mình. App sẽ hẹn ôn lại." }
};

// Trạng thái câu hỏi được tính từ dữ liệu: chưa có trả lời, đã có trả lời, người hỏi đánh dấu đã giải quyết.
const Q_STATUS = {
  open: { label: "Chưa trả lời", hint: "Chưa có ai bình luận." },
  answered: { label: "Đã trả lời", hint: "Đã có bình luận, nhưng người hỏi chưa xác nhận là đã hiểu." },
  solved: { label: "Đã giải quyết", hint: "Người hỏi xác nhận câu trả lời đã giúp mình hiểu." }
};

// Môn có sẵn: dùng làm dữ liệu mẫu và để nhận ra môn trùng tên khi người dùng tự thêm môn.
const SUBJECTS = {
  net: "Lập trình mạng", ml: "Học máy", web: "Phát triển Web", sec: "An ninh mạng",
  circuit: "Mạch điện", signal: "Tín hiệu và hệ thống",
  mech: "Sức bền vật liệu", draw: "Vẽ kỹ thuật", soft: "Kỹ năng mềm"
};

const SUBJECT_ICON = {
  net: "i-swap", ml: "i-wave", web: "i-code", sec: "i-shield",
  circuit: "i-bolt", signal: "i-pulse", mech: "i-gear", draw: "i-ruler", soft: "i-leaf"
};

const SESSIONS = {
  net: ["Buổi 5 · Tầng mạng", "Buổi 6 · Tầng giao vận"],
  ml: ["Buổi 4 · Đánh giá mô hình", "Buổi 5 · Tiền xử lý dữ liệu"],
  web: ["Buổi 4 · Cơ sở dữ liệu", "Buổi 5 · JavaScript"],
  sec: ["Buổi 3 · Mật mã cơ bản"],
  circuit: ["Buổi 3 · Định luật Kirchhoff", "Buổi 4 · Mạch xoay chiều"],
  signal: ["Buổi 2 · Biến đổi Fourier"],
  mech: ["Buổi 3 · Ứng suất và biến dạng"],
  draw: ["Buổi 2 · Hình chiếu vuông góc"],
  soft: ["Buổi 1 · Mục tiêu SMART"]
};

const ALIASES = ["Bạn Cú", "Bạn Mèo", "Bạn Sóc"];

// Thành tích trả lời (dữ liệu mẫu): helpful = lượt "Hữu ích", solved = câu trả lời được người hỏi xác nhận đã giúp hiểu.
// Đạt ngưỡng thì hiện huy hiệu "Người trả lời uy tín", tên vẫn ẩn danh.
const ANSWERERS = {
  "Bạn Mèo": { helpful: 11, solved: 4 },
  "Bạn Sóc": { helpful: 3, solved: 1 },
  "Bạn Cú": { helpful: 9, solved: 3 }
};
const TRUST = { helpful: 8, solved: 3 };

// peers: số bạn khác đã ghi cùng chỗ chưa hiểu (dữ liệu mẫu).
const TOPICS = [
  {
    id: "net-tcp", prompt: "Phân biệt TCP và UDP. Khi nào nên dùng giao thức nào?", subject: "net", name: "TCP và UDP", match: ["tcp", "udp"], peers: 15,
    ask: { title: "Vì sao gọi video lại thường dùng UDP?", body: "Mình nghĩ TCP đáng tin cậy hơn. Vậy tại sao gọi video không dùng TCP để tránh mất dữ liệu?" },
    keys: ["TCP gửi lại gói bị mất và giữ đúng thứ tự, đổi lại chậm hơn.", "UDP không gửi lại nên độ trễ thấp, có thể mất gói.", "Gọi video cần trễ thấp → UDP; gửi tệp cần đủ và đúng → TCP."],
    peerAnswer: "Gọi video ưu tiên độ trễ thấp. UDP không chờ gửi lại gói bị mất, nên cuộc gọi ít bị khựng hơn."
  },
  { id: "net-handshake", prompt: "Trình bày quá trình bắt tay ba bước (three-way handshake) của TCP.", subject: "net", name: "Bắt tay 3 bước", match: ["bat tay", "handshake", "syn"], peers: 11,
    keys: ["SYN: client xin mở kết nối.", "SYN-ACK: server đồng ý và gửi số thứ tự của mình.", "ACK cuối: client xác nhận, hai chiều đều hoạt động."],
    peerAnswer: "Bạn thử vẽ hai cột client và server rồi ghi từng gói tin, nhìn sẽ dễ hơn đọc slide." },
  { id: "ml-overfit", prompt: "Quá khớp (overfitting) là gì? Nhận biết và khắc phục như thế nào?", subject: "ml", name: "Quá khớp và cách nhận biết", match: ["qua khop", "overfit"], peers: 8,
    keys: ["Quá khớp (overfitting): mô hình khớp quá sát tập huấn luyện, học cả nhiễu nên khả năng tổng quát hóa kém.", "Dấu hiệu: độ chính xác trên tập huấn luyện cao nhưng trên tập kiểm định/kiểm tra (validation/test) thấp.", "Khắc phục: tăng dữ liệu huấn luyện, giảm độ phức tạp mô hình, chính quy hóa (regularization L1/L2), dừng sớm (early stopping)."],
    peerAnswer: "Bạn thử vẽ đường loss của train và validation, sẽ thấy rõ lúc nào mô hình bắt đầu học quá." },
  { id: "ml-scale", prompt: "Chuẩn hóa dữ liệu (feature scaling) là gì? Vì sao cần chuẩn hóa?", subject: "ml", name: "Chuẩn hóa dữ liệu", match: ["chuan hoa", "scaling", "normalization"], peers: 12,
    keys: ["Đưa các đặc trưng (feature) về cùng thang đo, ví dụ Min-Max về [0, 1] hoặc Standardization về trung bình 0, độ lệch chuẩn 1.", "Tránh đặc trưng có miền giá trị lớn lấn át đặc trưng khác; giúp gradient descent hội tụ nhanh hơn.", "Chỉ tính tham số chuẩn hóa trên tập huấn luyện rồi áp dụng cho tập kiểm tra, tránh rò rỉ dữ liệu (data leakage)."],
    peerAnswer: "Bạn thử tính tay với 5 giá trị trước rồi mới dùng thư viện." },
  { id: "web-async", prompt: "Promise và async/await trong JavaScript hoạt động như thế nào?", subject: "web", name: "Bất đồng bộ trong JavaScript", match: ["bat dong bo", "async", "await", "promise"], peers: 11,
    keys: ["Promise đại diện cho kết quả sẽ có trong tương lai.", "await chờ Promise có kết quả rồi mới chạy dòng tiếp theo.", "Chỉ dùng await bên trong hàm async."],
    peerAnswer: "Bạn thử viết một hàm fetch nhỏ rồi in thứ tự log, sẽ thấy code chạy thế nào." },
  { id: "web-keys", prompt: "Phân biệt khóa chính (primary key) và khóa ngoại (foreign key).", subject: "web", name: "Khóa chính và khóa ngoại", match: ["khoa chinh", "khoa ngoai", "primary key", "foreign key"], peers: 7,
    keys: ["Khóa chính xác định duy nhất mỗi dòng trong bảng.", "Khóa ngoại trỏ tới khóa chính của bảng khác.", "Nối hai bảng bằng cột khóa ngoại = khóa chính."],
    peerAnswer: "Bạn thử vẽ hai bảng Sinh viên và Lớp, rồi nối cột liên kết giữa chúng." },
  { id: "sec-hash", prompt: "Phân biệt băm (hashing), mã hóa (encryption) và mã hóa Base64 (encoding).", subject: "sec", name: "Băm và mã hóa", match: ["bam", "hash", "ma hoa", "base64"], peers: 10,
    keys: ["Băm là một chiều, không đảo ngược được.", "Mã hóa có khóa và giải mã lại được.", "Base64 chỉ là cách biểu diễn, ai cũng giải được."],
    peerAnswer: "Bạn thử lập bảng ba cột: mục đích, có khóa không, có đảo ngược được không." },
  { id: "circuit-kcl", prompt: "Phát biểu định luật Kirchhoff về dòng điện (KCL) và điện áp (KVL).", subject: "circuit", name: "Định luật Kirchhoff", match: ["kirchhoff", "kcl", "kvl"], peers: 9,
    keys: ["KCL: tổng dòng vào một nút bằng tổng dòng ra.", "KVL: tổng điện áp trên một vòng kín bằng 0.", "Chọn chiều tùy ý, ra số âm là chiều thật ngược lại."],
    peerAnswer: "Bạn chọn chiều dòng điện tùy ý trước, nếu ra số âm thì chỉ là chiều thật ngược lại thôi." },
  { id: "mech-stress", prompt: "Ứng suất và biến dạng là gì? Chúng liên hệ với nhau thế nào trong miền đàn hồi?", subject: "mech", name: "Ứng suất và biến dạng", match: ["ung suat", "bien dang", "stress"], peers: 6,
    keys: ["Ứng suất = lực / diện tích.", "Biến dạng = độ dãn / chiều dài ban đầu.", "Trong miền đàn hồi, ứng suất tỉ lệ với biến dạng."],
    peerAnswer: "Bạn thử vẽ biểu đồ ứng suất – biến dạng của thép rồi đánh dấu giới hạn đàn hồi." },
  { id: "soft-smart", prompt: "Mục tiêu SMART gồm những tiêu chí nào? Giải thích từng tiêu chí.", subject: "soft", name: "Mục tiêu SMART", match: ["smart"], peers: 9,
    keys: ["S – Cụ thể: nói rõ muốn đạt điều gì.", "M – Đo lường được: có con số để biết đã đạt chưa.", "A – Khả thi: sức mình làm được.", "R – Liên quan: phục vụ mục tiêu lớn hơn của mình.", "T – Có thời hạn: đặt mốc thời gian hoàn thành."],
    peerAnswer: "SMART là 5 tiêu chí để viết mục tiêu: Cụ thể, Đo lường được, Khả thi, Liên quan, Có thời hạn. Ví dụ: thay vì “học tiếng Nhật tốt hơn”, hãy viết “đạt N3 trong tháng 12 năm nay, mỗi ngày học 30 phút”.",
    // Các câu trả lời mẫu đến sau peerAnswer.
    moreAnswers: [
      { who: "Bạn Sóc", text: "Mình hay kiểm tra bằng 5 câu hỏi: Mình muốn đạt điều gì? Đo bằng con số nào? Sức mình có làm được không? Nó giúp gì cho mục tiêu lớn hơn? Khi nào xong? Câu nào chưa trả lời được thì sửa lại đúng phần đó.", source: "“đọc sách nhiều hơn” chưa có con số và thời hạn → “đọc xong 2 cuốn trước 30/6”." },
      { who: "Bạn Thỏ", text: "Mình từng nhầm chữ A và chữ R. A (Khả thi) là hỏi mình có đủ thời gian và khả năng không. R (Liên quan) là hỏi mục tiêu này có thật sự cần cho mình không. Có mục tiêu làm được nhưng không liên quan gì đến điều mình đang hướng tới.", source: "" },
      { who: "Bạn Gấu", text: "Bạn thử lấy một mục tiêu thật của mình trong học kỳ này rồi viết lại theo từng chữ S, M, A, R, T. Làm một lần với mục tiêu của chính mình sẽ dễ nhớ hơn học thuộc định nghĩa.", source: "“qua môn Học máy” → “đạt từ 7 điểm cuối kỳ, mỗi tuần làm xong 1 bài tập”." }
    ] }
];

// Câu hỏi mẫu trên Hỏi đáp. mine: câu do chính người dùng hỏi; helpful: người hỏi đánh dấu "Đánh dấu hữu ích".
const BOARD = [
  { subject: "net", topicId: "net-tcp", entry: "tcp", mine: true, who: "Bạn Cú", title: "Vì sao gọi video lại thường dùng UDP?", body: "Mình nghĩ TCP đáng tin cậy hơn. Vậy tại sao gọi video không dùng TCP để tránh mất dữ liệu?", minutes: 40, wonder: 16, answers: [
    { who: "Bạn Sóc", text: "Một khung hình đến trễ thường không còn hữu ích. Với tệp thì khác: cần nhận đủ và đúng thứ tự, nên dùng TCP.", votes: 3, source: "Ví dụ: tải tệp PDF thiếu 1 byte là mở không được → phải dùng TCP." },
    { who: "Bạn Mèo", text: "Gọi video ưu tiên độ trễ thấp. UDP không chờ gửi lại gói bị mất, nên cuộc gọi ít bị khựng hơn.", votes: 12, source: "Slide Lập trình mạng, buổi 6 · trang 14 (so sánh TCP và UDP)." }
  ] },
  { subject: "net", topicId: null, who: "Bạn Sóc", title: "Khi nào cần đặt thời gian chờ cho gói tin?", body: "Mình chưa rõ thời gian chờ ảnh hưởng thế nào đến việc gửi lại.", minutes: 75, wonder: 4, answers: [] },
  { subject: "net", topicId: "net-handshake", who: "Bạn Mèo", title: "Bắt tay TCP cần 3 bước để làm gì?", body: "Mình chưa hiểu bước cuối có tác dụng gì.", minutes: 300, wonder: 7, resolved: true, answers: [
    { who: "Bạn Cú", text: "Để hai bên xác nhận cả chiều gửi và chiều nhận đều hoạt động.", helpful: true, votes: 6, source: "Giáo trình Mạng máy tính, mục 3.5.6" },
    { who: "Bạn Sóc", text: "Bước này cũng đồng bộ số thứ tự trước khi truyền dữ liệu.", votes: 2 }
  ] },
  { subject: "web", topicId: "web-async", who: "Bạn Mèo", title: "Khi nào nên chờ kết quả bằng await?", body: "Mình chưa rõ khi nào nên đợi dữ liệu trước khi cập nhật giao diện.", minutes: 55, wonder: 3, answers: [] },
  { subject: "ml", topicId: "ml-overfit", who: "Bạn Cú", title: "Train 99%, test 70% có phải quá khớp không?", body: "Mô hình của mình có đang tốt không?", minutes: 130, wonder: 5, answers: [
    { who: "Bạn Sóc", text: "Khoảng cách lớn như vậy thường là dấu hiệu quá khớp. Bạn thử thêm dữ liệu hoặc giảm độ phức tạp của mô hình.", votes: 4 }
  ] },
  { subject: "sec", topicId: "sec-hash", who: "Bạn Cú", title: "Base64 có phải là mã hóa không?", body: "Mình thấy chuỗi đọc không hiểu được.", minutes: 1500, wonder: 3, resolved: true, answers: [
    { who: "Bạn Mèo", text: "Không. Base64 chỉ là cách biểu diễn dữ liệu, ai cũng giải được.", helpful: true, votes: 8, source: "Ví dụ: “SFVTVA==” giải Base64 ra ngay chữ “HUST”, không cần khóa." }
  ] }
];

// Ảnh mẫu "trang chiếu buổi 6" cho ghi chú TCP và UDP.
const SAMPLE_SLIDE = "data:image/svg+xml;charset=utf-8," + encodeURIComponent(
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 640 300"><rect width="640" height="300" rx="16" fill="#fbfaf5"/><text x="32" y="52" font-family="Arial" font-size="26" font-weight="700" fill="#234133">Buổi 6 · TCP và UDP</text><rect x="32" y="80" width="272" height="188" rx="12" fill="#e9f0e4"/><rect x="336" y="80" width="272" height="188" rx="12" fill="#f6e8da"/><text x="52" y="118" font-family="Arial" font-size="22" font-weight="700" fill="#2c5e48">TCP</text><text x="356" y="118" font-family="Arial" font-size="22" font-weight="700" fill="#8a5233">UDP</text><g font-family="Arial" font-size="17" fill="#2d3d34"><text x="52" y="156">• Có kết nối</text><text x="52" y="188">• Gửi lại gói bị mất</text><text x="52" y="220">• Đúng thứ tự</text><text x="356" y="156">• Không kết nối</text><text x="356" y="188">• Không gửi lại</text><text x="356" y="220">• Độ trễ thấp</text></g></svg>`
);
