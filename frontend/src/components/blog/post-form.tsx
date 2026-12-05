"use client";

import { useState } from "react";
import { FormErrors } from "@/components/form-errors";
import { Alert, Badge, Button, Card, ConfirmDialog, Input, Textarea } from "@/components/ui";
import { api, errorMessages } from "@/lib/api";
import {
  IMAGE_TYPES, MAX_IMAGE_BYTES, MAX_IMAGES, MAX_TAG_LENGTH, MAX_TAGS,
  type OwnPost, type PostStatus,
} from "@/lib/types-blog";

interface FieldErrors {
  title?: string;
  body?: string;
  tag?: string;
  images?: string;
}

/**
 * Create or edit a post (BLG-01, BLG-04): required title and body, up to 5 tags (BLG-08),
 * up to 5 images (BLG-10), saved as Draft or Published. The backend checks every rule again (GEN-13).
 */
export function PostForm({ initial, onSaved }: { initial?: OwnPost; onSaved: (post: OwnPost) => void }) {
  // The post id once it exists: after a failed image upload a retry edits the same post instead of creating a second one
  const [postId, setPostId] = useState(initial?._id ?? null);
  const [title, setTitle] = useState(initial?.title ?? "");
  const [body, setBody] = useState(initial?.body ?? "");
  const [tags, setTags] = useState<string[]>(initial?.tags ?? []);
  const [tagInput, setTagInput] = useState("");
  const [images, setImages] = useState<string[]>(initial?.images ?? []);
  const [files, setFiles] = useState<File[]>([]);
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [errors, setErrors] = useState<string[]>([]);
  const [busy, setBusy] = useState<PostStatus | null>(null);
  const [removing, setRemoving] = useState<string | null>(null);
  const [removeBusy, setRemoveBusy] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);

  function addTag() {
    const t = tagInput.trim().toLowerCase().replace(/^#/, "");
    if (!t) return;
    if (t.length > MAX_TAG_LENGTH) return setFieldErrors((f) => ({ ...f, tag: `A tag can have at most ${MAX_TAG_LENGTH} characters` }));
    if (tags.includes(t)) return setFieldErrors((f) => ({ ...f, tag: "This tag is already added" }));
    if (tags.length >= MAX_TAGS) return setFieldErrors((f) => ({ ...f, tag: `At most ${MAX_TAGS} tags` }));
    setTags([...tags, t]);
    setTagInput("");
    setFieldErrors((f) => ({ ...f, tag: undefined }));
  }

  function pickFiles(list: FileList | null) {
    const picked = Array.from(list ?? []);
    const next = [...files, ...picked];
    let error: string | undefined;
    if (picked.some((f) => !IMAGE_TYPES.includes(f.type))) error = "Only JPG or PNG images";
    else if (picked.some((f) => f.size > MAX_IMAGE_BYTES)) error = "Each image must be 5 MB or less";
    else if (images.length + next.length > MAX_IMAGES) error = `At most ${MAX_IMAGES} images per post`;
    setFieldErrors((f) => ({ ...f, images: error }));
    if (!error) setFiles(next);
  }

  async function removeImage() {
    if (!postId || !removing) return;
    setRemoveBusy(true);
    setErrors([]);
    try {
      const fileName = removing.split("/").pop() ?? "";
      const post = await api.delete<OwnPost>(`/posts/${postId}/images/${encodeURIComponent(fileName)}`);
      setImages(post.images);
      setNotice("Image removed.");
    } catch (err) {
      setErrors(errorMessages(err));
    } finally {
      setRemoveBusy(false);
      setRemoving(null);
    }
  }

  async function save(status: PostStatus) {
    setErrors([]);
    setNotice(null);
    const fe: FieldErrors = {};
    if (!title.trim()) fe.title = "Title is required";
    if (!body.trim()) fe.body = "Body is required";
    setFieldErrors(fe);
    if (fe.title || fe.body) return;

    setBusy(status);
    try {
      const payload = { title: title.trim(), body: body.trim(), tags, status };
      let post = postId
        ? await api.patch<OwnPost>(`/posts/${postId}`, payload)
        : await api.post<OwnPost>("/posts", payload);
      setPostId(post._id);
      if (files.length) {
        const form = new FormData();
        files.forEach((f) => form.append("files", f));
        post = await api.upload<OwnPost>(`/posts/${post._id}/images`, form);
        setFiles([]);
        setImages(post.images);
      }
      onSaved(post);
    } catch (err) {
      setErrors(errorMessages(err));
    } finally {
      setBusy(null);
    }
  }

  const isPublished = initial?.status === "PUBLISHED";

  return (
    <Card>
      <form className="space-y-5" onSubmit={(e) => { e.preventDefault(); save("PUBLISHED"); }}>
        <FormErrors messages={errors} />
        {notice && <Alert tone="success">{notice}</Alert>}
        {postId && !initial && errors.length > 0 && (
          <Alert tone="warning">Your post was saved. Fix the problem above and save again to finish.</Alert>
        )}

        <Input label="Title" required maxLength={150} value={title} error={fieldErrors.title}
          onChange={(e) => setTitle(e.target.value)} />
        <Textarea label="Body" required rows={10} value={body} error={fieldErrors.body}
          onChange={(e) => setBody(e.target.value)} />

        <div>
          <div className="flex items-end gap-2">
            <Input className="flex-1" label={`Tags (up to ${MAX_TAGS})`} placeholder="e.g. dubai" value={tagInput}
              error={fieldErrors.tag}
              hint={`Press Enter to add. At most ${MAX_TAG_LENGTH} characters each.`}
              onChange={(e) => setTagInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter" || e.key === ",") {
                  e.preventDefault();
                  addTag();
                }
              }} />
            <Button type="button" variant="outline" className="mb-5" onClick={addTag} disabled={tags.length >= MAX_TAGS}>Add</Button>
          </div>
          {tags.length > 0 && (
            <div className="mt-2 flex flex-wrap gap-2">
              {tags.map((t) => (
                <button key={t} type="button" aria-label={`Remove tag ${t}`} className="rounded-full hover:opacity-80"
                  onClick={() => setTags(tags.filter((x) => x !== t))}>
                  <Badge tone="brand">#{t} ✕</Badge>
                </button>
              ))}
            </div>
          )}
        </div>

        <div>
          <p className="text-sm font-medium text-slate-700">Images (up to {MAX_IMAGES}, JPG or PNG, 5 MB each)</p>
          {images.length > 0 && (
            <div className="mt-2 grid grid-cols-2 gap-3 sm:grid-cols-3">
              {images.map((url) => (
                <div key={url} className="overflow-hidden rounded-lg border border-slate-200">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={url} alt="" className="h-28 w-full object-cover" />
                  <Button type="button" variant="ghost" size="sm" className="w-full" onClick={() => setRemoving(url)}>Remove</Button>
                </div>
              ))}
            </div>
          )}
          {images.length + files.length < MAX_IMAGES && (
            <input type="file" accept="image/jpeg,image/png" multiple className="mt-2 block w-full text-sm text-slate-600"
              onChange={(e) => { pickFiles(e.target.files); e.target.value = ""; }} />
          )}
          {fieldErrors.images && <p className="mt-1 text-xs text-red-600">{fieldErrors.images}</p>}
          {files.length > 0 && (
            <ul className="mt-2 space-y-1 text-sm text-slate-600">
              {files.map((f, i) => (
                <li key={`${f.name}-${i}`} className="flex items-center justify-between gap-2">
                  <span className="truncate">{f.name} (uploads when you save)</span>
                  <Button type="button" variant="ghost" size="sm" onClick={() => setFiles(files.filter((_, j) => j !== i))}>Remove</Button>
                </li>
              ))}
            </ul>
          )}
        </div>

        <div className="flex flex-col gap-2 sm:flex-row sm:justify-end">
          <Button type="button" variant="outline" loading={busy === "DRAFT"} disabled={!!busy} onClick={() => save("DRAFT")}>
            {isPublished ? "Move to drafts" : "Save draft"}
          </Button>
          <Button type="submit" loading={busy === "PUBLISHED"} disabled={!!busy}>
            {isPublished ? "Save changes" : "Publish"}
          </Button>
        </div>
      </form>

      <ConfirmDialog open={!!removing} title="Remove this image?" message="The image is deleted from the post." danger
        confirmLabel="Remove" loading={removeBusy} onConfirm={removeImage} onCancel={() => setRemoving(null)} />
    </Card>
  );
}
