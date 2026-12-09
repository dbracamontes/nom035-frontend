import React, { useEffect, useState } from 'react';
import { Button, TextField, Paper, Typography, Alert, Divider, Stack, Box } from '@mui/material';
import { useTranslation } from 'react-i18next';
import { requestPasswordReset, confirmPasswordReset } from '../api/nom035';
const PASSWORD_RECOVERY_ENABLED = false;

function LoginPage({ onLogin }) {
  const { t } = useTranslation();
  const recoveryTokenFromLink =
  new URLSearchParams(window.location.hash.replace(/^#/, '')).get('reset-token') || '';

const tokenFromLink = PASSWORD_RECOVERY_ENABLED ? recoveryTokenFromLink : '';
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState(null);
  const [loading, setLoading] = useState(false);
  const [showRecovery, setShowRecovery] = useState(Boolean(tokenFromLink));
  const [recoveryMode, setRecoveryMode] = useState(tokenFromLink ? 'confirm' : 'request');
  const [recoveryEmail, setRecoveryEmail] = useState('');
  const [recoveryMessage, setRecoveryMessage] = useState(null);
  const [recoveryError, setRecoveryError] = useState(null);
  const [recoveryLoading, setRecoveryLoading] = useState(false);
  const [resetToken] = useState(tokenFromLink);
  const [resetPasswordValue, setResetPasswordValue] = useState('');
  const [resetPasswordConfirm, setResetPasswordConfirm] = useState('');

  useEffect(() => {
  if (recoveryTokenFromLink) {
    window.history.replaceState(null, '', window.location.pathname);
  }
}, [recoveryTokenFromLink]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    const result = await onLogin(username, password);
    setLoading(false);
    if (!result.success) {
      setError(result.error || t('login.authError', 'Error de autenticación'));
    }
  };

  const handleRecoveryAction = async () => {
    setRecoveryLoading(true);
    setRecoveryMessage(null);
    setRecoveryError(null);
    try {
      if (recoveryMode === 'request') {
        const response = await requestPasswordReset(recoveryEmail.trim());
        setRecoveryMessage(
          response.data?.message ||
          t('login.resetEmailSent', 'Si la cuenta existe, recibirás un enlace para restablecer la contraseña.')
        );
      } else {
        if (resetPasswordValue !== resetPasswordConfirm) {
          throw new Error(t('login.passwordMismatch', 'Las contraseñas no coinciden'));
        }
        await confirmPasswordReset(resetToken.trim(), resetPasswordValue);
        setRecoveryMessage(t('login.passwordResetSuccess', 'Contraseña restablecida. Ya puedes iniciar sesión con la nueva contraseña.'));
        setResetPasswordValue('');
        setResetPasswordConfirm('');
        setRecoveryMode('request');
      }
    } catch (err) {
      const message = err.response?.status === 503
        ? t('login.recoveryContactAdmin', 'Para recuperación de contraseña, póngase en contacto con el administrador')
        : (err.response?.data?.message || err.message || t('login.operationFailed', 'No se pudo completar la operación'));
      setRecoveryError(message);
    } finally {
      setRecoveryLoading(false);
    }
  };

  const isRecoveryActionDisabled = () => {
    if (recoveryMode === 'request') {
      return !recoveryEmail || recoveryLoading;
    }
    return !resetToken || !resetPasswordValue || !resetPasswordConfirm || recoveryLoading;
  };

  return (
    <Paper elevation={3} style={{ maxWidth: 350, margin: '80px auto', padding: 32 }}>
      <Typography variant="h5" align="center" gutterBottom>{t('login.title', 'Iniciar sesión')}</Typography>
      {error && <Alert severity="error">{error}</Alert>}
      <form onSubmit={handleSubmit}>
        <TextField
          label={t('login.userOrEmail', 'Usuario o correo electrónico')}
          value={username}
          onChange={e => setUsername(e.target.value)}
          fullWidth
          margin="normal"
          autoFocus
        />
        <TextField
          label={t('login.password', 'Contraseña')}
          type="password"
          value={password}
          onChange={e => setPassword(e.target.value)}
          fullWidth
          margin="normal"
        />
        <Button
          type="submit"
          variant="contained"
          color="primary"
          fullWidth
          sx={(theme) => ({
            mt: 2,
            color: '#fff',
            backgroundColor: theme.palette.primary.main,
            transition: 'background-color 0.3s',
            '&:hover': {
              backgroundColor: theme.palette.secondary.main
            }
          })}
          disabled={loading}
        >
          {loading ? t('login.signingIn', 'Entrando...') : t('login.signIn', 'Entrar')}
        </Button>
      </form>
{PASSWORD_RECOVERY_ENABLED && (
  <>
  {PASSWORD_RECOVERY_ENABLED && (
  <>
      <Divider sx={{ my: 3 }}>
        <Button
          size="small"
          onClick={() =>
            setShowRecovery((prev) => {
              const next = !prev;
              if (!next) {
                setRecoveryMode('request');
                setRecoveryEmail('');
                setRecoveryMessage(null);
                setRecoveryError(null);
                setResetPasswordValue('');
                setResetPasswordConfirm('');
              }
              return next;
            })
          }
        >
          {showRecovery ? t('login.hideRecovery', 'Ocultar recuperación') : t('login.forgotPassword', '¿Olvidaste tu contraseña?')}
        </Button>
      </Divider>
      </>
)}

      {showRecovery && (
        <Box>
          <Typography variant="subtitle1" gutterBottom>{t('login.recoveryTitle', 'Recuperación de contraseña')}</Typography>
          <Stack spacing={2}>
            {recoveryMode === 'request' ? (
              <TextField
                label={t('login.email', 'Correo electrónico')}
                type="email"
                value={recoveryEmail}
                onChange={e => setRecoveryEmail(e.target.value)}
                fullWidth
              />
            ) : (
              <>
                <Alert severity="info">
                  {t('login.resetLinkInstructions', 'Establece una contraseña nueva. Este enlace solo puede usarse una vez.')}
                </Alert>
                <TextField
                  label={t('login.newPassword', 'Nueva contraseña')}
                  type="password"
                  value={resetPasswordValue}
                  onChange={e => setResetPasswordValue(e.target.value)}
                  inputProps={{ minLength: 12 }}
                  helperText={t('login.passwordRequirements', 'Mínimo 12 caracteres')}
                  fullWidth
                />
                <TextField
                  label={t('login.confirmPassword', 'Confirmar contraseña')}
                  type="password"
                  value={resetPasswordConfirm}
                  onChange={e => setResetPasswordConfirm(e.target.value)}
                  fullWidth
                />
              </>
            )}

            {recoveryError && <Alert severity="error">{recoveryError}</Alert>}
            {recoveryMessage && <Alert severity="success">{recoveryMessage}</Alert>}

            <Button
              variant="outlined"
              onClick={handleRecoveryAction}
              disabled={isRecoveryActionDisabled()}
            >
              {recoveryLoading ? t('login.processing', 'Procesando...') : (recoveryMode === 'request' ? t('login.sendResetLink', 'Enviar enlace de recuperación') : t('login.resetPassword', 'Restablecer contraseña'))}
            </Button>
          </Stack>
        </Box>
      )}
        </>
)}
    </Paper>
  );
}

export default LoginPage;
