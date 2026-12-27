import { useState } from "react";
import { Link } from "react-router-dom";
import { useAuth } from "../../context/AuthContext.jsx";
import { useAsync } from "../../hooks/useAsync.js";
import { api } from "../../services/api.js";
import { Empty, ErrorMessage, Field, Loading, Notice, Tag } from "../../components/ui.jsx";
import { formatDate, roman } from "../../utils/format.js";
import TeacherHeader from "./TeacherHeader.jsx";

const BLANK = { current: "", next: "", confirm: "" };

/**
 * Teacher settings: their own profile, read-only because administrators own
 * account details, and a change-password form they can use themselves.
 */
export default function TeacherSettings() {
  const { user } = useAuth();
  const { data, loading, error } = useAsync(() => api.getTeacherProfile(user.id), [user.id]);
  const [form, setForm] = useState(BLANK);
  const [saveError, setSaveError] = useState(null);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState("");

  if (loading && !data) return <Loading />;
  if (error) return <ErrorMessage error={error} />;

  const { user: me, courses, faculty, institution } = data;
  const set = (key) => (e) => setForm((f) => ({ ...f, [key]: e.target.value }));

  async function changePassword(e) {
    e.preventDefault();
    setSaveError(null);
    if (form.next !== form.confirm) {
      setSaveError(new Error("The two new passwords do not match."));
      return;
    }
    setBusy(true);
    try {
      await api.changePassword(me.id, form.current, form.next);
      setForm(BLANK);
      setNotice("Password changed. Use the new one next time you sign in.");
    } catch (err) {
      setSaveError(err);
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <TeacherHeader subtitle="Settings" />
      <Notice onClose={() => setNotice("")}>{notice}</Notice>

      <div className="layout-side settings-layout">
        <section className="card" aria-labelledby="profile-title">
          <h2 className="card__title" id="profile-title">Your profile</h2>
          <p className="card__desc">
            Your administrator keeps these details. Ask them to change your name, email or courses.
            Teacher accounts are created and removed by administrators only, so there is no way to
            delete your own account here. Your password is yours to change.
          </p>
          <dl className="summary">
            <div><dt>Name</dt><dd>{me.name}</dd></div>
            <div><dt>Email</dt><dd>{me.email}</dd></div>
            <div><dt>Role</dt><dd>Teacher</dd></div>
            <div>
              <dt>Faculty / programme</dt>
              <dd>{me.faculty ? `${me.faculty}${faculty ? ` · ${faculty.name}` : ""}` : "-"}</dd>
            </div>
            <div><dt>Institution</dt><dd>{institution?.name ?? "Origyn"}</dd></div>
            <div><dt>Status</dt><dd><Tag strong={me.status === "invited"}>{me.status === "invited" ? "Invited" : "Active"}</Tag></dd></div>
            <div><dt>Account created</dt><dd>{formatDate(me.createdAt, { time: true })}</dd></div>
          </dl>
        </section>

        <form className="card form" onSubmit={changePassword} noValidate aria-labelledby="password-title">
          <h2 className="card__title" id="password-title">Change your password</h2>
          <p className="card__desc">At least 8 characters, and different from your current one.</p>
          <Field label="Current password" htmlFor="pw-current">
            <input className="input" id="pw-current" type="password" autoComplete="current-password"
              value={form.current} onChange={set("current")} />
          </Field>
          <Field label="New password" htmlFor="pw-next">
            <input className="input" id="pw-next" type="password" autoComplete="new-password"
              value={form.next} onChange={set("next")} />
          </Field>
          <Field label="Confirm new password" htmlFor="pw-confirm">
            <input className="input" id="pw-confirm" type="password" autoComplete="new-password"
              value={form.confirm} onChange={set("confirm")} />
          </Field>
          <ErrorMessage error={saveError} />
          <div className="form-actions">
            <button className="btn btn--primary" type="submit" disabled={busy}>
              {busy ? "Saving…" : "Change password"}
            </button>
          </div>
        </form>
      </div>

      <section className="card" aria-labelledby="my-courses-title">
        <h2 className="card__title" id="my-courses-title">Courses you teach</h2>
        {courses.length === 0 ? (
          <Empty>No courses are assigned to you yet.</Empty>
        ) : (
          courses.map((c) => (
            <Link className="row row--link" to={`/teacher/courses/${c.id}`} key={c.id}>
              <div>
                <div className="row__title">{c.code} · {c.name}</div>
                <div className="row__meta">
                  {c.programme} · Semester {roman(c.semester)} · {c.studentCount} student{c.studentCount === 1 ? "" : "s"}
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
