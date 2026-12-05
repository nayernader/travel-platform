"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { FormErrors } from "@/components/form-errors";
import { ReportButton } from "@/components/report-button";
import { Alert, Button, ButtonLink, ConfirmDialog, EmptyState, LoadingState, Pagination, Textarea } from "@/components/ui";
import { useAuth } from "@/context/auth-context";
import { api, errorMessages } from "@/lib/api";
import { formatDateTime } from "@/lib/format";
import { loginUrl } from "@/lib/roles";
import type { Page } from "@/lib/types";
import { MAX_COMMENT_LENGTH, type BlogComment } from "@/lib/types-blog";
import { useApi } from "@/lib/use-api";

function checkText(text: string): string | undefined {
  if (!text.trim()) return "Comment cannot be empty";
  if (text.trim().length > MAX_COMMENT_LENGTH) return `At most ${MAX_COMMENT_LENGTH} characters`;
  return undefined;
}

/** BLG-05 comments in chronological order with add; BLG-07 edit and delete my own; GEN-09 report others. */
export function Comments({ postId, onCountChange }: { postId: string; onCountChange: (delta: number) => void }) {
  const { user } = useAuth();
  const pathname = usePathname();
  const [page, setPage] = useState(1);
  const { data, errors, loading, reload } = useApi<Page<BlogComment>>(`/posts/${postId}/comments`, { page });

  const [text, setText] = useState("");
  const [textError, setTextError] = useState<string>();
  const [formErrors, setFormErrors] = useState<string[]>([]);
  const [posting, setPosting] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);

  const [editing, setEditing] = useState<string | null>(null);
  const [editText, setEditText] = useState("");
  const [editError, setEditError] = useState<string>();
  const [editErrors, setEditErrors] = useState<string[]>([]);
  const [saving, setSaving] = useState(false);

  const [deleting, setDeleting] = useState<string | null>(null);
  const [deleteBusy, setDeleteBusy] = useState(false);

  async function add(e: React.FormEvent) {
    e.preventDefault();
    setNotice(null);
    setFormErrors([]);
    const error = checkText(text);
    setTextError(error);
    if (error) return;
    setPosting(true);
    try {
      await api.post(`/posts/${postId}/comments`, { text: text.trim() });
      setText("");
      setNotice("Comment added.");
      onCountChange(1);
      // Comments are oldest first: show the last page, where the new one is
      const last = Math.max(1, Math.ceil(((data?.total ?? 0) + 1) / 10));
      if (last !== page) setPage(last);
      else reload();
    } catch (err) {
      setFormErrors(errorMessages(err));
    } finally {
      setPosting(false);
    }
  }

  async function saveEdit(id: string) {
    const error = checkText(editText);
    setEditError(error);
    if (error) return;
    setSaving(true);
    setEditErrors([]);
    try {
      await api.patch(`/comments/${id}`, { text: editText.trim() });
      setEditing(null);
      setNotice("Comment updated.");
      reload();
    } catch (err) {
      setEditErrors(errorMessages(err));
    } finally {
      setSaving(false);
    }
  }

  async function remove() {
    if (!deleting) return;
    setDeleteBusy(true);
    setFormErrors([]);
    try {
      await api.delete(`/comments/${deleting}`);
      setNotice("Comment deleted.");
      onCountChange(-1);
      if (data && data.items.length === 1 && page > 1) setPage(page - 1);
      else reload();
    } catch (err) {
      setFormErrors(errorMessages(err));
    } finally {
      setDeleteBusy(false);
      setDeleting(null);
    }
  }

  return (
    <section className="mt-10">
      <h2 className="text-xl text-slate-900">Comments{data ? ` (${data.total})` : ""}</h2>
      <div className="mt-4 space-y-3">
        {notice && <Alert tone="success">{notice}</Alert>}
        {loading && <LoadingState label="Loading comments…" />}
        {errors && <FormErrors messages={errors} />}
        {data && !data.items.length && (
          <EmptyState title="No comments yet" description={user ? "Start the conversation below." : "Log in to write the first comment."} />
        )}

        <ul className="space-y-3">
          {data?.items.map((c) => {
            const mine = !!user && c.authorId === user.id;
            const edited = c.updatedAt && c.updatedAt !== c.createdAt;
            return (
              <li key={c._id} className="rounded-lg border border-slate-200 bg-white p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="text-sm text-slate-500">
                    {c.authorId ? (
                      <Link href={`/authors/${c.authorId}`} className="font-medium text-slate-800 hover:underline">{c.author ?? "Unknown"}</Link>
                    ) : (
                      <span className="font-medium text-slate-800">{c.author ?? "Unknown"}</span>
                    )}
                    {" · "}{formatDateTime(c.createdAt)}{edited ? " · edited" : ""}
                  </p>
                  <div className="flex gap-1">
                    {mine && editing !== c._id && (
                      <>
                        <Button variant="ghost" size="sm" onClick={() => {
                          setEditing(c._id);
                          setEditText(c.text);
                          setEditError(undefined);
                          setEditErrors([]);
                        }}>Edit</Button>
                        <Button variant="ghost" size="sm" onClick={() => setDeleting(c._id)}>Delete</Button>
                      </>
                    )}
                    {!mine && <ReportButton type="comment" id={c._id} />}
                  </div>
                </div>
                {editing === c._id ? (
                  <div className="mt-3 space-y-2">
                    <FormErrors messages={editErrors} />
                    <Textarea label="Edit comment" value={editText} error={editError}
                      hint={`${editText.trim().length}/${MAX_COMMENT_LENGTH}`} onChange={(e) => setEditText(e.target.value)} />
                    <div className="flex justify-end gap-2">
                      <Button variant="outline" size="sm" onClick={() => setEditing(null)} disabled={saving}>Cancel</Button>
                      <Button size="sm" loading={saving} onClick={() => saveEdit(c._id)}>Save</Button>
                    </div>
                  </div>
                ) : (
                  <p className="mt-2 whitespace-pre-line text-slate-700">{c.text}</p>
                )}
              </li>
            );
          })}
        </ul>
        {data && <Pagination page={data.page} total={data.total} onPageChange={setPage} />}
      </div>

      <div className="mt-6">
        {user ? (
          <form onSubmit={add} className="space-y-3">
            <FormErrors messages={formErrors} />
            <Textarea label="Add a comment" value={text} error={textError}
              hint={`${text.trim().length}/${MAX_COMMENT_LENGTH}`} onChange={(e) => setText(e.target.value)} />
            <div className="flex justify-end">
              <Button type="submit" loading={posting}>Post comment</Button>
            </div>
          </form>
        ) : (
          <ButtonLink href={loginUrl(pathname)} variant="outline">Log in to comment</ButtonLink>
        )}
      </div>

      <ConfirmDialog open={!!deleting} title="Delete this comment?" message="This cannot be undone." danger
        confirmLabel="Delete" loading={deleteBusy} onConfirm={remove} onCancel={() => setDeleting(null)} />
    </section>
  );
}
