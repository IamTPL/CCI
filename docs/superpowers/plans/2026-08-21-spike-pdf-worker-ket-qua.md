# Kết quả spike Worker từ Blob URL và WebAssembly

**Ghi chú:** Chưa agent nào trong dự án này có trình duyệt, nên chưa ai chạy được
`tools/spike-pdf-worker.html`. Để hoàn tất, cần double-click mở file đó bằng Chrome trên máy đích
và ghi lại các kết quả dưới đây. Liên hệ: claude04@larion.com

**Ngày chạy:** CHƯA CHẠY
**Máy:** CHƯA CHẠY

| Mục | Kết quả |
|---|---|
| location.protocol | CHƯA CHẠY |
| location.origin | CHƯA CHẠY |
| Worker cổ điển từ Blob URL | CHƯA CHẠY |
| Worker kiểu module từ Blob URL | CHƯA CHẠY |
| WebAssembly.instantiate | CHƯA CHẠY |

## Kết luận

- Thumbnail bằng `pdf.js` (quyết định bởi dòng "Worker kiểu module từ Blob URL"): **CHƯA CHẠY**
  — điền **khả thi** nếu dòng đó OK, **ngõ cụt** nếu FAIL.
- Giải mã JBIG2/JPX qua WASM (quyết định bởi dòng "WebAssembly.instantiate"): **CHƯA CHẠY**
