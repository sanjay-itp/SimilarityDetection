import { useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { useAuth } from "../../context/AuthContext.jsx";
import { useAsync } from "../../hooks/useAsync.js";
import { api } from "../../services/api.js";
import { Empty, ErrorMessage, Loading, Notice, Tabs, Tag } from "../../components/ui.jsx";
import { dueAt, formatDate, formatShort, roman } from "../../utils/format.js";
import AssignmentModal from "./AssignmentModal.jsx";
import TeacherHeader from "./TeacherHeader.jsx";

function statusLabel(a) {
  if (a.status === "draft") return "Draft";
  return a.isOpen ? "Open" : "Closed";
}

export default function TeacherCourse() {
  const { courseId } = useParams();
  const { user } = useAuth();
  const navigate = useNavigate();
  const [editing, setEditing] = useState(null);
  const [formOpen, setFormOpen] = useState(false);
  const [notice, setNotice] = useState("");
  const { data, loading, error, reload } = useAsync(() => api.getTeacherCourse(user.id, courseId), [user.id, courseId]);
  if (loading && !data) return <Loading />;
  if (error) return <ErrorMessage error={error} />;

  const { course, courses, students, assignments, settings } = data;

  async function remove(a) {
    if (!window.confirm(`Delete "${a.title}"? Its submissions and reports are deleted too.`)) return;
    await api.deleteAssignment(user.id, a.id);
    setNotice(`Deleted ${a.title}.`);
    reload();
  }

  function openNew() {
    setEditing(null);
    setFormOpen(true);
  }

  function openEdit(a) {
    setEditing(a);
    setFormOpen(true);
  }

  return (
    <>
      <TeacherHeader
        subtitle={`${course.code} · ${course.name} · ${course.programme} · Semester ${roman(course.semester)} · ${students.length} student${students.length === 1 ? "" : "s"}`}
        actions={
          <>
            <Link className="btn" to="/teacher/courses">Back</Link>
            <button className="btn btn--primary" type="button" onClick={openNew}>New assignment</button>
          </>
        }
      />

      {courses.length > 1 && (
        <Tabs
          label="Your courses"
          value={course.id}
          onChange={(id) => navigate(`/teacher/courses/${id}`)}
          items={courses.map((c) => ({ value: c.id, label: c.code }))}
        />
      )}

      <Notice onClose={() => setNotice("")}>{notice}</Notice>

      <section className="card" aria-labelledby="assignments-title">
        <div className="card__head">
          <h2 className="card__title" id="assignments-title">Assignments in this course</h2>
          <span className="muted">{assignments.length} assignment{assignments.length === 1 ? "" : "s"}</span>
        </div>
        {assignments.length === 0 && <Empty>No assignments yet. Add the first one with New assignment.</Empty>}
        <div className="stack stack--tight">
          {assignments.map((a) => (
            <article className="assignment" key={a.id}>
              <div className="assignment__top">
                <h3 className="assignment__title">{a.title}</h3>
                <Tag strong={statusLabel(a) === "Open"}>{statusLabel(a)}</Tag>
              </div>
              <p className="assignment__meta">
                {a.status === "draft" ? "Draft, not published" : a.isOpen ? `Due ${formatDate(dueAt(a), { time: true })}` : `Closed ${formatShort(dueAt(a))}`}
                {` · Threshold ${a.threshold}%`}
                {a.status !== "draft" && ` · ${a.submitted} / ${students.length} submitted`}
                {a.file && ` · ${a.file.name}`}
              </p>
              <div className="assignment__actions">
                <Link className="btn btn--small" to={`/teacher/assignments/${a.id}`}>Review submissions</Link>
                <button className="btn btn--small" type="button" onClick={() => openEdit(a)}>Edit</button>
                <button className="btn btn--small" type="button" onClick={() => remove(a)}>Delete</button>
              </div>
            </article>
          ))}
        </div>
      </section>

      <AssignmentModal
        open={formOpen}
        teacherId={user.id}
        courseId={course.id}
        courseCode={course.code}
        settings={settings}
        editing={editing}
        onClose={() => { setFormOpen(false); setEditing(null); }}
        onSaved={(saved, publish) => {
          setNotice(publish ? `Published "${saved.title}" to ${course.code}.` : `Saved "${saved.title}" as a draft.`);
          reload();
        }}
      />
    </>
  );
}
