import { useAuth } from "../../context/AuthContext.jsx";
import { PageHeader } from "../../components/ui.jsx";
import { greeting } from "../../utils/format.js";

/** Page header used on every teacher page: the same greeting as the dashboard. */
export default function TeacherHeader({ subtitle, actions }) {
  const { user } = useAuth();
  return <PageHeader title={`${greeting()}, ${user.name}`} subtitle={subtitle} actions={actions} />;
}
