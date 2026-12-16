"use client";

import { FormEvent, useEffect, useRef, useState } from "react";

type Message = { role: "user" | "assistant"; content: string };

const welcome: Message = {
  role: "assistant",
  content: "Hello, welcome to Havenly. I can help with services, bookings, payments or joining as a professional. What would you like to know?"
};

const suggestions = ["What services do you offer?", "How do I book a service?", "How can I join as a professional?"];

export default function HavenlyChatWidget() {
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState<Message[]>([welcome]);
  const [draft, setDraft] = useState("");
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");
  const listRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (open && listRef.current) listRef.current.scrollTop = listRef.current.scrollHeight;
  }, [messages, open, sending]);

  async function sendMessage(text: string) {
    const content = text.trim();
    if (!content || sending) return;
    const nextMessages: Message[] = [...messages, { role: "user", content }];
    setMessages(nextMessages);
    setDraft("");
    setError("");
    setSending(true);

    try {
      const response = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ messages: nextMessages.slice(-10) })
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "I couldn't respond just now.");
      setMessages((current) => [...current, { role: "assistant", content: result.answer }]);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Please try again in a moment.");
    } finally {
      setSending(false);
    }
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    void sendMessage(draft);
  }

  return (
    <div className="havenly-chat">
      {open && (
        <section className="havenly-chat-panel" aria-label="Havenly customer assistant">
          <header className="havenly-chat-header">
            <div className="havenly-chat-avatar">H</div>
            <div>
              <strong>Havenly Assistant</strong>
              <span><i /> Here to help</span>
            </div>
            <button type="button" className="havenly-chat-close" onClick={() => setOpen(false)} aria-label="Close chat">×</button>
          </header>

          <div className="havenly-chat-messages" ref={listRef} aria-live="polite">
            {messages.map((message, index) => (
              <div className={"havenly-chat-message " + message.role} key={index}>{message.content}</div>
            ))}
            {messages.length === 1 && (
              <div className="havenly-chat-suggestions">
                {suggestions.map((suggestion) => (
                  <button type="button" key={suggestion} onClick={() => void sendMessage(suggestion)}>{suggestion}</button>
                ))}
              </div>
            )}
            {sending && <div className="havenly-chat-message assistant typing">Havenly is typing…</div>}
            {error && <p className="havenly-chat-error">{error}</p>}
          </div>

          <form className="havenly-chat-form" onSubmit={handleSubmit}>
            <input
              value={draft}
              onChange={(event) => setDraft(event.target.value)}
              placeholder="Ask us anything about Havenly…"
              aria-label="Your message"
              maxLength={1200}
              disabled={sending}
            />
            <button type="submit" disabled={sending || !draft.trim()} aria-label="Send message">➤</button>
          </form>
          <p className="havenly-chat-disclaimer">AI assistant. Please don't share passwords or payment details.</p>
        </section>
      )}
      <button
        type="button"
        className={"havenly-chat-launcher" + (open ? " is-open" : "")}
        onClick={() => setOpen((value) => !value)}
        aria-expanded={open}
        aria-label={open ? "Close Havenly chat" : "Chat with Havenly"}
      >
        {open ? "×" : <><span className="havenly-chat-launcher-icon">H</span><span>How can we help?</span></>}
      </button>
    </div>
  );
}
