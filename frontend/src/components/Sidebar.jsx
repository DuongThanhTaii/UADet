import {
  MessageSquarePlus,
  PanelLeftClose,
  PanelLeftOpen,
  Trash2,
} from "lucide-react";
import { useState } from "react";

function Sidebar({
  chats,
  activeChatId,
  onSelectChat,
  onNewChat,
  onDeleteChat,
  loading,
}) {
  const [collapsed, setCollapsed] = useState(false);

  return (
    <aside
      className={`flex h-full flex-col border-r border-edge bg-panel/95 p-3 backdrop-blur transition-all duration-300 ${
        collapsed ? "w-[82px]" : "w-[300px]"
      }`}
    >
      <div
        className={`mb-4 flex items-center ${collapsed ? "justify-center" : "justify-between"}`}
      >
        {!collapsed && (
          <div>
            <p className="text-xs uppercase tracking-[0.2em] text-slate-400">
              UADet - NCKH 2026
            </p>
            <h1 className="text-lg font-semibold text-slate-100">UADET</h1>
          </div>
        )}
        <div
          className={`flex items-center gap-2 ${collapsed ? "flex-col" : ""}`}
        >
          <button
            type="button"
            onClick={() => setCollapsed((prev) => !prev)}
            className="rounded-lg border border-edge p-2 text-slate-300 transition hover:border-accent hover:text-accent"
            title={collapsed ? "Expand sidebar" : "Collapse sidebar"}
          >
            {collapsed ? (
              <PanelLeftOpen size={16} />
            ) : (
              <PanelLeftClose size={16} />
            )}
          </button>
        </div>
      </div>

      <button
        className={`mb-4 inline-flex items-center justify-center gap-2 rounded-xl bg-accent py-2 text-sm font-semibold text-ink transition hover:bg-emerald-300 ${
          collapsed ? "px-0" : "px-4"
        }`}
        onClick={onNewChat}
        type="button"
        title="New Chat"
      >
        <MessageSquarePlus size={16} />
        {!collapsed && "New Chat"}
      </button>

      <div className="thin-scrollbar flex-1 space-y-2 overflow-y-auto">
        {loading && !collapsed && (
          <p className="text-sm text-slate-400">Loading chats...</p>
        )}
        {!loading && chats.length === 0 && (
          <p
            className={`text-sm text-slate-400 ${collapsed ? "text-center text-xs" : ""}`}
          >
            {collapsed ? "..." : "No chats yet."}
          </p>
        )}

        {chats.map((chat) => {
          const active = chat.id === activeChatId;
          return (
            <div
              key={chat.id}
              className={`group flex items-center gap-2 rounded-xl border py-2 ${
                collapsed ? "justify-center px-1" : "px-3"
              } ${
                active
                  ? "border-accent bg-accentSoft/40"
                  : "border-edge bg-panelSoft/40 hover:border-slate-500"
              }`}
            >
              <button
                type="button"
                className={`min-w-0 flex-1 ${collapsed ? "text-center" : "text-left"}`}
                onClick={() => onSelectChat(chat.id)}
                title={chat.title}
              >
                <p className="truncate text-sm font-medium text-slate-100">
                  {collapsed
                    ? (chat.title || "Chat").slice(0, 1).toUpperCase()
                    : chat.title}
                </p>
              </button>
              <button
                type="button"
                onClick={() => onDeleteChat(chat.id)}
                className={`rounded-md p-1 text-slate-400 transition hover:text-rose-400 ${
                  collapsed
                    ? "opacity-100"
                    : "opacity-0 group-hover:opacity-100"
                }`}
                title="Delete chat"
              >
                <Trash2 size={14} />
              </button>
            </div>
          );
        })}
      </div>
    </aside>
  );
}

export default Sidebar;
