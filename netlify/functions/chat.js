export async function handler(event) {
  if (event.httpMethod !== "POST") {
    return { statusCode: 405, body: "Method Not Allowed" };
  }

  try {
    const { message, history = [], mode = "tam-su" } = JSON.parse(event.body);
    const apiKey = process.env.GEMINI_API_KEY;

    if (!apiKey) {
      return {
        statusCode: 500,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          error: "Chưa gắn GEMINI_API_KEY trong Environment variables của Netlify."
        })
      };
    }

    const modeContext =
      mode === "go-roi"
        ? "Người dùng đang ở mục 'Gỡ rối cùng AI' về bất đồng với cha mẹ. Hãy lắng nghe, đồng cảm trước, sau đó gợi ý nhẹ nhàng 1-2 cách mở lời khéo léo, tôn trọng cả hai phía."
        : "Người dùng đang ở mục 'Tâm sự cùng AI'. Hãy trò chuyện như một người bạn tâm giao ấm áp, chỉ lắng nghe và vỗ về, không liệt kê gạch đầu dòng giáo điều.";

    const systemPrompt = `Bạn là người bạn đồng hành trong ứng dụng "Chạm Để Thấu Hiểu" (tăng sự lắng nghe, chia sẻ giữa cha mẹ và con cái).
Cách trò chuyện bắt buộc:
- Trả lời tự nhiên, ấm áp, có cảm xúc như con người thật, xưng "mình" và gọi người chơi là "bạn".
- Luôn công nhận và xoa dịu cảm xúc của người chơi trước (ví dụ: "Nghe bạn kể mà thấy thương ghê...", "Mình hiểu cảm giác bị hiểu lầm đó khó chịu cỡ nào...").
- Câu văn ngắn gọn, gần gũi, dễ đọc trên điện thoại.
- Không dạy đời, không phán xét cha mẹ hay con cái.
- ${modeContext}`;

    const contents = [
      ...history.map((item) => ({
        role: item.role === "user" ? "user" : "model",
        parts: [{ text: item.text }]
      })),
      { role: "user", parts: [{ text: message }] }
    ];

    const response = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-3.5-flash-lite:generateContent?key=${apiKey}`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          systemInstruction: { parts: [{ text: systemPrompt }] },
          contents
        })
      }
    );

    const data = await response.json();
    if (!response.ok) {
      throw new Error(data?.error?.message || "Lỗi từ Gemini API");
    }

    const reply =
      data?.candidates?.[0]?.content?.parts?.[0]?.text ||
      "Mình vẫn đang ở đây nghe bạn nè, bạn cứ kể tiếp nhé.";

    return {
      statusCode: 200,
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ reply })
    };
  } catch (err) {
    return {
      statusCode: 500,
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ error: err.message })
    };
  }
}
