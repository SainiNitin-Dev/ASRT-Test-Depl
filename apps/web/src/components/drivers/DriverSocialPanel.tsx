"use client";

import Link from "next/link";
import React, { useCallback, useEffect, useRef, useState } from "react";
import {
  ArrowLeft,
  Ban,
  Check,
  MessageSquare,
  Send,
  ShieldAlert,
  Trash2,
  UserX,
  Wifi,
  WifiOff,
  X,
} from "lucide-react";

import { ConfirmationDialog } from "@/components/ui/ConfirmationDialog";
import { FieldError, Notice, Skeleton, StatePanel } from "@/components/ui/Feedback";
import { useActionGate } from "@/lib/use-action-gate";
import {
  getSocialWebSocketUrl,
  isSocialAccessDenied,
  socialApi,
  type ConversationItem,
  type DirectMessageItem,
  type FriendsOverviewPayload,
} from "@/lib/driver-api";

type SendAttempt = {
  body: string;
  stage: "sending" | "unconfirmed" | "failed";
  knownIds: Set<string>;
  detail?: string;
};

type Confirmation = {
  title: string;
  label: string;
  detail: string;
  execute: () => Promise<void>;
};

const primary = "asrt-button asrt-button--primary";
const secondary = "asrt-button asrt-button--secondary";
const quiet = "asrt-button asrt-button--quiet";

function readMessage(body: string) {
  return body.replaceAll("&lt;", "<").replaceAll("&gt;", ">").replaceAll("&amp;", "&");
}

export function DriverSocialPanel({
  mode,
  initialConversationId,
  onNotify,
  onAccessLost,
  onOpenChatTab,
}: {
  mode: "friends" | "chat";
  initialConversationId?: string | null;
  onNotify: (type: "success" | "error", text: string) => void;
  onAccessLost: () => void;
  onOpenChatTab: (conversationId: string) => void;
}) {
  const [friends, setFriends] = useState<FriendsOverviewPayload | null>(null);
  const [conversations, setConversations] = useState<ConversationItem[]>([]);
  const [selectedConvId, setSelectedConvId] = useState<string | null>(
    initialConversationId || null
  );
  const [messages, setMessages] = useState<DirectMessageItem[]>([]);
  const [hasOlder, setHasOlder] = useState(false);
  const { run, isPending } = useActionGate();
  const [friendsError, setFriendsError] = useState("");
  const [conversationsError, setConversationsError] = useState("");
  const [conversationsLoaded, setConversationsLoaded] = useState(false);
  const [loadedThread, setLoadedThread] = useState<string | null>(null);
  const [threadError, setThreadError] = useState("");
  const [confirmation, setConfirmation] = useState<Confirmation | null>(null);
  const [mobileThread, setMobileThread] = useState(Boolean(initialConversationId));
  const [draft, setDraft] = useState("");
  const [attempts, setAttempts] = useState<Record<string, SendAttempt | undefined>>({});
  const [wsConnected, setWsConnected] = useState(false);
  const [reportingMsgId, setReportingMsgId] = useState<string | null>(null);
  const [reportReason, setReportReason] = useState("");
  const [reportError, setReportError] = useState("");
  const threadHeading = useRef<HTMLHeadingElement>(null);
  const conversationHeading = useRef<HTMLHeadingElement>(null);
  const accessLost = useRef(false);
  const latestMessageRequest = useRef(0);
  const scroller = useRef<HTMLDivElement>(null);
  const selected = useRef<string | null>(null);
  const oldestLoaded = useRef<string | null>(null);

  const lockPanel = useCallback(() => {
    if (!accessLost.current) {
      accessLost.current = true;
      onAccessLost();
    }
  }, [onAccessLost]);

  const trySocialRequest = useCallback(
    async <T,>(request: () => Promise<T>, fallbackMessage?: string): Promise<T | undefined> => {
      if (accessLost.current) return;
      try {
        const data = await request();
        return accessLost.current ? undefined : data;
      } catch (error) {
        if (isSocialAccessDenied(error)) {
          lockPanel();
        } else if (fallbackMessage && !accessLost.current) {
          onNotify("error", error instanceof Error ? error.message : fallbackMessage);
        }
      }
    },
    [lockPanel, onNotify],
  );

  const loadFriends = useCallback(async () => {
    const data = await trySocialRequest(socialApi.listFriends);
    setFriendsError(data || accessLost.current ? "" : "Could not load your friends and requests.");
    if (data) setFriends(data);
  }, [trySocialRequest]);

  const loadConversations = useCallback(async () => {
    const data = await trySocialRequest(socialApi.listConversations);
    setConversationsError(data || accessLost.current ? "" : "Could not load your conversations.");
    if (!data) return;
    setConversationsLoaded(true);
    setConversations(data.conversations);
    setSelectedConvId((prev) => prev || initialConversationId || data.conversations[0]?.conversation_id || null);
  }, [initialConversationId, trySocialRequest]);

  const loadMessages = useCallback(async (convId: string) => {
    const requestId = ++latestMessageRequest.current;
    const pinnedToBottom = !scroller.current ||
      scroller.current.scrollHeight - scroller.current.scrollTop - scroller.current.clientHeight < 64;
    const data = await trySocialRequest(() => socialApi.listMessages(convId, document.visibilityState === "visible"));
    if (requestId === latestMessageRequest.current) {
      setThreadError(data || accessLost.current ? "" : "Could not load messages.");
      if (data) {
        setLoadedThread(convId);
        if (!oldestLoaded.current) setHasOlder(data.has_older);
        setMessages((prev) => {
          if (!oldestLoaded.current) return data.messages;
          const ids = new Set(data.messages.map((message) => message.id));
          return [...prev.filter((message) => message.conversation_id === convId && !ids.has(message.id)), ...data.messages];
        });
        if (pinnedToBottom) requestAnimationFrame(() => {
          if (scroller.current) scroller.current.scrollTop = scroller.current.scrollHeight;
        });
      }
    }
    return data;
  }, [trySocialRequest]);

  function loadOlder(convId: string, firstId: string) {
    void run("history", async () => {
      const data = await trySocialRequest(() => socialApi.listMessages(convId, false, firstId), "Could not load earlier messages.");
      if (!data || selected.current !== convId) return;
      const oldHeight = scroller.current?.scrollHeight || 0;
      oldestLoaded.current = data.messages[0]?.id || firstId;
      setMessages((prev) => [...data.messages, ...prev]);
      setHasOlder(data.has_older);
      requestAnimationFrame(() => {
        if (scroller.current) scroller.current.scrollTop += scroller.current.scrollHeight - oldHeight;
      });
    });
  }

  useEffect(() => {
    selected.current = selectedConvId;
    latestMessageRequest.current++;
    oldestLoaded.current = null;
    setHasOlder(false);
    setThreadError("");
    setLoadedThread(null);
    setMessages([]);
    setDraft("");
    setReportingMsgId(null);
    setReportReason("");
    setReportError("");
  }, [selectedConvId]);

  useEffect(() => {
    if (initialConversationId) {
      setSelectedConvId(initialConversationId);
      setMobileThread(true);
    }
  }, [initialConversationId]);

  useEffect(() => {
    void (mode === "friends" ? loadFriends() : loadConversations());
  }, [mode, loadFriends, loadConversations]);

  useEffect(() => {
    const refreshAccess = () => {
      if (document.visibilityState !== "visible") return;
      if (mode === "chat" && selectedConvId) {
        void loadMessages(selectedConvId).then(loadConversations);
      } else {
        void (mode === "friends" ? loadFriends() : loadConversations());
      }
    };
    const interval = window.setInterval(refreshAccess, wsConnected ? 30_000 : 15_000);
    document.addEventListener("visibilitychange", refreshAccess);
    return () => {
      window.clearInterval(interval);
      document.removeEventListener("visibilitychange", refreshAccess);
    };
  }, [loadConversations, loadFriends, loadMessages, mode, selectedConvId, wsConnected]);

  useEffect(() => {
    if (mode === "chat" && selectedConvId) {
      loadMessages(selectedConvId).then(() => loadConversations());
    }
  }, [mode, selectedConvId, loadMessages, loadConversations]);

  // Lightweight live WebSocket with clean REST fallback
  useEffect(() => {
    if (mode !== "chat") return;
    let alive = true;
    let ws: WebSocket | undefined;
    try {
      ws = new WebSocket(getSocialWebSocketUrl());
      ws.onopen = () => {
        if (alive) setWsConnected(true);
      };
      ws.onclose = (event) => {
        if (!alive) return;
        setWsConnected(false);
        if (event.code === 4401 || event.code === 4403) lockPanel();
        else void loadConversations();
      };
      ws.onerror = () => {
        if (alive) setWsConnected(false);
      };
      ws.onmessage = (event) => {
        try {
          const parsed = JSON.parse(event.data);
          if (parsed.type === "direct_message") {
            loadConversations();
            if (parsed.conversation_id === selectedConvId) {
              loadMessages(parsed.conversation_id);
            }
          }
        } catch {
          // ignore non-json pong
        }
      };
    } catch {
      setWsConnected(false);
    }
    return () => {
      alive = false;
      ws?.close();
    };
  }, [mode, selectedConvId, loadConversations, loadMessages, lockPanel]);

  function sendMessage(conversationId: string, body: string) {
    void run("send:" + conversationId, async () => {
      const knownIds = new Set(messages.filter(message => message.conversation_id === conversationId).map(message => message.id));
      function setAttempt(attempt: SendAttempt | undefined) {
        setAttempts(previous => ({ ...previous, [conversationId]: attempt }));
      }

      setAttempt({ body, stage: "sending", knownIds });
      setDraft("");
      requestAnimationFrame(() => {
        if (scroller.current) scroller.current.scrollTop = scroller.current.scrollHeight;
      });
      try {
        const created = await socialApi.sendMessage(conversationId, body);
        setAttempt(undefined);
        if (accessLost.current) return;
        if (selected.current === conversationId) {
          setMessages(prev => prev.some(message => message.id === created.id) ? prev : [...prev, created]);
        }
        void loadConversations();
      } catch (failure) {
        if (isSocialAccessDenied(failure)) {
          lockPanel();
          return;
        }
        const status = (failure as { status?: number } | null)?.status;
        const stage = status && status < 500 && status !== 408 ? "failed" : "unconfirmed";
        setAttempt({ body, stage, knownIds, detail: failure instanceof Error ? failure.message : undefined });
      }
    });
  }

  function handleSendMessage(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const active = conversations.find(conversation => conversation.conversation_id === selectedConvId);
    if (!active?.can_send || !selectedConvId || loadedThread !== selectedConvId || attempts[selectedConvId] || !draft.trim()) return;
    sendMessage(selectedConvId, draft.trim());
  }

  function checkDelivery(conversationId: string, attempt: SendAttempt) {
    void run("check:" + conversationId, async () => {
      const result = await loadMessages(conversationId);
      if (!result) return;
      const match = result.messages.some(message =>
        message.is_mine && !message.is_deleted && !attempt.knownIds.has(message.id) && readMessage(message.body) === attempt.body
      );
      setAttempts(previous => ({ ...previous, [conversationId]: match
        ? undefined
        : { ...attempt, stage: "failed", detail: "The message isn’t in the latest thread. Review the thread before retrying." } }));
      if (match) onNotify("success", "A matching message appeared in the thread.");
    });
  }

  async function handleDeleteMessage(messageId: string) {
    const result = await trySocialRequest(() => socialApi.deleteMessage(messageId), "Could not delete message.");
    if (!result) return;
    setMessages(prev => prev.map(message => message.id === messageId ? { ...message, is_deleted: true, body: "" } : message));
    await loadConversations();
    if (!accessLost.current) onNotify("success", "Message deleted.");
  }

  function handleReportMessage(event: React.FormEvent<HTMLFormElement>, message: DirectMessageItem) {
    event.preventDefault();
    if (reportReason.trim().length < 5) {
      setReportError("Enter at least 5 characters explaining the issue.");
      document.getElementById("message-report-reason")?.focus();
      return;
    }
    void run("report", async () => {
      const report = await trySocialRequest(
        () => socialApi.submitReport({
          reported_driver_id: message.sender_driver_id,
          message_id: message.id,
          category: "message_abuse",
          details: reportReason.trim(),
        }),
        "Could not report message.",
      );
      if (!report) return;
      setReportingMsgId(null);
      setReportReason("");
      setReportError("");
      onNotify("success", "Message reported for audited ASRT moderation review.");
    });
  }

  async function updateFriends(request: () => Promise<unknown>, successMessage: string) {
    const result = await trySocialRequest(request, "Could not update your friends list.");
    if (!result) return;
    await loadFriends();
    if (!accessLost.current) onNotify("success", successMessage);
  }

  function confirm() {
    if (!confirmation) return;
    void run("confirmation", async () => {
      try {
        await confirmation.execute();
      } finally {
        setConfirmation(null);
      }
    });
  }

  const confirmationDialog = (
    <ConfirmationDialog open={confirmation !== null} title={confirmation?.title || "Confirm action"}
      confirmLabel={confirmation?.label || "Confirm"} busy={isPending("confirmation")}
      onClose={() => setConfirmation(null)} onConfirm={confirm}>
      {confirmation?.detail}
    </ConfirmationDialog>
  );

  if (mode === "friends") {
    return (
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 className="font-display text-3xl font-semibold text-asrt-text">
              ASRT Friends &amp; Requests
            </h2>
            <p className="mt-1 text-xs text-asrt-muted">
              Find racers in the{" "}
              <Link href="/drivers" className="asrt-link">
                Drivers Directory
              </Link>{" "}
              to add them.
            </p>
          </div>
          <Link href="/drivers/portal?tab=notifications" className="asrt-link text-sm">
            Notification settings
          </Link>
        </div>

        {friendsError && (
          <StatePanel tone="error" title="Friends didn’t load" action={
            <button type="button" className={secondary} disabled={isPending("friends-load")}
              onClick={() => void run("friends-load", loadFriends)}>
              {isPending("friends-load") ? "Trying again…" : "Try again"}
            </button>
          }>{friendsError}</StatePanel>
        )}
        {!friends && !friendsError && <Skeleton label="Loading friends and requests" />}
        {friends && <>
        {/* Incoming Requests */}
        <div className="asrt-panel-subtle p-4 sm:p-5">
          <h3 className="text-base font-semibold text-asrt-text">
            Incoming Requests ({friends?.counts.incoming ?? 0})
          </h3>
          {friends && friends.incoming.length > 0 ? (
            <div className="mt-3 space-y-2.5">
              {friends.incoming.map((req) => (
                <div
                  key={req.friendship_id}
                  className="asrt-panel flex flex-wrap items-center justify-between gap-3 p-4"
                >
                  <div>
                    <Link
                      href={`/drivers/${req.driver.slug}`}
                      className="asrt-link break-words text-lg font-semibold"
                    >
                      {req.driver.racing_name}
                    </Link>
                    <p className="asrt-meta">
                      Sent {new Date(req.created_at).toLocaleDateString()}
                    </p>
                  </div>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      disabled={isPending(req.friendship_id)}
                      onClick={() => void run(req.friendship_id, () => updateFriends(
                        () => socialApi.acceptFriendRequest(req.friendship_id),
                        "Accepted " + req.driver.racing_name + "’s friend request.",
                      ))}
                      className={primary}
                    >
                      <Check className="h-3.5 w-3.5" />
                      <span>{isPending(req.friendship_id) ? "Updating…" : "Accept"}</span>
                    </button>
                    <button
                      type="button"
                      disabled={isPending(req.friendship_id)}
                      onClick={() => void run(req.friendship_id, () => updateFriends(
                        () => socialApi.declineFriendRequest(req.friendship_id),
                        "Request declined.",
                      ))}
                      className={secondary}
                    >
                      <X className="h-3.5 w-3.5" />
                      <span>Decline</span>
                    </button>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <p className="mt-2 text-xs text-asrt-muted">No incoming friend requests right now.</p>
          )}
        </div>

        {/* Accepted Friends */}
        <div className="asrt-panel-subtle p-4 sm:p-5">
          <h3 className="text-base font-semibold text-asrt-text">
            Accepted ASRT Friends ({friends?.counts.friends ?? 0})
          </h3>
          {friends && friends.accepted.length > 0 ? (
            <div className="mt-3 grid gap-3 sm:grid-cols-2">
              {friends.accepted.map((item) => (
                <div
                  key={item.friendship_id}
                  className="asrt-panel flex flex-wrap items-center justify-between gap-3 p-4"
                >
                  <div>
                    <Link
                      href={`/drivers/${item.driver.slug}`}
                      className="asrt-link break-words text-lg font-semibold"
                    >
                      {item.driver.racing_name}
                    </Link>
                    <p className="asrt-meta">
                      {item.driver.discord_username
                        ? `Discord: ${item.driver.discord_username}`
                        : "ASRT Friend"}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      disabled={isPending(item.friendship_id)}
                      onClick={() => void run(item.friendship_id, async () => {
                        const conv = await trySocialRequest(
                          () => socialApi.openConversationWith(item.driver.driver_id),
                          "Could not open conversation.",
                        );
                        if (conv) onOpenChatTab(conv.conversation_id);
                      })}
                      className={primary}
                    >
                      <MessageSquare className="h-3.5 w-3.5" />
                      <span>{isPending(item.friendship_id) ? "Opening…" : "Chat"}</span>
                    </button>
                    <button
                      type="button"
                      aria-label={"Remove " + item.driver.racing_name + " as friend"}
                      title="Remove friend"
                      disabled={isPending(item.friendship_id)}
                      onClick={() => setConfirmation({
                        title: "Remove this friend?",
                        label: "Remove friend",
                        detail: "You and " + item.driver.racing_name + " will no longer be able to message each other.",
                        execute: () => updateFriends(
                          () => socialApi.removeFriend(item.driver.driver_id),
                          "Removed " + item.driver.racing_name + ".",
                        ),
                      })}
                      className={quiet + " asrt-button--icon"}
                    >
                      <UserX className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <p className="mt-2 text-xs text-asrt-muted">
              No friends yet. Visit any driver profile in the ASRT Drivers Directory to send a
              friend request.
            </p>
          )}
        </div>

        {/* Outgoing & Blocked */}
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="asrt-panel-subtle p-4 sm:p-5">
            <h3 className="text-base font-semibold text-asrt-text">
              Outgoing Requests ({friends?.counts.outgoing ?? 0})
            </h3>
            {friends && friends.outgoing.length > 0 ? (
              <div className="mt-3 space-y-2">
                {friends.outgoing.map((req) => (
                  <div
                    key={req.friendship_id}
                    className="asrt-panel flex flex-wrap items-center justify-between gap-2 px-3 py-2 text-sm"
                  >
                    <span className="break-words font-semibold text-asrt-text">{req.driver.racing_name}</span>
                    <button
                      type="button"
                      disabled={isPending(req.friendship_id)}
                      onClick={() => void run(req.friendship_id, () => updateFriends(
                        () => socialApi.cancelFriendRequest(req.friendship_id),
                        "Outgoing request cancelled.",
                      ))}
                      className={secondary}
                    >
                      Cancel
                    </button>
                  </div>
                ))}
              </div>
            ) : (
              <p className="mt-2 text-xs text-asrt-muted">None pending.</p>
            )}
          </div>

          <div className="asrt-panel-subtle p-4 sm:p-5">
            <h3 className="text-base font-semibold text-asrt-text">
              Blocked Drivers ({friends?.counts.blocked ?? 0})
            </h3>
            {friends && friends.blocked.length > 0 ? (
              <div className="mt-3 space-y-2">
                {friends.blocked.map((blk) => (
                  <div
                    key={blk.block_id}
                    className="asrt-panel flex flex-wrap items-center justify-between gap-2 px-3 py-2 text-sm"
                  >
                    <span className="flex items-center gap-2 break-words text-asrt-text">
                      <Ban className="h-3.5 w-3.5 text-red-400" />
                      {blk.driver.racing_name}
                    </span>
                    <button
                      type="button"
                      disabled={isPending(blk.block_id)}
                      onClick={() => void run(blk.block_id, () => updateFriends(
                        () => socialApi.unblockDriver(blk.driver.driver_id),
                        "Unblocked " + blk.driver.racing_name + ".",
                      ))}
                      className={secondary}
                    >
                      Unblock
                    </button>
                  </div>
                ))}
              </div>
            ) : (
              <p className="mt-2 text-xs text-asrt-muted">No blocked drivers.</p>
            )}
          </div>
        </div>
        </>}
        {confirmationDialog}
      </div>
    );
  }

  const activeConv = conversations.find(conversation => conversation.conversation_id === selectedConvId);
  const activeMessages = messages.filter(message => message.conversation_id === selectedConvId);
  const activeAttempt = selectedConvId ? attempts[selectedConvId] : undefined;
  const ready = activeConv && loadedThread === activeConv.conversation_id;

  function selectConversation(id: string) {
    setSelectedConvId(id);
    setMobileThread(true);
    requestAnimationFrame(() => threadHeading.current?.focus());
  }

  function returnToConversations() {
    setMobileThread(false);
    requestAnimationFrame(() => conversationHeading.current?.focus());
  }

  return (
    <div className="space-y-4">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-display text-3xl font-semibold">Private chat</h2>
          <p className="mt-1 text-sm text-asrt-muted">Send private messages to accepted ASRT friends.</p>
        </div>
        <p className="asrt-meta inline-flex items-center gap-2" role="status">
          {wsConnected ? <Wifi aria-hidden="true" className="size-4" /> : <WifiOff aria-hidden="true" className="size-4" />}
          {wsConnected ? "Live updates" : "Periodic sync"}
        </p>
      </header>

      <div className="grid min-w-0 gap-4 xl:grid-cols-[minmax(11rem,1fr)_minmax(0,2fr)]">
        <div className={"asrt-panel-subtle min-w-0 space-y-3 p-3 xl:block " + (mobileThread ? "hidden" : "")}>
          <h3 ref={conversationHeading} tabIndex={-1} className="px-2 py-1 text-base font-semibold">Conversations</h3>
          {conversationsError && (
            <Notice tone="error">
              {conversationsError}{" "}
              <button type="button" className="asrt-link" disabled={isPending("conversations-load")}
                onClick={() => void run("conversations-load", loadConversations)}>
                {isPending("conversations-load") ? "Trying again…" : "Try again"}
              </button>
            </Notice>
          )}
          {!conversationsLoaded && !conversationsError && <Skeleton rows={2} label="Loading conversations" />}
          {conversationsLoaded && (conversations.length ? (
            <ul className="max-h-80 space-y-1.5 overflow-y-auto px-1">
              {conversations.map(conversation => {
                const active = selectedConvId === conversation.conversation_id;
                return (
                  <li key={conversation.conversation_id}>
                    <button type="button" onClick={() => selectConversation(conversation.conversation_id)}
                      aria-current={active ? "true" : undefined}
                      className={"block w-full min-w-0 rounded-lg border border-transparent p-3 text-left transition-colors hover:border-white/10 hover:bg-asrt-elevated " + (active ? "asrt-current" : "")}>
                      <span className="flex items-start justify-between gap-2">
                        <span className="min-w-0 break-words font-medium">{conversation.other_driver.racing_name}</span>
                        {conversation.unread_count > 0 && (
                          <span className="rounded bg-asrt-elevated px-2 text-xs tabular-nums" aria-label={conversation.unread_count + " unread messages"}>
                            {conversation.unread_count}
                          </span>
                        )}
                      </span>
                      <span className="asrt-meta mt-1 block truncate">{conversation.last_message_preview || "No messages yet"}</span>
                    </button>
                  </li>
                );
              })}
            </ul>
          ) : (
            <div className="space-y-3 px-2 pb-2 text-sm text-asrt-muted">
              <p>No private conversations yet. Open a chat with an accepted friend.</p>
            </div>
          ))}
        </div>

        <div className={"asrt-panel-subtle min-w-0 flex-col p-4 sm:p-5 xl:flex " + (mobileThread ? "flex" : "hidden")}>
          {activeConv ? (
            <>
              <button type="button" className={quiet + " mb-2 self-start xl:hidden"} onClick={returnToConversations}>
                <ArrowLeft aria-hidden="true" className="size-4" /> Conversations
              </button>
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 pb-3">
                <div className="min-w-0">
                  <h3 ref={threadHeading} tabIndex={-1} className="break-words font-display text-2xl font-semibold">
                    <Link href={"/drivers/" + activeConv.other_driver.slug} className="asrt-link">
                      {activeConv.other_driver.racing_name}
                    </Link>
                  </h3>
                  <p className="asrt-meta">{activeConv.can_send ? "Accepted ASRT friend" : "Messaging unavailable"}</p>
                </div>
                <div className="flex flex-wrap gap-2">
                  {activeConv.can_send && (
                    <button type="button" className={quiet} onClick={() => setConfirmation({
                      title: "Block this driver?",
                      label: "Block driver",
                      detail: "Blocking ends your friendship and turns off private messages between you.",
                      execute: async () => {
                        const result = await trySocialRequest(
                          () => socialApi.blockDriver(activeConv.other_driver.driver_id),
                          "Could not block this driver.",
                        );
                        if (result) {
                          await loadConversations();
                          onNotify("success", "Driver blocked. Manage blocks in Friends.");
                        }
                      },
                    })}>
                      Block
                    </button>
                  )}
                  <button type="button" disabled={isPending("thread-refresh")} className={secondary}
                    onClick={() => void run("thread-refresh", async () => { await loadMessages(activeConv.conversation_id); })}>
                    {isPending("thread-refresh") ? "Refreshing…" : "Refresh"}
                  </button>
                </div>
              </div>

              <div ref={scroller} tabIndex={0} role="log" aria-label="Messages" aria-relevant="additions text"
                className="my-4 max-h-[50vh] min-h-48 flex-1 space-y-3 overflow-y-auto pr-2">
                {threadError && (
                  <Notice tone="error">
                    {threadError}{" "}
                    <button type="button" className="asrt-link" disabled={isPending("thread-refresh")}
                      onClick={() => void run("thread-refresh", async () => { await loadMessages(activeConv.conversation_id); })}>
                      {isPending("thread-refresh") ? "Trying again…" : "Try again"}
                    </button>
                  </Notice>
                )}
                {!ready && !threadError && <Skeleton rows={2} label="Loading messages" />}
                {hasOlder && activeMessages.length > 0 && (
                  <button type="button" disabled={isPending("history")} className={secondary + " w-full"}
                    onClick={() => loadOlder(activeConv.conversation_id, activeMessages[0].id)}>
                    {isPending("history") ? "Loading…" : "Load earlier messages"}
                  </button>
                )}
                {ready && !threadError && !activeMessages.length && !activeAttempt && (
                  <p className="py-8 text-center text-sm text-asrt-muted">No messages yet. Say hello to start the conversation.</p>
                )}
                {activeMessages.map(message => (
                  <div key={message.id} className={"flex flex-col " + (message.is_mine ? "items-end" : "items-start")}>
                    <div className={"max-w-[90%] rounded-xl border border-white/10 px-3 py-2 text-sm sm:max-w-[82%] " +
                      (message.is_deleted ? "italic text-asrt-muted" : message.is_mine ? "bg-asrt-elevated" : "bg-asrt-surface")}>
                      <p className="whitespace-pre-wrap [overflow-wrap:anywhere]">
                        {message.is_deleted ? "Message deleted by sender" : readMessage(message.body)}
                      </p>
                      <div className="flex flex-wrap items-center justify-between gap-1">
                        <time dateTime={message.created_at} className="asrt-meta tabular-nums">
                          {new Date(message.created_at).toLocaleString(undefined, { dateStyle: "short", timeStyle: "short" })}
                          {message.is_mine && !message.is_deleted && (message.read ? " · Read" : " · Sent")}
                        </time>
                        {!message.is_deleted && (message.is_mine ? (
                          <button type="button" aria-label="Delete message" title="Delete message" className={quiet + " asrt-button--icon"}
                            onClick={() => setConfirmation({
                              title: "Delete this message?",
                              label: "Delete message",
                              detail: "The message will be removed for both participants.",
                              execute: () => handleDeleteMessage(message.id),
                            })}>
                            <Trash2 aria-hidden="true" className="size-4" />
                          </button>
                        ) : (
                          <button type="button" aria-label="Report message" title="Report message" aria-expanded={reportingMsgId === message.id}
                            className={quiet + " asrt-button--icon"}
                            onClick={() => {
                              setReportingMsgId(message.id);
                              setReportError("");
                              requestAnimationFrame(() => document.getElementById("message-report-reason")?.focus());
                            }}>
                            <ShieldAlert aria-hidden="true" className="size-4" />
                          </button>
                        ))}
                      </div>
                    </div>
                    {reportingMsgId === message.id && (
                      <form className="asrt-panel mt-2 grid w-full max-w-md gap-2 p-3" onSubmit={event => handleReportMessage(event, message)}>
                        <label htmlFor="message-report-reason" className="text-sm font-medium">Reason for reporting this message</label>
                        <input id="message-report-reason" value={reportReason} maxLength={2000} className="asrt-input"
                          aria-invalid={Boolean(reportError)} aria-describedby={reportError ? "report-error" : undefined}
                          onChange={event => { setReportReason(event.target.value); setReportError(""); }} />
                        <FieldError id="report-error">{reportError}</FieldError>
                        <div className="flex flex-wrap gap-2">
                          <button type="submit" disabled={isPending("report")} className={primary}>
                            {isPending("report") ? "Sending report…" : "Send report"}
                          </button>
                          <button type="button" disabled={isPending("report")} className={secondary}
                            onClick={() => { setReportingMsgId(null); setReportReason(""); setReportError(""); }}>
                            Cancel
                          </button>
                        </div>
                      </form>
                    )}
                  </div>
                ))}
                {activeAttempt && (
                  <div className="ml-auto max-w-[90%] space-y-2 rounded-xl border border-white/15 bg-asrt-elevated p-3 text-sm sm:max-w-[82%]">
                    <p className="whitespace-pre-wrap [overflow-wrap:anywhere]">{activeAttempt.body}</p>
                    {activeAttempt.stage === "sending" ? <p className="asrt-meta" role="status">Sending…</p> : (
                      <>
                        <Notice tone="error">
                          {activeAttempt.stage === "unconfirmed"
                            ? "Delivery unconfirmed. Check the thread before retrying to avoid sending twice."
                            : activeAttempt.detail || "Message could not be sent."}
                        </Notice>
                        <div className="flex flex-wrap gap-2">
                          {activeAttempt.stage === "unconfirmed" ? (
                            <button type="button" className={secondary} disabled={isPending("check:" + activeConv.conversation_id)}
                              onClick={() => checkDelivery(activeConv.conversation_id, activeAttempt)}>
                              {isPending("check:" + activeConv.conversation_id) ? "Checking…" : "Check delivery"}
                            </button>
                          ) : activeConv.can_send && (
                            <button type="button" className={primary} onClick={() => sendMessage(activeConv.conversation_id, activeAttempt.body)}>
                              Retry send
                            </button>
                          )}
                          {activeAttempt.stage === "failed" && (
                            <button type="button" className={secondary} onClick={() => {
                              setDraft(activeAttempt.body);
                              setAttempts(previous => ({ ...previous, [activeConv.conversation_id]: undefined }));
                              requestAnimationFrame(() => document.getElementById("chat-composer")?.focus());
                            }}>Edit message</button>
                          )}
                        </div>
                      </>
                    )}
                  </div>
                )}
              </div>

              {activeConv.can_send ? (
                <form onSubmit={handleSendMessage} className="flex gap-2 border-t border-white/10 pt-4">
                  <label htmlFor="chat-composer" className="sr-only">Message</label>
                  <input id="chat-composer" type="text" value={draft} onChange={event => setDraft(event.target.value)}
                    placeholder={"Message " + activeConv.other_driver.racing_name} maxLength={2000}
                    disabled={Boolean(activeAttempt) || !ready} className="asrt-input min-w-0 flex-1" />
                  <button type="submit" disabled={!draft.trim() || !ready || Boolean(activeAttempt)} className={primary}>
                    <Send aria-hidden="true" className="size-4" />
                    {activeAttempt?.stage === "sending" ? "Sending…" : "Send"}
                  </button>
                </form>
              ) : (
                <Notice tone="warning">Messaging requires an active friendship without a block.</Notice>
              )}
            </>
          ) : (
            <div className="grid min-h-48 content-center justify-items-center gap-2 text-center">
              <button type="button" className={quiet + " xl:hidden"} onClick={returnToConversations}>
                <ArrowLeft aria-hidden="true" className="size-4" /> Conversations
              </button>
              <MessageSquare aria-hidden="true" className="size-6 text-asrt-muted" />
              <p className="text-sm text-asrt-muted">Select a conversation to view messages.</p>
            </div>
          )}
        </div>
      </div>
      {confirmationDialog}
    </div>
  );
}
