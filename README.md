# Origyn · Front end

Origyn is a similarity detection system for coursework. Each institution hosts it on its own server and runs it through the **administrator** account it ships with.

This repository contains the **front end only** (React + Vite). It follows the "v2 · Minimal" Figma design: white, minimal, one blue accent, no icons.

> **Important: there is no backend yet.**
> `src/services/api.js` is a mock that keeps all data in the browser's `localStorage`. That means:
> - Data is **not shared between computers**. A teacher on one PC will not see a student's submission made on another PC.
> - Uploaded files are not stored. Only the file name and size are saved.
> - The similarity scores in the demo are fixed sample values. New submissions get a placeholder score the moment they arrive, not a real one.
> - Passwords are stored in plain text in the mock.
>
> All of this goes away once `api.js` is pointed at the real Origyn server (see [Connecting the backend](#connecting-the-backend)).

---

## Requirements

- Node.js 20 or newer
- npm

## Run it on your computer (development)

```bash
npm install
```

```bash
npm run dev
```

Open http://localhost:5173. Other computers on the same network can use `http://<this-computer's-IP>:5173`.

## Host it for your institution

```bash
npm install
```

```bash
npm run build
```

```bash
npm run host
```

This serves the built app on port **8080** to the whole network: `http://<server-IP>:8080`.

To use your own web server instead, copy the `dist/` folder to it. Origyn uses normal URLs such as `/teacher/review`, so the server must send `index.html` for every path. For nginx:

```nginx
location / {
  root /var/www/origyn/dist;
  try_files $uri /index.html;
}
```

## Account emails

When an admin adds a student or teacher (one at a time, or by CSV import), Origyn emails them their name, email and temporary password. The browser cannot send email by itself, so a small mail service in `server/mail-server.js` does it.

1. Copy `.env.example` to `.env` and fill in your institution's SMTP server, user, password and sender address. `.env` is never committed.
2. Run the mail service next to the app, in its own terminal:

```bash
npm run mail
```

The dev server (`npm run dev`) and the hosted app (`npm run host`) forward `/api/mail/*` to it. If the mail service is not running or SMTP is not set up, the account is still created, the popup says the email was not sent and why, and the temporary password is shown so the admin can hand it over.

The mail service only listens on `127.0.0.1` and allows 60 emails a minute by default (`MAIL_RATE_PER_MIN`). It is a stopgap: once the real backend exists, it should send this email itself as part of creating the account.

## First run: sign in as the default admin

There is no setup screen. The first time Origyn opens in a browser it creates the
institution, a default administrator and the demo data, and goes straight to **Sign in**.

| Role | Email | Password |
|---|---|---|
| Admin | admin@ics.dev | origyn123 |
| Teacher | c.thapa@ics.dev (ENGL 210) | origyn123 |
| Teacher | r.suri@ics.dev (CACS 101) | origyn123 |
| Student | priya@student.ics.dev | origyn123 |
| Student | daniel@student.ics.dev | origyn123 |

**Change the default administrator's password before real use**, and set the real
institution name under **System settings**.

As admin you then:
   - add programmes and courses under **Courses & faculty**
   - add students under **Students** (Add student opens a popup form), or import them from a CSV file (`name, email, student_id, programme, semester`)
   - add teachers under **Teachers** (Add teacher opens a popup form where you can also assign courses)
   - add more administrators under **System settings → Administrators**
   - each new student and teacher is emailed their temporary password (see [Account emails](#account-emails)); the popup also shows it once
   - click a name in the Students or Teachers list to open and edit that person's profile

Students see every course for their programme and semester. They cannot join courses themselves.

**System settings → Reset Origyn** wipes everything and puts the default administrator
and demo data back.

---

## Project structure

```
server/
  mail-server.js           sends "account created" emails over SMTP (npm run mail)
src/
  main.jsx                 entry point, loads base.css
  App.jsx                  all routes
  services/
    api.js                 data layer (mock); swap for real API calls
    mockData.js            demo data, loaded on first run
  context/AuthContext.jsx  signed-in user, login / logout
  hooks/useAsync.js        loading / error state for api calls
  utils/format.js          dates, file sizes, CSV download
  components/              shared UI: AppShell (sidebar), FileUpload, Modal (popup), ui.jsx
  layouts/                 StudentLayout, TeacherLayout, AdminLayout
  pages/
    auth/                  Login
    student/               Dashboard, Courses, Assignments, SubmitAssignment (also the "View only" page)
    teacher/               Dashboard, Courses, Course (+ AssignmentModal), ReviewQueue, Submissions, Report, Settings
    admin/                 Dashboard, Students, Teachers, AccountModal (add-account popup), CourseModal, UserDetails, CoursesFaculty, SystemSettings
  styles/
    base.css               tokens + shared components, popup dialog (all roles)
    auth.css               sign-in only
    student.css            student pages only
    teacher.css            teacher pages only
    admin.css              admin pages only
```

### CSS: one file per role

| File | Loaded by | Scoped with |
|---|---|---|
| `styles/base.css` | `main.jsx` | global |
| `styles/auth.css` | `pages/auth/*` | `.role-auth` |
| `styles/student.css` | `layouts/StudentLayout.jsx` | `.role-student` |
| `styles/teacher.css` | `layouts/TeacherLayout.jsx` | `.role-teacher` |
| `styles/admin.css` | `layouts/AdminLayout.jsx` | `.role-admin` |

Shared parts (buttons, cards, tables, forms, colours) live only in `base.css`, so a colour or spacing change is made once. Each role file holds only that role's page styles, prefixed with its role class so it cannot affect another role. Colours are CSS variables at the top of `base.css`.

## Connecting the backend

Pages never touch storage directly; they only call functions on `api` in `src/services/api.js`. To connect the real server:

1. Replace each function body with a `fetch()` to your endpoint, keeping the same name, arguments and return shape.
2. Send the real files (`File` objects from the upload fields) as `multipart/form-data`. The mock keeps only `{ name, size }`.
3. Replace the session handling in `AuthContext.jsx` (currently a user id in `localStorage`) with your server's session cookie or token.
4. Delete `mockData.js` once the server seeds its own data.

## Changes from the original design

1. Login: no side colour panel; white page with the sign-in card in the middle.
2. Fewer colours: white and grey, one blue accent.
3. New theme and name: **Origyn**.
4. Students cannot join courses and see no auto-enrolment messages.
5. Teacher dashboard: no "comparison jobs" panel.
6. Teachers can attach the assignment as a **.pdf or .docx** file.
7. Admin "Add student": no "joins courses automatically" message. Adding students and teachers uses a centred popup, and students and teachers have separate lists.
8. Admin dashboard: no "Submissions processed" card.
9. Admin user list: no Reset password or Disable actions.
10. No icons.

### Phase 1 changes

Student
- Dashboard: Submit and Open all buttons are blue; no Teacher notes card or note activity; no Notifications menu item.
- My Courses: no semester button and no help note under an empty list.
- Semesters show as Roman numerals (I to VIII) everywhere.
- My Assignments: "View receipt" is now "View only", a read-only page with the brief and the files handed in.
- Submit assignment: several files at once, up to the upload limit (10 MB by default) in total. No "Before you submit" panel, no confirmation checkbox. After submitting or cancelling, the student goes straight back to My Assignments. The receipt page is gone.

Teacher
- Dashboard: title is "Good morning/afternoon/evening, <name>" with no line under it; no Run comparison button (submissions are checked as they arrive); no Confirmed concerns card; no "Across ..." line on Active assignments.
- Course page: no View roster button.

Admin
- Dashboard: Export semester report, Add teacher and Add student buttons are replaced by **Add new course**, which opens the course form on Courses & terms.
- Students and Teachers: click a row to see that person's details.
- New student and teacher accounts are emailed their details (see [Account emails](#account-emails)).

Not built yet (shown greyed out in the menus): Profile, Audit log.

---

### Phase 7 changes

- **First-run setup is gone.** `pages/auth/Setup.jsx` and `components/SetupGate.jsx` are deleted, and so is the `/setup` route. The first visit now bootstraps the institution, a default administrator (`admin@ics.dev` / `origyn123`) and the demo data, then goes to Sign in.
- **Admin dashboard:** the **Add new course** button is gone. Courses are added under Courses & faculty.
- **Students:** clicking a student opens their profile with every field already editable. Save changes writes it; no separate Edit step.
- **Teachers:** clicking a teacher opens the same editable profile: name, email, faculty and the courses they teach. Unticking a course leaves that course without a teacher.
- **Courses & terms is now Courses & faculty**, a four-level drill-down: faculties, then the programmes in a faculty, then that programme's semesters, then the courses in that semester. A **Back** button goes up one level and a trail above the title shows where you are. Add course sits on the semester level with the programme and semester fixed; add programme sits on the faculty level.
- Programmes now carry the faculty they belong to, so several programmes can sit under one faculty. Demo data has BCA and BSCCSIT under Faculty of Science & Technology, and BIM under Faculty of Management.

---

### Phase 8 changes

Teacher
- **Dashboard:** a **Your courses** card lists every course the teacher takes, each with its active assignments, submissions and awaiting review. Every course card carries its own **Add new assignment** button, which opens the assignment popup for that course. The dashboard header itself has no assignment button.
- **Teachers cannot delete accounts, their own included.** There is no call in `api.js` that removes a user, and nothing in the teacher workspace offers it. Administrators add and remove teachers under **Teachers**; a teacher can change only their own password.
- **My Courses** is a list of the teacher's courses with their counts instead of a redirect to the first one. Opening one shows that course's assignments, with **New assignment** and a **Back** button.
- **New assignment is a popup** (`AssignmentModal.jsx`, replacing the inline `AssignmentForm.jsx`). Edit opens the same popup prefilled. Save draft and Publish to course both sit in its footer.
- **Settings** works: the teacher sees their profile (name, email, faculty, institution, status, created) and the courses they teach, and can change their own password through `api.changePassword`. The old password stops working straight away.
- **Analytics is removed** from the menu.

Shared
- The popup dialog and summary-list styles moved from `admin.css` to `base.css`, so every role can use `Modal.jsx`.
