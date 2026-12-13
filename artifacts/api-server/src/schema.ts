import { pool } from './db.js';

const SCHEMA_SQL = `
create table if not exists users (
  id uuid primary key,
  name text not null,
  email text not null unique,
  password_hash text not null,
  password_salt text not null,
  created_at timestamptz not null default now()
);

create table if not exists sessions (
  token_hash text primary key,
  user_id uuid not null references users(id) on delete cascade,
  created_at timestamptz not null default now(),
  expires_at timestamptz not null
);
create index if not exists sessions_user_idx on sessions(user_id);
create index if not exists sessions_expires_idx on sessions(expires_at);

create table if not exists preferences (
  user_id uuid primary key references users(id) on delete cascade,
  home_city text not null default '',
  current_city text not null default '',
  latitude double precision not null,
  longitude double precision not null,
  time_zone text not null default 'UTC',
  travel_mode boolean not null default false,
  travel_distance_km integer not null default 78,
  calculation_method text not null default 'MWL',
  madhab text not null default 'Hanafi',
  organization_name text not null default '',
  updated_at timestamptz not null default now()
);

create table if not exists fasting_logs (
  user_id uuid not null references users(id) on delete cascade,
  season_year integer not null,
  day_number integer not null check (day_number between 1 and 30),
  gregorian_date date not null,
  hijri_date text not null,
  status text not null default 'upcoming',
  note text,
  updated_at timestamptz not null default now(),
  primary key (user_id, season_year, day_number)
);

create table if not exists prayer_logs (
  user_id uuid not null references users(id) on delete cascade,
  log_date date not null,
  prayer text not null,
  status text not null default 'pending',
  updated_at timestamptz not null default now(),
  primary key (user_id, log_date, prayer)
);

create table if not exists masjids (
  id serial primary key,
  owner_user_id uuid references users(id) on delete set null,
  name text not null,
  city text not null,
  address text not null default '',
  latitude double precision,
  longitude double precision,
  organization_name text not null default '',
  verified boolean not null default false,
  women_hall boolean not null default false,
  wudu_area boolean not null default false,
  parking boolean not null default false,
  wheelchair_access boolean not null default false,
  iftar_meal boolean not null default false,
  fajr_iqamah text,
  dhuhr_iqamah text,
  asr_iqamah text,
  maghrib_iqamah text,
  isha_iqamah text,
  taraweeh_time text,
  taraweeh_rakahs integer not null default 8,
  created_at timestamptz not null default now()
);

create table if not exists support_tickets (
  id serial primary key,
  user_id uuid not null references users(id) on delete cascade,
  subject text not null,
  category text not null,
  message text not null,
  status text not null default 'open',
  synced_to_thrivedesk boolean not null default false,
  created_at timestamptz not null default now()
);
create index if not exists support_tickets_user_idx on support_tickets(user_id);
`;

const SEED_MASJIDS = [
  {
    name: 'Community Masjid · E-8',
    city: 'Islamabad',
    address: 'E-8 Sector, Islamabad',
    lat: 33.7138,
    lng: 73.0666,
    organization: 'Community listing (demo)',
    womenHall: true,
    wudu: true,
    parking: true,
    wheelchair: true,
    iftar: true,
    taraweeh: '20:30',
    rakahs: 8,
  },
  {
    name: 'Community Masjid · F-7',
    city: 'Islamabad',
    address: 'F-7 Sector, Islamabad',
    lat: 33.7215,
    lng: 73.0495,
    organization: 'Community listing (demo)',
    womenHall: true,
    wudu: true,
    parking: false,
    wheelchair: false,
    iftar: true,
    taraweeh: '20:40',
    rakahs: 20,
  },
  {
    name: 'Central Jamia Masjid',
    city: 'Rawalpindi',
    address: 'Saddar, Rawalpindi',
    lat: 33.5977,
    lng: 73.0479,
    organization: 'Community listing (demo)',
    womenHall: false,
    wudu: true,
    parking: true,
    wheelchair: false,
    iftar: true,
    taraweeh: '20:30',
    rakahs: 8,
  },
  {
    name: 'Masjid Al-Noor',
    city: 'London',
    address: 'Demo listing · London',
    lat: 51.5155,
    lng: -0.1609,
    organization: 'Community listing (demo)',
    womenHall: true,
    wudu: true,
    parking: false,
    wheelchair: true,
    iftar: true,
    taraweeh: '20:15',
    rakahs: 8,
  },
  {
    name: 'Masjid Al-Rahman',
    city: 'Toronto',
    address: 'Demo listing · Toronto',
    lat: 43.6694,
    lng: -79.3958,
    organization: 'Community listing (demo)',
    womenHall: true,
    wudu: true,
    parking: true,
    wheelchair: true,
    iftar: true,
    taraweeh: '21:00',
    rakahs: 8,
  },
  {
    name: 'Masjid Al-Falah',
    city: 'Dubai',
    address: 'Demo listing · Dubai',
    lat: 25.2198,
    lng: 55.2721,
    organization: 'Community listing (demo)',
    womenHall: true,
    wudu: true,
    parking: true,
    wheelchair: true,
    iftar: true,
    taraweeh: '20:30',
    rakahs: 8,
  },
];

export async function migrate(): Promise<void> {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    await client.query(SCHEMA_SQL);

    const { rows } = await client.query<{ count: string }>('select count(*)::text as count from masjids');
    if (rows[0]?.count === '0') {
      for (const masjid of SEED_MASJIDS) {
        await client.query(
          `insert into masjids (
             name, city, address, latitude, longitude, organization_name,
             women_hall, wudu_area, parking, wheelchair_access, iftar_meal,
             taraweeh_time, taraweeh_rakahs
           ) values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13)`,
          [
            masjid.name,
            masjid.city,
            masjid.address,
            masjid.lat,
            masjid.lng,
            masjid.organization,
            masjid.womenHall,
            masjid.wudu,
            masjid.parking,
            masjid.wheelchair,
            masjid.iftar,
            masjid.taraweeh,
            masjid.rakahs,
          ],
        );
      }
    }

    await client.query('COMMIT');
  } catch (error) {
    await client.query('ROLLBACK');
    throw error;
  } finally {
    client.release();
  }
}
