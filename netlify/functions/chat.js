const json = (status, body) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json" }
  });

export default async (req) => {
  if (req.method !== "POST") {
    return new Response("Method Not Allowed", { status: 405 });
  }

  try {
    const { message, history = [], mode = "tam-su" } = await req.json();
    const apiKey = process.env.GEMINI_API_KEY;

    if (!apiKey) {
      return json(500, {
        error: "Chưa gắn GEMINI_API_KEY trong Environment variables của Netlify."
      });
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

    const baseUrl = (
      process.env.GOOGLE_GEMINI_BASE_URL || "https://generativelanguage.googleapis.com"
    ).replace(/\/+$/, "");

    const response = await fetch(
      `${baseUrl}/v1beta/models/gemini-2.5-flash:generateContent`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json", "x-goog-api-key": apiKey },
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

    return json(200, { reply });
  } catch (err) {
    return json(500, { error: err.message });
  }
};
