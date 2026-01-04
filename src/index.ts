#!/usr/bin/env node

import "dotenv/config";
import { Server } from "@modelcontextprotocol/sdk/server/index.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import {
  CallToolRequestSchema,
  ListToolsRequestSchema,
} from "@modelcontextprotocol/sdk/types.js";
import * as fs from "fs/promises";
import * as path from "path";

const VOICEVOX_HOST = process.env.VOICEVOX_HOST || "http://localhost:50021";

interface Speaker {
  name: string;
  speaker_uuid: string;
  styles: {
    name: string;
    id: number;
  }[];
}

interface AudioQuery {
  accent_phrases: unknown[];
  speedScale: number;
  pitchScale: number;
  intonationScale: number;
  volumeScale: number;
  prePhonemeLength: number;
  postPhonemeLength: number;
  outputSamplingRate: number;
  outputStereo: boolean;
  kana: string;
}

async function fetchVoicevox(
  endpoint: string,
  options: RequestInit = {}
): Promise<Response> {
  const url = `${VOICEVOX_HOST}${endpoint}`;
  console.error(`[DEBUG] VOICEVOX_HOST: ${VOICEVOX_HOST}`);
  console.error(`[DEBUG] Fetching: ${url}`);
  try {
    const response = await fetch(url, options);
    console.error(`[DEBUG] Response status: ${response.status}`);
    if (!response.ok) {
      throw new Error(`VOICEVOX API error: ${response.status} ${response.statusText}`);
    }
    return response;
  } catch (error) {
    console.error(`[DEBUG] Fetch error:`, error);
    throw error;
  }
}
async function getSpeakers(): Promise<Speaker[]> {
  const response = await fetchVoicevox("/speakers");
  return response.json();
}

async function createAudioQuery(text: string, speakerId: number): Promise<AudioQuery> {
  const response = await fetchVoicevox(
    `/audio_query?text=${encodeURIComponent(text)}&speaker=${speakerId}`,
    { method: "POST" }
  );
  return response.json();
}

async function synthesize(
  audioQuery: AudioQuery,
  speakerId: number
): Promise<ArrayBuffer> {
  const response = await fetchVoicevox(
    `/synthesis?speaker=${speakerId}`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(audioQuery),
    }
  );
  return response.arrayBuffer();
}

async function connectWaves(base64Waves: string[]): Promise<ArrayBuffer> {
  const response = await fetchVoicevox("/connect_waves", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(base64Waves),
  });
  return response.arrayBuffer();
}

const server = new Server(
  {
    name: "voicebox-mcp",
    version: "1.0.0",
  },
  {
    capabilities: {
      tools: {},
    },
  }
);

server.setRequestHandler(ListToolsRequestSchema, async () => {
  return {
    tools: [
      {
        name: "list_speakers",
        description:
          "VOICEVOXで利用可能な話者（キャラクター）の一覧を取得します",
        inputSchema: {
          type: "object",
          properties: {},
          required: [],
        },
      },
      {
        name: "synthesize_speech",
        description:
          "テキストを音声に変換します。ファイル保存またはBase64エンコードされた音声データを返せます。VOICEVOXエンジンが起動している必要があります。",
        inputSchema: {
          type: "object",
          properties: {
            text: {
              type: "string",
              description: "音声合成するテキスト",
            },
            speaker_id: {
              type: "number",
              description:
                "話者ID（list_speakersで取得可能）。デフォルトは0（四国めたん）",
              default: 0,
            },
            output_path: {
              type: "string",
              description:
                "出力するWAVファイルのパス。return_base64がfalseの場合に使用。省略時は./output.wavに保存",
            },
            speed: {
              type: "number",
              description: "話速（0.5〜2.0）。デフォルトは1.0",
              default: 1.0,
            },
            pitch: {
              type: "number",
              description: "音高（-0.15〜0.15）。デフォルトは0.0",
              default: 0.0,
            },
            return_base64: {
              type: "boolean",
              description: "trueの場合、ファイル保存せずBase64エンコードされた音声データを返す。connect_wavesで結合する場合に使用",
              default: false,
            },
          },
          required: ["text"],
        },
      },
      {
        name: "get_audio_query",
        description:
          "テキストから音声合成用のクエリを生成します。詳細なパラメータ調整が必要な場合に使用します。",
        inputSchema: {
          type: "object",
          properties: {
            text: {
              type: "string",
              description: "音声合成するテキスト",
            },
            speaker_id: {
              type: "number",
              description: "話者ID。デフォルトは0",
              default: 0,
            },
          },
          required: ["text"],
        },
      },
      {
        name: "connect_waves",
        description:
          "複数のBase64エンコードされたWAVデータを一つに結合します。synthesize_speechでreturn_base64=trueで取得した音声を結合する際に使用します。",
        inputSchema: {
          type: "object",
          properties: {
            waves: {
              type: "array",
              items: { type: "string" },
              description: "Base64エンコードされたWAVデータの配列",
            },
            output_path: {
              type: "string",
              description: "出力するWAVファイルのパス。省略時はBase64で返す",
            },
          },
          required: ["waves"],
        },
      },
    ],
  };
});

server.setRequestHandler(CallToolRequestSchema, async (request) => {
  const { name, arguments: args } = request.params;

  try {
    switch (name) {
      case "list_speakers": {
        const speakers = await getSpeakers();
        const formatted = speakers.map((speaker) => ({
          name: speaker.name,
          styles: speaker.styles.map((style) => ({
            name: style.name,
            id: style.id,
          })),
        }));
        return {
          content: [
            {
              type: "text",
              text: JSON.stringify(formatted, null, 2),
            },
          ],
        };
      }

      case "synthesize_speech": {
        const text = args?.text as string;
        const speakerId = (args?.speaker_id as number) ?? 0;
        const outputPath = (args?.output_path as string) || "./output.wav";
        const speed = (args?.speed as number) ?? 1.0;
        const pitch = (args?.pitch as number) ?? 0.0;
        const returnBase64 = (args?.return_base64 as boolean) ?? false;

        const audioQuery = await createAudioQuery(text, speakerId);
        audioQuery.speedScale = speed;
        audioQuery.pitchScale = pitch;

        const audioData = await synthesize(audioQuery, speakerId);

        if (returnBase64) {
          const base64 = Buffer.from(audioData).toString("base64");
          return {
            content: [
              {
                type: "text",
                text: base64,
              },
            ],
          };
        }

        const absolutePath = path.resolve(outputPath);
        await fs.writeFile(absolutePath, Buffer.from(audioData));

        return {
          content: [
            {
              type: "text",
              text: `音声ファイルを保存しました: ${absolutePath}`,
            },
          ],
        };
      }

      case "get_audio_query": {
        const text = args?.text as string;
        const speakerId = (args?.speaker_id as number) ?? 0;

        const audioQuery = await createAudioQuery(text, speakerId);
        return {
          content: [
            {
              type: "text",
              text: JSON.stringify(audioQuery, null, 2),
            },
          ],
        };
      }

      case "connect_waves": {
        const waves = args?.waves as string[];
        const outputPath = args?.output_path as string | undefined;

        const audioData = await connectWaves(waves);

        if (outputPath) {
          const absolutePath = path.resolve(outputPath);
          await fs.writeFile(absolutePath, Buffer.from(audioData));
          return {
            content: [
              {
                type: "text",
                text: `結合した音声ファイルを保存しました: ${absolutePath}`,
              },
            ],
          };
        }

        const base64 = Buffer.from(audioData).toString("base64");
        return {
          content: [
            {
              type: "text",
              text: base64,
            },
          ],
        };
      }

      default:
        throw new Error(`Unknown tool: ${name}`);
    }
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    return {
      content: [
        {
          type: "text",
          text: `エラー: ${message}`,
        },
      ],
      isError: true,
    };
  }
});

async function main() {
  const transport = new StdioServerTransport();
  await server.connect(transport);
  console.error("VOICEVOX MCP server started");
}

main().catch(console.error);
