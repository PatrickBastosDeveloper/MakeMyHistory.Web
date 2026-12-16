import { useState } from 'react';
import { Button } from '../../components/Button';
import type { RecoverResponse } from '../../services/initService';
import { CLIENT_UPGRADE_REQUIRED_MESSAGE } from '../../lib/clientVersion';
import { isClientUpgradeRequired } from '../../lib/clientCompatibility';
import { reloadForUpdate } from '../../lib/reloadForUpdate';

type RecoverModalProps = {
  isOpen: boolean;
  onClose: () => void;
  onRecovered: () => void;
  onRecover: (code: string) => Promise<RecoverResponse>;
};

export function RecoverModal({ isOpen, onClose, onRecovered, onRecover }: RecoverModalProps) {
  const [code, setCode] = useState('');
  const [error, setError] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [recoveredCode, setRecoveredCode] = useState<RecoverResponse | null>(null);
  const [copied, setCopied] = useState(false);
  const [upgradeRequired, setUpgradeRequired] = useState(false);

  if (!isOpen) return null;

  const reset = () => {
    setCode('');
    setError('');
    setIsLoading(false);
    setRecoveredCode(null);
    setCopied(false);
    setUpgradeRequired(false);
  };

  const handleClose = () => {
    reset();
    onClose();
  };

  const handleSubmit = async () => {
    const trimmed = code.trim();
    if (!trimmed) {
      setError('Digite seu código de recuperação.');
      return;
    }

    setIsLoading(true);
    setError('');

    try {
      const response = await onRecover(trimmed);
      setRecoveredCode(response);
    } catch (err: unknown) {
      if (isClientUpgradeRequired(err)) {
        setUpgradeRequired(true);
        setError(
          err && typeof err === 'object' && 'message' in err
            ? (err as { message: string }).message
            : CLIENT_UPGRADE_REQUIRED_MESSAGE,
        );
      } else {
        const msg =
          err && typeof err === 'object' && 'message' in err
            ? (err as { message: string }).message
            : 'Código inválido ou expirado. Verifique e tente novamente.';
        setError(msg);
      }
    } finally {
      setIsLoading(false);
    }
  };

  const handleCopyNewCode = () => {
    if (!recoveredCode) return;
    navigator.clipboard.writeText(recoveredCode.recoveryCode).then(() => {
      setCopied(true);
    }).catch(() => {});
  };

  const handleFinish = () => {
    reset();
    onRecovered();
    onClose();
  };

  const handleBackdropClick = (e: React.MouseEvent) => {
    if (e.target === e.currentTarget && !recoveredCode && !upgradeRequired) handleClose();
  };

  return (
    <div className="modal-overlay" onClick={handleBackdropClick}>
      <div className="modal modal--small" role="dialog" aria-modal="true">
        <div className="modal__header">
          <h2 className="modal__title">Recuperar conta</h2>
          <button
            type="button"
            className="modal__close"
            onClick={handleClose}
            aria-label="Fechar"
          >
            ✕
          </button>
        </div>

        {upgradeRequired ? (
          <>
            <div className="modal__body">
              <p className="modal__description">{error}</p>
              <p className="modal__message" style={{ marginTop: '0.75rem' }}>
                Seu código continua protegido e não foi utilizado. Atualize o
                aplicativo para concluir a recuperação com segurança.
              </p>
            </div>
            <div className="modal__footer">
              <Button type="button" variant="ghost" onClick={handleClose}>
                Fechar
              </Button>
              <Button type="button" onClick={() => { void reloadForUpdate(); }}>
                Atualizar aplicativo
              </Button>
            </div>
          </>
        ) : recoveredCode ? (
          <>
            <div className="modal__body">
              <p className="modal__description">
                Conta recuperada. Por segurança, o código usado foi substituído.
                Guarde o novo código abaixo em um lugar seguro.
              </p>

              <div className="recovery-code-display" style={{ marginTop: '1rem' }}>
                <code className="recovery-code-display__code">{recoveredCode.recoveryCode}</code>
              </div>

              {recoveredCode.recoveryCodeExpiresAtUtc ? (
                <p className="modal__message" style={{ marginTop: '0.75rem' }}>
                  Válido até {formatDate(recoveredCode.recoveryCodeExpiresAtUtc)}.
                </p>
              ) : null}
            </div>

            <div className="modal__footer">
              <Button type="button" variant="ghost" onClick={handleCopyNewCode}>
                {copied ? 'Copiado ✓' : 'Copiar novo código'}
              </Button>
              <Button type="button" onClick={handleFinish}>
                Entendi, continuar
              </Button>
            </div>
          </>
        ) : (
          <>
            <div className="modal__body">
              <p className="modal__description">
                Digite o código de recuperação que apareceu quando você criou sua conta.
              </p>

              <label className="input-field">
                <span className="input-field__label">Código de recuperação</span>
                <input
                  className="input"
                  type="text"
                  value={code}
                  onChange={(e) => {
                    setCode(e.target.value.toUpperCase());
                    setError('');
                  }}
                  placeholder="Ex: MH-2BTUB"
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') handleSubmit();
                  }}
                  autoFocus
                />
              </label>

              {error ? <p className="input-error">{error}</p> : null}
            </div>

            <div className="modal__footer">
              <Button type="button" variant="ghost" onClick={handleClose} disabled={isLoading}>
                Cancelar
              </Button>
              <Button type="button" onClick={handleSubmit} disabled={isLoading || !code.trim()}>
                {isLoading ? 'Recuperando...' : 'Recuperar'}
              </Button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}

function formatDate(isoDate: string) {
  const date = new Date(isoDate);
  if (Number.isNaN(date.getTime())) return '';
  return date.toLocaleDateString('pt-BR', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  });
}
