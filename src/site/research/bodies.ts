// The text of each article, kept apart from the listings so that only the Research pages load it.
import tribes from './beyond-the-five-tribes.html?raw'
import dilemma from './the-superintelligence-dilemma.html?raw'

export const bodies: Record<string, string> = {
  'beyond-the-five-tribes': tribes,
  'the-superintelligence-dilemma': dilemma,
}
