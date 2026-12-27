import { useEffect, useState } from "react";
import { api } from "../../services/api.js";
import Modal from "../../components/Modal.jsx";
import { ErrorMessage, Field, Loading } from "../../components/ui.jsx";
import { roman } from "../../utils/format.js";

const BLANK = { code: "", name: "", programme: "", semester: "", teacherId: "" };

/**
 * Popup form for adding one course: code, programme, name, semester and an
 * optional teacher (leave it on "Sign up later" if the teacher has not signed
 * up yet). Pass `programme` and `semester` to fix them, as the Courses &
 * faculty page does when adding a course inside one semester.
 */
export default function CourseModal({ open, onClose, onCreated, programme: fixedProgramme, semester: fixedSemester }) {
  const [lists, setLists] = useState(null); // { faculties, teachers }
  const [loadError, setLoadError] = useState(null);
  const [course, setCourse] = useState(BLANK);
  const [error, setError] = useState(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!open) return;
    setCourse(BLANK);
    setError(null);
    setLoadError(null);
    let live = true;
    api
      .getCoursesAndTerms()
      .then((d) => live && setLists({ faculties: d.faculties, teachers: d.teachers }))
      .catch((err) => live && setLoadError(err));
    return () => {
      live = false;
    };
  }, [open]);

  const faculties = lists?.faculties ?? [];
  const teachers = lists?.teachers ?? [];
  const programmeCode = fixedProgramme || course.programme || faculties[0]?.code || "";
  const programme = faculties.find((f) => f.code === programmeCode);
  const semester = fixedSemester ?? (course.semester || programme?.current || 1);
  const set = (key) => (e) =>
    setCourse((c) => ({ ...c, [key]: e.target.value, ...(key === "programme" ? { semester: "" } : {}) }));

  async function onSubmit(e) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const created = await api.createCourse({ ...course, programme: programmeCode, semester });
      onCreated?.(created);
      onClose();
    } catch (err) {
      setError(err);
    } finally {
      setBusy(false);
    }
  }

  const ready = lists && faculties.length > 0;

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Add new course"
      subtitle="Fill in the course details. The teacher can be assigned later."
      onSubmit={onSubmit}
      footer={
        <>
          <button className="btn" type="button" onClick={onClose}>Cancel</button>
          <button className="btn btn--primary" type="submit" disabled={busy || !ready}>{busy ? "Adding…" : "Add course"}</button>
        </>
      }
    >
      {loadError ? (
        <ErrorMessage error={loadError} />
      ) : !lists ? (
        <Loading />
      ) : faculties.length === 0 ? (
        <p className="help">Add a programme under Courses &amp; faculty before adding courses.</p>
      ) : (
        <>
          <div className="field-row">
            <Field label="Course code" htmlFor="cm-code">
              <input className="input" id="cm-code" value={course.code} onChange={set("code")} placeholder="ENGL 210" autoComplete="off" />
            </Field>
            <Field label="Programme" htmlFor="cm-prog">
              {fixedProgramme ? (
                <input className="input" id="cm-prog" value={`${programmeCode}${programme ? ` · ${programme.name}` : ""}`} readOnly />
              ) : (
                <select className="input" id="cm-prog" value={programmeCode} onChange={set("programme")}>
                  {faculties.map((f) => <option key={f.code} value={f.code}>{f.code} · {f.name}</option>)}
                </select>
              )}
            </Field>
          </div>
          <Field label="Course name" htmlFor="cm-name">
            <input className="input" id="cm-name" value={course.name} onChange={set("name")} placeholder="Academic Writing" autoComplete="off" />
          </Field>
          <div className="field-row">
            <Field label="Semester" htmlFor="cm-sem">
              {fixedSemester != null ? (
                <input className="input" id="cm-sem" value={`Semester ${roman(semester)}`} readOnly />
              ) : (
                <select className="input" id="cm-sem" value={semester} onChange={set("semester")}>
                  {Array.from({ length: programme?.semesters ?? 8 }, (_, i) => i + 1).map((n) => (
                    <option key={n} value={n}>Semester {roman(n)}</option>
                  ))}
                </select>
              )}
            </Field>
            <Field label="Teacher" htmlFor="cm-teacher">
              <select className="input" id="cm-teacher" value={course.teacherId} onChange={set("teacherId")}>
                <option value="">Sign up later</option>
                {teachers.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}
              </select>
            </Field>
          </div>
          <ErrorMessage error={error} />
        </>
      )}
    </Modal>
  );
}
