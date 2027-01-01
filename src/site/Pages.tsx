import { useState } from 'react'
import VersionOptions, { firstOption, type Version } from '../VersionOptions'
import ContactPage from './ContactPage'
import Frame, { lookOf } from './Frame'
import { ResearchArticle, ResearchIndex } from './ResearchPage'
import { askedVersion, rememberVersion, type Route } from './site'

/** The Contact and Research pages, in the look of the first design option or the one the link asked for. */
export default function Pages({ route, option, menu = true }: { route: Route; option?: Version; menu?: boolean }) {
  const [version, setVersion] = useState<Version>(() => option ?? askedVersion() ?? firstOption())
  const change = (next: Version) => {
    rememberVersion(next, firstOption())
    setVersion(next)
  }
  const back = route.page === 'article' ? { label: 'Research', path: '/research' } : { label: 'Home', path: '/' }
  return <Frame version={version} back={back} versionControl={menu && <VersionOptions value={version} onChange={change} light={!lookOf(version).dark} />}>
    {route.page === 'contact' ? <ContactPage /> : route.page === 'article' ? <ResearchArticle article={route.article} /> : <ResearchIndex />}
  </Frame>
}
