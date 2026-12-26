import { Alert, Button } from "@mui/material";

// Every failed request shows what happened and a way to try again.
export function ErrorAlert({ error, onRetry, sx }) {
  if (!error) return null;
  return (
    <Alert
      severity="error"
      variant="outlined"
      sx={sx}
      action={
        onRetry && (
          <Button color="inherit" size="small" onClick={onRetry}>
            Retry
          </Button>
        )
      }
    >
      {error.message}
    </Alert>
  );
}
