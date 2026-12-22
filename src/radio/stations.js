// Phase 51: Delhi Night Radio stations & Pirate Crate fallback so every frequency plays 100%
// bangers even on Day 1 with 0–5 live users, while seamlessly interleaving real user rooms on 106.8.

export const RADIO_STATIONS = Object.freeze([
  {
    freq: '98.3',
    short: 'INDIE & DHH',
    name: 'Pirate Indie & DHH',
    tagline: 'Late-night terraces, barsatis & basements',
    accent: '#a6ff4d',
  },
  {
    freq: '102.4',
    short: '2000s DRIVE',
    name: 'Ring Road 2000s',
    tagline: '2 AM flyovers, windows down',
    accent: '#ff8a3d',
  },
  {
    freq: '106.8',
    short: 'ROOMS LIVE',
    name: 'Live From Delhi Rooms',
    tagline: '#1 records spinning in rooms across NCR',
    accent: '#3de8ff',
  },
]);

export const PIRATE_CRATES = Object.freeze({
  '98.3': [
    {
      id: 'fm983-pcrc',
      title: 'Memory Box',
      subtitle: 'Peter Cat Recording Co.',
      locality: 'Hauz Khas Village',
      pos: [77.1945, 28.5535],
    },
    {
      id: 'fm983-sm',
      title: 'Nanchaku',
      subtitle: 'Seedhe Maut',
      locality: 'Malviya Nagar',
      pos: [77.2095, 28.5342],
    },
    {
      id: 'fm983-lifafa',
      title: 'Jaago',
      subtitle: 'Lifafa',
      locality: 'Shahpur Jat',
      pos: [77.2141, 28.5491],
    },
    {
      id: 'fm983-tlt',
      title: 'Choo Lo',
      subtitle: 'The Local Train',
      locality: 'North Campus',
      pos: [77.2102, 28.6885],
    },
    {
      id: 'fm983-kuhad',
      title: 'cold/mess',
      subtitle: 'Prateek Kuhad',
      locality: 'Vasant Kunj',
      pos: [77.1573, 28.5293],
    },
    {
      id: 'fm983-bharat',
      title: 'Ghar',
      subtitle: 'Bharat Chauhan',
      locality: 'Mandi House',
      pos: [77.2338, 28.6256],
    },
    {
      id: 'fm983-parvaaz',
      title: 'Beparwah',
      subtitle: 'Parvaaz',
      locality: 'Lodhi Colony',
      pos: [77.2281, 28.5841],
    },
  ],
  '102.4': [
    {
      id: 'fm1024-kk',
      title: 'Labon Ko',
      subtitle: 'KK',
      locality: 'Dhaula Kuan Ridge',
      pos: [77.1621, 28.5918],
    },
    {
      id: 'fm1024-kunfaya',
      title: 'Kun Faya Kun',
      subtitle: 'A.R. Rahman, Mohit Chauhan',
      locality: 'Hazrat Nizamuddin',
      pos: [77.2435, 28.5914],
    },
    {
      id: 'fm1024-tumsehi',
      title: 'Tum Se Hi',
      subtitle: 'Mohit Chauhan',
      locality: 'India Gate Hexagon',
      pos: [77.2295, 28.6129],
    },
    {
      id: 'fm1024-lucky',
      title: 'O Sanam',
      subtitle: 'Lucky Ali',
      locality: 'Lodhi Garden',
      pos: [77.2197, 28.5931],
    },
    {
      id: 'fm1024-aditi',
      title: 'Kabhi Kabhi Aditi',
      subtitle: 'Rashid Ali',
      locality: 'Connaught Place',
      pos: [77.2195, 28.6315],
    },
    {
      id: 'fm1024-atif',
      title: 'Woh Lamhe Woh Baatein',
      subtitle: 'Atif Aslam',
      locality: 'Cyber Hub, Gurgaon',
      pos: [77.0888, 28.4951],
    },
    {
      id: 'fm1024-mitwa',
      title: 'Mitwa',
      subtitle: 'Shafqat Amanat Ali',
      locality: 'Greater Kailash',
      pos: [77.2424, 28.5482],
    },
  ],
});

/**
 * Build the playable track rotation for a station.
 * On `106.8`, real user room tracks go first; if fewer than 5 exist (cold-start / visitor mode),
 * Pirate Crate tracks fill out the rotation so the dial never goes silent. Pure.
 */
export const playlistForStation = (freq, radioData = null) => {
  if (freq !== '106.8') {
    return (PIRATE_CRATES[freq] || PIRATE_CRATES['98.3']).map((t) => ({
      ...t,
      isLiveRoom: false,
    }));
  }
  const live = (radioData?.tracks || []).map((t) => ({
    ...t,
    isLiveRoom: true,
  }));
  if (live.length >= 5) return live;
  const fallback = [
    PIRATE_CRATES['98.3'][0],
    PIRATE_CRATES['102.4'][1],
    PIRATE_CRATES['98.3'][1],
    PIRATE_CRATES['102.4'][0],
    PIRATE_CRATES['98.3'][2],
  ]
    .filter((f) => !live.some((l) => l.title.toLowerCase() === f.title.toLowerCase()))
    .map((t) => ({ ...t, isLiveRoom: false }));
  return [...live, ...fallback];
};

export const stationMeta = (freq) =>
  RADIO_STATIONS.find((s) => s.freq === freq) || RADIO_STATIONS[0];
