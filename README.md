# voicebox-mcp

VOICEVOX 互換の音声合成エンジンと連携する MCP サーバーです。

## セットアップガイド

> **注意**: 現在のドキュメントは Windows 環境向けです。macOS/Linux の場合はパスや設定ファイルの場所が異なります。

お使いの音声合成エンジンに合わせて設定してください。

| エンジン | ポート | ガイド |
| -------- | ------ | ------ |
| VOICEVOX | 50021 | [docs/setup-voicevox.md](docs/setup-voicevox.md) |
| AivisSpeech | 10101 | [docs/setup-aivisspeech.md](docs/setup-aivisspeech.md) |

---

## 前提条件

- Node.js 18 以上
- [VOICEVOX](https://voicevox.hiroshiba.jp/) がインストールされ、起動していること

## インストール

```bash
npm install
npm run build
```

## 環境変数

| 変数名          | 説明                      | デフォルト値             |
| --------------- | ------------------------- | ------------------------ |
| `VOICEVOX_HOST` | VOICEVOX エンジンのホスト | `http://localhost:50021` |

> **重要**: `.env` ファイルは Claude Desktop / Claude Code からは読み込まれません。各クライアントの設定ファイルで環境変数を明示的に指定してください。

---

## Claude Desktop（GUI 版）での設定

### 設定ファイルの場所

```
%APPDATA%\Claude\claude_desktop_config.json
```

### 設定例（デフォルトポート）

```json
{
  "mcpServers": {
    "voicebox": {
      "command": "node",
      "args": ["<path-to-voicebox-mcp>/dist/index.js"]
    }
  }
}
```

### 設定例（ポートを変更する場合）

```json
{
  "mcpServers": {
    "voicebox": {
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

## Claude Code（CLI 版）での設定

### MCP サーバーの追加（デフォルトポート）

```powershell
claude mcp add voicebox --scope user -- node "<path-to-voicebox-mcp>/dist/index.js"
```

### MCP サーバーの追加（ポートを変更する場合）

```powershell
claude mcp add voicebox --scope user -e VOICEVOX_HOST=http://127.0.0.1:10101 -- node "<path-to-voicebox-mcp>/dist/index.js"
```

> `<path-to-voicebox-mcp>` は voicebox-mcp をインストールしたディレクトリの絶対パスに置き換えてください。

> **注意**: Claude Code 環境では `localhost` が名前解決できない場合があります。`127.0.0.1` を使用してください。

### 接続確認

```powershell
claude mcp list
```

`✓ Connected` と表示されれば OK です。

### 使用方法

#### 非対話モード（ワンショット）

```powershell
claude -p "VOICEVOXの話者一覧を取得して" --allowedTools "mcp__voicebox__*"
```

#### 対話モード

```powershell
claude
```

プロンプトで「list_speakers ツールを実行して」のように入力します。

---

## 利用可能なツール

### list_speakers

VOICEVOX で利用可能な話者（キャラクター）の一覧を取得します。

### synthesize_speech

テキストを音声に変換し、WAV ファイルとして保存します。

| パラメータ      | 必須 | 説明                 | デフォルト   |
| --------------- | ---- | -------------------- | ------------ |
| `text`          | ✓    | 音声合成するテキスト | -            |
| `speaker_id`    |      | 話者 ID              | 0            |
| `output_path`   |      | 出力ファイルパス     | ./output.wav |
| `speed`         |      | 話速（0.5〜2.0）     | 1.0          |
| `pitch`         |      | 音高（-0.15〜0.15）  | 0.0          |
| `return_base64` |      | Base64 で返すか      | false        |

### get_audio_query

テキストから音声合成用のクエリを生成します。詳細なパラメータ調整が必要な場合に使用します。

### connect_waves

複数の Base64 エンコードされた WAV データを一つに結合します。

---

## 設定の比較

| 項目         | Desktop 版                                    | Code 版（CLI）              |
| ------------ | --------------------------------------------- | --------------------------- |
| 設定ファイル | `%APPDATA%\Claude\claude_desktop_config.json` | `~/.claude.json`            |
| localhost    | `localhost` で動作                            | `127.0.0.1` を推奨          |
| スコープ     | なし                                          | `--scope user` でグローバル |
| ツール許可   | 自動                                          | `--allowedTools` で指定     |
| 環境変数     | `env` オブジェクトで指定                      | `-e` オプションで指定       |

---

## トラブルシューティング

### よくある問題

| 症状                                | 原因                                          | 対処法                                      |
| ----------------------------------- | --------------------------------------------- | ------------------------------------------- |
| `fetch failed` エラー               | VOICEVOX が起動していない、またはポートが違う | VOICEVOX の起動確認、環境変数でポートを指定 |
| `mcp list` で `✗ Failed to connect` | MCP サーバーのパスが間違っている              | 正しいパスで `claude mcp add` をやり直す    |
| Desktop 版で接続失敗                | 環境変数が設定されていない                    | `env` オブジェクトで `VOICEVOX_HOST` を指定 |
| CLI 版で `localhost` が解決できない | 名前解決の問題                                | `127.0.0.1` を使用                          |

### 確認コマンド

```powershell
# VOICEVOX の起動確認
curl http://localhost:50021/version

# MCP サーバーの接続状態
claude mcp list

# Claude Desktop の設定確認
cat "$env:APPDATA\Claude\claude_desktop_config.json"

# Claude Code の設定確認
cat "$env:USERPROFILE\.claude.json"
```

---

## ライセンス

MIT
