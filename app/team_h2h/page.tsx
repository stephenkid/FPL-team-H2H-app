import TeamH2HClient from './client'
import { getTeamH2HPageData } from '../../lib/team-h2h-service'

export const dynamic = 'force-dynamic'

export default async function TeamH2HPage() {
    const initialData = await getTeamH2HPageData()

    return <TeamH2HClient initialData={initialData} />
}
