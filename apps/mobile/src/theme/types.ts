/**
 * Rôles de couleur de l'interface. Règles complètes : docs/design/couleurs.md.
 *
 * Principe : la couleur forte (« action ») veut dire « je peux être touché ».
 * Tout le reste est neutre, mis en avant (carte héros) ou suit un code de statut fixe.
 */
export interface ThemeColors {
  // ---- Neutres : structure de l'écran, jamais pour une action -------------------------------
  /** Fond de l'écran. */
  background: string;
  /** Cartes, listes, barres. */
  card: string;
  /** Fond des champs de saisie. */
  field: string;
  surfaceLow: string;
  surface: string;
  surfaceHigh: string;
  surfaceHighest: string;
  /** Texte principal. */
  onSurface: string;
  /** Texte secondaire, icônes décoratives. */
  onSurfaceVariant: string;
  /** Contour des champs et des éléments de contrôle (contraste ≥ 3:1). */
  outline: string;
  /** Séparateurs et bordures de cartes (décoratif). */
  outlineVariant: string;

  // ---- Action : uniquement pour ce qui se touche ---------------------------------------------
  /** Remplissage du bouton principal (couleur choisie, ajustée si besoin pour rester visible). */
  action: string;
  onAction: string;
  /** Texte et icônes d'action : liens, boutons texte et contour, onglet actif, focus. */
  actionInk: string;
  /** Fond doux d'action : bouton tonal, élément sélectionné (puce, segment, onglet). */
  actionContainer: string;
  onActionContainer: string;
  /** Bouton placé sur une carte héros. */
  actionOnHero: string;
  onActionOnHero: string;

  // ---- Mise en avant : chiffres clés, jamais cliquable dans son ensemble ----------------------
  hero: string;
  onHero: string;
  /** Texte secondaire sur la carte héros. */
  onHeroVariant: string;
  /** Piste des jauges sur la carte héros (décoratif). */
  heroTrack: string;

  // ---- Statuts : couleurs fixes, toujours avec une icône et un texte --------------------------
  danger: string;
  onDanger: string;
  dangerContainer: string;
  onDangerContainer: string;
  warning: string;
  onWarning: string;
  warningContainer: string;
  onWarningContainer: string;
  success: string;
  onSuccess: string;
  successContainer: string;
  onSuccessContainer: string;
  info: string;
  onInfo: string;
  infoContainer: string;
  onInfoContainer: string;

  // ---- Marque : logo uniquement ---------------------------------------------------------------
  brand: string;
}

export type ColorMode = 'light' | 'dark';
export type DisplayMode = 'light' | 'dark' | 'auto';
export type StatusTone = 'danger' | 'warning' | 'success' | 'info';

export interface AppTheme {
  mode: ColorMode;
  /** Couleur choisie par l'entreprise. */
  accentHex: string;
  /** Vrai si la couleur des boutons a été ajustée pour rester lisible dans ce mode. */
  accentAdjusted: boolean;
  colors: ThemeColors;
}
