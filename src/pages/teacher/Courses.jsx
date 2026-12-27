import { Link } from "react-router-dom";
import { useAuth } from "../../context/AuthContext.jsx";
import { useAsync } from "../../hooks/useAsync.js";
import { api } from "../../services/api.js";
import { Empty, ErrorMessage, Loading } from "../../components/ui.jsx";
import { roman } from "../../utils/format.js";
import TeacherHeader from "./TeacherHeader.jsx";

/**
 * My Courses: every course this teacher takes. Opening one shows the
 * assignments in it, where new assignments are added.
 */
export default function TeacherCourses() {
  const { user } = useAuth();
  const { data, loading, error } = useAsync(() => api.getTeacherHome(user.id), [user.id]);
  if (loading && !data) return <Loading />;
  if (error) return <ErrorMessage error={error} />;

  const { courses } = data;

  return (
    <>
      <TeacherHeader
        subtitle={`My Courses · ${courses.length} course${courses.length === 1 ? "" : "s"}`}
      />

      <section className="card" aria-labelledby="my-courses-title">
        <div className="card__head">
          <h2 className="card__title" id="my-courses-title">Courses you teach</h2>
          <span className="muted">Open a course to see its assignments</span>
        </div>
        {courses.length === 0 ? (
          <Empty>No courses are assigned to you yet. Ask your administrator to assign one.</Empty>
        ) : (
          courses.map((c) => (
            <Link className="row row--link" to={`/teacher/courses/${c.id}`} key={c.id}>
              <div>
                <div className="row__title">{c.code} · {c.name}</div>
                <div className="row__meta">
                  {c.programme} · Semester {roman(c.semester)} · {c.studentCount} student{c.studentCount === 1 ? "" : "s"} ·{" "}
                  {c.assignmentCount} assignment{c.assignmentCount === 1 ? "" : "s"} ({c.activeAssignments} active) ·{" "}
                  {c.submissionCount} submission{c.submissionCount === 1 ? "" : "s"} · {c.awaitingReview} awaiting review
                </div>
              </div>
              <div className="row__actions"><span className="muted" aria-hidden="true">›</span></div>
            </Link>
          ))
        )}
      </section>
    </>
  );
}
