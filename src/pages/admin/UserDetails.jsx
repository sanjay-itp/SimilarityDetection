import { useEffect, useState } from "react";
import Modal from "../../components/Modal.jsx";
import { ErrorMessage, Field } from "../../components/ui.jsx";
import { api } from "../../services/api.js";
import { formatDate, roman } from "../../utils/format.js";

const STATUS = { active: "Active", invited: "Invited, not signed in yet" };

const coursesFor = (courses, programme, semester) =>
  courses.filter((c) => c.programme === programme && Number(c.semester) === Number(semester));

/**
 * Popup with one teacher's or student's account details.
 * Student profiles can be edited (name, email, ID, programme, semester);
 * their courses follow from the programme and semester.
 */
export default function UserDetails({ user, courses = [], faculties = [], onClose, onSaved }) {
  const [editing, setEditing] = useState(false);
  const [form, setForm] = useState(null);
  const [error, setError] = useState(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    setEditing(false);
    setError(null);
    setForm(
      user && user.role === "student"
        ? { name: user.name, email: user.email, studentId: user.studentId ?? "", programme: user.programme ?? faculties[0]?.code ?? "", semester: user.semester ?? 1 }
        : null
    );
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user?.id]);

  if (!user) return null;
  const isStudent = user.role === "student";
  const facultyName = (code) => faculties.find((f) => f.code === code)?.name;
  const theirCourses = isStudent ? coursesFor(courses, user.programme, user.semester) : courses.filter((c) => c.teacherId === user.id);

  if (isStudent && editing && form) {
    const programme = faculties.find((f) => f.code === form.programme);
    const preview = coursesFor(courses, form.programme, form.semester);
    const set = (key) => (e) => {
      const v = e.target.value;
      setForm((f) => {
        const next = { ...f, [key]: v };
        if (key === "programme") {
          const p = faculties.find((x) => x.code === v);
          if (p && Number(next.semester) > p.semesters) next.semester = p.semesters;
        }
        return next;
      });
    };

    async function save(e) {
      e.preventDefault();
      setBusy(true);
      setError(null);
      try {
        const updated = await api.updateStudent(user.id, form);
        setEditing(false);
        onSaved?.(updated);
      } catch (err) {
        setError(err);
      } finally {
        setBusy(false);
      }
    }

    return (
      <Modal
        open
        onClose={onClose}
        title={`Edit ${user.name}`}
        subtitle="Changing the programme or semester changes the student's courses."
        onSubmit={save}
        footer={
          <>
            <button className="btn" type="button" onClick={() => { setEditing(false); setError(null); }}>Cancel</button>
            <button className="btn btn--primary" type="submit" disabled={busy}>{busy ? "Saving…" : "Save changes"}</button>
          </>
        }
      >
        <div className="field-row">
          <Field label="Full name" htmlFor="ud-name">
            <input className="input" id="ud-name" value={form.name} onChange={set("name")} autoComplete="off" />
          </Field>
          <Field label="Student ID" htmlFor="ud-id">
            <input className="input" id="ud-id" value={form.studentId} onChange={set("studentId")} autoComplete="off" />
          </Field>
        </div>
        <Field label="Email" htmlFor="ud-email">
          <input className="input" id="ud-email" type="email" value={form.email} onChange={set("email")} autoComplete="off" />
        </Field>
        <div className="field-row">
          <Field label="Programme" htmlFor="ud-programme">
            <select className="input" id="ud-programme" value={form.programme} onChange={set("programme")}>
              {faculties.map((f) => <option key={f.code} value={f.code} title={f.name}>{f.code}</option>)}
            </select>
          </Field>
          <Field label="Semester" htmlFor="ud-semester">
            <select className="input" id="ud-semester" value={form.semester} onChange={set("semester")}>
              {Array.from({ length: programme?.semesters ?? 8 }, (_, i) => i + 1).map((n) => (
                <option key={n} value={n}>Semester {roman(n)}</option>
              ))}
            </select>
          </Field>
        </div>
        <Field label="Courses">
          <p className="help">
            {preview.length ? preview.map((c) => `${c.code} · ${c.name}`).join(", ") : `No courses in ${form.programme} Semester ${roman(form.semester)} yet.`}
          </p>
        </Field>
        <ErrorMessage error={error} />
      </Modal>
    );
  }

  const rows = [
    ["Name", user.name],
    ["Email", user.email],
    ...(isStudent
      ? [
          ["Student ID", user.studentId || "-"],
          ["Programme", user.programme ? `${user.programme}${facultyName(user.programme) ? ` · ${facultyName(user.programme)}` : ""}` : "-"],
          ["Semester", roman(user.semester)],
        ]
      : [["Faculty", user.faculty ? `${user.faculty}${facultyName(user.faculty) ? ` · ${facultyName(user.faculty)}` : ""}` : "-"]]),
    ["Status", STATUS[user.status] ?? user.status],
    ["Account created", formatDate(user.createdAt, { time: true })],
    [isStudent ? "Courses" : "Teaches", theirCourses.length ? theirCourses.map((c) => `${c.code} · ${c.name}`).join(", ") : "None yet"],
  ];

  return (
    <Modal
      open
      onClose={onClose}
      title={user.name}
      subtitle={isStudent ? "Student account" : "Teacher account"}
      onSubmit={(e) => e.preventDefault()}
      footer={
        <>
          {isStudent && onSaved && (
            <button className="btn" type="button" onClick={() => setEditing(true)}>Edit profile</button>
          )}
          <button className="btn btn--primary" type="button" onClick={onClose}>Close</button>
        </>
      }
    >
      <dl className="summary">
        {rows.map(([k, v]) => (
          <div key={k}><dt>{k}</dt><dd>{v}</dd></div>
        ))}
      </dl>
    </Modal>
  );
}
