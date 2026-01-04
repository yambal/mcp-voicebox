# AivisSpeech 設定ガイド

> **注意**: このガイドは Windows 環境向けです。macOS/Linux の場合はパスや設定ファイルの場所が異なります。

AivisSpeech（デフォルトポート: `10101`）を使用する場合の設定方法です。

## 前提条件

- [AivisSpeech](https://aivis-project.com/) がインストールされ、起動していること
- Node.js 18 以上

## 動作確認

```powershell
curl http://localhost:10101/version
```

バージョンが表示されれば AivisSpeech は起動しています。

---

## Claude Desktop（GUI 版）

### 設定ファイルの場所

```
%APPDATA%\Claude\claude_desktop_config.json
```

### 設定内容

```json
{
  "mcpServers": {
    "aivisspeech": {
      "command": "node",
      "args": ["<path-to-voicebox-mcp>/dist/index.js"],
      "env": {
        "VOICEVOX_HOST": "http://localhost:10101"
      }
    }
  }
}
```

> `<path-to-voicebox-mcp>` は voicebox-mcp をインストールしたディレクトリの絶対パスに置き換えてください。

### 反映方法

設定ファイルを編集後、Claude Desktop を再起動してください。

---

## Claude Code（CLI 版）

### MCP サーバーの追加

```powershell
claude mcp add aivisspeech --scope user -e VOICEVOX_HOST=http://127.0.0.1:10101 -- node "<path-to-voicebox-mcp>/dist/index.js"
```

> `<path-to-voicebox-mcp>` は voicebox-mcp をインストールしたディレクトリの絶対パスに置き換えてください。

> **注意**: CLI 環境では `localhost` が名前解決できない場合があるため `127.0.0.1` を使用しています。

### 接続確認

```powershell
claude mcp list
```

`aivisspeech: ... ✓ Connected` と表示されれば OK です。

### 使用例

```powershell
# 話者一覧を取得
claude -p "AivisSpeechの話者一覧を取得して" --allowedTools "mcp__aivisspeech__*"

# 音声合成
claude -p "「こんにちは」を音声合成して" --allowedTools "mcp__aivisspeech__*"
```

---

## トラブルシューティング

| 症状 | 対処法 |
|------|--------|
| `fetch failed` エラー | AivisSpeech が起動しているか確認 |
| 接続失敗（CLI） | `localhost` を `127.0.0.1` に変更 |
| ポートが違う | AivisSpeech の設定でポートを確認 |

---

## 音声サンプル

AivisSpeech で生成した音声サンプルを用意しています。

[samples/README.md](samples/README.md)

---

## 備考

AivisSpeech は VOICEVOX と互換性のある API を提供しているため、同じ MCP サーバーで利用できます。
