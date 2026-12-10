export interface OwnerBadgeProps {
  owner: string;
  onCycle: () => void;
}

/** Two-letter initials; falls back to a question mark for an empty name. */
export function initialsOf(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "?";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

/** Deterministic avatar hue so the same person always gets the same colour. */
export function hueOf(name: string): number {
  let hash = 0;
  for (let index = 0; index < name.length; index += 1) {
    hash = (hash * 31 + name.charCodeAt(index)) % 360;
  }
  return hash;
}

/**
 * Circular initials avatar + name; clicking cycles through the demo owners.
 *
 * The avatar letters are painted from a CSS `content` rule instead of being real
 * text nodes: they are purely decorative, and leaving them in the text layer
 * would make the control's visible text ("YOYou") diverge from its accessible
 * name, which axe-core reports as `label-content-name-mismatch`.
 */
export function OwnerBadge({ owner, onCycle }: OwnerBadgeProps) {
  return (
    <button
      type="button"
      data-testid="owner-badge"
      data-owner={owner}
      className="owner-badge"
      aria-label={`Owner: ${owner}. Activate to change.`}
      onClick={onCycle}
    >
      <span
        className="owner-badge__avatar"
        style={{ backgroundColor: `hsl(${hueOf(owner)} 62% 32%)` }}
        data-initials={initialsOf(owner)}
        aria-hidden="true"
      />
      {owner}
    </button>
  );
}
