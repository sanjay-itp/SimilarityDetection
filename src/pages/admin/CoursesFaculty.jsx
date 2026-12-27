import { useState } from "react";
import { useAsync } from "../../hooks/useAsync.js";
import { api } from "../../services/api.js";
import { Empty, ErrorMessage, Field, Loading, Notice, PageHeader, Tag } from "../../components/ui.jsx";
import { roman } from "../../utils/format.js";
import CourseModal from "./CourseModal.jsx";

const BLANK_PROGRAMME = { faculty: "", code: "", name: "", semesters: 8 };

/**
 * Courses & faculty. Four levels, one at a time:
 *   faculties -> programmes in that faculty -> semesters of that programme
 *   -> courses in that semester.
 * Back goes up one level; the trail above the title shows where you are.
 */
export default function CoursesFaculty() {
  const { data, loading, error, reload } = useAsync(() => api.getCoursesAndTerms(), []);
  const [faculty, setFaculty] = useState(null);      // faculty name
  const [programme, setProgramme] = useState(null);  // programme code
  const [semester, setSemester] = useState(null);    // semester number
  const [newProgramme, setNewProgramme] = useState(BLANK_PROGRAMME);
  const [programmeError, setProgrammeError] = useState(null);
  const [addingCourse, setAddingCourse] = useState(false);
  const [notice, setNotice] = useState("");

  if (loading && !data) return <Loading />;
  if (error) return <ErrorMessage error={error} />;

  const { courses, faculties, teachers } = data;
  const setP = (key) => (e) => setNewProgramme((p) => ({ ...p, [key]: e.target.value }));

  const facultyNames = [...new Set(faculties.map((f) => f.faculty))].sort((a, b) => a.localeCompare(b));
  const programmesIn = (name) => faculties.filter((f) => f.faculty === name);
  const coursesIn = (code, sem) =>
    courses.filter((c) => c.programme === code && (sem == null || Number(c.semester) === Number(sem)));

  const current = faculties.find((f) => f.code === programme);

  function back() {
    if (semester != null) setSemester(null);
    else if (programme) setProgramme(null);
    else setFaculty(null);
  }

  async function addProgramme(e) {
    e.preventDefault();
    setProgrammeError(null);
    try {
      const p = await api.createFaculty(newProgramme);
      setNewProgramme(BLANK_PROGRAMME);
      setNotice(`Added ${p.code} · ${p.name} under ${p.faculty}.`);
      reload();
    } catch (err) {
      setProgrammeError(err);
    }
  }

  async function nextSemester(f) {
    if (!window.confirm(`Open Semester ${roman(f.current + 1)} for ${f.code}? Every ${f.code} student moves forward one semester.`)) return;
    try {
      await api.openNextSemester(f.code);
      setNotice(`${f.code} is now in Semester ${roman(f.current + 1)}.`);
      reload();
    } catch (err) {
      setNotice(err.message);
    }
  }

  const trail = [faculty, current ? `${current.code} · ${current.name}` : null, semester != null ? `Semester ${roman(semester)}` : null]
    .filter(Boolean)
    .join("  ›  ");

  let title = "Courses & faculty";
  let subtitle = `${facultyNames.length} facult${facultyNames.length === 1 ? "y" : "ies"} · ${faculties.length} programme${faculties.length === 1 ? "" : "s"} · ${courses.length} course${courses.length === 1 ? "" : "s"}`;
  if (semester != null) {
    title = `Semester ${roman(semester)}`;
    subtitle = `${current.code} · ${current.name} · ${coursesIn(programme, semester).length} course${coursesIn(programme, semester).length === 1 ? "" : "s"}`;
  } else if (programme) {
    title = `${current.code} · ${current.name}`;
    subtitle = `Semesters I to ${roman(current.semesters)} · currently in Semester ${roman(current.current)}`;
  } else if (faculty) {
    title = faculty;
    subtitle = `${programmesIn(faculty).length} programme${programmesIn(faculty).length === 1 ? "" : "s"}`;
  }

  return (
    <>
      {trail && <p className="muted crumbs">{trail}</p>}
      <PageHeader
        title={title}
        subtitle={subtitle}
        actions={
          <>
            {faculty && <button className="btn" type="button" onClick={back}>Back</button>}
            {semester != null && (
              <button className="btn btn--primary" type="button" onClick={() => setAddingCourse(true)}>Add course</button>
            )}
          </>
        }
      />
      <Notice onClose={() => setNotice("")}>{notice}</Notice>

      <div className="stack">
        {/* ---------- Level 1: faculties ---------- */}
        {!faculty && (
          <>
            <section className="card" aria-labelledby="faculties-title">
              <div className="card__head">
                <h2 className="card__title" id="faculties-title">Faculties</h2>
                <span className="muted">Open a faculty to see its programmes</span>
              </div>
              {facultyNames.length === 0 ? (
                <Empty>No faculties yet. Add the first programme below.</Empty>
              ) : (
                facultyNames.map((name) => {
                  const list = programmesIn(name);
                  const count = list.reduce((n, p) => n + coursesIn(p.code).length, 0);
                  return (
                    <div className="row row--clickable" key={name} role="button" tabIndex={0}
                      onClick={() => setFaculty(name)}
                      onKeyDown={(e) => (e.key === "Enter" || e.key === " ") && setFaculty(name)}>
                      <div>
                        <div className="row__title">{name}</div>
                        <div className="row__meta">
                          {list.length} programme{list.length === 1 ? "" : "s"} · {count} course{count === 1 ? "" : "s"} · {list.map((p) => p.code).join(", ")}
                        </div>
                      </div>
                      <div className="row__actions"><span className="muted" aria-hidden="true">›</span></div>
                    </div>
                  );
                })
              )}
            </section>

            <form className="card form" onSubmit={addProgramme} noValidate aria-labelledby="new-programme-title">
              <h2 className="card__title" id="new-programme-title">New programme</h2>
              <p className="card__desc">Programmes with the same faculty name are grouped under that faculty.</p>
              <Field label="Faculty" htmlFor="p-faculty">
                <input className="input" id="p-faculty" list="faculty-names" value={newProgramme.faculty}
                  onChange={setP("faculty")} placeholder="Faculty of Science &amp; Technology" />
                <datalist id="faculty-names">
                  {facultyNames.map((n) => <option key={n} value={n} />)}
                </datalist>
              </Field>
              <div className="field-row">
                <Field label="Programme code" htmlFor="p-code">
                  <input className="input" id="p-code" value={newProgramme.code} onChange={setP("code")} placeholder="BCA" />
                </Field>
                <Field label="Semesters" htmlFor="p-sem">
                  <input className="input" id="p-sem" type="number" min="1" max="12" value={newProgramme.semesters} onChange={setP("semesters")} />
                </Field>
              </div>
              <Field label="Programme name" htmlFor="p-name">
                <input className="input" id="p-name" value={newProgramme.name} onChange={setP("name")} placeholder="Computer Application" />
              </Field>
              <ErrorMessage error={programmeError} />
              <div className="form-actions"><button className="btn" type="submit">Add programme</button></div>
            </form>
          </>
        )}

        {/* ---------- Level 2: programmes in one faculty ---------- */}
        {faculty && !programme && (
          <section className="card" aria-labelledby="programmes-title">
            <div className="card__head">
              <h2 className="card__title" id="programmes-title">Programmes</h2>
              <span className="muted">Open a programme to see its semesters</span>
            </div>
            {programmesIn(faculty).length === 0 ? (
              <Empty>No programmes under {faculty}.</Empty>
            ) : (
              programmesIn(faculty).map((p) => (
                <div className="row row--clickable" key={p.code} role="button" tabIndex={0}
                  onClick={() => setProgramme(p.code)}
                  onKeyDown={(e) => (e.key === "Enter" || e.key === " ") && setProgramme(p.code)}>
                  <div>
                    <div className="row__title">{p.code} · {p.name}</div>
                    <div className="row__meta">
                      Semesters I to {roman(p.semesters)} · current: Semester {roman(p.current)} · {coursesIn(p.code).length} course{coursesIn(p.code).length === 1 ? "" : "s"}
                    </div>
                  </div>
                  <div className="row__actions">
                    <button className="btn btn--small" type="button" disabled={p.current >= p.semesters}
                      onClick={(e) => { e.stopPropagation(); nextSemester(p); }}>
                      Open next semester
                    </button>
                  </div>
                </div>
              ))
            )}
          </section>
        )}

        {/* ---------- Level 3: semesters of one programme ---------- */}
        {programme && semester == null && (
          <section className="card" aria-labelledby="semesters-title">
            <div className="card__head">
              <h2 className="card__title" id="semesters-title">Semesters</h2>
              <span className="muted">Open a semester to see its courses</span>
            </div>
            {Array.from({ length: current.semesters }, (_, i) => i + 1).map((n) => (
              <div className="row row--clickable" key={n} role="button" tabIndex={0}
                onClick={() => setSemester(n)}
                onKeyDown={(e) => (e.key === "Enter" || e.key === " ") && setSemester(n)}>
                <div>
                  <div className="row__title">Semester {roman(n)}</div>
                  <div className="row__meta">
                    {coursesIn(programme, n).length} course{coursesIn(programme, n).length === 1 ? "" : "s"}
                    {coursesIn(programme, n).length > 0 ? ` · ${coursesIn(programme, n).map((c) => c.code).join(", ")}` : ""}
                  </div>
                </div>
                <div className="row__actions">
                  {n === current.current && <Tag strong>Current</Tag>}
                  <span className="muted" aria-hidden="true">›</span>
                </div>
              </div>
            ))}
          </section>
        )}

        {/* ---------- Level 4: courses in one semester ---------- */}
        {semester != null && (
          <section className="card" aria-labelledby="courses-title">
            <div className="card__head">
              <h2 className="card__title" id="courses-title">Courses</h2>
              <span className="muted">{current.code} · Semester {roman(semester)}</span>
            </div>
            {coursesIn(programme, semester).length === 0 ? (
              <Empty>No courses in {current.code} Semester {roman(semester)} yet. Add the first one.</Empty>
            ) : (
              <div className="table-wrap">
                <table className="table">
                  <thead>
                    <tr>
                      <th scope="col">Code</th><th scope="col">Course</th>
                      <th scope="col">Teacher</th><th scope="col">Students</th>
                    </tr>
                  </thead>
                  <tbody>
                    {coursesIn(programme, semester).map((c) => (
                      <tr key={c.id}>
                        <td>{c.code}</td><td>{c.name}</td><td>{c.teacherName}</td><td>{c.studentCount}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
            <p className="help">{teachers.length} teacher{teachers.length === 1 ? "" : "s"} can be assigned to these courses.</p>
          </section>
        )}
      </div>

      <CourseModal
        open={addingCourse}
        programme={programme}
        semester={semester}
        onClose={() => setAddingCourse(false)}
        onCreated={(c) => {
          setNotice(`Added ${c.code} · ${c.name}.`);
          reload();
        }}
      />
    </>
  );
}
