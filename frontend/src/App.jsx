import React from "react";
import { HashRouter, Navigate, Route, Routes, useLocation } from "react-router-dom";
import Shell from "./components/Shell.jsx";
import { Forgot, Login, Register } from "./pages/Auth.jsx";
import Dashboard from "./pages/Dashboard.jsx";
import Messages from "./pages/Messages.jsx";
import Profile from "./pages/Profile.jsx";
import Security from "./pages/Security.jsx";
import { Audit, Settings, Users } from "./pages/Admin.jsx";
import Referentiels from "./pages/Referentiels.jsx";
import CVEditor from "./pages/CV.jsx";
import { NewsPage, Valve } from "./pages/News.jsx";
import { CohorteCoord, CohorteStudent } from "./pages/Cohorte.jsx";
import { Agenda, JobsCoord, JobsEntreprise, JobsStudent, Offers } from "./pages/Jobs.jsx";
import { EntInterns, StudentStage, Threads, UniCodes, UniCotations, UniHome } from "./pages/Stages.jsx";
import { HOME } from "./routes.js";

/** Remonte la page quand ses paramètres d’adresse changent (?tab=, ?id=…), comme les anciens modules. */
function Q({ children }) { const l = useLocation(); return React.cloneElement(children, { key: l.search }); }

function Guard({ roles, children }) {
  const me = window.SU.current();
  if (!me) return <Navigate to="/connexion" replace />;
  if (roles && !roles.includes(me.role)) return <Navigate to={HOME(me)} replace />;
  return children;
}
function Public({ children }) {
  const me = window.SU.current();
  return me ? <Navigate to={HOME(me)} replace /> : children;
}
const ADMIN = ["superadmin"];

export default function App() {
  return (
    <HashRouter>
      <Routes>
        <Route path="/connexion" element={<Public><Login /></Public>} />
        <Route path="/inscription" element={<Public><Register /></Public>} />
        <Route path="/mot-de-passe" element={<Public><Forgot /></Public>} />
        <Route element={<Guard><Shell /></Guard>}>
          <Route path="/tableau" element={<Dashboard />} />
          <Route path="/admin" element={<Guard roles={ADMIN}><Dashboard /></Guard>} />
          <Route path="/universite" element={<Guard roles={["universite"]}><Dashboard extra={<UniHome />} /></Guard>} />
          <Route path="/messages" element={<Messages />} />
          <Route path="/cohorte" element={<Guard roles={["etudiant"]}><CohorteStudent /></Guard>} />
          <Route path="/coord/cohorte" element={<Guard roles={["coordination", "superadmin"]}><Q><CohorteCoord /></Q></Guard>} />
          <Route path="/universite/codes" element={<Guard roles={["universite"]}><Q><UniCodes /></Q></Guard>} />
          <Route path="/universite/cotations" element={<Guard roles={["universite"]}><Q><UniCotations /></Q></Guard>} />
          <Route path="/stagiaires" element={<Guard roles={["entreprise"]}><EntInterns /></Guard>} />
          <Route path="/stage-academique" element={<Guard roles={["etudiant"]}><StudentStage /></Guard>} />
          <Route path="/stages/messages" element={<Guard roles={["universite", "entreprise"]}><Q><Threads /></Q></Guard>} />
          <Route path="/cv" element={<Guard roles={["etudiant"]}><CVEditor /></Guard>} />
          <Route path="/emplois" element={<Guard roles={["etudiant"]}><Q><JobsStudent /></Q></Guard>} />
          <Route path="/candidatures" element={<Guard roles={["entreprise"]}><Q><JobsEntreprise /></Q></Guard>} />
          <Route path="/coord/candidatures" element={<Guard roles={["coordination", "superadmin"]}><Q><JobsCoord /></Q></Guard>} />
          <Route path="/offres" element={<Guard roles={["entreprise"]}><Q><Offers /></Q></Guard>} />
          <Route path="/agenda" element={<Agenda />} />
          <Route path="/actualites" element={<NewsPage />} />
          <Route path="/e-valve" element={<Valve />} />
          <Route path="/profil" element={<Profile />} />
          <Route path="/admin/utilisateurs" element={<Guard roles={ADMIN}><Users /></Guard>} />
          <Route path="/admin/securite" element={<Guard roles={ADMIN}><Security /></Guard>} />
          <Route path="/admin/journal" element={<Guard roles={ADMIN}><Audit /></Guard>} />
          <Route path="/admin/referentiels" element={<Guard roles={ADMIN}><Q><Referentiels /></Q></Guard>} />
          <Route path="/admin/parametres" element={<Guard roles={ADMIN}><Settings /></Guard>} />
        </Route>
        <Route path="*" element={<Guard><HomeRedirect /></Guard>} />
      </Routes>
    </HashRouter>
  );
}
const HomeRedirect = () => <Navigate to={HOME(window.SU.current())} replace />;
