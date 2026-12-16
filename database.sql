-- Vistula Task Manager Extended - database schema
-- Run this whole file once in Supabase: SQL Editor -> New query -> paste -> Run.
-- It uses a NEW Supabase project, so the database from the original Task Manager stays unchanged.

-- 1. Tables --------------------------------------------------------------

-- "One" side of the relationship
create table public.categories (
  id   bigint generated always as identity primary key,   -- primary key, generated automatically
  name text not null                                     -- required
);

-- "Many" side of the relationship
create table public.tasks (
  id          bigint generated always as identity primary key,
  title       text    not null,                -- required
  description text,                            -- optional
  completed   boolean not null default false,  -- default false
  color       text    not null default '#1f5fbf',  -- task colour, e.g. #ff8800
  category_id bigint  not null                 -- every task belongs to exactly one category
              references public.categories (id) -- FOREIGN KEY -> categories.id
);

-- One-to-many: one category can have many tasks; each task has one category.
-- The foreign key stops a task from pointing to a category that does not exist,
-- and stops a category from being deleted while tasks still use it.

-- 2. Row Level Security ---------------------------------------------------
-- RLS is switched on, so the public (publishable) key can only do what the policies allow.
-- This is a demo app without login, so the "anon" role may read and write the demo data.

alter table public.categories enable row level security;
alter table public.tasks      enable row level security;

create policy "Public can read categories"   on public.categories for select to anon using (true);
create policy "Public can create categories" on public.categories for insert to anon with check (true);

create policy "Public can read tasks"   on public.tasks for select to anon using (true);
create policy "Public can create tasks" on public.tasks for insert to anon with check (true);
create policy "Public can update tasks" on public.tasks for update to anon using (true) with check (true);
create policy "Public can delete tasks" on public.tasks for delete to anon using (true);

-- Table privileges for the anon role (the policies above then filter the rows)
grant select, insert         on public.categories to anon;
grant select, insert, update, delete on public.tasks to anon;

-- 3. Demo data -------------------------------------------------------------

insert into public.categories (name) values
  ('University'),   -- id 1
  ('Work'),         -- id 2
  ('Personal');     -- id 3

insert into public.tasks (title, description, completed, category_id) values
  ('Prepare presentation',       'Team Project - IT, due 9 December', false, 1),
  ('Finish REST API assignment', 'First Java CRUD - REST extension',  true,  1),
  ('Study for SQL test',         'JOINs and foreign keys',            false, 1),
  ('Send weekly report',         null,                                false, 2),
  ('Team meeting',               'Monday 10:00',                      true,  2),
  ('Buy groceries',              'Milk, bread, eggs',                 false, 3);

-- 4. Useful queries (for the oral assessment) --------------------------------

-- Tasks with their category name (this is what ?select=*,categories(name) does)
-- select t.id, t.title, t.completed, c.name as category
-- from tasks t join categories c on c.id = t.category_id;

-- Number of tasks in each category (including categories with no tasks)
-- select c.name, count(t.id) as task_count
-- from categories c left join tasks t on t.category_id = c.id
-- group by c.name order by c.name;

-- Incomplete University tasks
-- select * from tasks where category_id = 1 and completed = false;
