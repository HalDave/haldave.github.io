import React from "react";
import { fireEvent, render, screen, within } from "@testing-library/react";
import { LanguageProvider } from "./Language";
import TopBar from "../UI/TopBar";
import About from "../Content/About";
import { FormattedMessage } from "react-intl";
import CompletionDialog from "../UI/CompletionDialog/CompletionDialog";
import ProtectedRoute from "../UI/ProtectedRoute";

const initialWidth = window.innerWidth;

afterEach(() => {
  jest.restoreAllMocks();
  document.cookie = "language=; Max-Age=0; Path=/";
  document.documentElement.lang = "en";
  sessionStorage.clear();
  Object.defineProperty(window, "innerWidth", { configurable: true, writable: true, value: initialWidth });
});

const renderSite = () => render(
  <LanguageProvider>
    <TopBar onClick={() => {}} />
    <About />
  </LanguageProvider>
);

test("changes language immediately and remembers it for one year", () => {
  const setter = jest.spyOn(document, "cookie", "set");
  const { unmount } = renderSite();
  expect(screen.getByRole("heading", { name: "Haldave's site" })).toBeInTheDocument();
  fireEvent.mouseDown(screen.getByRole("combobox", { name: "Language: English" }));
  const options = within(screen.getByRole("listbox")).getAllByRole("option");
  expect(options.map(option => option.textContent)).toEqual(["English", "Català", "Español"]);
  fireEvent.click(screen.getByRole("option", { name: "Català" }));
  expect(screen.getByRole("heading", { name: "El lloc web de Haldave" })).toBeInTheDocument();
  expect(document.documentElement.lang).toBe("ca");
  expect(setter).toHaveBeenCalledWith(expect.stringContaining("language=ca; Max-Age=31536000; Path=/; SameSite=Lax"));
  unmount();
  renderSite();
  expect(screen.getByRole("heading", { name: "El lloc web de Haldave" })).toBeInTheDocument();
  fireEvent.mouseDown(screen.getByRole("combobox", { name: "Idioma: Català" }));
  fireEvent.click(screen.getByRole("option", { name: "Español" }));
  expect(screen.getByRole("heading", { name: "El sitio web de Haldave" })).toBeInTheDocument();
});

test("unsupported cookie values fall back to English", () => {
  document.cookie = "language=invalid; Path=/";
  renderSite();
  expect(screen.getByRole("heading", { name: "Haldave's site" })).toBeInTheDocument();
  expect(document.documentElement.lang).toBe("en");
});

test("cookie write failure does not prevent language switching", () => {
  jest.spyOn(document, "cookie", "set").mockImplementation(() => { throw new Error("blocked"); });
  renderSite();
  fireEvent.mouseDown(screen.getByRole("combobox", { name: "Language: English" }));
  fireEvent.click(screen.getByRole("option", { name: "Español" }));
  expect(screen.getByRole("heading", { name: "El sitio web de Haldave" })).toBeInTheDocument();
});

test("provides React Intl messages and ICU plural formatting", () => {
  render(
    <LanguageProvider>
      <span><FormattedMessage id="viewDetailsForTitle" values={{ title: "A {book}" }} /></span>
      <span>
        <FormattedMessage
          id="test.plural"
          defaultMessage="{count, plural, one {# item} other {# items}}"
          values={{ count: 2 }}
        />
      </span>
    </LanguageProvider>
  );
  expect(screen.getByText("View details for A {book}")).toBeInTheDocument();
  expect(screen.getByText("2 items")).toBeInTheDocument();
});

test("translates completion dialog labels", () => {
  document.cookie = "language=ca; Path=/";
  render(
    <LanguageProvider>
      <CompletionDialog open onClose={() => {}} onConfirm={() => {}} isLoading={false} />
    </LanguageProvider>
  );
  expect(screen.getByLabelText("Opinió (opcional)")).toBeInTheDocument();
});

test("an existing session error changes language without another request", async () => {
  sessionStorage.setItem("dashboard_token", "token");
  const fetchMock = jest.spyOn(global, "fetch").mockResolvedValue({ ok: false, status: 503 } as Response);
  render(<LanguageProvider><TopBar onClick={() => {}} /><ProtectedRoute>Private</ProtectedRoute></LanguageProvider>);
  expect(await screen.findByText("Could not verify your session.")).toBeInTheDocument();
  fireEvent.mouseDown(screen.getByRole("combobox", { name: "Language: English" }));
  fireEvent.click(screen.getByRole("option", { name: "Català" }));
  expect(screen.getByText("No s'ha pogut verificar la sessió.")).toBeInTheDocument();
  expect(fetchMock).toHaveBeenCalledTimes(1);
});

test("shows flags with desktop codes and mobile menu names", () => {
  Object.defineProperty(window, "innerWidth", { configurable: true, writable: true, value: 1024 });
  renderSite();
  const selector = screen.getByRole("combobox", { name: "Language: English" });
  expect(selector.querySelector("svg")).toBeInTheDocument();
  const englishFlag = selector.querySelector("svg")?.innerHTML;
  expect(selector).toHaveTextContent("EN");

  Object.defineProperty(window, "innerWidth", { configurable: true, writable: true, value: 375 });
  fireEvent(window, new Event("resize"));
  expect(selector).not.toHaveTextContent("EN");
  expect(selector.querySelector("svg")).toBeInTheDocument();
  fireEvent.mouseDown(selector);
  expect(within(screen.getByRole("listbox")).getAllByRole("option").map(option => option.textContent))
    .toEqual(["English", "Català", "Español"]);
  fireEvent.click(screen.getByRole("option", { name: "Català" }));
  const updatedSelector = screen.getByRole("combobox", { name: "Idioma: Català" });
  expect(updatedSelector.querySelector("svg")).toBeInTheDocument();
  expect(updatedSelector.querySelector("svg")?.innerHTML).not.toBe(englishFlag);
  expect(updatedSelector).not.toHaveTextContent("CA");

  Object.defineProperty(window, "innerWidth", { configurable: true, writable: true, value: 1024 });
  fireEvent(window, new Event("resize"));
  expect(updatedSelector).toHaveTextContent("CA");
});
