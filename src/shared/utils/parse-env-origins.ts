// Phân tích và chuẩn hóa danh sách origin từ biến môi trường (hỗ trợ tách bằng dấu phẩy)
export function parseEnvOrigins(...values: (string | undefined)[]) {
  const output: string[] = [];

  for (const v of values) {
    if (!v) continue; // Bỏ qua nếu giá trị rỗng hoặc undefined

    for (const part of v.split(',')) {
      // Tách chuỗi theo dấu phẩy
      const s = part.trim(); // Loại bỏ khoảng trắng thừa

      if (s) {
        output.push(s); // Thêm vào danh sách nếu hợp lệ
      }
    }
  }

  return [...new Set(output)]; // Loại bỏ các phần tử trùng lặp và trả về
}
