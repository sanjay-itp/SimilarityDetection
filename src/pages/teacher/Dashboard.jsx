import { Link } from "react-router-dom";
import { useAuth } from "../../context/AuthContext.jsx";
import { useAsync } from "../../hooks/useAsync.js";
import { api } from "../../services/api.js";
import { Empty, ErrorMessage, Loading, StatCard } from "../../components/ui.jsx";
import { roman } from "../../utils/format.js";
import TeacherHeader from "./TeacherHeader.jsx";
import PairRow from "./PairRow.jsx";

export default function TeacherDashboard() {
  const { user } = useAuth();
  const { data, loading, error } = useAsync(() => api.getTeacherHome(user.id), [user.id]);
  if (loading && !data) return <Loading />;
  if (error) return <ErrorMessage error={error} />;

  return (
    <>
      <TeacherHeader />

      <section className="stats" aria-label="Summary">
        <StatCard label="Active assignments" value={data.activeAssignments} />
        <StatCard label="Submissions" value={data.submissionCount} sub={`${data.newSubmissions} new since yesterday`} />
        <StatCard label="Awaiting review" value={data.pending.length} sub="Flagged above threshold" />
      </section>

      <section className="card" aria-labelledby="courses-title">
        <div className="card__head">
          <h2 className="card__title" id="courses-title">Your courses</h2>
          <Link to="/teacher/courses">Open My Courses</Link>
        </div>
        <p className="card__desc">What is happening in each course you teach. Open a course to see its assignments.</p>
        {data.courses.length === 0 ? (
          <Empty>No courses are assigned to you yet. Ask your administrator to assign one.</Empty>
        ) : (
          <div className="course-grid">
            {data.courses.map((c) => (
              <Link className="course-card" to={`/teacher/courses/${c.id}`} key={c.id}>
                <div className="course-card__code">{c.code}</div>
                <div className="course-card__name">{c.name}</div>
                <div className="course-card__meta">
                  {c.programme} · Semester {roman(c.semester)} · {c.studentCount} student{c.studentCount === 1 ? "" : "s"}
                </div>
                <dl className="course-card__stats">
                  <div>
                    <dt>Active assignments</dt>
                    <dd>{c.activeAssignments}</dd>
                  </div>
                  <div>
                    <dt>Submissions</dt>
                    <dd>{c.submissionCount}</dd>
                  </div>
                  <div>
                    <dt>Awaiting review</dt>
                    <dd className={c.awaitingReview > 0 ? "is-flagged" : undefined}>{c.awaitingReview}</dd>
                  </div>
                </dl>
              </Link>
            ))}
          </div>
        )}
      </section>

      <section className="card" aria-labelledby="flagged-title">
        <div className="card__head">
          <h2 className="card__title" id="flagged-title">Flagged pairs awaiting your review</h2>
          <Link to="/teacher/review">Open review queue</Link>
        </div>
        <p className="card__desc">Scores at or above the assignment threshold are flagged as Pending. The tool only flags; you decide.</p>
        {data.pending.length === 0 && <Empty>Nothing to review right now.</Empty>}
        {data.pending.slice(0, 5).map((p) => <PairRow key={p.id} pair={p} />)}
      </section>
    </>
  );
}
