const usageMap = new Map();

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const ip = req.headers['x-forwarded-for'] || 'unknown';
  const today = new Date().toISOString().split('T')[0];
  const key = `${ip}-${today}`;
  const count = usageMap.get(key) || 0;

  if (count >= 3) {
    return res.status(429).json({ error: '1日の無料利用回数（3回）に達しました。明日また使えます。' });
  }

  usageMap.set(key, count + 1);

  const { csvText, fileName } = req.body;

  if (!csvText) {
    return res.status(400).json({ error: 'CSVデータが必要です' });
  }

  const prompt = `以下はCSVファイル「${fileName || 'データ'}」の内容です。
データアナリストとして分析してください。

【出力形式】
## データ概要
（何のデータか、行数・列数・期間など）

## 主要な発見・気づき
（箇条書きで5項目。数字を使って具体的に）

## 注目すべきトレンド
（増加・減少・異常値など）

## ビジネスへの示唆
（このデータから何をすべきか）

## 追加で分析すべき点
（さらに深掘りするとよいこと）

【CSVデータ】
${csvText.slice(0, 8000)}`;

  try {
    const response = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-api-key': process.env.ANTHROPIC_API_KEY,
        'anthropic-version': '2023-06-01',
      },
      body: JSON.stringify({
        model: 'claude-haiku-4-5-20251001',
        max_tokens: 2000,
        messages: [{ role: 'user', content: prompt }],
      }),
    });

    const data = await response.json();
    if (data.error) throw new Error(data.error.message);

    const analysis = data.content?.[0]?.text ?? '';
    const remaining = 3 - (count + 1);
    return res.status(200).json({ analysis, remaining });

  } catch (error) {
    console.error('API Error:', error);
    return res.status(500).json({ error: '分析に失敗しました。もう一度お試しください。' });
  }
}