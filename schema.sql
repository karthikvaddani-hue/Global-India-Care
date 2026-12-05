-- Global India Care — database schema (run once in Supabase → SQL Editor)

create table if not exists doctors (
  id            integer primary key,
  name          text not null,
  specialty     text not null,
  qualification text not null,
  languages     text[] not null default '{}',
  experience    integer not null default 0,
  rating        numeric(2,1) not null default 4.5,
  reviews       integer not null default 0,
  fee_min       integer not null,
  fee_max       integer not null,
  license_no    text,                       -- fill with the real registration number
  verified      boolean not null default false,
  active        boolean not null default true,
  created_at    timestamptz not null default now()
);

create table if not exists appointments (
  id          bigint generated always as identity primary key,
  code        text not null unique,
  doctor_id   integer not null references doctors(id),
  appt_date   date not null,
  slot        text not null,
  mode        text not null check (mode in ('Video','Audio')),
  patient_name  text not null,
  patient_phone text not null,
  note        text,
  status      text not null default 'pending'
              check (status in ('pending','confirmed','completed','cancelled')),
  created_at  timestamptz not null default now()
);

-- A doctor cannot be double-booked for the same date + slot (cancelled ones free the slot)
create unique index if not exists uniq_active_slot
  on appointments (doctor_id, appt_date, slot)
  where status <> 'cancelled';

create index if not exists idx_appt_phone on appointments (patient_phone);
create index if not exists idx_appt_date  on appointments (appt_date);

-- Lock the tables down: only the server (service_role key) can touch them.
alter table doctors      enable row level security;
alter table appointments enable row level security;

-- ---------- SAMPLE doctors (replace with real, verified practitioners) ----------
insert into doctors (id,name,specialty,qualification,languages,experience,rating,reviews,fee_min,fee_max) values
 (0,'Dr. Ananya Sharma','General Physician','MBBS, MD (Medicine)','{Hindi,English}',12,4.9,320,700,1000),
 (1,'Dr. Rohit Verma','General Physician','MBBS, DNB (Family Medicine)','{Hindi,English,Punjabi}',9,4.8,210,700,1000),
 (2,'Dr. Meera Reddy','Orthopaedic Specialist','MBBS, MS (Orthopaedics)','{Telugu,English,Hindi}',15,4.8,276,1300,1500),
 (3,'Dr. Vikram Singh','Dermatologist','MBBS, MD (Dermatology)','{Hindi,English}',10,4.9,185,1000,1200),
 (4,'Dr. Priya Nair','Dentist','BDS, MDS (Endodontics)','{Malayalam,English,Hindi}',8,4.9,402,500,800),
 (5,'Dr. Arjun Mehta','Dentist','BDS, MDS (Orthodontics)','{Gujarati,Hindi,English}',11,4.8,358,500,800),
 (6,'Dr. Kavita Joshi','Gynaecologist','MBBS, MS (Obs & Gynae)','{Marathi,Hindi,English}',14,4.9,290,1200,1500),
 (7,'Dr. Sanjay Iyer','Cardiologist','MBBS, MD, DM (Cardiology)','{Tamil,English}',18,4.9,244,1300,1500),
 (8,'Dr. Farhan Ali','Cardiologist','MBBS, MD (Medicine), DM','{Urdu,Hindi,English}',13,4.7,162,1300,1500),
 (9,'Dr. Sneha Banerjee','Dermatologist','MBBS, DDVL','{Bengali,English,Hindi}',7,4.8,140,1000,1200),
 (10,'Dr. Rahul Kapoor','Dentist','BDS, MDS (Periodontics)','{Hindi,English}',9,4.7,219,500,800),
 (11,'Dr. Lakshmi Rao','Gynaecologist','MBBS, DGO, DNB','{Kannada,Telugu,English}',16,4.9,311,1200,1500)
on conflict (id) do nothing;
