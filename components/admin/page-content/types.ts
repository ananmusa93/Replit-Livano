/**
 * Shared prop contract for every per-page content editor. The editor receives the
 * page's raw `content` jsonb and returns a merged copy — so UNKNOWN/un-edited keys
 * (e.g. contact.mapEmbedSrc) are preserved on save.
 */
export interface ContentEditorProps {
  content: Record<string, unknown>;
  onChange: (next: Record<string, unknown>) => void;
}
