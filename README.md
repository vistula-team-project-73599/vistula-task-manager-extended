# Vistula Task Manager Extended

**Student ID: 73599**
**Partner's student ID: 74169**

- **Live application:** https://vistula-team-project-73599.github.io/vistula-task-manager-extended/
- **Statistics page:** https://vistula-team-project-73599.github.io/vistula-task-manager-extended/statistics.html
- **Application info:** https://vistula-team-project-73599.github.io/vistula-task-manager-extended/info.json
- Repository: https://github.com/vistula-team-project-73599/vistula-task-manager-extended

This is an extended version of my [Task Manager](https://github.com/vistula-team-project-73599/vistula-task-manager), which has not been changed. The app uses HTML, CSS and JavaScript, is hosted on GitHub Pages, and stores its data in Supabase (PostgreSQL) through the Supabase REST API. There is no separate backend server.

## Features

- Display, create, edit and delete tasks, and mark them as completed or incomplete
- Display and create categories
- Assign a category to a task and change the category of an existing task
- Show the category name next to each task
- Filter by category, by completion status, or both (for example, only incomplete University tasks)
- Show the last REST request on the page, so you can see exactly what was sent to Supabase
- A statistics page, added by my partner through a Pull Request

## Files

| File | Purpose |
|---|---|
| `index.html`, `app.js`, `style.css` | The main application |
| `statistics.html` | Statistics page (my partner's contribution) |
| `config.json` | Public Supabase configuration: the project URL and the **publishable** key only |
| `info.json` | Application information (`studentId`, `applicationName`, `version`) |
| `database.sql` | SQL that creates the tables, the relationship, the RLS policies and the demo data |

## Database structure

This app uses its own Supabase project, so the database from the original Task Manager stays unchanged.

**`categories`**

| Column | Type | Rules |
|---|---|---|
| `id` | BIGINT | Primary key, generated automatically (`generated always as identity`) |
| `name` | TEXT | Required (`not null`) |

**`tasks`**

| Column | Type | Rules |
|---|---|---|
| `id` | BIGINT | Primary key, generated automatically |
| `title` | TEXT | Required |
| `description` | TEXT | Optional |
| `completed` | BOOLEAN | Default `false` |
| `category_id` | BIGINT | Foreign key that references `categories.id` (`not null`) |

## Relationship between tasks and categories

The two tables have a **one-to-many** relationship:

```
categories (1) ──────< (many) tasks
   id  ◄─────────────────────  category_id   (FOREIGN KEY)
```

- Each task belongs to exactly one category, through `tasks.category_id`.
- Each category can contain many tasks.
- The foreign key makes sure that `category_id` always points to a category that exists. PostgreSQL rejects a task with a category ID that doesn't exist, and it won't delete a category that is still used by tasks.
- Supabase detects this foreign key automatically. That's why the request `select=*,categories(name)` can embed the category name in each task, like a SQL `JOIN`:

```sql
select t.*, c.name
from tasks t
join categories c on c.id = t.category_id;
```

## Security (Row Level Security)

RLS is enabled on both tables. Because this is a demo app without login, the policies allow the public `anon` role to read and create categories, and to read, create, update and delete tasks. Only the **publishable** key is in `config.json`. The secret key, the service role key and the database password are never committed.

## Example REST API requests

Base URL: `https://<project>.supabase.co/rest/v1`. Every request sends these headers: `apikey: <publishable key>` and `Authorization: Bearer <publishable key>`.

| Method | Endpoint | Description |
|---|---|---|
| GET | `/categories?select=*` | Get all categories |
| POST | `/categories` | Create a category, with body `{"name": "Hobby"}` |
| GET | `/tasks?select=*,categories(name)` | Get tasks together with their category names |
| GET | `/tasks?category_id=eq.1` | Get tasks in category 1 (University) |
| GET | `/tasks?completed=eq.false` | Get incomplete tasks |
| GET | `/tasks?select=*,categories(name)&category_id=eq.1&completed=eq.false` | Get incomplete University tasks (both filters) |
| POST | `/tasks` | Create a task, with body `{"title":"...","description":"...","category_id":1}` |
| PATCH | `/tasks?id=eq.1` | Update a task, including its category, with body `{"title":"...","category_id":2}` |
| PATCH | `/tasks?id=eq.1` | Mark a task as completed, with body `{"completed": true}` |
| DELETE | `/tasks?id=eq.1` | Delete a task |

The same requests with curl (replace `URL` and `KEY` with your own values):

```bash
curl "URL/rest/v1/categories?select=*" -H "apikey: KEY" -H "Authorization: Bearer KEY"

curl -X POST "URL/rest/v1/categories" -H "apikey: KEY" -H "Authorization: Bearer KEY" \
  -H "Content-Type: application/json" -H "Prefer: return=representation" -d '{"name":"Hobby"}'

curl "URL/rest/v1/tasks?select=*,categories(name)" -H "apikey: KEY" -H "Authorization: Bearer KEY"

curl "URL/rest/v1/tasks?category_id=eq.1" -H "apikey: KEY" -H "Authorization: Bearer KEY"

curl "URL/rest/v1/tasks?completed=eq.false" -H "apikey: KEY" -H "Authorization: Bearer KEY"

curl -X PATCH "URL/rest/v1/tasks?id=eq.1" -H "apikey: KEY" -H "Authorization: Bearer KEY" \
  -H "Content-Type: application/json" -d '{"category_id":2}'
```

Example response from `GET /tasks?select=*,categories(name)`:

```json
[
  {
    "id": 1,
    "title": "Prepare presentation",
    "description": "Team Project - IT, due 9 December",
    "completed": false,
    "category_id": 1,
    "categories": { "name": "University" }
  }
]
```

## How to run locally

Because the app loads `config.json` with `fetch`, it has to be served over HTTP rather than opened as a file:

```bash
python -m http.server 8000
# then open http://localhost:8000/
```

## Team collaboration (Pull Requests)

- Pull Request my partner (74169) created in this repository, adding `statistics.html` (merged): https://github.com/vistula-team-project-73599/vistula-task-manager-extended/pull/1
- Pull Request I created in my partner's repository, adding `statistics.html` (merged): https://github.com/vistula-team-project-74169/vistula-task-manager-extended/pull/1
