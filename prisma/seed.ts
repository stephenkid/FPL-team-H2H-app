import { PrismaClient } from '@prisma/client'

const prisma = new PrismaClient()

const TEAM_DATA = [
  { id: 1, plTeam: 'ARS', name: 'Frozen Surf', players: [37955, 238723, 393486, 2168925, 59146, 2549536, 2554691, 51037] },
  { id: 2, plTeam: 'AVL', name: 'Conami', players: [11440, 81808, 210891, 129756, 11803, 24654, 2294, 469902] },
  { id: 3, plTeam: 'BUR', name: 'NCU', players: [98746, 3286, 12880, 506, 329375, 5914378, 4533505, 7158] },
  { id: 4, plTeam: 'BOU', name: 'Q团好鱼', players: [30909, 48050, 13389, 2362022, 48795, 133055, 104732, 2547493] },
  { id: 5, plTeam: 'BRE', name: 'D雕的队', players: [843931, 47808, 2538205, 1958922, 82573, 80408, 529971, 17872] },
  { id: 6, plTeam: 'BHA', name: '葱明鬼 fc', players: [3808012, 786474, 49188, 95717, 246989, 541989, 170080, 2351610] },
  { id: 7, plTeam: 'CHE', name: '鹰尔西', players: [414977, 5900989, 145741, 80333, 813872, 37495, 52492, 48730] },
  { id: 8, plTeam: 'CRY', name: '堡队', players: [6374, 78982, 59957, 87522, 156432, 12906, 46424, 9865] },
  { id: 9, plTeam: 'EVE', name: 'Nevert8n', players: [23441, 42870, 348231, 227852, 43818, 808874, 844465, 233259] },
  { id: 10, plTeam: 'FUL', name: '椰联', players: [122537, 190299, 825204, 5901914, 693986, 2570499, 603497, 497557] },
  { id: 11, plTeam: 'LEE', name: 'allen fc', players: [65998, 835004, 11829, 2009341, 853160, 30153, 517032, 162667] },
  { id: 12, plTeam: 'LIV', name: '鲨鱼TRiangle', players: [189729, 31935, 5901408, 4570059, 3441307, 2548458, 4467094, 1729326] },
  { id: 13, plTeam: 'MCI', name: 'FSY FC', players: [824302, 4011757, 109172, 98346, 1743687, 786492, 3128590, 851820] },
  { id: 14, plTeam: 'MUN', name: '橘娱联盟', players: [126874, 62899, 26802, 487846, 28149, 175456, 249327, 758531] },
  { id: 15, plTeam: 'NEW', name: 'Mocklynx FC', players: [21461, 304586, 51531, 46167, 23308, 12679, 857052, 937388] },
  { id: 16, plTeam: 'NFO', name: 'Acid United', players: [35993, 871640, 13126, 896979, 843424, 37177, 2863390, 405204] },
  { id: 17, plTeam: 'SUN', name: '风林火山FC', players: [15940, 5263137, 1681538, 65386, 343601, 59023, 2818896, 860766] },
  { id: 18, plTeam: 'TOT', name: 'GunJiang Dynasty', players: [2533576, 97964, 21514, 324721, 830202, 4462046, 130711, 12308] },
  { id: 19, plTeam: 'WHU', name: 'EastDwin', players: [12694, 893095, 23071, 17740, 2617880, 118756, 2530695, 182692] },
  { id: 20, plTeam: 'WOL', name: '传声筒厄联', players: [859844, 4553193, 29075, 1232016, 831310, 3950903, 611864, 338965] },
]

async function main() {
  console.log('Seeding teams...')

  for (const team of TEAM_DATA) {
    await prisma.team.upsert({
      where: { id: team.id },
      update: { plTeam: team.plTeam, name: team.name },
      create: {
        id: team.id,
        plTeam: team.plTeam,
        name: team.name,
      },
    })

    // Clear existing players and re-insert
    await prisma.player.deleteMany({ where: { teamId: team.id } })
    await prisma.player.createMany({
      data: team.players.map((entryId) => ({ entryId, teamId: team.id })),
    })
  }

  console.log('Done! Seeded 20 teams.')
}

main()
  .catch((e) => {
    console.error(e)
    process.exit(1)
  })
  .finally(() => prisma.$disconnect())
