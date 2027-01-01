// The public articles on the Research page: what listings and search engines show for each.
// An article's text and measurements are made from the author's original by scripts/import-article.py.
import tribes from './beyond-the-five-tribes.json'
import dilemma from './the-superintelligence-dilemma.json'

export type Article = {
  slug: string
  kind: string
  title: string
  subtitle: string
  /** One or two sentences in the paper's own terms, for listings and search results. */
  summary: string
  author: string
  /** First publication, as YYYY-MM. */
  published: string
  publishedLabel: string
  /** Where the piece first ran, when that was not Deriv8. */
  source?: string
  words: number
  minutes: number
  sections: { id: string; title: string }[]
}

export const articles: Article[] = [
  {
    slug: 'beyond-the-five-tribes',
    kind: 'Position paper',
    title: 'Beyond the Five Tribes',
    subtitle: 'A Sixth Paradigm for Machine Intelligence and the Emergence of the Grounded Experiential Intelligence AI Model (GEIAM).',
    summary: 'Pedro Domingos organized machine learning into five tribes. This paper argues that continuous, grounded, real-world experiential learning is a sixth paradigm, and that Deriv8agi AI is its first concrete instantiation.',
    author: 'Steve Elan Taylor',
    published: '2026-04',
    publishedLabel: 'April 2026',
    ...tribes,
  },
  {
    slug: 'the-superintelligence-dilemma',
    kind: 'Position paper',
    title: 'The Superintelligence Dilemma',
    subtitle: 'Why Consciousness May Be the Missing Ingredient for Safe Artificial Superintelligence',
    summary: 'Scale alone is not the answer to superintelligence. This paper argues that consciousness, with empathy and wisdom designed in, is a prerequisite for a superintelligence that is safe, and proposes a framework that moves from control to mentorship.',
    author: 'Steve Elan Taylor',
    published: '2026-04',
    publishedLabel: 'April 2026',
    source: 'Superintelligence Magazine',
    ...dilemma,
  },
]
