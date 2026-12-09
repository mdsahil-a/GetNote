import type {
  AcademicResource,
  Branch,
  ExamType,
  FilterState,
  Regulation,
  ResourceKind,
  StudyYear,
} from '../types';

export interface ParsedSearchIntent {
  year?: StudyYear;
  branch?: Branch;
  examType?: ExamType;
  regulation?: Regulation;
  examYear?: number;
  kind?: ResourceKind;
  keywords: string[];
  detectedLabels: string[];
}

export interface SearchResultItem {
  resource: AcademicResource;
  score: number;
  isExactMatch: boolean;
  matchedFields: string[];
}

const STOP_WORDS = new Set([
  'for',
  'the',
  'and',
  'of',
  'in',
  'to',
  'a',
  'an',
  'with',
  'from',
  'subject',
  'exam',
  'previous',
  'pyq',
  'pyqs',
  'year',
  'sem',
]);

const YEAR_PATTERNS: Array<{ regex: RegExp; value: StudyYear }> = [
  { regex: /\b(1st\s*year|first\s*year|year\s*1|1st|i\s*year)\b/gi, value: '1st Year' },
  { regex: /\b(2nd\s*year|second\s*year|year\s*2|2nd|ii\s*year)\b/gi, value: '2nd Year' },
  { regex: /\b(3rd\s*year|third\s*year|year\s*3|3rd|iii\s*year)\b/gi, value: '3rd Year' },
  { regex: /\b(4th\s*year|fourth\s*year|final\s*year|year\s*4|4th|iv\s*year)\b/gi, value: '4th Year' },
];

const EXAM_PATTERNS: Array<{ regex: RegExp; value: ExamType }> = [
  { regex: /\b(mid[\s-]*1|midterm[\s-]*1|mid[\s-]*i)\b/gi, value: 'Mid 1' },
  { regex: /\b(mid[\s-]*2|midterm[\s-]*2|mid[\s-]*ii)\b/gi, value: 'Mid 2' },
  { regex: /\b(supplementary|supple|supply)\b/gi, value: 'Supplementary' },
  { regex: /\b(end\s*sem(?:ester)?|semester|endsem)\b/gi, value: 'Semester' },
];

const BRANCH_PATTERNS: Array<{ regex: RegExp; value: Branch }> = [
  { regex: /\b(ai\s*&\s*ds|aids|ai\s+and\s+ds)\b/gi, value: 'AI & DS' },
  { regex: /\b(information\s+technology|it)\b/gi, value: 'IT' },
  { regex: /\b(computer\s+science(?:\s+and\s+engineering)?|cse)\b/gi, value: 'CSE' },
  { regex: /\b(electronics(?:\s+and\s+communication)?|ece)\b/gi, value: 'ECE' },
  { regex: /\b(electrical(?:\s+and\s+electronics)?|eee)\b/gi, value: 'EEE' },
  { regex: /\b(mechanical|mech)\b/gi, value: 'MECH' },
  { regex: /\b(civil)\b/gi, value: 'CIVIL' },
];

const REGULATION_PATTERNS: Array<{ regex: RegExp; value: Regulation }> = [
  { regex: /\br22\b/gi, value: 'R22' },
  { regex: /\br20\b/gi, value: 'R20' },
  { regex: /\br19\b/gi, value: 'R19' },
  { regex: /\br18\b/gi, value: 'R18' },
];

const KIND_PATTERNS: Array<{ regex: RegExp; value: ResourceKind; label: string }> = [
  {
    regex: /\b(question\s*papers?|qps?|papers?)\b/gi,
    value: 'question_paper',
    label: 'Question Papers',
  },
  {
    regex: /\b(notes?|pdfs?|handouts?|manuals?|question\s*banks?)\b/gi,
    value: 'subject_notes',
    label: 'Subject Notes PDF',
  },
];

export function parseSearchQuery(rawQuery: string): ParsedSearchIntent {
  let working = rawQuery.trim().toLowerCase();
  const intent: ParsedSearchIntent = {
    keywords: [],
    detectedLabels: [],
  };

  if (!working) return intent;

  for (const p of YEAR_PATTERNS) {
    if (p.regex.test(working)) {
      intent.year = p.value;
      intent.detectedLabels.push(p.value);
      working = working.replace(p.regex, ' ');
      break;
    }
  }

  for (const p of EXAM_PATTERNS) {
    if (p.regex.test(working)) {
      intent.examType = p.value;
      intent.detectedLabels.push(p.value);
      working = working.replace(p.regex, ' ');
      break;
    }
  }

  for (const p of BRANCH_PATTERNS) {
    if (p.regex.test(working)) {
      intent.branch = p.value;
      intent.detectedLabels.push(p.value);
      working = working.replace(p.regex, ' ');
      break;
    }
  }

  for (const p of REGULATION_PATTERNS) {
    if (p.regex.test(working)) {
      intent.regulation = p.value;
      intent.detectedLabels.push(p.value);
      working = working.replace(p.regex, ' ');
      break;
    }
  }

  const yearMatch = working.match(/\b(202[0-9])\b/);
  if (yearMatch) {
    intent.examYear = Number(yearMatch[1]);
    intent.detectedLabels.push(yearMatch[1]);
    working = working.replace(yearMatch[0], ' ');
  }

  for (const p of KIND_PATTERNS) {
    if (p.regex.test(working)) {
      intent.kind = p.value;
      intent.detectedLabels.push(p.label);
      working = working.replace(p.regex, ' ');
      break;
    }
  }

  const tokens = working
    .replace(/[^a-z0-9+&]+/g, ' ')
    .split(/\s+/)
    .map((t) => t.trim())
    .filter((t) => t.length > 0 && !STOP_WORDS.has(t));

  intent.keywords = Array.from(new Set(tokens));
  for (const kw of intent.keywords) {
    intent.detectedLabels.push(`"${kw}"`);
  }

  return intent;
}

function matchesFilters(
  resource: AcademicResource,
  filters: FilterState,
  bookmarkedIds: Set<string>,
): boolean {
  if (filters.kind !== 'all' && resource.kind !== filters.kind) return false;
  if (filters.regulation !== 'all' && resource.regulation !== filters.regulation) return false;
  if (filters.year !== 'all' && resource.year !== filters.year) return false;
  if (filters.branch !== 'all' && resource.branch !== filters.branch) return false;
  if (filters.examType !== 'all' && resource.examType !== filters.examType) return false;
  if (filters.examYear !== 'all' && resource.examYear !== filters.examYear) return false;
  if (filters.onlyVerified && !resource.verifiedByFaculty) return false;
  if (filters.onlyBookmarked && !bookmarkedIds.has(resource.id)) return false;
  return true;
}

export function searchResources(
  resources: AcademicResource[],
  rawQuery: string,
  filters: FilterState,
  bookmarkedIds: Set<string>,
): { results: SearchResultItem[]; intent: ParsedSearchIntent; usedFallback: boolean } {
  const intent = parseSearchQuery(rawQuery);
  const filtered = resources.filter((r) => matchesFilters(r, filters, bookmarkedIds));

  const hasQuery =
    Boolean(intent.year) ||
    Boolean(intent.branch) ||
    Boolean(intent.examType) ||
    Boolean(intent.regulation) ||
    Boolean(intent.examYear) ||
    Boolean(intent.kind) ||
    intent.keywords.length > 0;

  if (!hasQuery) {
    const sorted = [...filtered].sort((a, b) => {
      if (filters.sortBy === 'downloads') return b.downloads - a.downloads;
      if (filters.sortBy === 'newest') return b.uploadedAt.localeCompare(a.uploadedAt);
      return b.examYear - a.examYear || b.downloads - a.downloads;
    });

    return {
      results: sorted.map((resource) => ({
        resource,
        score: 100,
        isExactMatch: false,
        matchedFields: [],
      })),
      intent,
      usedFallback: false,
    };
  }

  const scored: SearchResultItem[] = [];

  for (const resource of filtered) {
    let score = 0;
    let exactChecks = 0;
    let totalChecks = 0;
    const matchedFields: string[] = [];

    if (intent.year) {
      totalChecks++;
      if (resource.year === intent.year) {
        score += 30;
        exactChecks++;
        matchedFields.push(resource.year);
      }
    }

    if (intent.branch) {
      totalChecks++;
      if (resource.branch === intent.branch) {
        score += 30;
        exactChecks++;
        matchedFields.push(resource.branch);
      }
    }

    if (intent.examType) {
      totalChecks++;
      if (resource.examType === intent.examType) {
        score += 35;
        exactChecks++;
        matchedFields.push(resource.examType);
      }
    }

    if (intent.regulation) {
      totalChecks++;
      if (resource.regulation === intent.regulation) {
        score += 25;
        exactChecks++;
        matchedFields.push(resource.regulation);
      }
    }

    if (intent.examYear) {
      totalChecks++;
      if (resource.examYear === intent.examYear) {
        score += 25;
        exactChecks++;
        matchedFields.push(String(resource.examYear));
      }
    }

    if (intent.kind) {
      totalChecks++;
      if (resource.kind === intent.kind) {
        score += 20;
        exactChecks++;
      }
    }

    const subjectLower = resource.subject.toLowerCase();
    const titleLower = resource.title.toLowerCase();
    const codeLower = resource.subjectCode.toLowerCase();
    const tagsJoined = resource.tags.join(' ').toLowerCase();
    const descLower = resource.description.toLowerCase();
    const uploaderLower = resource.uploaderName.toLowerCase();
    const fullBlob = `${titleLower} ${subjectLower} ${codeLower} ${tagsJoined} ${descLower} ${uploaderLower}`;

    let keywordMatches = 0;
    for (const kw of intent.keywords) {
      totalChecks++;
      if (subjectLower.includes(kw)) {
        score += 45;
        keywordMatches++;
        exactChecks++;
        matchedFields.push(resource.subject);
      } else if (titleLower.includes(kw) || codeLower.includes(kw)) {
        score += 38;
        keywordMatches++;
        exactChecks++;
      } else if (tagsJoined.includes(kw)) {
        score += 25;
        keywordMatches++;
        exactChecks++;
      } else if (fullBlob.includes(kw)) {
        score += 15;
        keywordMatches++;
        exactChecks++;
      }
    }

    // If user typed subject/free-text keywords, require at least one keyword hit
    if (intent.keywords.length > 0 && keywordMatches === 0) {
      continue;
    }

    const isExactMatch = totalChecks > 0 && exactChecks === totalChecks;
    if (isExactMatch) {
      score += 100;
    }

    if (score > 0) {
      scored.push({
        resource,
        score,
        isExactMatch,
        matchedFields: Array.from(new Set(matchedFields)),
      });
    }
  }

  const exactResults = scored.filter((item) => item.isExactMatch);
  const usedFallback = exactResults.length === 0 && scored.length > 0;
  const activeResults = exactResults.length > 0 ? exactResults : scored;

  activeResults.sort((a, b) => {
    if (filters.sortBy === 'downloads') {
      return b.resource.downloads - a.resource.downloads;
    }
    if (filters.sortBy === 'newest') {
      return b.resource.uploadedAt.localeCompare(a.resource.uploadedAt);
    }
    return (
      b.score - a.score ||
      b.resource.examYear - a.resource.examYear ||
      b.resource.downloads - a.resource.downloads
    );
  });

  return {
    results: activeResults,
    intent,
    usedFallback,
  };
}
