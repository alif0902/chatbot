import { NextRequest, NextResponse } from "next/server";

type Message = {
  role: "user" | "assistant" | "system";
  content: string;
};

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

function extractText(result: unknown): string {
  if (
    isRecord(result) &&
    typeof result.output_text === "string" &&
    result.output_text.trim().length > 0
  ) {
    return result.output_text.trim();
  }

  const segments: string[] = [];
  const output = isRecord(result) && Array.isArray(result.output)
    ? (result.output as unknown[])
    : [];

  for (const item of output) {
    const contentBlocks =
      isRecord(item) && Array.isArray(item.content)
        ? (item.content as unknown[])
        : [];

    for (const block of contentBlocks) {
      if (
        isRecord(block) &&
        typeof block.text === "string" &&
        typeof block.type === "string" &&
        (block.type === "output_text" || block.type === "text")
      ) {
        segments.push(block.text);
      }
    }
  }

  return segments.join("").trim();
}

export async function POST(req: NextRequest) {
  try {
    const { messages } = (await req.json()) as { messages?: Message[] };

    if (!Array.isArray(messages) || messages.length === 0) {
      return NextResponse.json(
        { error: "Request must include a non-empty messages array." },
        { status: 400 },
      );
    }

    const apiKey = process.env.OPENAI_API_KEY;
    if (!apiKey) {
      return NextResponse.json(
        {
          error:
            "Missing OPENAI_API_KEY. Add it to your environment before calling this endpoint.",
        },
        { status: 500 },
      );
    }

    const response = await fetch("https://api.openai.com/v1/responses", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model: "gpt-4o-mini",
        input: [
          {
            role: "system",
            content: [
              {
                type: "input_text",
                text: "You are a friendly AI assistant that answers succinctly and clearly.",
              },
            ],
          },
          ...messages.map((message) => ({
            role: message.role,
            content: [
              {
                type: message.role === "assistant" ? "output_text" : "input_text",
                text: message.content,
              },
            ],
          })),
        ],
      }),
    });

    if (!response.ok) {
      const errorText = await response.text();
      return NextResponse.json(
        {
          error: "OpenAI API request failed.",
          details: errorText,
        },
        { status: response.status },
      );
    }

    const data = await response.json();
    const text = extractText(data);

    if (!text) {
      return NextResponse.json(
        {
          error: "The OpenAI API response did not contain any text output.",
          details: data,
        },
        { status: 502 },
      );
    }

    return NextResponse.json({
      message: {
        role: "assistant",
        content: text,
      },
    });
  } catch (error) {
    console.error("Chat API error:", error);
    return NextResponse.json(
      {
        error: "Unexpected error while processing the chat request.",
      },
      { status: 500 },
    );
  }
}
