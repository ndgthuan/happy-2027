# Trang chúc mừng năm mới 2027

Xem web: https://ndgthuan.github.io/happy-2027/

Hầu hết những gì cần đổi (tên, lá thư, lời chúc) nằm trong **một file duy nhất: [`src/config.ts`](src/config.ts)**.

## Cách sửa ngay trên GitHub

Không cần cài gì, chỉ cần trình duyệt.

1. Mở file cần sửa, bấm hình **cây bút** ở góc phải.
2. Sửa chữ. Tìm nhanh bằng `Ctrl + F`.
3. Bấm **Commit changes**.
4. Mở tab **Actions**, chờ dấu xanh (khoảng 1 phút), rồi tải lại web bằng `Ctrl + F5`.

**Ba quy tắc để không bị lỗi:**

- Chỉ sửa phần chữ **bên trong** dấu ngoặc kép `"..."`, giữ nguyên dấu ngoặc và dấu phẩy ở cuối.
- Muốn có dấu ngoặc kép trong câu thì dùng `“ ”`, đừng dùng `"`.
- Mỗi đoạn viết trên một dòng, không bấm Enter giữa câu.

## Sửa tên, lá thư, lời chúc: `src/config.ts`

| Muốn sửa | Tìm | Hiện trên web |
|---|---|---|
| Tên người nhận trong thư | `friendName` | "Gửi **cậu** thân thương," |
| Tên người nhận ở màn hình chính | `friendDisplayInHero` | "Gửi tới **cô bạn đáng yêu nhất** — cùng ngắm pháo hoa..." |
| Tên người gửi | `senderName` | Chữ ký cuối thư |
| Nội dung lá thư | `letterParagraphs` | Mỗi dòng trong `"..."` là một đoạn |
| Lời chúc trong Hũ Điều Ước | `luckyCharms` | Sáu lá bùa |
| Năm đếm ngược | `targetYear` | Xem thêm phần "Đổi sang năm khác" |

Ví dụ đổi tên:

```ts
friendName: "Linh",
friendDisplayInHero: "Linh dễ thương",
senderName: "Minh",
```

Ví dụ lá thư, thêm hoặc bớt đoạn bằng cách thêm hoặc xóa cả dòng:

```ts
letterParagraphs: [
  "Đoạn thứ nhất của thư.",
  "Đoạn thứ hai của thư.",
  "Đoạn cuối của thư."
],
```

Mỗi lá bùa có bốn phần:

```ts
{
  icon: "🌸",                  // hình
  title: "Rạng Rỡ",            // tên trên nút
  tag: "BÙA SẮC XUÂN 2027",    // tiêu đề khi mở ra
  wish: "Lời chúc ở đây."      // lời chúc
},
```

## Sửa các chữ khác: `index.html`

Mở [`index.html`](index.html), bấm `Ctrl + F` rồi tìm đúng chữ trong cột giữa. Chỉ sửa chữ, không đụng vào phần nằm trong `< >`.

| Muốn sửa | Tìm |
|---|---|
| Tên trên tab trình duyệt | `<title>` |
| Tiêu đề lớn | `Chờ Đón Năm Mới` |
| Câu dưới tiêu đề | `cùng ngắm pháo hoa` |
| Dòng chữ mừng năm mới | `HAPPY NEW YEAR 2027` |
| Câu chúc dưới dòng đó | `Chúc năm mới rực rỡ` |
| Nút mở thư | `Mở Thư Chúc Năm Mới` |
| Nút hũ điều ước | `Hũ Điều Ước 2027` |
| Tiêu đề khung thư | `THƯ GỬI NĂM MỚI` |
| Ngày ghi trong thư | `Đêm Giao Thừa •` |
| Câu trước chữ ký | `Thương chúc mọi điều` |
| Lời giới thiệu hũ điều ước | `Chọn một chiếc bùa` |
| Dòng gợi ý cuối trang | `Chạm bất kỳ đâu` |

Vài chữ nằm trong [`src/main.ts`](src/main.ts):

| Muốn sửa | Tìm |
|---|---|
| Chữ "Gửi ... thân thương," | `thân thương` |
| Nhãn sau giao thừa | `CHÚC MỪNG NĂM MỚI` và `HAPPY NEW YEAR` |
| Dòng chữ khi phát nhạc | `Auld Lang Syne` |

Trong `main.ts`, giữ nguyên các đoạn dạng `${...}` vì đó là chỗ tự điền tên và năm.

## Đổi màu: `src/style.css`

Các màu chính nằm ở đầu [`src/style.css`](src/style.css):

| Màu | Tìm |
|---|---|
| Vàng | `--gold` |
| Hồng | `--pink` |
| Nền trang | `--bg-deep` |
| Giấy thư | `--parchment-bg` |

## Đổi sang năm khác

1. Trong `src/config.ts`, sửa `targetYear`.
2. Trong `index.html`, tìm `2027` và `2026` rồi sửa từng chỗ.

## Đổi nhạc

Cần làm trên máy tính. Chỉ thay file mp3 là chưa đủ, vì nhạc được nhúng trong `src/musicData.ts`.

1. Chép đè bài mới vào `src/assets/new-year.mp3`.
2. Mở PowerShell ở thư mục project, chạy:

```powershell
$b = [Convert]::ToBase64String([IO.File]::ReadAllBytes("$PWD\src\assets\new-year.mp3")); "export const MUSIC_BASE64: string = `"$b`";" | Out-File src\musicData.ts -Encoding utf8
```

Thư tự mở khi hết bài, nên bài càng dài thì thư mở càng trễ. Repo này công khai, chỉ nên dùng nhạc được phép chia sẻ.

## Tạo một web riêng từ bản này

1. Bấm **Fork** > **Create fork**.
2. Vào tab **Actions**, bấm nút xanh để bật workflows.
3. Vào **Settings** > **Pages**, mục **Source** chọn **GitHub Actions**.
4. Sửa `src/config.ts` rồi bấm **Commit changes**.
5. Web nằm ở `https://USERNAME.github.io/TEN-REPO/`.

Repo công khai thì ai cũng đọc được lá thư, nên đừng ghi số điện thoại, địa chỉ hay chuyện riêng tư.

## Khi gặp lỗi

| Hiện tượng | Cách xử lý |
|---|---|
| Tab Actions báo dấu đỏ | Thường do xóa nhầm dấu `"` hoặc dấu `,`. Web vẫn giữ bản cũ, sửa lại rồi commit là được |
| Dấu xanh rồi mà web chưa đổi | Bấm `Ctrl + F5`, hoặc mở bằng cửa sổ ẩn danh |
| Muốn lấy lại nội dung cũ | Mở file, bấm **History**, chọn bản cũ, copy nội dung dán lại |

## Chạy thử trên máy

Cần cài [Node.js](https://nodejs.org).

```powershell
npm install
```

```powershell
npm run dev
```

Mở http://localhost:5173. Sửa file nào, trang tự cập nhật theo.
