"use client";

import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { LogOut, UserPlus, X } from "lucide-react";
import { useRouter } from "next/navigation";
import { api } from "@/lib/api";
import { useToast } from "./Toaster";

type Member = { user_id: string; email: string; role: "owner" | "member" };

export default function ShareDialog({ listId, listName, isOwner, onClose }: {
  listId: string;
  listName: string;
  isOwner: boolean;
  onClose: () => void;
}) {
  const toast = useToast();
  const router = useRouter();
  const [members, setMembers] = useState<Member[] | null>(null);
  const [email, setEmail] = useState("");
  const [message, setMessage] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    let cancelled = false;
    api<{ members: Member[] }>(`/api/lists/${listId}/members`)
      .then(({ members }) => {
        if (!cancelled) setMembers(members);
      })
      .catch((err) => {
        if (!cancelled) setMessage((err as Error).message);
      });
    const onKey = (event: KeyboardEvent) => event.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => {
      cancelled = true;
      window.removeEventListener("keydown", onKey);
    };
  }, [listId, onClose]);

  async function invite(event: React.FormEvent) {
    event.preventDefault();
    if (!email.trim()) {
      setMessage("Enter the email of the person to share with.");
      return;
    }
    setBusy(true);
    setMessage(null);
    try {
      const { member } = await api<{ member: Member }>(`/api/lists/${listId}/members`, "POST", { email });
      setMembers((current) => [...(current ?? []), member]);
      setEmail("");
      toast(`Shared with ${member.email}`);
    } catch (err) {
      setMessage((err as Error).message);
    } finally {
      setBusy(false);
    }
  }

  async function remove(member: Member) {
    try {
      await api(`/api/lists/${listId}/members/${member.user_id}`, "DELETE");
      setMembers((current) => (current ?? []).filter((m) => m.user_id !== member.user_id));
      toast(`${member.email} no longer has access`);
    } catch (err) {
      setMessage((err as Error).message);
    }
  }

  async function leave() {
    try {
      await api(`/api/lists/${listId}/members/me`, "DELETE");
      toast(`You left ${listName}`);
      router.push("/lists");
      router.refresh();
    } catch (err) {
      setMessage((err as Error).message);
    }
  }

  return (
    <>
      <motion.div className="panel-backdrop" onClick={onClose} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} />
      <motion.div
        className="dialog"
        role="dialog"
        aria-modal="true"
        aria-labelledby="share-title"
        initial={{ opacity: 0, scale: 0.96, y: 12 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.97, y: 8 }}
        transition={{ type: "spring", stiffness: 420, damping: 34 }}
      >
        <div className="dialog-head">
          <h2 id="share-title">Share {listName}</h2>
          <button type="button" className="icon-button" onClick={onClose} aria-label="Close">
            <X size={18} />
          </button>
        </div>

        {isOwner ? (
          <form className="share-form" onSubmit={invite} noValidate>
            <label htmlFor="share-email" className="visually-hidden">
              Email of a Tickoff user
            </label>
            <input
              id="share-email"
              type="email"
              placeholder="Their Tickoff email"
              value={email}
              autoFocus
              onChange={(e) => setEmail(e.target.value)}
            />
            <button className="button primary" type="submit" disabled={busy}>
              <UserPlus size={16} /> Invite
            </button>
          </form>
        ) : (
          <p className="muted">Only the owner can invite people. You can leave this list at any time.</p>
        )}

        {message && (
          <p className="alert" role="alert">
            {message}
          </p>
        )}

        <ul className="member-list" aria-label="People with access">
          {members === null ? (
            <li className="skeleton-row" aria-label="Loading people" />
          ) : (
            members.map((m) => (
              <li key={m.user_id} className="member">
                <span className="account-avatar small">{m.email.charAt(0).toUpperCase()}</span>
                <span className="member-email">{m.email}</span>
                <span className="member-role">{m.role === "owner" ? "Owner" : "Member"}</span>
                {isOwner && m.role === "member" && (
                  <button type="button" className="button ghost small" onClick={() => remove(m)}>
                    Remove
                  </button>
                )}
              </li>
            ))
          )}
        </ul>

        {!isOwner && (
          <button type="button" className="button ghost danger-text" onClick={leave}>
            <LogOut size={16} /> Leave this list
          </button>
        )}
      </motion.div>
    </>
  );
}
