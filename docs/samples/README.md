# 音声サンプル

**AivisSpeech**（ポート 10101）で生成した音声サンプルです。

> これらのサンプルは VOICEVOX ではなく AivisSpeech を使用して作成されています。

## サンプル一覧

| 話者名 | スタイル | ファイル | speaker_id |
| ------ | -------- | -------- | ---------- |
| Anneli | ノーマル | [anneli_normal.wav](anneli_normal.wav) | 888753760 |
| morioki | ノーマル | [morioki_normal.wav](morioki_normal.wav) | 497929760 |
| ムッシュ山本54歳 | ノーマル | [mushu_yamamoto_normal.wav](mushu_yamamoto_normal.wav) | 1963167712 |

## 生成コマンド例

```powershell
# Claude Code で音声合成
claude -p "「こんにちは」をAnneli（ID: 888753760）で音声合成して" --allowedTools "mcp__voicebox__*"
```

## 備考

- これらのサンプルは AivisSpeech（ポート 10101）で生成されました
- 話者 ID は環境によって異なる場合があります
- `list_speakers` ツールで利用可能な話者を確認してください
