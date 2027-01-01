import React from "react";
import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import DiaryDashboard from "./DiaryDashboard";
import Dashboard from "./Dashboard";
import ProtectedRoute from "../UI/ProtectedRoute";
import { LanguageProvider } from "../Services/Language";
import TopBar from "../UI/TopBar";

jest.mock("./books/BooksDashboard", () => () => <div>Books dashboard</div>);
jest.mock("./games/VideoGamesDashboard", () => () => <div>Games dashboard</div>);

const today = () => {
  const date = new Date();
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
};
const richDocument = {
  type: "doc",
  content: [{ type: "paragraph", content: [{ type: "text", text: "Private words", marks: [{ type: "bold" }] }] }],
};
const response = (data: unknown, status = 200) =>
  ({ ok: status >= 200 && status < 300, status, json: async () => data } as Response);

afterEach(() => {
  document.cookie = "language=; Max-Age=0; Path=/";
  sessionStorage.clear();
  localStorage.clear();
  jest.restoreAllMocks();
  jest.useRealTimers();
});

test("changing language preserves the diary draft without refetching", async () => {
  const fetchMock = jest.spyOn(global, "fetch").mockImplementation(async input =>
    String(input).includes("/history")
      ? response({ entries: [], continuationToken: null })
      : response({ date: today(), entry: { date: today(), document: richDocument, version: "v1" } })
  );
  render(<LanguageProvider><TopBar onClick={() => {}} /><DiaryDashboard /></LanguageProvider>);
  await waitFor(() => expect(screen.getByRole("textbox", { name: "Today's diary entry" })).toHaveTextContent("Private words"));
  await waitFor(() => expect(screen.getByRole("button", { name: "Save entry" })).toBeEnabled());
  const editor = screen.getByRole("textbox", { name: "Today's diary entry" });
  act(() => {
    editor.focus();
    const range = document.createRange();
    range.selectNodeContents(editor);
    range.collapse(false);
    window.getSelection()?.removeAllRanges();
    window.getSelection()?.addRange(range);
    userEvent.type(editor, " unsaved", { skipClick: true });
  });
  expect(editor).toHaveTextContent("unsaved");
  const calls = fetchMock.mock.calls.length;
  fireEvent.mouseDown(screen.getByRole("combobox", { name: "Language: English" }));
  fireEvent.click(screen.getByRole("option", { name: "Català" }));
  await waitFor(() => expect(screen.getByRole("textbox", { name: "Entrada del diari d'avui" })).toBe(editor));
  expect(editor).toHaveTextContent("Private words");
  expect(editor).toHaveTextContent("unsaved");
  expect(fetchMock).toHaveBeenCalledTimes(calls);
  expect(screen.getByRole("button", { name: "Desa l'entrada" })).toBeInTheDocument();
});

test("loads and saves formatted today content, with read-only history", async () => {
  sessionStorage.setItem("dashboard_token", "token");
  const fetchMock = jest.spyOn(global, "fetch").mockImplementation(async (input, init) => {
    const url = String(input);
    if (init?.method === "PUT") return response({ date: today(), document: richDocument, version: "v2" });
    if (url.includes("/history")) return response({
      entries: [{ date: "2000-01-01", document: { type: "doc", content: [
        { type: "paragraph", content: [{ type: "text", text: "<img src=x>" }] },
        { type: "image", attrs: { src: "https://example.com/image" } },
      ] } }],
      continuationToken: null,
    });
    return response({ date: today(), entry: { date: today(), document: richDocument, version: "v1" } });
  });
  render(<DiaryDashboard />);

  await screen.findByRole("textbox", { name: "Today's diary entry" });
  await waitFor(() => expect(screen.getByRole("textbox", { name: "Today's diary entry" })).toHaveTextContent("Private words"));
  const editor = screen.getByRole("textbox", { name: "Today's diary entry" });
  expect(editor.querySelector("strong")).toHaveTextContent("Private words");
  expect(await screen.findByRole("heading", { name: "2000-01-01" })).toBeInTheDocument();
  expect(screen.getByText("<img src=x>")).toBeInTheDocument();
  expect(document.querySelector("img")).toBeNull();
  fireEvent.click(screen.getByRole("button", { name: "Save entry" }));
  expect(await screen.findByText("Entry saved.")).toBeInTheDocument();
  const save = fetchMock.mock.calls.find(([, init]) => init?.method === "PUT");
  const body = JSON.parse(save?.[1]?.body as string);
  expect(body.date).toBe(today());
  expect(body.version).toBe("v1");
  expect(body.document.content[0].content[0]).toMatchObject({ text: "Private words", marks: [{ type: "bold" }] });
  expect(save?.[1]?.cache).toBe("no-store");
  expect(localStorage.length).toBe(0);
  expect(sessionStorage.length).toBe(1);
});

test("editing today is saved with the current version", async () => {
  const fetchMock = jest.spyOn(global, "fetch").mockImplementation(async (input, init) => {
    if (init?.method === "PUT") return response({ date: today(), document: richDocument, version: "v2" });
    if (String(input).includes("/history")) return response({ entries: [], continuationToken: null });
    return response({ date: today(), entry: { date: today(), document: richDocument, version: "v1" } });
  });
  render(<DiaryDashboard />);
  await waitFor(() => expect(screen.getByRole("button", { name: "Save entry" })).toBeEnabled());
  const editor = screen.getByRole("textbox", { name: "Today's diary entry" });
  act(() => {
    editor.focus();
    const range = document.createRange();
    range.selectNodeContents(editor);
    range.collapse(false);
    window.getSelection()?.removeAllRanges();
    window.getSelection()?.addRange(range);
    userEvent.type(editor, " extra", { skipClick: true });
  });
  await waitFor(() => expect(editor).toHaveTextContent("extra"));
  fireEvent.click(screen.getByRole("button", { name: "Save entry" }));
  await screen.findByText("Entry saved.");
  const save = fetchMock.mock.calls.find(([, init]) => init?.method === "PUT");
  expect(save?.[1]?.body).toContain("extra");
  expect(JSON.parse(save?.[1]?.body as string).version).toBe("v1");
});

test.each([
  ["conflict", "This entry changed elsewhere"],
  ["date_changed", "The date changed"],
])("%s keeps the draft and prevents an overwrite", async (code, warning) => {
  jest.spyOn(global, "fetch").mockImplementation(async (input, init) => {
    if (init?.method === "PUT") return response({ error: code }, 409);
    if (String(input).includes("/history")) return response({ entries: [], continuationToken: null });
    return response({ date: today(), entry: { date: today(), document: richDocument, version: "v1" } });
  });
  render(<DiaryDashboard />);
  await screen.findByRole("textbox", { name: "Today's diary entry" });
  await waitFor(() => expect(screen.getByRole("textbox", { name: "Today's diary entry" })).toHaveTextContent("Private words"));
  await waitFor(() => expect(screen.getByRole("button", { name: "Save entry" })).toBeEnabled());
  fireEvent.click(screen.getByRole("button", { name: "Save entry" }));
  expect(await screen.findByText(new RegExp(warning))).toBeInTheDocument();
  expect(screen.getByRole("textbox", { name: "Today's diary entry" })).toHaveTextContent("Private words");
  expect(screen.getByRole("button", { name: "Save entry" })).toBeDisabled();
  jest.spyOn(window, "confirm").mockReturnValue(false);
  fireEvent.click(screen.getByRole("button", { name: "Reload today" }));
  expect(screen.getByRole("textbox", { name: "Today's diary entry" })).toHaveTextContent("Private words");
});

test("a local date change preserves the current draft", async () => {
  jest.useFakeTimers();
  jest.setSystemTime(new Date("2026-01-01T12:00:00Z"));
  jest.spyOn(global, "fetch").mockImplementation(async input =>
    String(input).includes("/history")
      ? response({ entries: [], continuationToken: null })
      : response({ date: today(), entry: { date: today(), document: richDocument, version: "v1" } })
  );
  render(<DiaryDashboard />);
  await screen.findByRole("textbox", { name: "Today's diary entry" });
  await waitFor(() => expect(screen.getByRole("textbox", { name: "Today's diary entry" })).toHaveTextContent("Private words"));
  act(() => { jest.setSystemTime(new Date("2026-01-02T12:00:00Z")); window.dispatchEvent(new Event("focus")); });
  expect(await screen.findByText(/date or time zone changed/i)).toBeInTheDocument();
  expect(screen.getByRole("textbox", { name: "Today's diary entry" })).toHaveTextContent("Private words");
  expect(screen.getByRole("button", { name: "Save entry" })).toBeDisabled();
});

test("logout removes the mounted diary content", async () => {
  sessionStorage.setItem("dashboard_token", "token");
  jest.spyOn(global, "fetch").mockImplementation(async (input, init) => {
    const url = String(input);
    if (url.includes("/auth/session") || init?.method === "POST") return response(null, 204);
    if (url.includes("/history")) return response({ entries: [], continuationToken: null });
    return response({ date: today(), entry: { date: today(), document: richDocument, version: "v1" } });
  });
  render(<ProtectedRoute><DiaryDashboard /></ProtectedRoute>);
  await screen.findByRole("textbox", { name: "Today's diary entry" });
  await waitFor(() => expect(screen.getByRole("textbox", { name: "Today's diary entry" })).toHaveTextContent("Private words"));
  fireEvent.click(screen.getByRole("button", { name: "Sign out" }));
  expect(await screen.findByRole("button", { name: "Sign in" })).toBeInTheDocument();
  expect(screen.queryByText("Private words")).not.toBeInTheDocument();
  expect(sessionStorage.getItem("dashboard_token")).toBeNull();
});

test("session expiry is shown without exposing previous diary content", async () => {
  jest.spyOn(global, "fetch").mockResolvedValue(response(null, 401));
  render(<DiaryDashboard />);
  expect((await screen.findAllByText(/session has expired/i)).length).toBeGreaterThan(0);
  expect(screen.getByRole("button", { name: "Save entry" })).toBeDisabled();
});

test("history loads more entries without losing the first page", async () => {
  const fetchMock = jest.spyOn(global, "fetch").mockImplementation(async input => {
    const url = String(input);
    if (url.includes("/history")) {
      return response(url.includes("cursor=")
        ? { entries: [{ date: "2000-01-01", document: richDocument }], continuationToken: null }
        : { entries: [{ date: "2000-01-02", document: richDocument }], continuationToken: "page 2" });
    }
    return response({ date: today(), entry: null });
  });
  render(<DiaryDashboard />);
  expect(await screen.findByRole("heading", { name: "2000-01-02" })).toBeInTheDocument();
  fireEvent.click(screen.getByRole("button", { name: "Load more" }));
  expect(await screen.findByRole("heading", { name: "2000-01-01" })).toBeInTheDocument();
  expect(screen.getByRole("heading", { name: "2000-01-02" })).toBeInTheDocument();
  expect(fetchMock.mock.calls.some(([url]) => String(url).includes("cursor=page+2"))).toBe(true);
});

test("switching dashboard tabs preserves the open editor", async () => {
  jest.spyOn(global, "fetch").mockImplementation(async input =>
    String(input).includes("/history")
      ? response({ entries: [], continuationToken: null })
      : response({ date: today(), entry: { date: today(), document: richDocument, version: "v1" } })
  );
  render(<Dashboard />);
  fireEvent.click(screen.getByRole("tab", { name: "Diary" }));
  await waitFor(() => expect(screen.getByRole("textbox", { name: "Today's diary entry" })).toHaveTextContent("Private words"));
  const editor = screen.getByRole("textbox", { name: "Today's diary entry" });
  fireEvent.click(screen.getByRole("tab", { name: "Books" }));
  fireEvent.click(screen.getByRole("tab", { name: "Diary" }));
  expect(screen.getByRole("textbox", { name: "Today's diary entry" })).toBe(editor);
  expect(editor).toHaveTextContent("Private words");
});
