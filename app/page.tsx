"use client";

import {
  FormEvent,
  KeyboardEvent,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";

type Role = "user" | "assistant";

type Message = {
  id: string;
  role: Role;
  content: string;
};

const createId = () =>
  typeof crypto !== "undefined" && "randomUUID" in crypto
    ? crypto.randomUUID()
    : Math.random().toString(36).slice(2);

export default function Home() {
  const [messages, setMessages] = useState<Message[]>([
    {
      id: createId(),
      role: "assistant",
      content:
        "Hi, I'm MarketScope. I can help you analyze stocks, sectors, or macro trends. Ask about a ticker and I'll walk through catalysts, valuation signals, and risks.",
    },
  ]);
  const [input, setInput] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const scrollTargetRef = useRef<HTMLDivElement | null>(null);
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);

  const quickPrompts = [
    {
      label: "AAPL fundamentals snapshot",
      prompt:
        "Create a fundamental analysis overview for AAPL including revenue growth, margins, valuation multiples, and key risks.",
    },
    {
      label: "Compare TSLA vs NIO",
      prompt:
        "Compare TSLA and NIO on delivery growth, gross margins, cash burn, and valuation. Highlight where each company has an edge.",
    },
    {
      label: "Semiconductor outlook",
      prompt:
        "Give a sector-level view on the semiconductor industry. Include demand drivers, inventory trends, and companies positioned to benefit.",
    },
  ];

  const isInputDisabled = useMemo(
    () => input.trim().length === 0 || isLoading,
    [input, isLoading],
  );

  useEffect(() => {
    scrollTargetRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  const handleQuickPrompt = (prompt: string) => {
    setInput(prompt);
    textareaRef.current?.focus();
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (isInputDisabled) return;

    const question = input.trim();
    const userMessage: Message = {
      id: createId(),
      role: "user",
      content: question,
    };

    const updatedMessages = [...messages, userMessage];
    setMessages(updatedMessages);
    setInput("");
    setError(null);
    setIsLoading(true);

    try {
      const response = await fetch("/api/chat", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          messages: updatedMessages.map(({ role, content }) => ({
            role,
            content,
          })),
        }),
      });

      if (!response.ok) {
        const errorBody = await response.json().catch(() => null);
        const reason = (() => {
          if (!errorBody || typeof errorBody !== "object") {
            return "The request to the AI service failed.";
          }

          const core =
            typeof (errorBody as { error?: unknown }).error === "string"
              ? (errorBody as { error?: string }).error
              : "The request to the AI service failed.";

          const details =
            typeof (errorBody as { details?: unknown }).details === "string"
              ? ` Details: ${(errorBody as { details: string }).details}`
              : "";

          return `${core}${details}`;
        })();

        setError(reason);
        return;
      }

      const data = (await response.json()) as {
        message?: { role: Role; content: string };
      };

      const assistantMessage = data?.message;

      if (assistantMessage?.content) {
        setMessages((prev) => [
          ...prev,
          {
            id: createId(),
            role: "assistant",
            content: assistantMessage.content,
          },
        ]);
      } else {
        setError("The AI response was empty. Please try again.");
      }
    } catch (err) {
      console.error(err);
      setError("Network error: unable to reach the chat service.");
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="flex min-h-screen flex-col bg-gradient-to-b from-slate-950 via-slate-900 to-black text-slate-100">
      <header className="border-b border-white/10 bg-black/40 px-6 py-6 backdrop-blur">
        <div className="mx-auto flex w-full max-w-5xl flex-col gap-4">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <span className="grid h-12 w-12 place-items-center rounded-xl bg-emerald-400 text-lg font-semibold text-slate-950 shadow-lg shadow-emerald-500/40">
                MS
              </span>
              <div>
                <h1 className="text-xl font-semibold">
                  MarketScope | ChatGPT for Stock Analysis
                </h1>
                <p className="text-sm text-slate-400">
                  Break down earnings catalysts, valuation ratios, and sentiment drivers faster than skimming reports.
                </p>
              </div>
            </div>
            <div className="hidden items-center gap-2 rounded-full border border-emerald-500/40 bg-emerald-500/10 px-3 py-1 text-xs font-medium text-emerald-300 sm:flex">
              <span className="h-2 w-2 rounded-full bg-emerald-400" />
              Live insights by OpenAI Responses API
            </div>
          </div>
          <div className="flex flex-wrap gap-2">
            {quickPrompts.map((prompt) => (
              <button
                key={prompt.label}
                type="button"
                onClick={() => handleQuickPrompt(prompt.prompt)}
                className="rounded-full border border-white/10 bg-white/5 px-3 py-1 text-xs text-slate-300 transition hover:border-emerald-400/60 hover:text-emerald-200"
              >
                {prompt.label}
              </button>
            ))}
          </div>
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-500">
            <span>Warning: educational use only</span>
            <span>- No real-time prices or execution recommendations</span>
            <span>- Verify figures before trading</span>
          </div>
        </div>
      </header>

      <main className="flex flex-1 flex-col">
        <div className="flex-1 overflow-y-auto px-4 py-6 sm:px-6">
          <div className="mx-auto flex w-full max-w-3xl flex-col gap-6 text-sm leading-relaxed">
            {messages.map((message) => {
              const isUser = message.role === "user";
              return (
                <div
                  key={message.id}
                  className={`flex ${isUser ? "justify-end" : "justify-start"}`}
                >
                  <div
                    className={`flex w-full max-w-2xl gap-3 ${
                      isUser ? "flex-row-reverse" : "flex-row"
                    }`}
                  >
                    <span
                      className={`grid h-10 w-10 shrink-0 place-items-center rounded-full border text-xs font-semibold uppercase ${
                        isUser
                          ? "border-emerald-400/70 bg-emerald-500/20 text-emerald-200"
                          : "border-white/10 bg-white/10 text-slate-300"
                      }`}
                    >
                      {isUser ? "You" : "AI"}
                    </span>
                    <div
                      className={`min-w-0 flex-1 whitespace-pre-wrap rounded-3xl px-5 py-4 shadow-lg shadow-black/10 ring-1 ${
                        isUser
                          ? "bg-emerald-500/15 text-emerald-100 ring-emerald-500/40"
                          : "bg-white/5 text-slate-100 ring-white/10"
                      }`}
                    >
                      <p className="text-xs font-semibold uppercase tracking-wide text-slate-400">
                        {isUser ? "Investor" : "MarketScope Analyst"}
                      </p>
                      <p className="mt-2 text-sm leading-relaxed text-slate-100">
                        {message.content}
                      </p>
                    </div>
                  </div>
                </div>
              );
            })}
            <div ref={scrollTargetRef} />
          </div>
        </div>

        <footer className="border-t border-white/10 bg-black/50 px-4 py-6 backdrop-blur sm:px-6">
          <form
            onSubmit={handleSubmit}
            className="mx-auto flex w-full max-w-3xl items-end gap-3"
          >
            <label className="w-full rounded-2xl border border-white/10 bg-slate-950/80 px-4 py-3 shadow-inner focus-within:border-emerald-400 focus-within:ring-2 focus-within:ring-emerald-400/40">
              <span className="sr-only">Message the assistant</span>
              <textarea
                ref={textareaRef}
                value={input}
                onChange={(event) => setInput(event.target.value)}
                onKeyDown={(event: KeyboardEvent<HTMLTextAreaElement>) => {
                  if (event.key === "Enter" && !event.shiftKey) {
                    event.preventDefault();
                    event.currentTarget.form?.requestSubmit();
                  }
                }}
                placeholder="Ask about a ticker, valuation scenario, or macro theme..."
                rows={1}
                className="h-24 w-full resize-none bg-transparent text-sm text-slate-100 outline-none placeholder:text-slate-500"
                disabled={isLoading}
              />
            </label>
            <button
              type="submit"
              disabled={isInputDisabled}
              className="inline-flex h-12 shrink-0 items-center justify-center rounded-2xl bg-emerald-400 px-6 text-sm font-semibold text-slate-950 transition hover:bg-emerald-300 disabled:opacity-50"
            >
              {isLoading ? "Thinking..." : "Send"}
            </button>
          </form>
          {error ? (
            <p className="mx-auto mt-3 w-full max-w-3xl text-sm text-rose-400">
              {error}
            </p>
          ) : null}
          <p className="mx-auto mt-3 w-full max-w-3xl text-xs text-slate-500">
            Responses synthesize historical filings and public commentary available to the model. Double-check critical numbers and consult a professional advisor before trading.
          </p>
        </footer>
      </main>
    </div>
  );
}
