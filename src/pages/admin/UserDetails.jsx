import { useEffect, useState } from "react";
import Modal from "../../components/Modal.jsx";
import MultiSelect from "../../components/MultiSelect.jsx";
import { ErrorMessage, Field, Tag } from "../../components/ui.jsx";
import { api } from "../../services/api.js";
import { formatDate, roman } from "../../utils/format.js";

const STATUS = { active: "Active", invited: "Invited, not signed in yet" };

const coursesFor = (courses, programme, semester) =>
  courses.filter((c) => c.programme === programme && Number(c.semester) === Number(semester));

function initialForm(user, faculties, courses) {
  if (!user) return null;
  if (user.role === "student") {
    return {
      name: user.name,
      email: user.email,
      studentId: user.studentId ?? "",
      programme: user.programme ?? faculties[0]?.code ?? "",
      semester: user.semester ?? 1,
    };
  }
  if (user.role === "teacher") {
    return {
      name: user.name,
      email: user.email,
      faculty: user.faculty ?? faculties[0]?.code ?? "",
      courseIds: courses.filter((c) => c.teacherId === user.id).map((c) => c.id),
    };
  }
  return { name: user.name, email: user.email };
}

/**
 * Popup with one teacher's or student's account details. The profile is
 * editable as soon as it opens: change the fields and press Save changes.
 * A student's courses follow from their programme and semester; a teacher's
 * courses are picked here.
 */
export default function UserDetails({ user, courses = [], faculties = [], onClose, onSaved }) {
  const [form, setForm] = useState(null);
  const [error, setError] = useState(null);
  const [busy, setBusy] = useState(false);
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    setError(null);
    setBusy(false);
    setSaved(false);
    setForm(initialForm(user, faculties, courses));
    // Reset only when a different person is opened, not when the list reloads.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user?.id]);

  if (!user || !form) return null;

  const isStudent = user.role === "student";
  const isTeacher = user.role === "teacher";
  const editable = (isStudent || isTeacher) && Boolean(onSaved);
  const facultyName = (code) => faculties.find((f) => f.code === code)?.name;
  const programme = faculties.find((f) => f.code === form.programme);
  const studentCourses = coursesFor(courses, form.programme, form.semester);
  const courseOptions = courses
    .slice()
    .sort((a, b) => a.programme.localeCompare(b.programme) || a.semester - b.semester || a.code.localeCompare(b.code))
    .map((c) => ({
      value: c.id,
      label: `${c.code} · ${c.name}`,
      hint: `(${c.programme} · Sem ${roman(c.semester)}${c.teacherId && c.teacherId !== user.id ? ` · now: ${c.teacherName || "assigned"}` : ""})`,
    }));

  const set = (key) => (e) => {
    const v = e.target.value;
    setSaved(false);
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
    if (!editable) {
      onClose();
      return;
    }
    setBusy(true);
    setError(null);
    try {
      const updated = isStudent ? await api.updateStudent(user.id, form) : await api.updateTeacher(user.id, form);
      setSaved(true);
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
      title={user.name}
      subtitle={
        editable
          ? isStudent
            ? "Student account. Changing the programme or semester changes their courses."
            : "Teacher account. Change their details or the courses they teach."
          : "Administrator account"
      }
      onSubmit={save}
      footer={
        <>
          <button className="btn" type="button" onClick={onClose}>Close</button>
          {editable && (
            <button className="btn btn--primary" type="submit" disabled={busy}>
              {busy ? "Saving…" : "Save changes"}
            </button>
          )}
        </>
      }
    >
      <div className="field-row">
        <Field label="Full name" htmlFor="ud-name">
          <input className="input" id="ud-name" value={form.name} onChange={set("name")} disabled={!editable} autoComplete="off" />
        </Field>
        {isStudent && (
          <Field label="Student ID" htmlFor="ud-id">
            <input className="input" id="ud-id" value={form.studentId} onChange={set("studentId")} autoComplete="off" />
          </Field>
        )}
      </div>

      <Field label="Email" htmlFor="ud-email">
        <input className="input" id="ud-email" type="email" value={form.email} onChange={set("email")} disabled={!editable} autoComplete="off" />
      </Field>

      {isStudent && (
        <>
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
          <Field label="Courses" help="These follow from the programme and semester above.">
            <p className="help">
              {studentCourses.length
                ? studentCourses.map((c) => `${c.code} · ${c.name}`).join(", ")
                : `No courses in ${form.programme || "this programme"} Semester ${roman(form.semester)} yet.`}
            </p>
          </Field>
        </>
      )}

      {isTeacher && (
        <>
          <Field label="Faculty / programme" htmlFor="ud-faculty">
            <select className="input" id="ud-faculty" value={form.faculty} onChange={set("faculty")}>
              <option value="">Not set</option>
              {faculties.map((f) => <option key={f.code} value={f.code}>{f.code} · {f.name}</option>)}
            </select>
          </Field>
          <Field label="Courses taught" htmlFor="ud-courses" help="Unticking a course leaves it without a teacher.">
            <MultiSelect
              id="ud-courses"
              options={courseOptions}
              value={form.courseIds}
              onChange={(ids) => { setSaved(false); setForm((f) => ({ ...f, courseIds: ids })); }}
              placeholder="No courses yet"
              emptyText="No courses yet. Add them under Courses & faculty."
            />
          </Field>
        </>
      )}

      <dl className="summary">
        <div><dt>Status</dt><dd><Tag strong={user.status === "invited"}>{STATUS[user.status] ?? user.status}</Tag></dd></div>
        <div><dt>Account created</dt><dd>{formatDate(user.createdAt, { time: true })}</dd></div>
        {isStudent && (
          <div>
            <dt>Programme name</dt>
            <dd>{facultyName(form.programme) || "-"}</dd>
          </div>
        )}
      </dl>

      {saved && !error && <p className="help">Saved.</p>}
      <ErrorMessage error={error} />
    </Modal>
  );
}
