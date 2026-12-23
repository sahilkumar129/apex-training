import { useSearchParams } from 'react-router-dom'
import { Screen } from '../../components/ScreenHeader'
import { Segmented } from '../../components/ui/fields'
import { HistoryView } from './HistoryView'
import { PathsView } from './PathsView'
import { TrendsView } from './TrendsView'

const VIEWS = [{ id: 'paths', name: 'Paths' }, { id: 'trends', name: 'Trends' }, { id: 'history', name: 'History' }] as const
type View = (typeof VIEWS)[number]['id']

export default function ProgressScreen() {
  const [params, setParams] = useSearchParams()
  const view = VIEWS.find((v) => v.id === params.get('view'))?.id ?? 'paths'
  return (
    <Screen title="Progress">
      <Segmented<View> label="View" value={view} onChange={(v) => setParams(v === 'paths' ? {} : { view: v }, { replace: true })} options={[...VIEWS]} />
      {view === 'paths' ? <PathsView /> : view === 'trends' ? <TrendsView /> : <HistoryView />}
    </Screen>
  )
}
