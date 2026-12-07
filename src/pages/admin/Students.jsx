import { useState } from "react";
import { roman } from "../../utils/format.js";
import { useAsync } from "../../hooks/useAsync.js";
import { api } from "../../services/api.js";
import { Empty, ErrorMessage, Loading, Notice, PageHeader, Tabs, Tag } from "../../components/ui.jsx";
import AccountModal from "./AccountModal.jsx";
import UserDetails from "./UserDetails.jsx";
import { useNewParam } from "./useNewParam.js";

const STATUS = { active: "Active", invited: "Invited" };

// Student list only. Teachers have their own page. No reset or disable actions.
export default function Students() {
  const [open, setOpen] = useNewParam();
  const [query, setQuery] = useState("");
  const [selected, setSelected] = useState(null);
  const [programme, setProgramme] = useState("all");
  const [notice, setNotice] = useState("");
  const { data, loading, error, reload } = useAsync(() => api.listUsers(), []);

  if (loading && !data) return <Loading />;
  if (error) return <ErrorMessage error={error} />;

  const { faculties, courses } = data;
  const students = data.users.filter((u) => u.role === "student");
  const q = query.trim().toLowerCase();
  const rows = students.filter(
    (s) =>
      (programme === "all" || s.programme === programme) &&
      (!q || `${s.name} ${s.email} ${s.studentId ?? ""}`.toLowerCase().includes(q))
  );

  return (
    <>
      <PageHeader
        title="Students"
        subtitle={`${students.length} student account${students.length === 1 ? "" : "s"} · created by administrators`}
        actions={<button className="btn btn--primary" type="button" onClick={() => setOpen(true)}>Add student</button>}
      />

      <Notice onClose={() => setNotice("")}>{notice}</Notice>

      <section className="card" aria-label="Student accounts">
        <div className="list-toolbar">
          {faculties.length > 1 ? (
            <Tabs
              label="Programme"
              value={programme}
              onChange={setProgramme}
              items={[
                { value: "all", label: `All ${students.length}` },
                ...faculties.map((f) => ({ value: f.code, label: `${f.code} ${students.filter((s) => s.programme === f.code).length}` })),
              ]}
            />
          ) : (
            <span />
          )}
          <input className="input search" type="search" placeholder="Search name, email or ID"
            aria-label="Search students" value={query} onChange={(e) => setQuery(e.target.value)} />
        </div>

        {rows.length === 0 ? (
          <Empty>{q || programme !== "all" ? "No students match." : "No students yet. Add the first one."}</Empty>
        ) : (
          <div className="table-wrap">
            <table className="table">
              <thead>
                <tr>
                  <th scope="col">Name</th>
                  <th scope="col">Student ID</th>
                  <th scope="col">Email</th>
                  <th scope="col">Programme</th>
                  <th scope="col">Semester</th>
                  <th scope="col">Status</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((s) => (
                  <tr key={s.id} className="clickable" onClick={() => setSelected(s)}>
                    <td><button type="button" className="link-btn">{s.name}</button></td>
                    <td>{s.studentId || "-"}</td>
                    <td>{s.email}</td>
                    <td>{s.programme}</td>
                    <td>{roman(s.semester)}</td>
                    <td><Tag strong={s.status === "invited"}>{STATUS[s.status] ?? s.status}</Tag></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        <p className="help">Click a student to see or edit their profile, programme and semester.</p>
      </section>

      <UserDetails
        user={selected}
        courses={courses}
        faculties={faculties}
        onClose={() => setSelected(null)}
        onSaved={(updated) => {
          setSelected(updated);
          setNotice(`Saved changes to ${updated.name}.`);
          reload();
        }}
      />
      <AccountModal role="student" open={open} onClose={() => setOpen(false)} faculties={faculties} onCreated={reload} />
    </>
  );
}
