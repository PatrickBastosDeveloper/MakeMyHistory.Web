import { useState } from 'react';
import { Button } from '../../components/Button';
import { RecoveryCodePreparedModal } from './RecoveryCodePreparedModal';
import type { PreparedRecoverySession } from './AuthProvider';
import { CLIENT_UPGRADE_REQUIRED_MESSAGE } from '../../lib/clientVersion';
import { isClientUpgradeRequired } from '../../lib/clientCompatibility';
import { reloadForUpdate } from '../../lib/reloadForUpdate';

type RecoverModalProps = {
  isOpen: boolean;
  onClose: () => void;
  onRecovered: () => void;
  onPrepare: (code: string) => Promise<PreparedRecoverySession>;
  onActivate: (prepared: PreparedRecoverySession) => Promise<void>;
};

export function RecoverModal({
  isOpen,
  onClose,
  onRecovered,
  onPrepare,
  onActivate,
}: RecoverModalProps) {
  const [code, setCode] = useState('');
  const [error, setError] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [prepared, setPrepared] = useState<PreparedRecoverySession | null>(null);
  const [isActivating, setIsActivating] = useState(false);
  const [upgradeRequired, setUpgradeRequired] = useState(false);

  if (!isOpen) return null;

  const reset = () => {
    setCode('');
    setError('');
    setIsLoading(false);
    setPrepared(null);
    setIsActivating(false);
    setUpgradeRequired(false);
  };

  const handleClose = () => {
    reset();
    onClose();
  };

  const handlePrepare = async () => {
    const trimmed = code.trim();
    if (!trimmed) {
      setError('Digite seu código de recuperação.');
      return;
    }

    setIsLoading(true);
    setError('');

    try {
      // F2.2: fase A. O código atual continua válido; o substituto é exibido
      // antes de qualquer alteração irreversível.
      const preparedSession = await onPrepare(trimmed);
      setPrepared(preparedSession);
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

  const handleActivate = async () => {
    if (!prepared) return;

    setIsActivating(true);
    setError('');

    try {
      // F2.2: fase B. Só agora o código antigo é substituído. A operação é
      // idempotente, então uma repetição após resposta perdida é segura.
      await onActivate(prepared);
      reset();
      onRecovered();
      onClose();
    } catch (err: unknown) {
      const msg =
        err && typeof err === 'object' && 'message' in err
          ? (err as { message: string }).message
          : 'Não foi possível ativar o novo código. Tente novamente.';
      setError(msg);
    } finally {
      setIsActivating(false);
    }
  };

  const handleBackdropClick = (e: React.MouseEvent) => {
    if (e.target === e.currentTarget && !upgradeRequired) handleClose();
  };

  if (prepared) {
    return (
      <RecoveryCodePreparedModal
        recoveryCode={prepared.recoveryCode}
        expiresAtUtc={prepared.recoveryCodeExpiresAtUtc}
        description="Guarde o novo código abaixo em um lugar seguro. Ele só será ativado depois da sua confirmação."
        warning="Seu código atual continua válido até você confirmar que guardou o novo. Não recarregue nem feche esta tela antes de concluir."
        error={error}
        isActivating={isActivating}
        onActivate={() => { void handleActivate(); }}
      />
    );
  }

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
                    if (e.key === 'Enter') void handlePrepare();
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
              <Button type="button" onClick={() => { void handlePrepare(); }} disabled={isLoading || !code.trim()}>
                {isLoading ? 'Preparando...' : 'Recuperar'}
              </Button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
