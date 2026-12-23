import { Screen } from '../../components/ScreenHeader'
import { Card } from '../../components/ui/Card'
import { fmtDated, localDate } from '../../core/dates'
import { useWorld } from '../../store/hooks'

export default function PlanChangesScreen() {
  const { plans } = useWorld()
  return (
    <Screen title="Plan changes" subtitle="Every version of your week" backTo="/week" backLabel="Week">
      <ol className="flex flex-col gap-3">
        {plans.toReversed().map((p, i) => (
          <Card as="li" key={p.id}>
            <p className="text-caption text-text-3">{fmtDated(localDate(new Date(p.createdAt)))}{i === 0 ? ' · current' : ''}</p>
            <h2 className="mt-1 text-headline font-semibold">{p.reason}</h2>
            {p.changes.length ? <ul className="mt-2 list-disc space-y-1 pl-5 text-callout text-text-2">{p.changes.map((c) => <li key={c}>{c}{p.increases.includes(c) ? ' (increase)' : ''}</li>)}</ul> : null}
          </Card>
        ))}
      </ol>
    </Screen>
  )
}
