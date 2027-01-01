import React, { useState } from "react";
import Box from "@mui/material/Box";
import TextField from "@mui/material/TextField";
import Button from "@mui/material/Button";
import Typography from "@mui/material/Typography";
import CircularProgress from "@mui/material/CircularProgress";
import { useLogin } from "../Services/hooks/useLogin";
import { useLanguage } from "../Services/Language";

interface LoginProps {
  onSuccess: (token: string) => void;
}

const Login: React.FC<LoginProps> = ({ onSuccess }) => {
  const { t } = useLanguage();
  const [password, setPassword] = useState("");
  const [code, setCode] = useState("");
  const { login, isLoading, error } = useLogin();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const token = await login(password, code);
    if (token) onSuccess(token);
  };

  return (
    <Box
      component="form"
      aria-labelledby="login-heading"
      onSubmit={handleSubmit}
      sx={{
        display: "flex",
        flexDirection: "column",
        gap: 2,
        maxWidth: 320,
        margin: "80px auto",
        alignItems: "center",
      }}
    >
      <Typography variant="h5" component="h1" id="login-heading">{t("dashboard")}</Typography>
      <TextField
        label={t("password")}
        type="password"
        value={password}
        onChange={(e) => setPassword(e.target.value)}
        fullWidth
        autoFocus
        error={!!error}
        helperText={error ? t(error) : " "}
      />
      <TextField
        label={t("authenticatorCode")}
        value={code}
        onChange={(e) => setCode(e.target.value)}
        inputProps={{ inputMode: "numeric", autoComplete: "one-time-code", maxLength: 6 }}
        fullWidth
      />
      <Button
        type="submit"
        variant="contained"
        fullWidth
        disabled={isLoading || !password || !/^\d{6}$/.test(code)}
      >
        {isLoading ? <CircularProgress size={22} color="inherit" /> : t("signIn")}
      </Button>
    </Box>
  );
};

export default Login;
