import { useEffect, useState } from 'react';
import { Button } from '../../components/Button';
import { COPY_FAILED_MESSAGE, copyTextToClipboard } from '../../lib/clipboard';

type RecoveryCodePreparedModalProps = {
  recoveryCode: string;
  expiresAtUtc: string;
  description: string;
  warning?: string;
  error?: string;
  isActivating: boolean;
  onActivate: () => void;
};

/**
 * Modal da fase A (código preparado, ainda não ativo).
 *
 * Vive em um overlay próprio, irmão do modal que o abriu — nunca dentro de um
 * overlay clicável. O clique em qualquer botão desta tela não pode fechar o
 * diálogo: o código novo só existe em memória até a confirmação do usuário.
 */
export function RecoveryCodePreparedModal({
  recoveryCode,
  expiresAtUtc,
  description,
  warning,
  error,
  isActivating,
  onActivate,
}: RecoveryCodePreparedModalProps) {
  const [copied, setCopied] = useState(false);
  const [copyFailed, setCopyFailed] = useState(false);

  useEffect(() => {
    setCopied(false);
    setCopyFailed(false);
  }, [recoveryCode]);

  const handleCopy = async () => {
    const succeeded = await copyTextToClipboard(recoveryCode);
    setCopied(succeeded);
    setCopyFailed(!succeeded);
  };

  const stopPropagation = (event: React.MouseEvent) => event.stopPropagation();

  return (
    <div className="modal-overlay" onClick={stopPropagation}>
      <div
        className="modal modal--sm"
        role="dialog"
        aria-modal="true"
        aria-label="Novo código de recuperação"
        onClick={stopPropagation}
      >
        <div className="modal__header">
          <h2 className="modal__title">Guarde o novo código</h2>
        </div>

        <div className="modal__body">
          <p className="modal__description">{description}</p>

          <div className="recovery-code-display" style={{ marginTop: '1rem' }}>
            <code className="recovery-code-display__code">{recoveryCode}</code>
          </div>

          <p className="modal__message" style={{ marginTop: '0.75rem' }}>
            Válido até {formatDate(expiresAtUtc)}.
          </p>

          {warning ? (
            <p
              className="modal__message"
              style={{ marginTop: '0.75rem', fontSize: '0.875rem', opacity: 0.7 }}
            >
              {warning}
            </p>
          ) : null}

          {copyFailed ? (
            <p className="input-error" role="status" style={{ marginTop: '0.75rem' }}>
              {COPY_FAILED_MESSAGE}
            </p>
          ) : null}

          {error ? (
            <p className="input-error" style={{ marginTop: '0.75rem' }}>
              {error}
            </p>
          ) : null}
        </div>

        <div className="modal__footer">
          <Button type="button" variant="ghost" onClick={() => { void handleCopy(); }}>
            {copied ? 'Copiado ✓' : 'Copiar novo código'}
          </Button>
          <Button type="button" onClick={onActivate} disabled={isActivating}>
            {isActivating ? 'Ativando...' : 'Guardei, ativar novo código'}
          </Button>
        </div>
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
