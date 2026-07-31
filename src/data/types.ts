export type Category =
  | 'arrays'
  | 'strings'
  | 'linked-lists'
  | 'stacks-queues'
  | 'trees'
  | 'heaps'
  | 'hashing'
  | 'graphs'
  | 'sorting'
  | 'searching'
  | 'greedy'
  | 'dp'
  | 'backtracking'
  | 'bit-manipulation'
  | 'math';

export type Difficulty = 'easy' | 'medium' | 'hard';

export type VizKind =
  | 'array'
  | 'tree'
  | 'graph'
  | 'grid'
  | 'table'
  | 'linked-list'
  | 'stack'
  | 'queue';

export interface Algorithm {
  slug: string;
  name: string;
  category: Category;
  difficulty: Difficulty;
  vizKind: VizKind;
  oneLiner: string;
  summary: string;
  timeBest: string;
  timeAvg: string;
  timeWorst: string;
  space: string;
  prerequisites: string[];
  tags: string[];
  realWorldUses: string[];
  commonMistakes: string[];
  estMinutes: number;
  xp: number;
}

export interface LessonSection {
  id: string;
  heading: string;
  markdown: string;
  visualStep?: number;
}

export interface QuizQuestion {
  id: string;
  kind: 'mcq' | 'predict-step' | 'order-steps' | 'true-false';
  prompt: string;
  options: string[];
  answerIndex: number | number[];
  explanation: string;
}

export interface Lesson {
  slug: string;
  algorithmSlug: string;
  title: string;
  estMinutes: number;
  xp: number;
  sections: LessonSection[];
  quiz: QuizQuestion[];
}

export interface ProblemExample {
  input: string;
  output: string;
  explanation?: string;
}

export interface ProblemTest {
  id: string;
  input: unknown[];
  expected: unknown;
  hidden: boolean;
}

export interface Problem {
  slug: string;
  algorithmSlug: string;
  title: string;
  difficulty: Difficulty;
  statementMarkdown: string;
  constraints: string[];
  examples: ProblemExample[];
  starterCode: Record<'js' | 'ts' | 'py', string>;
  tests: ProblemTest[];
  hints: string[];
  xp: number;
}

export interface PathModule {
  title: string;
  itemSlugs: string[];
}

export interface Path {
  slug: string;
  title: string;
  subtitle: string;
  weeks: number;
  audience: string;
  outcomes: string[];
  modules: PathModule[];
}

export interface Achievement {
  id: string;
  name: string;
  description: string;
  icon: string;
  tier: 'bronze' | 'silver' | 'gold' | 'platinum';
  xp: number;
  criteria: string;
}

export interface Quest {
  id: string;
  title: string;
  description: string;
  kind: 'daily' | 'weekly';
  target: number;
  xp: number;
  icon: string;
}
