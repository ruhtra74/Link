/**
 * Signal d'activité de l'utilisateur (toucher, frappe au clavier), écouté par la session pour
 * repousser le verrouillage. Simple module : les composants de saisie le signalent sans
 * dépendre de la session.
 */
let listener: (() => void) | null = null;

export function reportActivity(): void {
  listener?.();
}

/** Un seul écouteur (la session) ; renvoie la fonction de désinscription. */
export function onActivity(fn: () => void): () => void {
  listener = fn;
  return () => {
    if (listener === fn) listener = null;
  };
}
