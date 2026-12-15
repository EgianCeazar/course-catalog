# Coursely: Mini Course Catalog

A full-stack course catalog where users can **list, add, edit and delete** courses.

📄 **[Project showcase (PDF)](docs/Course-Catalog-Showcase.pdf)**: architecture, design decisions, a CRUD walkthrough with screenshots, test results and a reflection.

![Course list](screenshots/01-course-list-grid.jpg)

| Layer    | Tech |
|----------|------|
| Client   | Angular 22 (standalone components, signals, reactive forms, `HttpClient`) |
| API      | ASP.NET Core 10 Web API (controllers) + Swagger UI |
| Database | SQL Server Express via Entity Framework Core 10 (code-first migrations) |

```
CourseCatalog/
├─ CourseCatalog.Api/          ASP.NET Core Web API
│  ├─ Models/Course.cs         Id, Title (required, 3–100), Description (optional)
│  ├─ Data/AppDbContext.cs     EF Core DbContext
│  ├─ Controllers/CoursesController.cs   GET all, GET by id, POST, PUT, DELETE
│  ├─ Migrations/              InitialCreate migration
│  └─ CourseCatalog.Api.http   Ready-made requests for the VS / VS Code HTTP client
├─ course-catalog-client/      Angular app
│  └─ src/app/
│     ├─ services/course.service.ts      All API calls (+ error helpers)
│     ├─ services/course.service.spec.ts Unit tests (CRUD + error states + validation)
│     ├─ components/course-form.ts       Add / edit slide-over form with validation
│     ├─ components/confirm-delete.ts    Delete confirmation dialog
│     ├─ components/toasts.ts            Success / error notifications
│     └─ app.ts / app.html               Course list page (grid + table views)
├─ tests/api-tests.ps1         End-to-end API test script (12 checks)
├─ screenshots/                Screenshots for submission
└─ docs/Course-Catalog-Showcase.pdf   Project showcase document
```

## How to run

**Prerequisites:** .NET 10 SDK, Node 20+, SQL Server Express (instance `.\SQLEXPRESS`), and the EF CLI (`dotnet tool install -g dotnet-ef`).

1. **Create the database** (applies the EF migration):
   ```powershell
   cd CourseCatalog.Api
   dotnet ef database update
   ```
   This creates the `CourseCatalogAppDb` database with a `Courses` table. Change the connection string in `appsettings.json` if your SQL Server instance has a different name.

2. **Start the API** at http://localhost:5197, with Swagger at http://localhost:5197/swagger:
   ```powershell
   dotnet run --launch-profile http
   ```

3. **Start the Angular client** in a second terminal at http://localhost:4200:
   ```powershell
   cd course-catalog-client
   npm install
   npx ng serve
   ```

4. **Run the tests:**
   ```powershell
   # API end-to-end (API must be running)
   powershell -ExecutionPolicy Bypass -File tests\api-tests.ps1
   # Angular unit tests
   cd course-catalog-client; npx ng test --watch=false
   ```

## API

| Method | Route               | Success         | Errors |
|--------|---------------------|-----------------|--------|
| GET    | `/api/courses`      | 200 + list      | n/a |
| GET    | `/api/courses/{id}` | 200 + course    | 404 if not found |
| POST   | `/api/courses`      | 201 + course + `Location` header | 400 if title invalid |
| PUT    | `/api/courses/{id}` | 204             | 400 if invalid or id mismatch, 404 if not found |
| DELETE | `/api/courses/{id}` | 204             | 404 if not found |

**Validation:** the title is required and must be 3–100 characters *after trimming spaces*, so `""`, `"     "` and `"  ab "` are all rejected. The rule is enforced twice: in the Angular form, so the user gets instant feedback, and in the API with data annotations plus `IValidatableObject`, so a client can't bypass it. The database column is also `nvarchar(100) NOT NULL`.

## Client features

The UI follows common patterns from course platforms (Coursera, Udemy, edX) and admin dashboards:

- **Course list** as a responsive card grid with generated cover art, a topic badge and a course code (`CRS-0007`). A **table view** toggle is also available and remembered between visits.
- **Summary stats:** total courses, how many have descriptions, how many are missing one (clicking it filters to those), and the number of topics.
- **Search** across title, description, topic and code; **filters** (All / Described / Needs description); **sorting** (newest, oldest, A–Z, Z–A).
- **Add/Edit** in a slide-over panel with a live preview of the card, a character counter, inline validation messages, and server-side errors mapped onto the fields.
- **Delete** with a confirmation dialog that names the course. Cancel is focused by default.
- **Toasts** for success and failure, plus a highlight on the card you just created or edited.
- **Every state is handled:** skeleton loading, an empty catalog, no search results, and an **API offline** error with a *Try again* button. An "API connected / offline" badge sits in the header.
- **Keyboard shortcuts:** `N` opens a new course, `/` focuses search, `Esc` closes dialogs.

> Topic badges and cover colours are derived from the title on the client (for example, "SQL" means Data & AI). The data model is still only Id/Title/Description, as the brief requires.

## Acceptance checklist

| Requirement | Status | Evidence |
|---|---|---|
| API starts without errors | ✅ | `dotnet run` → "Application started", 0 build warnings |
| Database table is created by EF migration | ✅ | `Migrations/…_InitialCreate.cs`; `dotnet ef database update` creates `Courses` (Id int PK identity, Title nvarchar(100) NOT NULL, Description nvarchar(max) NULL) |
| All five endpoints work in Swagger / HTTP client | ✅ | `screenshots/13-swagger-endpoints.jpg`, `14-swagger-get-200.jpg`, `15-swagger-post-400.jpg`, `CourseCatalog.Api.http`, `tests/api-tests.ps1` (12/12 pass) |
| Angular loads the list from the API | ✅ | `screenshots/01-course-list-grid.jpg`, `02-course-list-table.jpg` |
| Create, edit, delete update the screen | ✅ | The list, stats and toasts update immediately, with no page reload |
| Validation prevents a blank or too-short title | ✅ | `screenshots/04-validation-error.jpg`; API returns 400 for blank, whitespace-only, 2-char and 101-char titles |
| At least one error state handled | ✅ | API offline (`10-error-api-offline.jpg`), 404 on edit/delete of a course removed elsewhere, 400 validation errors shown in the form |

## Reflection

**What went wrong:** honestly, I thought the database would be the hard part, but what tripped me up was just adding Swagger. I didn't notice that the .NET 10 Web API template already comes with its own OpenAPI package (`Microsoft.AspNetCore.OpenApi`, which needs `Microsoft.OpenApi` 2.x). When I added Swashbuckle (which needs 3.x) to get the Swagger page, restore failed with `NU1107: Version conflict detected for Microsoft.OpenApi`. The EF Core packages I'd added at the same time didn't install either, so my migration failed too, and for a minute it looked like the whole project was broken.

**How I fixed it:** I read the whole error instead of just the first line, which showed that the two packages wanted different versions of the same dependency. Then I realised I didn't need both, since they do the same job and Swashbuckle also gives you the Swagger page. So I deleted `Microsoft.AspNetCore.OpenApi` from the `.csproj`, and after that restore, build and the migration all worked. Later the build also warned me about a security issue in a package I never installed myself (`System.Security.Cryptography.Pkcs`, coming in through EF Core 10.0.0), so I updated EF Core to 10.0.16 and the warning went away.

**What I learned:** templates already have stuff installed, and packages quietly pull in other packages, so you can get a conflict in something you never touched. Next time I'll read the dependency chain in the error first instead of randomly changing version numbers, and I'll take warnings more seriously, because a project can build fine and still use a package with a known vulnerability.
