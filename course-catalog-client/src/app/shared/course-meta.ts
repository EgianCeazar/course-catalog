/**
 * Presentation-only helpers: the API stores just Id/Title/Description, so the
 * cover colour and topic badge are derived from the title, the way catalog
 * sites fall back to generated artwork when a course has no thumbnail.
 */

export interface CourseMeta {
  topic: string;
  icon: string;
  gradient: string;
  initials: string;
}

const GRADIENTS = [
  ['#4f46e5', '#7c3aed'],
  ['#0284c7', '#2563eb'],
  ['#059669', '#0d9488'],
  ['#d97706', '#ea580c'],
  ['#db2777', '#9333ea'],
  ['#0891b2', '#4f46e5'],
  ['#16a34a', '#0891b2'],
  ['#e11d48', '#f97316'],
];

const TOPICS: { test: RegExp; topic: string; icon: string }[] = [
  { test: /\b(web|angular|react|vue|html|css|javascript|typescript|front.?end|back.?end|api|\.net|c#|java|python|programming|coding|software|developer|git)\b/i, topic: 'Development', icon: 'code' },
  { test: /\b(data|sql|database|analytics|machine learning|ai|statistics?|excel|power bi)\b/i, topic: 'Data & AI', icon: 'database' },
  { test: /\b(design|ux|ui|figma|graphic|illustration|photography|art)\b/i, topic: 'Design', icon: 'palette' },
  { test: /\b(business|marketing|finance|accounting|management|leadership|sales|entrepreneur\w*|economics)\b/i, topic: 'Business', icon: 'briefcase' },
  { test: /\b(math\w*|physics|chemistry|biology|science|calculus|algebra)\b/i, topic: 'Science', icon: 'flask' },
  { test: /\b(english|spanish|french|filipino|language|writing|communication)\b/i, topic: 'Languages', icon: 'globe' },
];

const STOP_WORDS = new Set(['a', 'an', 'the', 'to', 'of', 'and', 'for', 'in', 'on', 'with', '&']);

function hash(text: string): number {
  let h = 0;
  for (let i = 0; i < text.length; i++) h = (h * 31 + text.charCodeAt(i)) | 0;
  return Math.abs(h);
}

export function courseMeta(title: string): CourseMeta {
  const clean = (title ?? '').trim();
  const match = TOPICS.find((t) => t.test.test(clean));
  const [a, b] = GRADIENTS[hash(clean.toLowerCase()) % GRADIENTS.length];
  const all = clean.split(/\s+/).filter((w) => /[a-z0-9]/i.test(w));
  const significant = all.filter((w) => !STOP_WORDS.has(w.toLowerCase()));
  const words = significant.length ? significant : all;
  const initials = (words.length > 1 ? words[0][0] + words[1][0] : clean.slice(0, 2)).toUpperCase();
  return {
    topic: match?.topic ?? 'General',
    icon: match?.icon ?? 'book',
    gradient: `linear-gradient(135deg, ${a} 0%, ${b} 100%)`,
    initials: initials || '?',
  };
}

export function courseCode(id: number): string {
  return 'CRS-' + String(id).padStart(4, '0');
}
