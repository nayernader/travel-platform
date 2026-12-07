"use client";

import { useState } from "react";
import { Button, ConfirmDialog } from "@/components/ui";
import { api, errorMessages } from "@/lib/api";

/** BLG-04: delete my post (and its comments) after a confirmation (GEN-03). */
export function DeletePostButton({ postId, title, onDeleted, onError, size = "sm" }: {
  postId: string;
  title: string;
  onDeleted: () => void;
  onError: (messages: string[]) => void;
  size?: "sm" | "md";
}) {
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);

  async function remove() {
    setBusy(true);
    try {
      await api.delete(`/posts/${postId}`);
      setOpen(false);
      onDeleted();
    } catch (err) {
      setOpen(false);
      onError(errorMessages(err));
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <Button variant="danger" size={size} onClick={() => setOpen(true)}>Delete</Button>
      <ConfirmDialog open={open} title="Delete this post?" danger confirmLabel="Delete post" loading={busy}
        message={<>&ldquo;{title}&rdquo; and all its comments are deleted. This cannot be undone.</>}
        onConfirm={remove} onCancel={() => setOpen(false)} />
    </>
  );
}
