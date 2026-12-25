import { useState } from 'react';
import { Button } from '../../components/Button';
import { COPY_FAILED_MESSAGE, copyTextToClipboard } from '../../lib/clipboard';

type RecoveryCodeIssuedModalProps = {
  recoveryCode: string;
  expiresAtUtc: string | null;
  title: string;
  description: string;
  onClose: () => void;
};

/**
 * Exibe um código recém-emitido uma única vez. O valor existe somente em
 * memória e é descartado ao concluir; nenhum código novo vai para storage.
 */
export function RecoveryCodeIssuedModal({
  recoveryCode,
  expiresAtUtc,
  title,
  description,
  onClose,
}: RecoveryCodeIssuedModalProps) {
  const [copied, setCopied] = useState(false);
  const [copyFailed, setCopyFailed] = useState(false);

  const handleCopy = async () => {
    const succeeded = await copyTextToClipboard(recoveryCode);
    setCopied(succeeded);
    setCopyFailed(!succeeded);
  };

  return (
    <div className="modal-overlay">
      <div
        className="modal modal--sm"
        role="dialog"
        aria-modal="true"
        aria-label="Novo código de recuperação"
      >
        <div className="modal__header">
          <h2 className="modal__title">{title}</h2>
        </div>

        <div className="modal__body">
          <p className="modal__description">{description}</p>

          <div className="recovery-code-display" style={{ marginTop: '1rem' }}>
            <code className="recovery-code-display__code">{recoveryCode}</code>
          </div>

          {expiresAtUtc ? (
            <p className="modal__message" style={{ marginTop: '0.75rem' }}>
              Válido até {formatDate(expiresAtUtc)}.
            </p>
          ) : null}

          <p className="modal__message" style={{ marginTop: '0.75rem', fontSize: '0.875rem', opacity: 0.7 }}>
            Ele não será exibido novamente. Guarde-o em um lugar seguro antes de continuar.
          </p>

          {copyFailed ? (
            <p className="input-error" role="status" style={{ marginTop: '0.75rem' }}>
              {COPY_FAILED_MESSAGE}
            </p>
          ) : null}
        </div>

        <div className="modal__footer">
          <Button type="button" variant="ghost" onClick={() => { void handleCopy(); }}>
            {copied ? 'Copiado ✓' : 'Copiar código'}
          </Button>
          <Button type="button" onClick={onClose}>
            Guardei, continuar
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
