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
import { useLanguage } from "../Services/Language";

const emptyDocument: DiaryNode = { type: "doc", content: [{ type: "paragraph" }] };

function localDate(): string {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;
}

function message(error: unknown): string {
  if (error instanceof DiaryApiError && error.status === 401) return "yourSessionHasExpiredSignOutAndSignInAgain";
  if (error instanceof DiaryApiError && error.status === 413) return "thisEntryIsTooLargeToSave";
  return "couldNotAccessTheDiaryPleaseTryAgain";
}

const DiaryDashboard = () => {
  const { t } = useLanguage();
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
    editorProps: { attributes: { "aria-label": t("todaySDiaryEntry"), role: "textbox", "aria-multiline": "true" } },
    onUpdate: () => setSaved(false),
  });

  useEffect(() => {
    if (editor) editor.setOptions({
      editorProps: { attributes: { "aria-label": t("todaySDiaryEntry"), role: "textbox", "aria-multiline": "true" } },
    });
  }, [editor, t]);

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
        setError("theDateOrTimeZoneChangedYourDraftIsPreservedCopyItBeforeReloadingToday");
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
          ? "theDateChangedYourDraftIsPreservedCopyItBeforeReloadingToday"
          : "thisEntryChangedElsewhereYourDraftIsPreservedCopyItBeforeReloading");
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
      setError("couldNotCopyTheDraftSelectAndCopyTheTextFromTheEditor");
    }
  };

  const reload = () => {
    if (window.confirm(t("reloadingReplacesTheTextInTheEditorCopyYourDraftFirstIfYouNeedIt"))) {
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
      <Typography variant="h5" component="h2">{t("todaySEntry")}{date ? ` - ${date}` : ""}</Typography>
      {loading && <CircularProgress aria-label={t("loadingTodaysEntry")} size={24} />}
      {error && <Alert severity="error" sx={{ my: 2 }}>{t(error)}</Alert>}
      {saved && <Alert severity="success" sx={{ my: 2 }}>{t("entrySaved")}</Alert>}
      {needsReload && <Stack direction="row" spacing={1} sx={{ my: 1 }}>
        <Button onClick={copyDraft}>{t("copyDraftAsText")}</Button>
        <Button onClick={reload}>{t("reloadToday")}</Button>
      </Stack>}
      {!loading && !date && <Button onClick={() => void loadToday()}>{t("retryLoadingToday")}</Button>}
      <Stack direction="row" spacing={1} sx={{ my: 2, flexWrap: "wrap" }}>
        <Button disabled={!editor || loading || saving || !date} onClick={() => editor?.chain().focus().toggleBold().run()} aria-pressed={editor?.isActive("bold") ?? false}>{t("bold")}</Button>
        <Button disabled={!editor || loading || saving || !date} onClick={() => editor?.chain().focus().toggleItalic().run()} aria-pressed={editor?.isActive("italic") ?? false}>{t("italic")}</Button>
        <Button disabled={!editor || loading || saving || !date} onClick={() => editor?.chain().focus().toggleBulletList().run()} aria-pressed={editor?.isActive("bulletList") ?? false}>{t("bullets")}</Button>
        <Button disabled={!editor || loading || saving || !date} onClick={() => editor?.chain().focus().toggleOrderedList().run()} aria-pressed={editor?.isActive("orderedList") ?? false}>{t("numberedList")}</Button>
      </Stack>
      <Box sx={{ border: 1, borderColor: "divider", borderRadius: 1, px: 2, minHeight: 160, "& .ProseMirror": { minHeight: 140, outline: "none" } }}>
        <EditorContent editor={editor} />
      </Box>
      <Button variant="contained" sx={{ mt: 2 }} disabled={!editor || !date || loading || saving || needsReload} onClick={handleSave}>
        {t(saving ? "saving" : "saveEntry")}
      </Button>

      <Divider sx={{ my: 4 }} />
      <Typography variant="h5" component="h2">{t("pastEntries")}</Typography>
      {historyError && <Alert severity="error" sx={{ my: 2 }}>{t(historyError)}</Alert>}
      {!historyLoading && !historyError && history.length === 0 && <Typography>{t("noPastEntriesYet")}</Typography>}
      {history.map(entry => <Box component="article" key={entry.date} sx={{ my: 3 }}>
        <Typography variant="h6" component="h3">{entry.date}</Typography>
        <DiaryDocument document={entry.document} />
      </Box>)}
      {historyLoading && <CircularProgress aria-label={t("loadingPastEntries")} size={24} />}
      {!historyLoading && historyError && <Button onClick={() => void loadHistory(history.length ? cursor ?? undefined : undefined)}>{t("retryHistory")}</Button>}
      {!historyLoading && !historyError && cursor && <Button onClick={() => void loadHistory(cursor)}>{t("loadMore")}</Button>}
    </Box>
  );
};

export default DiaryDashboard;
