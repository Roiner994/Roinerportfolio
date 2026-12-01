/**
 * Deep links for the single-page portfolio: the open section lives in the URL
 * hash (`#about`, `#projects/<id>`, ...), the hero is "no hash".
 *
 *   #about | #experience | #contact | #ai   that section
 *   #projects                               Projects on the first project
 *   #projects/<id>                          Projects on that project
 *   #cv                                     Contact with the CV block highlighted
 *
 * Anything else is ignored (hero).
 */
export type SectionId = 'about' | 'experience' | 'projects' | 'contact' | 'ai';

export type SectionLocation = {
  section: SectionId;
  /** Only for `projects`. */
  projectId?: string;
  /** `#cv`: Contact, with the CV block highlighted. */
  cv?: boolean;
};

const SECTIONS: readonly SectionId[] = ['about', 'experience', 'projects', 'contact', 'ai'];

/** `projectIds[0]` is the project a bare `#projects` means. */
export function parseHash(hash: string, projectIds: readonly string[]): SectionLocation | null {
  let raw = hash.replace(/^#\/?/, '');
  try {
    raw = decodeURIComponent(raw);
  } catch {
    /* keep the raw text */
  }
  const [head, ...rest] = raw.toLowerCase().split('/');
  if (head === 'cv' && rest.length === 0) return { section: 'contact', cv: true };
  if (!SECTIONS.includes(head as SectionId)) return null;
  const section = head as SectionId;
  if (section === 'projects') {
    const id = rest[0];
    // An unknown project id still opens Projects (on the first project).
    return { section, projectId: id && projectIds.includes(id) ? id : projectIds[0] };
  }
  return rest.length === 0 || rest.every((part) => part === '') ? { section } : null;
}

export function sameLocation(a: SectionLocation | null, b: SectionLocation | null): boolean {
  if (!a || !b) return a === b;
  if (a.section !== b.section) return false;
  return a.section !== 'projects' || a.projectId === b.projectId;
}

/**
 * Hash for a location. `explicitProject` forces `#projects/<id>` even for the
 * first project (used once the visitor picks a project).
 */
export function formatHash(
  loc: SectionLocation | null,
  projectIds: readonly string[],
  explicitProject = false,
): string {
  if (!loc) return '';
  if (loc.cv && loc.section === 'contact') return '#cv';
  if (loc.section === 'projects' && loc.projectId) {
    return explicitProject || loc.projectId !== projectIds[0]
      ? `#projects/${loc.projectId}`
      : '#projects';
  }
  return `#${loc.section}`;
}

/** Current URL with its hash replaced (an empty hash removes the `#`). */
export function urlWithHash(hash: string): string {
  return `${window.location.pathname}${window.location.search}${hash}`;
}
