import { useState } from 'react';
import { Button } from '../../components/Button';

type LegacyRecoveryCodeNoticeProps = {
  recoveryCode: string;
  onConfirm: () => void;
};

/**
 * Aviso único para o código que já existia no navegador antes da F2.
 * O código só é removido do storage depois da confirmação explícita de guarda.
 */
export function LegacyRecoveryCodeNotice({
  recoveryCode,
  onConfirm,
}: LegacyRecoveryCodeNoticeProps) {
  const [copied, setCopied] = useState(false);

  const handleCopy = () => {
    navigator.clipboard.writeText(recoveryCode).then(() => {
      setCopied(true);
    }).catch(() => {});
  };

  return (
    <div className="modal-overlay">
      <div
        className="modal modal--sm"
        role="dialog"
        aria-modal="true"
        aria-label="Guarde seu código de recuperação"
      >
        <div className="modal__header">
          <h2 className="modal__title">Guarde seu código antes de continuar</h2>
        </div>

        <div className="modal__body">
          <p className="modal__description">
            Encontramos um código de recuperação guardado neste navegador.
            Copie e guarde-o em um lugar seguro. Depois da confirmação, ele
            deixará de ficar salvo no navegador e não será exibido novamente.
          </p>

          <div className="recovery-code-display" style={{ marginTop: '1rem' }}>
            <code className="recovery-code-display__code">{recoveryCode}</code>
          </div>

          <p className="modal__message" style={{ marginTop: '0.75rem', fontSize: '0.875rem', opacity: 0.7 }}>
            Se você limpar os dados do navegador antes de guardar, não será possível
            recuperar este código pelo número da conta.
          </p>
        </div>

        <div className="modal__footer">
          <Button type="button" variant="ghost" onClick={handleCopy}>
            {copied ? 'Copiado ✓' : 'Copiar código'}
          </Button>
          <Button type="button" onClick={onConfirm}>
            Guardei, remover do navegador
          </Button>
        </div>
      </div>
    </div>
  );
}
