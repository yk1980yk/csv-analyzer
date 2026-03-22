import { useState, useRef } from 'react';
import Papa from 'papaparse';

export default function App() {
  const [file,      setFile]      = useState(null);
  const [preview,   setPreview]   = useState([]);
  const [csvText,   setCsvText]   = useState('');
  const [analysis,  setAnalysis]  = useState('');
  const [loading,   setLoading]   = useState(false);
  const [error,     setError]     = useState('');
  const [remaining, setRemaining] = useState(3);
  const [copied,    setCopied]    = useState(false);
  const inputRef = useRef(null);

  const handleFileChange = (e) => {
    const f = e.target.files[0];
    if (!f) return;
    if (!f.name.endsWith('.csv')) {
      setError('CSVファイルを選択してください');
      return;
    }
    setFile(f);
    setError('');
    setAnalysis('');

    // CSVをパースしてプレビュー表示
    Papa.parse(f, {
      complete: (result) => {
        setPreview(result.data.slice(0, 5)); // 最初の5行をプレビュー
        setCsvText(result.data.map(row => row.join(',')).join('\n'));
      },
      encoding: 'UTF-8',
    });
  };

  const handleAnalyze = async () => {
    if (!csvText) {
      setError('CSVファイルを選択してください');
      return;
    }
    setLoading(true);
    setError('');
    setAnalysis('');

    try {
      const res = await fetch('/api/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ csvText, fileName: file?.name }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? '分析に失敗しました');
      setAnalysis(data.analysis);
      setRemaining(data.remaining);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleCopy = async () => {
    await navigator.clipboard.writeText(analysis);
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  };

  return (
    <div style={{ maxWidth: 680, margin: '0 auto', padding: '2rem 1rem' }}>
      <h1 style={{ fontSize: 22, fontWeight: 500, marginBottom: 4 }}>
        CSVデータ分析ツール
      </h1>
      <p style={{ fontSize: 14, color: '#666', marginBottom: 8 }}>
        CSVをアップするだけでAIがデータを自動分析します
      </p>
      <p style={{
        fontSize: 12,
        color: remaining <= 1 ? '#e74c3c' : '#999',
        marginBottom: 24,
      }}>
        今日の残り回数：{remaining} / 3回
      </p>

      {/* アップロードエリア */}
      <div
        onClick={() => inputRef.current.click()}
        style={{
          border: `2px dashed ${file ? '#2d2d2d' : '#ddd'}`,
          borderRadius: 12, padding: '32px 20px',
          textAlign: 'center', cursor: 'pointer',
          marginBottom: 16, background: '#fafafa',
        }}
      >
        <input
          ref={inputRef}
          type="file"
          accept=".csv"
          onChange={handleFileChange}
          style={{ display: 'none' }}
        />
        {file ? (
          <>
            <p style={{ fontSize: 15, fontWeight: 500, margin: '0 0 4px' }}>
              {file.name}
            </p>
            <p style={{ fontSize: 12, color: '#999', margin: 0 }}>
              {(file.size / 1024).toFixed(0)} KB
            </p>
          </>
        ) : (
          <>
            <p style={{ fontSize: 14, color: '#666', margin: '0 0 4px' }}>
              クリックしてCSVを選択
            </p>
            <p style={{ fontSize: 12, color: '#bbb', margin: 0 }}>
              .csv ファイルのみ対応
            </p>
          </>
        )}
      </div>

      {/* プレビューテーブル */}
      {preview.length > 0 && (
        <div style={{ marginBottom: 16, overflowX: 'auto' }}>
          <p style={{ fontSize: 12, color: '#666', marginBottom: 6 }}>
            プレビュー（先頭5行）
          </p>
          <table style={{
            width: '100%', borderCollapse: 'collapse',
            fontSize: 12, tableLayout: 'fixed',
          }}>
            {preview.map((row, ri) => (
              <tr key={ri} style={{ background: ri === 0 ? '#f5f5f5' : '#fff' }}>
                {row.map((cell, ci) => (
                  <td key={ci} style={{
                    padding: '4px 8px',
                    border: '1px solid #eee',
                    overflow: 'hidden',
                    textOverflow: 'ellipsis',
                    whiteSpace: 'nowrap',
                    fontWeight: ri === 0 ? 500 : 400,
                  }}>
                    {cell}
                  </td>
                ))}
              </tr>
            ))}
          </table>
        </div>
      )}

      {/* 分析ボタン */}
      <button
        onClick={handleAnalyze}
        disabled={loading || !file}
        style={{
          width: '100%', padding: '12px 0',
          background: loading || !file ? '#ccc' : '#2d2d2d',
          color: '#fff', border: 'none', borderRadius: 8,
          fontSize: 14, fontWeight: 500,
          cursor: loading || !file ? 'not-allowed' : 'pointer',
        }}
      >
        {loading ? 'AIが分析中...' : 'データを分析する'}
      </button>

      {error && (
        <p style={{ color: '#c0392b', fontSize: 13, marginTop: 12 }}>{error}</p>
      )}

      {/* 結果表示 */}
      {analysis && (
        <div style={{
          marginTop: 24, border: '1px solid #eee',
          borderRadius: 10, padding: '20px', background: '#fff',
        }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
            <span style={{ fontSize: 13, color: '#666' }}>分析結果</span>
            <button
              onClick={handleCopy}
              style={{
                padding: '4px 14px', fontSize: 12,
                border: '1px solid #ddd', borderRadius: 12,
                background: copied ? '#e8f5e9' : '#fff',
                color: copied ? '#2e7d32' : '#666',
                cursor: 'pointer',
              }}
            >
              {copied ? 'コピー済み' : 'コピー'}
            </button>
          </div>
          <div style={{
            fontSize: 14, lineHeight: 1.8,
            whiteSpace: 'pre-wrap', color: '#333',
          }}>
            {analysis}
          </div>
        </div>
      )}
    </div>
  );
}