import Deriv8Logo from './Deriv8Logo'

const iconPath = '/deriv8/governance-ui'
const navigation = [
  { title: 'Overview', icon: 'dashboard', selectedIcon: 'dashboard-active' },
  { title: 'Policies', icon: 'settings', selectedIcon: 'settings' },
  { title: 'Audit trail', icon: 'screens', selectedIcon: 'screens-active' },
]

export const governanceScreens = [
  {
    label: 'Governance overview',
    subtitle: 'Monitor policy checks across your workflows.',
    metrics: [['Active policies', '12'], ['Workflows covered', '24'], ['Needs review', '2']],
    listTitle: 'Recent policy decisions',
    badge: 'Enforcement on',
    column: 'Workflow',
    rows: [
      ['Invoice approval', 'Finance', 'Allowed'],
      ['Export customer records', 'Operations', 'Blocked'],
      ['New vendor setup', 'Procurement', 'Review'],
    ],
  },
  {
    label: 'Policy register',
    subtitle: 'See which rules are enforced and who owns them.',
    metrics: [['Enforced', '12'], ['In review', '2'], ['Draft', '1']],
    listTitle: 'Workspace policies',
    badge: 'Version 2.4',
    column: 'Policy',
    rows: [
      ['Customer data exports', 'Privacy', 'Enforced'],
      ['Invoice approval limit', 'Finance', 'Enforced'],
      ['External sharing', 'Operations', 'Draft'],
    ],
  },
  {
    label: 'Audit trail',
    subtitle: 'Trace decisions back to the rule that was applied.',
    metrics: [['Events recorded', '128'], ['Decisions traced', '100%'], ['Open reviews', '2']],
    listTitle: 'Decision history',
    badge: 'Trace enabled',
    column: 'Event',
    rows: [
      ['Invoice approved', '09:42 UTC', 'Allowed'],
      ['Records export blocked', '09:31 UTC', 'Blocked'],
      ['Vendor review opened', '09:18 UTC', 'Review'],
    ],
  },
] as const

const typography = {
  regular: '"Plus Jakarta Sans:Regular", sans-serif',
  semibold: '"Plus Jakarta Sans:SemiBold", sans-serif',
  bold: '"Plus Jakarta Sans:Bold", sans-serif',
  display: '"Sora:SemiBold", sans-serif',
  brand: '"Sora:Bold", sans-serif',
}

function Status({ label }: { label: string }) {
  const tone = label === 'Blocked'
    ? 'border-[#a45c63] bg-[#4b2e38] text-[#ffd0d5]'
    : label === 'Draft' || label === 'Review'
      ? 'border-[#858345] bg-[#424126] text-[#f4ed87]'
      : 'border-[#407e6a] bg-[#263f39] text-[#8bffdc]'
  return <span className={`inline-flex whitespace-nowrap rounded-full border px-2 py-0.5 text-xs leading-4 ${tone}`} style={{ fontFamily: typography.semibold, fontWeight: 600 }}>{label}</span>
}

export default function GovernancePreview({ index }: { index: number }) {
  const screen = governanceScreens[index]
  return (
    <div className="@container min-w-0 bg-[#19181b] text-white" style={{ fontFamily: typography.regular }}>
      <div className="grid min-w-0 grid-cols-1 @min-[470px]:grid-cols-[104px_minmax(0,1fr)]">
        <div className="flex flex-wrap items-center justify-between gap-x-2 border-b border-[#47454f] bg-[#313036] @min-[470px]:block @min-[470px]:border-r @min-[470px]:border-b-0">
          <div className="px-3 py-2.5 @min-[470px]:py-4">
            <Deriv8Logo className="h-[13px]" />
            <p className="mt-1 hidden text-xs text-[#c5c3cf] @min-[470px]:block">Dynamic UI Platform</p>
          </div>
          <ul aria-label="Prototype screens" className="flex items-center gap-1 px-2 @min-[470px]:block @min-[470px]:px-0">
            {navigation.map(({ title, icon, selectedIcon }, i) => (
              <li key={title} aria-current={index === i ? 'page' : undefined} className={`flex items-center gap-1.5 border-l-2 px-2 py-2 text-sm ${index === i ? 'border-[#0ceda2] bg-[#2a413b] text-white' : 'border-transparent text-[#d2d0dd]'}`}>
                <img src={`${iconPath}/${index === i ? selectedIcon : icon}.svg`} alt="" className="shrink-0" />
                <span className="sr-only @min-[470px]:not-sr-only">{title}</span>
              </li>
            ))}
          </ul>
        </div>
        <div className="min-w-0 p-3.5 @min-[470px]:p-4">
          <p className="text-lg leading-tight tracking-[-.025em]" style={{ fontFamily: typography.display, fontWeight: 600 }}>{screen.label}</p>
          <p className="mt-1 text-sm leading-snug text-[#c5c3cf]">{screen.subtitle}</p>
          <dl className="mt-4 grid grid-cols-3 gap-1.5 @min-[470px]:gap-2">
            {screen.metrics.map(([label, value]) => <div key={label} className="min-w-0 rounded-lg border border-[#47454f] bg-[#313036] px-2 py-2.5">
              <dt className="text-sm leading-tight text-[#d1ceda] [overflow-wrap:anywhere]">{label}</dt>
              <dd className="mt-1 text-xl leading-tight text-[#b49fff]" style={{ fontFamily: typography.brand, fontWeight: 700 }}>{value}</dd>
            </div>)}
          </dl>
          <div className="mt-3 rounded-lg border border-[#47454f] bg-[#313036] p-2.5">
            <div className="mb-2 flex flex-wrap items-center justify-between gap-1.5">
              <p className="text-sm" style={{ fontFamily: typography.bold, fontWeight: 700 }}>{screen.listTitle}</p>
              <span className="rounded-md bg-[#0ceda2] px-2 py-1 text-xs leading-tight text-[#13241e]" style={{ fontFamily: typography.semibold, fontWeight: 600 }}>{screen.badge}</span>
            </div>
            <table aria-label={screen.listTitle} className="w-full table-fixed border-collapse text-left text-sm leading-snug">
              <colgroup><col className="w-[65%] @min-[530px]:w-[44%]" /><col className="hidden @min-[530px]:table-column @min-[530px]:w-[28%]" /><col /></colgroup>
              <thead className="text-sm text-[#d1ceda]">
                <tr><th scope="col" className="pb-1.5 font-normal">{screen.column}</th><th scope="col" className="hidden pb-1.5 font-normal @min-[530px]:table-cell">Scope</th><th scope="col" className="pb-1.5 font-normal">Status</th></tr>
              </thead>
              <tbody>
                {screen.rows.map(([label, scope, status]) => <tr key={label} className="border-t border-[#47454f]">
                  <th scope="row" className="py-2 pr-1.5 font-normal">{label}<span className="mt-0.5 block text-sm text-[#d1ceda] @min-[530px]:hidden">{scope}</span></th>
                  <td className="hidden py-2 pr-1.5 text-[#d1ceda] @min-[530px]:table-cell">{scope}</td>
                  <td className="py-2"><Status label={status} /></td>
                </tr>)}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  )
}
