import type { ReactNode } from 'react'
import EnterpriseHome from '../EnterpriseHome'
import NarrativeHome from '../NarrativeHome'
import PathHome from '../PathHome'
import type { Version } from '../VersionOptions'

/** The homepage of one design option (Options 6 to 14), without the options menu unless one is passed in. */
export default function OptionHome({ option, reducedMotion = false, versionControl = null }: { option: Version | string; reducedMotion?: boolean; versionControl?: ReactNode }) {
  if (option === 'path-home' || option === 'path-orbit') return <PathHome hybrid={option === 'path-orbit'} reducedMotion={reducedMotion} versionControl={versionControl} />
  if (option.startsWith('narrative-')) {
    // Option 14 is Option 11 on a dark ground.
    const dark = option === 'narrative-rings-dark'
    const rings = option === 'narrative-rings' || dark
    const tone = option === 'narrative-paper' ? 'paper' : option === 'narrative-graphite' ? 'graphite' : 'daylight'
    return <NarrativeHome tone={tone} rings={rings} dark={dark} reducedMotion={reducedMotion} versionControl={versionControl} />
  }
  return <EnterpriseHome violet light={option === 'enterprise-daylight'} shader orbit reducedMotion={reducedMotion} versionControl={versionControl} />
}
