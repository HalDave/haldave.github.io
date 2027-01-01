import React from "react";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import ProtectedRoute from "./ProtectedRoute";

afterEach(() => {
  sessionStorage.clear();
  jest.restoreAllMocks();
});

test("signs in with an authenticator code and revokes the session on sign out", async () => {
  const fetchMock = jest.spyOn(global, "fetch")
    .mockResolvedValueOnce({ ok: true, json: async () => ({ token: "test-token" }) } as Response)
    .mockResolvedValueOnce({ ok: true, status: 204 } as Response)
    .mockResolvedValueOnce({ ok: true, status: 204 } as Response);

  render(<ProtectedRoute><p>Private dashboard</p></ProtectedRoute>);
  fireEvent.change(screen.getByLabelText("Password"), { target: { value: "password" } });
  fireEvent.change(screen.getByLabelText("Authenticator code"), { target: { value: "123456" } });
  fireEvent.click(screen.getByRole("button", { name: "Sign in" }));

  expect(await screen.findByText("Private dashboard")).toBeInTheDocument();
  expect(JSON.parse(fetchMock.mock.calls[0][1]?.body as string)).toEqual({ password: "password", code: "123456" });
  expect(sessionStorage.getItem("dashboard_token")).toBe("test-token");

  fireEvent.click(screen.getByRole("button", { name: "Sign out" }));
  expect(await screen.findByRole("button", { name: "Sign in" })).toBeInTheDocument();
  expect(fetchMock.mock.calls[2][0]).toContain("/auth/logout");
  expect(sessionStorage.getItem("dashboard_token")).toBeNull();
});

test("discard an expired or revoked saved token", async () => {
  sessionStorage.setItem("dashboard_token", "old-token");
  jest.spyOn(global, "fetch").mockResolvedValue({ ok: false, status: 401 } as Response);

  render(<ProtectedRoute><p>Private dashboard</p></ProtectedRoute>);

  expect(await screen.findByRole("button", { name: "Sign in" })).toBeInTheDocument();
  await waitFor(() => expect(sessionStorage.getItem("dashboard_token")).toBeNull());
  expect(screen.queryByText("Private dashboard")).not.toBeInTheDocument();
});
