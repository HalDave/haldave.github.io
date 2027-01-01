import React, { useCallback, useEffect, useState } from "react";
import Alert from "@mui/material/Alert";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import CircularProgress from "@mui/material/CircularProgress";
import Divider from "@mui/material/Divider";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";
import { EditorContent, useEditor } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import { DiaryApiError, DiaryEntry, DiaryHistory, DiaryNode, getHistory, getToday, saveToday } from "../Services/api/diaryApi";
import DiaryDocument from "../UI/DiaryDocument";

const emptyDocument: DiaryNode = { type: "doc", content: [{ type: "paragraph" }] };

function localDate(): string {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;
}

function message(error: unknown): string {
  if (error instanceof DiaryApiError && error.status === 401) return "Your session has expired. Sign out and sign in again.";
  if (error instanceof DiaryApiError && error.status === 413) return "This entry is too large to save.";
  return "Could not access the diary. Please try again.";
}

const DiaryDashboard = () => {
  const [timeZone, setTimeZone] = useState(() => Intl.DateTimeFormat().resolvedOptions().timeZone);
  const [date, setDate] = useState("");
  const [version, setVersion] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);
  const [needsReload, setNeedsReload] = useState(false);
  const [history, setHistory] = useState<DiaryHistory["entries"]>([]);
  const [cursor, setCursor] = useState<string | null>(null);
  const [historyLoading, setHistoryLoading] = useState(true);
  const [historyError, setHistoryError] = useState<string | null>(null);

  const editor = useEditor({
    extensions: [StarterKit.configure({
      blockquote: false, code: false, codeBlock: false, heading: false,
      horizontalRule: false, strike: false,
    })],
    content: emptyDocument,
    editable: false,
    editorProps: { attributes: { "aria-label": "Today's diary entry", role: "textbox", "aria-multiline": "true" } },
    onUpdate: () => setSaved(false),
  });

  const loadToday = useCallback(async () => {
    if (!editor) return;
    setLoading(true);
    setError(null);
    try {
      const result = await getToday(timeZone);
      editor.commands.setContent(result.entry?.document ?? emptyDocument, false);
      setDate(result.date);
      setVersion(result.entry?.version ?? null);
      setNeedsReload(false);
      setSaved(false);
    } catch (err) {
      setError(message(err));
    } finally {
      setLoading(false);
    }
  }, [editor, timeZone]);

  const loadHistory = useCallback(async (next?: string) => {
    setHistoryLoading(true);
    setHistoryError(null);
    try {
      const result = await getHistory(timeZone, next);
      setHistory(current => next ? [...current, ...result.entries] : result.entries);
      setCursor(result.continuationToken);
    } catch (err) {
      setHistoryError(message(err));
    } finally {
      setHistoryLoading(false);
    }
  }, [timeZone]);

  useEffect(() => { void loadToday(); }, [loadToday]);
  useEffect(() => { void loadHistory(); }, [loadHistory]);
  useEffect(() => {
    if (!editor) return;
    editor.setEditable(!loading && !saving && !!date, false);
  }, [editor, loading, saving, date]);
  useEffect(() => {
    if (!date) return;
    const checkDate = () => {
      if (localDate() !== date || Intl.DateTimeFormat().resolvedOptions().timeZone !== timeZone) {
        setNeedsReload(true);
        setError("The date or time zone changed. Your draft is preserved; copy it before reloading today.");
      }
    };
    const timer = window.setInterval(checkDate, 30_000);
    window.addEventListener("focus", checkDate);
    return () => { window.clearInterval(timer); window.removeEventListener("focus", checkDate); };
  }, [date, timeZone]);

  const handleSave = async () => {
    if (!editor || !date) return;
    setSaving(true);
    setError(null);
    try {
      const entry: DiaryEntry = await saveToday(timeZone, date, editor.getJSON() as DiaryNode, version);
      setVersion(entry.version);
      setSaved(true);
    } catch (err) {
      if (err instanceof DiaryApiError && err.status === 409) {
        setNeedsReload(true);
        setError(err.code === "date_changed"
          ? "The date changed. Your draft is preserved; copy it before reloading today."
          : "This entry changed elsewhere. Your draft is preserved; copy it before reloading.");
      } else {
        setError(message(err));
      }
    } finally {
      setSaving(false);
    }
  };

  const copyDraft = async () => {
    try {
      if (!editor || !navigator.clipboard) throw new Error();
      await navigator.clipboard.writeText(editor.getText({ blockSeparator: "\n\n" }));
    } catch {
      setError("Could not copy the draft. Select and copy the text from the editor.");
    }
  };

  const reload = () => {
    if (window.confirm("Reloading replaces the text in the editor. Copy your draft first if you need it.")) {
      const currentZone = Intl.DateTimeFormat().resolvedOptions().timeZone;
      if (currentZone !== timeZone) {
        setLoading(true);
        setDate("");
        setVersion(null);
        setHistory([]);
        setCursor(null);
        setTimeZone(currentZone);
      } else {
        void loadToday();
        void loadHistory();
      }
    }
  };

  return (
    <Box>
      <Typography variant="h5" component="h2">Today's entry{date ? ` - ${date}` : ""}</Typography>
      {loading && <CircularProgress aria-label="Loading today’s entry" size={24} />}
      {error && <Alert severity="error" sx={{ my: 2 }}>{error}</Alert>}
      {saved && <Alert severity="success" sx={{ my: 2 }}>Entry saved.</Alert>}
      {needsReload && <Stack direction="row" spacing={1} sx={{ my: 1 }}>
        <Button onClick={copyDraft}>Copy draft as text</Button>
        <Button onClick={reload}>Reload today</Button>
      </Stack>}
      {!loading && !date && <Button onClick={() => void loadToday()}>Retry loading today</Button>}
      <Stack direction="row" spacing={1} sx={{ my: 2, flexWrap: "wrap" }}>
        <Button disabled={!editor || loading || saving || !date} onClick={() => editor?.chain().focus().toggleBold().run()} aria-pressed={editor?.isActive("bold") ?? false}>Bold</Button>
        <Button disabled={!editor || loading || saving || !date} onClick={() => editor?.chain().focus().toggleItalic().run()} aria-pressed={editor?.isActive("italic") ?? false}>Italic</Button>
        <Button disabled={!editor || loading || saving || !date} onClick={() => editor?.chain().focus().toggleBulletList().run()} aria-pressed={editor?.isActive("bulletList") ?? false}>Bullets</Button>
        <Button disabled={!editor || loading || saving || !date} onClick={() => editor?.chain().focus().toggleOrderedList().run()} aria-pressed={editor?.isActive("orderedList") ?? false}>Numbered list</Button>
      </Stack>
      <Box sx={{ border: 1, borderColor: "divider", borderRadius: 1, px: 2, minHeight: 160, "& .ProseMirror": { minHeight: 140, outline: "none" } }}>
        <EditorContent editor={editor} />
      </Box>
      <Button variant="contained" sx={{ mt: 2 }} disabled={!editor || !date || loading || saving || needsReload} onClick={handleSave}>
        {saving ? "Saving..." : "Save entry"}
      </Button>

      <Divider sx={{ my: 4 }} />
      <Typography variant="h5" component="h2">Past entries</Typography>
      {historyError && <Alert severity="error" sx={{ my: 2 }}>{historyError}</Alert>}
      {!historyLoading && !historyError && history.length === 0 && <Typography>No past entries yet.</Typography>}
      {history.map(entry => <Box component="article" key={entry.date} sx={{ my: 3 }}>
        <Typography variant="h6" component="h3">{entry.date}</Typography>
        <DiaryDocument document={entry.document} />
      </Box>)}
      {historyLoading && <CircularProgress aria-label="Loading past entries" size={24} />}
      {!historyLoading && historyError && <Button onClick={() => void loadHistory(history.length ? cursor ?? undefined : undefined)}>Retry history</Button>}
      {!historyLoading && !historyError && cursor && <Button onClick={() => void loadHistory(cursor)}>Load more</Button>}
    </Box>
  );
};

export default DiaryDashboard;
