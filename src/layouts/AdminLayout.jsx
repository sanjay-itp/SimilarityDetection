import { Outlet } from "react-router-dom";
import AppShell from "../components/AppShell.jsx";
import "../styles/admin.css";

const NAV = [
  { to: "/admin", label: "Dashboard", end: true },
  { to: "/admin/students", label: "Students" },
  { to: "/admin/teachers", label: "Teachers" },
  { to: "/admin/courses", label: "Courses & faculty" },
  { to: "/admin/settings", label: "System settings" },
];

export default function AdminLayout() {
  return (
    <AppShell role="admin" roleLabel="Admin workspace" nav={NAV}>
      <Outlet />
    </AppShell>
  );
}
