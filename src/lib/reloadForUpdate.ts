/**
 * Atualiza o service worker antes de recarregar, para que uma aba antiga não
 * volte ao mesmo bundle incompatível depois do reload.
 */
export async function reloadForUpdate(): Promise<void> {
  if (typeof window === 'undefined') return;

  try {
    if ('serviceWorker' in navigator) {
      const registration = await navigator.serviceWorker.getRegistration();
      await registration?.update();
    }
  } catch {
    // Falha ao atualizar o service worker não impede a tentativa de recarregar.
  }

  window.location.reload();
}
