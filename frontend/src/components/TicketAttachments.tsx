import { useRef, useState } from "react";
import {
  useListAttachmentsQuery,
  useUploadAttachmentMutation,
  useDownloadAttachmentMutation,
} from "../features/tickets/attachmentApi";

const MAX_MB = 5;

const formatSize = (bytes: number) =>
  bytes < 1024 * 1024 ? `${Math.max(1, Math.round(bytes / 1024))} KB` : `${(bytes / 1024 / 1024).toFixed(1)} MB`;

export default function TicketAttachments({ ticketId }: { ticketId: string }) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [error, setError] = useState("");

  const { data: files = [], isLoading } = useListAttachmentsQuery(ticketId);
  const [upload, { isLoading: uploading }] = useUploadAttachmentMutation();
  const [download] = useDownloadAttachmentMutation();

  const onPick = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setError("");
    if (file.size > MAX_MB * 1024 * 1024) {
      setError(`File is too large (max ${MAX_MB} MB)`);
      e.target.value = "";
      return;
    }
    try {
      await upload({ ticketId, file }).unwrap();
    } catch (err: any) {
      setError(err?.data?.message || "Upload failed");
    }
    e.target.value = "";
  };

  const onDownload = async (id: string, name: string) => {
    setError("");
    try {
      await download({ ticketId, attachmentId: id, fileName: name }).unwrap();
    } catch (err: any) {
      setError("Could not download the file");
    }
  };

  return (
    <div className="rounded-2xl border border-stone-200 bg-white p-5">
      <h2 className="mb-3 font-bold">Attachments</h2>

      {isLoading && <p className="text-sm text-slate-500">Loading...</p>}
      {!isLoading && files.length === 0 && (
        <p className="text-sm text-slate-500">No attachments yet.</p>
      )}

      <ul className="mb-4 space-y-2">
        {files.map((f) => (
          <li key={f._id} className="flex items-center justify-between gap-3 text-sm">
            <div className="min-w-0">
              <p className="truncate font-medium">{f.originalName}</p>
              <p className="text-xs text-slate-500">
                {formatSize(f.size)} · {f.uploadedBy?.fullName ?? "Unknown"} ·{" "}
                {new Date(f.createdAt).toLocaleDateString()}
              </p>
            </div>
            <button
              type="button"
              onClick={() => onDownload(f._id, f.originalName)}
              className="shrink-0 rounded-lg border px-3 py-1 font-semibold"
            >
              Download
            </button>
          </li>
        ))}
      </ul>

      {error && (
        <p role="alert" className="mb-3 rounded-lg bg-red-100 px-3 py-2 text-sm text-red-800">
          {error}
        </p>
      )}

      <input
        ref={inputRef}
        type="file"
        accept=".png,.jpg,.jpeg,.pdf,.txt,.doc,.docx"
        onChange={onPick}
        className="hidden"
        aria-label="Choose a file to attach"
      />
      <button
        type="button"
        disabled={uploading}
        onClick={() => inputRef.current?.click()}
        className="rounded-lg bg-brand px-4 py-2 text-sm font-semibold text-white disabled:opacity-60"
      >
        {uploading ? "Uploading..." : "Attach a file"}
      </button>
      <p className="mt-2 text-xs text-slate-500">PNG, JPG, PDF, TXT, DOC or DOCX, up to {MAX_MB} MB.</p>
    </div>
  );
}