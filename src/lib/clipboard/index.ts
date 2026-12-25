/**
 * Cópia para a área de transferência com fallback para navegadores/contextos
 * em que `navigator.clipboard.writeText` não existe ou é rejeitado (ex.: http
 * sem localhost, permissão negada, documento sem foco).
 *
 * A interface `ClipboardEnvironment` permite injetar dependências nos testes,
 * já que o runner do projeto roda em Node sem DOM real.
 */

export type ClipboardWriter = {
  writeText(value: string): Promise<void>;
};

export type ClipboardTextarea = {
  value: string;
  style: { position?: string; opacity?: string; top?: string; left?: string };
  setAttribute(name: string, value: string): void;
  select(): void;
  setSelectionRange?(start: number, end: number): void;
};

export type ClipboardDocument = {
  createElement(tagName: string): ClipboardTextarea;
  execCommand?(command: string): boolean;
  body: {
    appendChild(node: ClipboardTextarea): void;
    removeChild(node: ClipboardTextarea): void;
  } | null;
};

export type ClipboardEnvironment = {
  clipboard?: ClipboardWriter;
  document?: ClipboardDocument;
};

const COPY_COMMAND = 'copy';
const HIDDEN_TEXTAREA_STYLES = {
  position: 'fixed',
  opacity: '0',
  top: '0',
  left: '0',
} as const;

export const COPY_FAILED_MESSAGE =
  'Não foi possível copiar automaticamente. Selecione o código e copie manualmente.';

function defaultEnvironment(): ClipboardEnvironment {
  const clipboard = typeof navigator !== 'undefined' ? navigator.clipboard : undefined;
  const doc = typeof document !== 'undefined' ? (document as unknown as ClipboardDocument) : undefined;
  return { clipboard, document: doc };
}

export async function copyTextToClipboard(
  text: string,
  environment: ClipboardEnvironment = defaultEnvironment(),
): Promise<boolean> {
  if (!text) return false;

  const writer = environment.clipboard;
  if (writer && typeof writer.writeText === 'function') {
    try {
      await writer.writeText(text);
      return true;
    } catch {
      // Segue para o fallback legado: alguns navegadores rejeitam a API moderna
      // mesmo com o documento em foco.
    }
  }

  return legacyCopy(text, environment.document);
}

function legacyCopy(text: string, doc: ClipboardDocument | undefined): boolean {
  if (!doc || !doc.body || typeof doc.execCommand !== 'function') return false;

  const textarea = doc.createElement('textarea');
  textarea.value = text;
  textarea.setAttribute('readonly', '');
  textarea.style.position = HIDDEN_TEXTAREA_STYLES.position;
  textarea.style.opacity = HIDDEN_TEXTAREA_STYLES.opacity;
  textarea.style.top = HIDDEN_TEXTAREA_STYLES.top;
  textarea.style.left = HIDDEN_TEXTAREA_STYLES.left;

  doc.body.appendChild(textarea);
  try {
    textarea.select();
    textarea.setSelectionRange?.(0, text.length);
    return doc.execCommand(COPY_COMMAND) === true;
  } catch {
    return false;
  } finally {
    doc.body.removeChild(textarea);
  }
}
